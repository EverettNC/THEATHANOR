"""Small, dependency-free local HTTP API for the universal harness.

The service deliberately keeps only mounted manifests and in-flight control
flags.  Event requests and results are returned to the caller and are not
stored by the service.
"""

from __future__ import annotations

import argparse
import json
import tempfile
import threading
import uuid
from dataclasses import dataclass, field
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Any, Callable
from urllib.parse import urlsplit
from pathlib import Path

from .being import BeingManifest
from .core import Harness
from .discovery import UniversalDiscovery
from .lifecycle import EventCancelled as LifecycleEventCancelled
from .providers import LocalProvider, MockProvider, OpenAICompatibleProvider, Provider


class ServiceError(RuntimeError):
    """An expected API error with an HTTP status code."""

    def __init__(self, status: HTTPStatus, message: str):
        super().__init__(message)
        self.status = status


class EventCancelled(RuntimeError):
    """Raised inside an event when its mounted being cancels it."""


class _FileSignal:
    """Spawn-safe, process-visible cancellation flag."""

    def __init__(self, path: str | None = None):
        self.path = Path(path) if path else Path(tempfile.gettempdir()) / f"harness-cancel-{uuid.uuid4()}"

    def is_set(self) -> bool:
        return self.path.exists()

    def set(self) -> None:
        self.path.touch(exist_ok=True)

    def close(self) -> None:
        self.path.unlink(missing_ok=True)


@dataclass
class _Mount:
    manifest: BeingManifest
    lock: threading.Lock = field(default_factory=threading.Lock)
    active_event: str | None = None
    cancellation: threading.Event | None = None


class _CancellableProvider:
    def __init__(self, provider: Provider, cancellation: threading.Event):
        self._provider = provider
        self._cancellation = cancellation

    @property
    def cancellation_signal(self):
        return self._cancellation

    def reason(self, *, system: str, request: str, model: str) -> str:
        if self._cancellation.is_set():
            raise EventCancelled("Event cancelled")
        response = self._provider.reason(system=system, request=request, model=model)
        # This check is important: cancellation while a remote provider is
        # working must not allow its eventual response to reach memory.
        if self._cancellation.is_set():
            raise EventCancelled("Event cancelled")
        return response


ProviderFactory = Callable[[str], Provider]


def _default_provider(name: str) -> Provider:
    if name == "mock":
        return MockProvider()
    if name == "openai-compatible":
        return OpenAICompatibleProvider()
    if name == "local":
        return LocalProvider()
    raise ServiceError(HTTPStatus.BAD_REQUEST, f"Unknown provider: {name}")


class HarnessService:
    """Thread-safe service operations used by the HTTP transport."""

    def __init__(
        self,
        discovery: UniversalDiscovery | None = None,
        provider_factory: ProviderFactory | None = None,
    ):
        self._discovery = discovery or UniversalDiscovery()
        self._provider_factory = provider_factory or _default_provider
        self._mounts: dict[str, _Mount] = {}
        self._lock = threading.Lock()

    def mount(self, target: str) -> dict[str, Any]:
        manifest = self._discovery.mount(target)
        mount_id = str(uuid.uuid4())
        with self._lock:
            self._mounts[mount_id] = _Mount(manifest)
        return {"mount_id": mount_id, "being": manifest.capability_handshake()}

    def _get(self, mount_id: str) -> _Mount:
        with self._lock:
            mounted = self._mounts.get(mount_id)
        if mounted is None:
            raise ServiceError(HTTPStatus.NOT_FOUND, "Mount not found")
        return mounted

    def inspect(self, mount_id: str) -> dict[str, Any]:
        mounted = self._get(mount_id)
        with mounted.lock:
            active_event = mounted.active_event
            being = mounted.manifest.capability_handshake()
        return {"mount_id": mount_id, "being": being, "active_event": active_event}

    def event(
        self,
        mount_id: str,
        request: str,
        model: str = "temporary-reasoner",
        provider: str = "mock",
        accept: bool = False,
    ) -> dict[str, Any]:
        if not isinstance(request, str) or not request:
            raise ServiceError(HTTPStatus.BAD_REQUEST, "request must be a non-empty string")
        if not isinstance(model, str) or not model:
            raise ServiceError(HTTPStatus.BAD_REQUEST, "model must be a non-empty string")
        if type(accept) is not bool or accept:
            raise ServiceError(HTTPStatus.BAD_REQUEST, "HTTP is preview-only; acceptance requires a being-owned Python callback")
        mounted = self._get(mount_id)
        event_handle = str(uuid.uuid4())
        cancellation = _FileSignal()
        with mounted.lock:
            if mounted.active_event is not None:
                raise ServiceError(HTTPStatus.CONFLICT, "A mounted being may run only one event at a time")
            mounted.active_event = event_handle
            mounted.cancellation = cancellation
        try:
            engine = Harness(_CancellableProvider(self._provider_factory(provider), cancellation))
            result = engine.run_event(mounted.manifest, request, model)
            return result.__dict__.copy()
        except (EventCancelled, LifecycleEventCancelled):
            raise ServiceError(HTTPStatus.CONFLICT, "Event cancelled") from None
        except Exception:
            # A cancellation can race IPC teardown of the isolated cognition
            # process.  The owner's cancellation remains the authoritative
            # outcome; never surface that race as an internal server failure.
            if cancellation.is_set():
                raise ServiceError(HTTPStatus.CONFLICT, "Event cancelled") from None
            raise
        finally:
            cancellation.close()
            with mounted.lock:
                if mounted.active_event == event_handle:
                    mounted.active_event = None
                    mounted.cancellation = None

    def cancel(self, mount_id: str) -> dict[str, Any]:
        mounted = self._get(mount_id)
        with mounted.lock:
            if mounted.cancellation is None:
                raise ServiceError(HTTPStatus.CONFLICT, "No event is active")
            event_handle = mounted.active_event
            mounted.cancellation.set()
        return {"mount_id": mount_id, "event_id": event_handle, "cancelled": True}

    def unmount(self, mount_id: str) -> dict[str, Any]:
        mounted = self._get(mount_id)
        with mounted.lock:
            if mounted.cancellation is not None:
                mounted.cancellation.set()
        with self._lock:
            removed = self._mounts.pop(mount_id, None)
        if removed is None:
            raise ServiceError(HTTPStatus.NOT_FOUND, "Mount not found")
        return {"mount_id": mount_id, "unmounted": True}


