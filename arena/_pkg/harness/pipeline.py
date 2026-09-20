from __future__ import annotations

from dataclasses import dataclass, field
from enum import Enum
import re
import secrets
import threading
from typing import Any, Mapping, Protocol


class BaffleViolation(ValueError):
    """Information attempted to cross a baffle without permission."""


@dataclass(frozen=True)
class Direction(str, Enum):
    UPWARD = "upward"
    DOWNWARD = "downward"


class EventAuthority:
    """Lifecycle-issued, revocable authority for one event."""

    def __init__(self, event_id: str, being_id: str):
        self.event_id = event_id
        self.being_id = being_id
        self._token = secrets.token_urlsafe(32)
        self._active = True
        self._lock = threading.Lock()

    def context(self, *, permissions=(), scope=(), declared_tools=(), prohibitions=()) -> "EventContext":
        with self._lock:
            if not self._active:
                raise BaffleViolation("cannot issue context for a closed event")
            return EventContext(
                self.event_id, self.being_id, frozenset(permissions), frozenset(scope), True,
                frozenset(declared_tools), frozenset(prohibitions), self, self._token,
            )

    def revoke(self) -> None:
        with self._lock:
            self._active = False

    def validates(self, context: "EventContext") -> bool:
        with self._lock:
            return (self._active and context.active and context.event_id == self.event_id
                    and context.being_id == self.being_id and context._authority_token == self._token)


@dataclass(frozen=True)
class EventContext:
    """Authority and isolation boundary for one pipeline traversal."""

    event_id: str
    being_id: str
    permissions: frozenset[str] = frozenset()
    scope: frozenset[str] = frozenset()
    active: bool = True
    declared_tools: frozenset[str] = frozenset()
    prohibitions: frozenset[str] = frozenset()
    _authority: EventAuthority | None = field(default=None, repr=False, compare=False)
    _authority_token: str | None = field(default=None, repr=False, compare=False)

    @property
    def authority_valid(self) -> bool:
        return self._authority is not None and self._authority.validates(self)


class Policy(Protocol):
    def apply(self, direction: Direction, payload: Mapping[str, Any], context: EventContext) -> dict[str, Any]: ...


def _copy_payload(payload: Mapping[str, Any]) -> dict[str, Any]:
    if not isinstance(payload, Mapping) or not all(isinstance(key, str) for key in payload):
        raise BaffleViolation("Baffle payload must be a mapping with string keys")
    return dict(payload)


@dataclass(frozen=True)
class SecretsPolicy:
    """Reject secret-shaped fields at any depth; secrets never enter the pipeline."""

    secret_names: frozenset[str] = frozenset(
        {"api_key", "authorization", "credential", "credentials", "password", "secret", "secret_key", "token"}
    )

    def apply(self, direction: Direction, payload: Mapping[str, Any], context: EventContext) -> dict[str, Any]:
        def inspect(value: Any, path: tuple[str, ...] = ()) -> None:
            if isinstance(value, Mapping):
                for key, child in value.items():
                    normalized = str(key).lower().replace("-", "_")
                    if normalized in self.secret_names or normalized.endswith(("_secret", "_token", "_password", "_key")):
                        raise BaffleViolation(f"Secret baffle blocked field: {'.'.join(path + (str(key),))}")
                    inspect(child, path + (str(key),))
            elif isinstance(value, (list, tuple)):
                for index, child in enumerate(value):
                    inspect(child, path + (str(index),))
            elif isinstance(value, str):
                if re.search(r"(?i)(?:api[_-]?key|password|secret[_-]?key|access[_-]?token)\s*[:=]\s*\S+|\bBearer\s+\S+|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----", value):
                    raise BaffleViolation("Secret baffle blocked credential-shaped text")

        copied = _copy_payload(payload)
        inspect(copied)
        return copied


@dataclass(frozen=True)
class PermissionsPolicy:
    """Require explicit event permissions for selected fields in either direction."""

    upward_requirements: Mapping[str, str] = field(default_factory=dict)
    downward_requirements: Mapping[str, str] = field(default_factory=lambda: {
        "proposed_actions": "receive_proposed_actions", "tool_results": "receive_tool_results",
    })

    def apply(self, direction: Direction, payload: Mapping[str, Any], context: EventContext) -> dict[str, Any]:
        copied = _copy_payload(payload)
        requirements = self.upward_requirements if direction is Direction.UPWARD else self.downward_requirements
        missing = sorted({permission for name, permission in requirements.items() if name in copied and permission not in context.permissions})
        if missing:
            raise BaffleViolation(f"Permission baffle requires: {', '.join(missing)}")
        return copied


