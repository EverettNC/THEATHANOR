"""Mount and isolated-event lifecycle primitives.

This module deliberately owns no durable state.  A lifecycle may have one mounted
target and one active event; every event receives a private temporary directory
which is removed on every exit path.
"""

from __future__ import annotations

import inspect
import math
import multiprocessing
import os
import pickle
import queue
import signal
import shutil
import tempfile
import threading
import time
from contextlib import contextmanager
from enum import Enum
from pathlib import Path
from typing import Any, Callable, Iterator, TypeVar


class MountState(str, Enum):
    UNMOUNTED = "unmounted"
    MOUNTED = "mounted"
    FAILED = "failed"


class EventState(str, Enum):
    IDLE = "idle"
    OPEN = "open"
    RUNNING = "running"
    SUCCEEDED = "succeeded"
    CANCELLED = "cancelled"
    TIMED_OUT = "timed_out"
    FAILED = "failed"
    CLOSED = "closed"


class LifecycleError(RuntimeError):
    """Base class for invalid lifecycle operations."""


class InvalidTransition(LifecycleError):
    pass


class EventCancelled(LifecycleError):
    pass


class EventTimedOut(TimeoutError, LifecycleError):
    pass


class CleanupError(LifecycleError):
    pass


T = TypeVar("T")


def _isolated_entry(child, operation: Callable[[], Any]) -> None:
    """Spawn/fork-safe process entry point for isolated event work."""
    try:
        if hasattr(os, "setsid"):
            os.setsid()
        try:
            value = operation()
            pickle.dumps(value)
            child.send((True, value))
        except BaseException as error:
            child.send((False, type(error).__name__, str(error)))
    finally:
        child.close()