class HarnessRequestHandler(BaseHTTPRequestHandler):
    """JSON-over-HTTP transport for :class:`HarnessService`."""

    service: HarnessService
    max_body_bytes = 1_048_576

    def _json_body(self) -> dict[str, Any]:
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            raise ServiceError(HTTPStatus.BAD_REQUEST, "Invalid Content-Length") from None
        if length < 0 or length > self.max_body_bytes:
            raise ServiceError(HTTPStatus.REQUEST_ENTITY_TOO_LARGE, "Request body is too large")
        try:
            value = json.loads(self.rfile.read(length) or b"{}")
        except (json.JSONDecodeError, UnicodeDecodeError):
            raise ServiceError(HTTPStatus.BAD_REQUEST, "Request body must be valid JSON") from None
        if not isinstance(value, dict):
            raise ServiceError(HTTPStatus.BAD_REQUEST, "Request body must be a JSON object")
        return value

    def _send(self, status: HTTPStatus, value: dict[str, Any]) -> None:
        encoded = json.dumps(value, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(encoded)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(encoded)

    def _dispatch(self) -> tuple[HTTPStatus, dict[str, Any]]:
        path = [part for part in urlsplit(self.path).path.split("/") if part]
        if self.command == "POST" and path == ["mount"]:
            body = self._json_body()
            target = body.get("target")
            if not isinstance(target, str) or not target:
                raise ServiceError(HTTPStatus.BAD_REQUEST, "target must be a non-empty string")
            return HTTPStatus.CREATED, self.service.mount(target)
        if len(path) == 2 and path[0] == "mounts":
            mount_id = path[1]
            if self.command == "GET":
                return HTTPStatus.OK, self.service.inspect(mount_id)
            if self.command == "DELETE":
                return HTTPStatus.OK, self.service.unmount(mount_id)
        if len(path) == 3 and path[0] == "mounts" and self.command == "POST":
            mount_id, action = path[1], path[2]
            if action == "event":
                body = self._json_body()
                return HTTPStatus.OK, self.service.event(
                    mount_id,
                    body.get("request"),
                    body.get("model", "temporary-reasoner"),
                    body.get("provider", "mock"),
                    body.get("accept", False),
                )
            if action == "cancel":
                return HTTPStatus.OK, self.service.cancel(mount_id)
        raise ServiceError(HTTPStatus.NOT_FOUND, "Endpoint not found")

    def _handle(self) -> None:
        try:
            status, value = self._dispatch()
        except ServiceError as error:
            self._send(error.status, {"error": str(error)})
        except (ValueError, PermissionError):
            self._send(HTTPStatus.BAD_REQUEST, {"error": "Invalid contract, request, or event authority"})
        except Exception as error:
            self._send(HTTPStatus.INTERNAL_SERVER_ERROR, {"error": "Event failed"})
        else:
            self._send(status, value)

    do_GET = _handle
    do_POST = _handle
    do_DELETE = _handle

    def log_message(self, format: str, *args: Any) -> None:
        pass


def make_server(host: str = "127.0.0.1", port: int = 8765, service: HarnessService | None = None) -> ThreadingHTTPServer:
    implementation = service or HarnessService()

    class BoundHandler(HarnessRequestHandler):
        pass

    BoundHandler.service = implementation
    return ThreadingHTTPServer((host, port), BoundHandler)


def main() -> None:
    parser = argparse.ArgumentParser(prog="python -m harness.service")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8765)
    args = parser.parse_args()
    server = make_server(args.host, args.port)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