@dataclass(frozen=True)
class RelevanceScopePolicy:
    """Limit event-scoped disclosures to explicitly relevant named topics."""

    scoped_fields: frozenset[str] = frozenset({"observations", "relevant_experience", "event_context"})

    def apply(self, direction: Direction, payload: Mapping[str, Any], context: EventContext) -> dict[str, Any]:
        copied = _copy_payload(payload)
        if direction is Direction.UPWARD:
            outside = sorted(name for name in self.scoped_fields if name in copied and name not in context.scope)
            if outside:
                raise BaffleViolation(f"Scope baffle blocked fields: {', '.join(outside)}")
        return copied


@dataclass(frozen=True)
class CrossBeingIsolationPolicy:
    """Reject identity or destination markers for a different being."""

    identity_fields: frozenset[str] = frozenset({"being_id", "source_being_id", "destination_being_id"})

    def apply(self, direction: Direction, payload: Mapping[str, Any], context: EventContext) -> dict[str, Any]:
        copied = _copy_payload(payload)
        def check(value):
            if isinstance(value, Mapping):
                for name, child in value.items():
                    if name in self.identity_fields and child != context.being_id:
                        raise BaffleViolation(f"Cross-being baffle blocked field: {name}")
                    check(child)
            elif isinstance(value, (list, tuple)):
                for child in value:
                    check(child)
        check(copied)
        return copied


@dataclass(frozen=True)
class EventLifetimePolicy:
    """Allow traffic only during its owning event."""

    def apply(self, direction: Direction, payload: Mapping[str, Any], context: EventContext) -> dict[str, Any]:
        copied = _copy_payload(payload)
        if not context.active or context._authority is not None and not context.authority_valid:
            raise BaffleViolation("Event lifetime baffle blocked a closed event")
        if "event_id" in copied and copied["event_id"] != context.event_id:
            raise BaffleViolation("Event lifetime baffle blocked a foreign event")
        return copied


@dataclass(frozen=True)
class FieldPolicy:
    """Directional field contract for pipeline messages."""

    upward_fields: frozenset[str]
    downward_fields: frozenset[str]

    def apply(self, direction: Direction, payload: Mapping[str, Any], context: EventContext) -> dict[str, Any]:
        copied = _copy_payload(payload)
        allowed = self.upward_fields if direction is Direction.UPWARD else self.downward_fields
        denied = sorted(set(copied) - allowed)
        if denied:
            raise BaffleViolation(f"{direction.value.title()} baffle blocked fields: {', '.join(denied)}")
        return copied


@dataclass(frozen=True)
class BafflePipeline:
    """Ordered, bidirectional, fail-closed policy chain."""

    policies: tuple[Policy, ...]

    def apply(self, direction: Direction, payload: Mapping[str, Any], context: EventContext) -> dict[str, Any]:
        current = _copy_payload(payload)
        for policy in self.policies:
            current = policy.apply(direction, current, context)
        return current

    def upward(self, payload: Mapping[str, Any], context: EventContext) -> dict[str, Any]:
        return self.apply(Direction.UPWARD, payload, context)

    def downward(self, payload: Mapping[str, Any], context: EventContext) -> dict[str, Any]:
        return self.apply(Direction.DOWNWARD, payload, context)


@dataclass(frozen=True)
class BafflePolicy:
    """Backwards-compatible facade over the chained baffle pipeline."""

    upward_fields: frozenset[str] = frozenset({
        "being_id", "name", "identity", "capabilities", "talents", "skills",
        "permissions", "request", "observations", "relevant_experience", "event_context", "event_id",
    })
    downward_fields: frozenset[str] = frozenset({
        "reasoning", "knowledge", "interpretation", "proposed_actions", "tool_results", "being_id", "event_id",
    })

    def pipeline(self) -> BafflePipeline:
        return BafflePipeline((SecretsPolicy(), EventLifetimePolicy(), CrossBeingIsolationPolicy(),
                               PermissionsPolicy(), RelevanceScopePolicy(),
                               FieldPolicy(self.upward_fields, self.downward_fields)))

    @staticmethod
    def _legacy_context(payload: Mapping[str, Any]) -> EventContext:
        return EventContext(str(payload.get("event_id", "legacy-event")), str(payload.get("being_id", "legacy-being")),
                            frozenset({"receive_proposed_actions", "receive_tool_results"}),
                            frozenset({"observations", "relevant_experience", "event_context"}))

    def upward(self, payload: Mapping[str, Any], context: EventContext | None = None) -> dict[str, Any]:
        return self.pipeline().upward(payload, context or self._legacy_context(payload))

    def downward(self, payload: Mapping[str, Any], context: EventContext | None = None) -> dict[str, Any]:
        return self.pipeline().downward(payload, context or self._legacy_context(payload))


SecretPolicy = SecretsPolicy
PermissionPolicy = PermissionsPolicy
