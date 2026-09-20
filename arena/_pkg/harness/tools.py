"""Fail-closed, event-scoped execution of explicitly registered tools."""

from __future__ import annotations

from dataclasses import dataclass, field
import json
from types import MappingProxyType
from typing import Any, Callable, Mapping

from .pipeline import BaffleViolation, Direction, EventContext, SecretsPolicy


class ToolViolation(ValueError):
    """A tool request failed a baffle before execution."""


ToolHandler = Callable[..., Any]
Checkpoint = Callable[[], None]


@dataclass(frozen=True)
class ToolSchema:
    """A tool's declared authority and JSON-like argument contract."""

    name: str
    description: str
    permission: str
    parameters: Mapping[str, Mapping[str, Any]] = field(default_factory=dict)
    required: frozenset[str] = frozenset()
    shell: bool = False

    def __post_init__(self) -> None:
        if not self.name or not self.permission:
            raise ValueError("tool name and permission are required")
        unknown = self.required - self.parameters.keys()
        if unknown:
            raise ValueError(f"required arguments lack schemas: {', '.join(sorted(unknown))}")

    def as_dict(self) -> dict[str, Any]:
        return {
            "name": self.name,
            "description": self.description,
            "permission": self.permission,
            "parameters": {name: dict(schema) for name, schema in self.parameters.items()},
            "required": sorted(self.required),
        }


@dataclass(frozen=True)
class ToolCall:
    tool: str
    arguments: Mapping[str, Any]
    event_id: str
    being_id: str


@dataclass(frozen=True)
class ToolResult:
    tool: str
    event_id: str
    being_id: str
    ok: bool
    value: Any = None
    error: str | None = None

    def as_dict(self) -> dict[str, Any]:
        result = {
            "tool": self.tool, "event_id": self.event_id, "being_id": self.being_id,
            "ok": self.ok, "value": self.value,
        }
        if self.error is not None:
            result["error"] = self.error
        return result


@dataclass(frozen=True)
class _RegisteredTool:
    schema: ToolSchema
    handler: ToolHandler


class ToolRegistry:
    """Process-local allowlist. Registration never discovers executables."""

    def __init__(self, *, allow_shell: bool = False):
        self._tools: dict[str, _RegisteredTool] = {}
        self.allow_shell = allow_shell

    def register(self, schema: ToolSchema, handler: ToolHandler) -> None:
        if schema.shell and not self.allow_shell:
            raise ToolViolation("shell tools are disabled")
        if schema.name in self._tools:
            raise ToolViolation(f"tool already registered: {schema.name}")
        if not callable(handler):
            raise TypeError("tool handler must be callable")
        self._tools[schema.name] = _RegisteredTool(schema, handler)

    def get(self, name: str) -> _RegisteredTool:
        try:
            return self._tools[name]
        except KeyError:
            raise ToolViolation(f"tool is not registered: {name}") from None

    def schemas(self) -> tuple[ToolSchema, ...]:
        return tuple(entry.schema for entry in self._tools.values())

    @property
    def tools(self) -> Mapping[str, ToolSchema]:
        return MappingProxyType({name: entry.schema for name, entry in self._tools.items()})


_JSON_TYPES: dict[str, type | tuple[type, ...]] = {
    "string": str, "integer": int, "number": (int, float), "boolean": bool,
    "array": list, "object": dict, "null": type(None),
}


def _validate_arguments(schema: ToolSchema, arguments: Mapping[str, Any]) -> dict[str, Any]:
    if not isinstance(arguments, Mapping) or not all(isinstance(key, str) for key in arguments):
        raise ToolViolation("tool arguments must be a mapping with string keys")
    unexpected = sorted(set(arguments) - schema.parameters.keys())
    missing = sorted(schema.required - arguments.keys())
    if unexpected:
        raise ToolViolation(f"undeclared tool arguments: {', '.join(unexpected)}")
    if missing:
        raise ToolViolation(f"missing required tool arguments: {', '.join(missing)}")
    for name, value in arguments.items():
        rule = schema.parameters[name]
        kind = rule.get("type")
        expected = _JSON_TYPES.get(kind)
        if expected is None:
            raise ToolViolation(f"unsupported argument type for {name}: {kind}")
        # bool is an int in Python, but not in JSON Schema.
        if not isinstance(value, expected) or kind in {"integer", "number"} and isinstance(value, bool):
            raise ToolViolation(f"invalid type for tool argument {name}: expected {kind}")
        if "enum" in rule and value not in rule["enum"]:
            raise ToolViolation(f"invalid value for tool argument {name}")
    return dict(arguments)


class ToolExecutor:
    """Apply baffles, checkpoint cancellation, execute, and envelope the result."""

    def __init__(self, registry: ToolRegistry, *, max_result_bytes: int = 1_048_576):
        self.registry = registry
        self.max_result_bytes = max_result_bytes

    def execute(
        self, call: ToolCall, context: EventContext, *, checkpoint: Checkpoint | None = None
    ) -> ToolResult:
        if not context.authority_valid:
            raise ToolViolation("tool execution requires live lifecycle-issued authority")
        if call.event_id != context.event_id:
            raise ToolViolation("tool call belongs to a different event")
        if call.being_id != context.being_id:
            raise ToolViolation("tool call belongs to a different being")
        registered = self.registry.get(call.tool)
        if call.tool not in context.declared_tools:
            raise ToolViolation(f"tool was not declared by the being: {call.tool}")
        if call.tool in context.prohibitions or registered.schema.permission in context.prohibitions:
            raise ToolViolation(f"tool is prohibited by the being: {call.tool}")
        if registered.schema.permission not in context.permissions:
            raise ToolViolation(f"tool permission denied: {registered.schema.permission}")
        arguments = _validate_arguments(registered.schema, call.arguments)
        if checkpoint is not None:
            checkpoint()
        try:
            value = registered.handler(**arguments)
        except Exception as exc:
            result = ToolResult(call.tool, call.event_id, call.being_id, False,
                                error=f"tool handler failed: {type(exc).__name__}")
        else:
            try:
                encoded = json.dumps(value, ensure_ascii=False, allow_nan=False).encode("utf-8")
            except (TypeError, ValueError) as exc:
                raise ToolViolation("tool result must be finite JSON data") from exc
            if len(encoded) > self.max_result_bytes:
                raise ToolViolation("tool result exceeds the event size limit")
            try:
                SecretsPolicy().apply(Direction.DOWNWARD, {"tool_results": [value]}, context)
            except BaffleViolation as exc:
                raise ToolViolation("tool result failed disclosure baffles") from exc
            result = ToolResult(call.tool, call.event_id, call.being_id, True, value=value)
        if checkpoint is not None:
            checkpoint()
        return result


SafeToolExecutor = ToolExecutor
ToolResultEnvelope = ToolResult
