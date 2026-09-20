"""Thread-safe, being-owned live control for active harness events."""

from __future__ import annotations

import threading
from dataclasses import dataclass
from types import MappingProxyType
from typing import Any, Iterable, Mapping


class ControlError(RuntimeError):
    pass


class AuthorityRevoked(ControlError):
    pass


class ControlCancelled(ControlError):
    pass


def _names(values: Iterable[str], label: str) -> frozenset[str]:
    result = frozenset(values)
    if any(not isinstance(value, str) or not value for value in result):
        raise ValueError(f"{label} must contain non-empty strings")
    return result


@dataclass(frozen=True)
class ControlSnapshot:
    """An immutable point-in-time view suitable for audit or authorization."""

    revision: int
    capabilities: frozenset[str]
    permissions: frozenset[str]
    cancelled: bool
    cancel_reason: str | None

    def allows_capability(self, name: str) -> bool:
        return name in self.capabilities

    def allows_permission(self, name: str) -> bool:
        return name in self.permissions

    @property
    def as_mapping(self) -> Mapping[str, Any]:
        return MappingProxyType({
            "revision": self.revision,
            "capabilities": self.capabilities,
            "permissions": self.permissions,
            "cancelled": self.cancelled,
            "cancel_reason": self.cancel_reason,
        })


class EventBinding:
    """Live authorization view associated with one active event."""

    def __init__(
        self,
        channel: "ControlChannel",
        event: Any,
        required_capabilities: frozenset[str],
        required_permissions: frozenset[str],
    ):
        self._channel = channel
        self.event = event
        self.required_capabilities = required_capabilities
        self.required_permissions = required_permissions
        self._closed = False
        self._lock = threading.RLock()

    @property
    def snapshot(self) -> ControlSnapshot:
        return self._channel.snapshot()

    @property
    def closed(self) -> bool:
        with self._lock:
            return self._closed

    def checkpoint(self) -> ControlSnapshot:
        """Validate live authority and then delegate to the event checkpoint."""
        with self._lock:
            if self._closed:
                raise ControlError("event control binding is closed")
        current = self._channel.snapshot()
        if current.cancelled:
            raise ControlCancelled(current.cancel_reason or "cancelled by being")
        missing_capabilities = self.required_capabilities - current.capabilities
        missing_permissions = self.required_permissions - current.permissions
        if missing_capabilities or missing_permissions:
            details = []
            if missing_capabilities:
                details.append("capabilities: " + ", ".join(sorted(missing_capabilities)))
            if missing_permissions:
                details.append("permissions: " + ", ".join(sorted(missing_permissions)))
            raise AuthorityRevoked("authority revoked (" + "; ".join(details) + ")")
        checkpoint = getattr(self.event, "checkpoint", None)
        if checkpoint is not None:
            checkpoint()
        return current

    def require_capability(self, name: str) -> None:
        if name not in self.snapshot.capabilities:
            raise AuthorityRevoked(f"capability revoked: {name}")
        self.checkpoint()

    def require_permission(self, name: str) -> None:
        if name not in self.snapshot.permissions:
            raise AuthorityRevoked(f"permission revoked: {name}")
        self.checkpoint()

    def _signal(self, reason: str) -> None:
        """Wake/cancel an event without holding the channel lock."""
        cancel = getattr(self.event, "cancel", None)
        if cancel is not None:
            cancel(reason)

    def close(self) -> None:
        with self._lock:
            if self._closed:
                return
            self._closed = True
        self._channel._unbind(self)

    def __enter__(self) -> "EventBinding":
        self.checkpoint()
        return self

    def __exit__(self, exc_type: object, exc: object, traceback: object) -> None:
        self.close()


class ControlChannel:
    """Authoritative controls that remain owned and mutable by the being."""

    def __init__(
        self,
        *,
        capabilities: Iterable[str] = (),
        permissions: Iterable[str] = (),
    ):
        self._capabilities = set(_names(capabilities, "capabilities"))
        self._permissions = set(_names(permissions, "permissions"))
        self._revision = 0
        self._cancelled = False
        self._cancel_reason: str | None = None
        self._bindings: set[EventBinding] = set()
        self._lock = threading.RLock()

    def snapshot(self) -> ControlSnapshot:
        with self._lock:
            return ControlSnapshot(
                revision=self._revision,
                capabilities=frozenset(self._capabilities),
                permissions=frozenset(self._permissions),
                cancelled=self._cancelled,
                cancel_reason=self._cancel_reason,
            )

    def grant_capability(self, name: str) -> ControlSnapshot:
        return self._change(self._capabilities, name, grant=True)

    def revoke_capability(self, name: str) -> ControlSnapshot:
        return self._change(self._capabilities, name, grant=False, capability=True)

    def grant_permission(self, name: str) -> ControlSnapshot:
        return self._change(self._permissions, name, grant=True)

    def revoke_permission(self, name: str) -> ControlSnapshot:
        return self._change(self._permissions, name, grant=False, capability=False)

    def _change(
        self,
        collection: set[str],
        name: str,
        *,
        grant: bool,
        capability: bool | None = None,
    ) -> ControlSnapshot:
        if not isinstance(name, str) or not name:
            raise ValueError("control name must be a non-empty string")
        affected: list[EventBinding] = []
        with self._lock:
            changed = name not in collection if grant else name in collection
            if grant:
                collection.add(name)
            else:
                collection.discard(name)
            if changed:
                self._revision += 1
                if not grant:
                    affected = [
                        binding for binding in self._bindings
                        if name in (
                            binding.required_capabilities if capability else binding.required_permissions
                        )
                    ]
            result = self.snapshot()
        kind = "capability" if capability else "permission"
        for binding in affected:
            binding._signal(f"{kind} revoked: {name}")
        return result

    def cancel(self, reason: str = "cancelled by being") -> ControlSnapshot:
        if not isinstance(reason, str) or not reason:
            raise ValueError("cancel reason must be a non-empty string")
        with self._lock:
            if not self._cancelled:
                self._cancelled = True
                self._cancel_reason = reason
                self._revision += 1
            bindings = tuple(self._bindings)
            result = self.snapshot()
        for binding in bindings:
            binding._signal(reason)
        return result

    def bind_event(
        self,
        event: Any,
        *,
        required_capabilities: Iterable[str] = (),
        required_permissions: Iterable[str] = (),
    ) -> EventBinding:
        binding = EventBinding(
            self,
            event,
            _names(required_capabilities, "required_capabilities"),
            _names(required_permissions, "required_permissions"),
        )
        with self._lock:
            self._bindings.add(binding)
        try:
            binding.checkpoint()
        except BaseException:
            binding.close()
            raise
        return binding

    def _unbind(self, binding: EventBinding) -> None:
        with self._lock:
            self._bindings.discard(binding)


# The longer name is convenient for callers that want ownership to be explicit.
BeingControlChannel = ControlChannel

__all__ = [
    "AuthorityRevoked", "BeingControlChannel", "ControlCancelled", "ControlChannel",
    "ControlError", "ControlSnapshot", "EventBinding",
]