class Event:
    """One cancellable, deadline-bound event owned by :class:`Lifecycle`."""

    def __init__(self, owner: "Lifecycle", directory: Path, timeout: float | None):
        if timeout is not None and (isinstance(timeout, bool) or not isinstance(timeout, (int, float))
                                    or not math.isfinite(timeout) or timeout <= 0):
            raise ValueError("timeout must be a finite number greater than zero")
        self._owner = owner
        self.directory = directory
        self.timeout = timeout
        self.deadline = None if timeout is None else time.monotonic() + timeout
        self.state = EventState.OPEN
        self.outcome: EventState | None = None
        self.cancel_reason: str | None = None
        self._cancelled = threading.Event()
        self._closed = False
        self._lock = threading.RLock()
        self._isolated_process: multiprocessing.Process | None = None
        self._used_isolation = False
        self._worker: threading.Thread | None = None

    @property
    def cancelled(self) -> bool:
        return self._cancelled.is_set()

    @property
    def remaining(self) -> float | None:
        if self.deadline is None:
            return None
        return max(0.0, self.deadline - time.monotonic())

    def cancel(self, reason: str = "event cancelled") -> None:
        """Request cancellation. Running work can observe it via ``checkpoint``."""
        with self._lock:
            if self._closed or self.state in (EventState.SUCCEEDED, EventState.FAILED):
                return
            self.cancel_reason = reason
            self._cancelled.set()
            self.state = EventState.CANCELLED

    def checkpoint(self) -> None:
        """Raise when cancellation or the deadline has been reached."""
        if self._cancelled.is_set():
            raise EventCancelled(self.cancel_reason or "event cancelled")
        if self.deadline is not None and time.monotonic() >= self.deadline:
            with self._lock:
                self.state = EventState.TIMED_OUT
            raise EventTimedOut("event deadline exceeded")

    def run(self, operation: Callable[..., T]) -> T:
        """Run an operation and enforce this event's cancellation/deadline.

        The operation may accept either no arguments or this ``Event`` as its
        sole argument. Deadline execution uses a daemon worker because Python
        cannot safely kill arbitrary threads; timed-out work is signalled and
        detached, while event-owned state is still purged immediately.
        """
        with self._lock:
            if self.state is not EventState.OPEN:
                raise InvalidTransition(f"cannot run event in state {self.state.value}")
            self.state = EventState.RUNNING
        self.checkpoint()
        messages: queue.Queue[tuple[bool, Any]] = queue.Queue(maxsize=1)

        def invoke() -> None:
            try:
                try:
                    parameters = inspect.signature(operation).parameters
                except (TypeError, ValueError):
                    parameters = {}
                value = operation() if not parameters else operation(self)
                messages.put((True, value))
            except BaseException as exc:
                messages.put((False, exc))

        worker = threading.Thread(target=invoke, name="harness-event", daemon=True)
        self._worker = worker
        worker.start()
        try:
            while True:
                self.checkpoint()
                wait = 0.05
                remaining = self.remaining
                if remaining is not None:
                    wait = min(wait, remaining)
                try:
                    succeeded, value = messages.get(timeout=max(wait, 0.001))
                    break
                except queue.Empty:
                    continue
        except (EventCancelled, EventTimedOut):
            self._cancelled.set()
            raise

        if not succeeded:
            with self._lock:
                if isinstance(value, EventCancelled):
                    self.state = EventState.CANCELLED
                elif isinstance(value, EventTimedOut):
                    self.state = EventState.TIMED_OUT
                else:
                    self.state = EventState.FAILED
            raise value
        self.checkpoint()
        with self._lock:
            self.state = EventState.SUCCEEDED
        return value

    def run_isolated(self, operation: Callable[[], T], *, cancel_signal: Any = None) -> T:
        """Run temporary cognition in a per-call process and reap it before return.

        This is intended for provider/model work.  It requires a POSIX ``fork``
        context so locally configured provider objects need not be serialized.
        Results still cross a bounded pipe and therefore must be pickleable.
        """
        if not callable(operation):
            raise TypeError("isolated operation must be callable")
        try:
            pickle.dumps(operation)
        except Exception:
            if threading.current_thread() is not threading.main_thread():
                raise LifecycleError(
                    "custom event work is not spawn-safe and cannot run from a multithreaded host"
                )
            try:
                context = multiprocessing.get_context("fork")
            except ValueError as exc:
                raise LifecycleError("event work must be serializable on this platform") from exc
        else:
            context = multiprocessing.get_context("spawn")
        parent, child = context.Pipe(duplex=False)

        process = context.Process(target=_isolated_entry, args=(child, operation), name="harness-cognition")
        process.daemon = False
        with self._lock:
            self._used_isolation = True
            self._isolated_process = process
        process.start()
        child.close()
        try:
            while True:
                if cancel_signal is not None and cancel_signal.is_set():
                    self.cancel("external cancellation requested")
                self.checkpoint()
                wait = 0.05
                remaining = self.remaining
                if remaining is not None:
                    wait = min(wait, remaining)
                if parent.poll(max(wait, 0.001)):
                    message = parent.recv()
                    process.join(1)
                    if process.is_alive():
                        raise CleanupError("isolated cognition did not exit after returning")
                    if message[0]:
                        return message[1]
                    raise RuntimeError(f"isolated cognition failed: {message[1]}: {message[2]}")
                if not process.is_alive():
                    process.join()
                    raise RuntimeError("isolated cognition exited without a result")
        finally:
            if process.is_alive():
                try:
                    os.killpg(process.pid, signal.SIGTERM)
                except ProcessLookupError:
                    pass
                process.join(0.2)
            if process.is_alive():
                try:
                    os.killpg(process.pid, signal.SIGKILL)
                except ProcessLookupError:
                    pass
                process.join(1)
            parent.close()
            self._isolated_process = None

    def close(self, failed: bool = False) -> None:
        """Purge event state. Safe to call repeatedly."""
        with self._lock:
            if self._closed:
                return
            if failed and self.state not in (EventState.CANCELLED, EventState.TIMED_OUT):
                self.state = EventState.FAILED
            elif self.state in (EventState.OPEN, EventState.RUNNING):
                self.state = EventState.SUCCEEDED
            self.outcome = self.state
            self._cancelled.set()
            process = self._isolated_process
            if process is not None and process.is_alive():
                try:
                    os.killpg(process.pid, signal.SIGKILL)
                except ProcessLookupError:
                    pass
                process.join(1)
            worker = self._worker
            if self._used_isolation and worker is not None and worker is not threading.current_thread():
                worker.join(1)
                if worker.is_alive():
                    self.state = EventState.FAILED
                    self.outcome = EventState.FAILED
                    raise CleanupError("isolated event worker did not terminate")
            try:
                shutil.rmtree(self.directory)
            except FileNotFoundError:
                pass
            except OSError as exc:
                self.state = EventState.FAILED
                self.outcome = EventState.FAILED
                raise CleanupError(f"could not purge event state: {self.directory}") from exc
            self._closed = True
            self._owner._release(self)
            self.state = EventState.CLOSED


class Lifecycle:
    """A thread-safe mount/event state machine with no cross-event memory."""

    def __init__(self, *, temp_root: str | Path | None = None):
        self.mount_state = MountState.UNMOUNTED
        self.event_state = EventState.IDLE
        self._target: Any = None
        self._event: Event | None = None
        self._temp_root = None if temp_root is None else Path(temp_root)
        self._lock = threading.RLock()

    @property
    def mounted_target(self) -> Any:
        return self._target

    @property
    def active_event(self) -> Event | None:
        return self._event

    def mount(self, target: T) -> T:
        with self._lock:
            if self.mount_state is not MountState.UNMOUNTED:
                raise InvalidTransition("a target is already mounted")
            if target is None:
                self.mount_state = MountState.FAILED
                raise LifecycleError("cannot mount an empty target")
            self._target = target
            self.mount_state = MountState.MOUNTED
            return target

    def open_event(self, *, timeout: float | None = None) -> Event:
        with self._lock:
            if self.mount_state is not MountState.MOUNTED:
                raise InvalidTransition("an event requires a mounted target")
            if self._event is not None:
                raise InvalidTransition("another event is already active")
            if self._temp_root is not None:
                self._temp_root.mkdir(parents=True, exist_ok=True)
            path = Path(tempfile.mkdtemp(prefix="universal-harness-event-", dir=self._temp_root))
            try:
                event = Event(self, path, timeout)
            except BaseException:
                shutil.rmtree(path, ignore_errors=True)
                raise
            self._event = event
            self.event_state = EventState.OPEN
            return event

    @contextmanager
    def event(self, *, timeout: float | None = None) -> Iterator[Event]:
        current = self.open_event(timeout=timeout)
        try:
            yield current
        except BaseException:
            current.close(failed=True)
            raise
        else:
            current.close()

    def run_event(self, operation: Callable[..., T], *, timeout: float | None = None) -> T:
        with self.event(timeout=timeout) as current:
            return current.run(operation)

    def cancel(self, reason: str = "event cancelled") -> None:
        with self._lock:
            if self._event is None:
                raise InvalidTransition("no active event to cancel")
            self._event.cancel(reason)
            self.event_state = EventState.CANCELLED

    def _release(self, event: Event) -> None:
        with self._lock:
            if self._event is event:
                self.event_state = event.outcome or EventState.FAILED
                self._event = None

    def unmount(self) -> None:
        with self._lock:
            current = self._event
        if current is not None:
            current.cancel("target unmounted")
            current.close()
        with self._lock:
            self._target = None
            self.mount_state = MountState.UNMOUNTED

    @contextmanager
    def mounted(self, target: T) -> Iterator[T]:
        mounted = self.mount(target)
        try:
            yield mounted
        finally:
            self.unmount()


__all__ = [
    "CleanupError", "Event", "EventCancelled", "EventState", "EventTimedOut",
    "InvalidTransition", "Lifecycle", "LifecycleError", "MountState",
]
