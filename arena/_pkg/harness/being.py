from __future__ import annotations

import json
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any


@dataclass(frozen=True)
class MemoryInterfaces:
    """Declared memory channels; declarations do not transfer memory ownership."""

    input: tuple[str, ...] = ()
    output: tuple[str, ...] = ()


@dataclass(frozen=True)
class BeingManifest:
    manifest_version: int
    being_id: str
    name: str
    identity: str
    capabilities: tuple[str, ...]
    talents: tuple[str, ...]
    skills: tuple[str, ...]
    permissions: tuple[str, ...]
    memory_sink: Path
    senses: tuple[str, ...] = ()
    tools: tuple[str, ...] = ()
    prohibitions: tuple[str, ...] = ()
    memory_interfaces: MemoryInterfaces = field(default_factory=MemoryInterfaces)
    health: str = "unknown"
    readiness: str = "unknown"
    supported_event_types: tuple[str, ...] = ()

    @classmethod
    def load(cls, path: str | Path) -> "BeingManifest":
        source = Path(path).resolve()
        raw: dict[str, Any] = json.loads(source.read_text(encoding="utf-8"))
        return cls.from_discovery(raw, source.parent)

    @classmethod
    def from_discovery(cls, raw: dict[str, Any], mount_point: Path) -> "BeingManifest":
        if not isinstance(raw, dict):
            raise ValueError("Being manifest must be a JSON object")
        required = {"manifest_version", "being_id", "identity", "capabilities", "talents",
                    "skills", "permissions", "memory_sink", "senses", "tools", "prohibitions",
                    "memory_interfaces", "health", "readiness", "supported_event_types"}
        missing = sorted(required - raw.keys())
        if missing:
            raise ValueError(f"Being manifest is missing: {', '.join(missing)}")
        if type(raw["manifest_version"]) is not int or raw["manifest_version"] != 1:
            raise ValueError("Unsupported being manifest version")

        def string_list(name: str, default: list[str] | None = None) -> tuple[str, ...]:
            value = raw.get(name, default)
            if not isinstance(value, list) or not all(isinstance(item, str) and item.strip() for item in value):
                raise ValueError(f"{name} must be a list of non-empty strings")
            if len(value) != len(set(value)):
                raise ValueError(f"{name} must not contain duplicates")
            return tuple(value)

        identity = raw["identity"]
        if not isinstance(identity, str) or not identity.strip():
            raise ValueError("identity must be a non-empty string")
        declared_id = raw.get("being_id")
        if not isinstance(declared_id, str) or not declared_id.strip():
            raise ValueError("being_id must be a non-empty string")
        declared_name = raw.get("name")
        if declared_name is not None and (not isinstance(declared_name, str) or not declared_name.strip()):
            raise ValueError("name must be a non-empty string when declared")

        list_fields = {
            name: string_list(name, [])
            for name in (
                "capabilities", "talents", "skills", "permissions", "senses", "tools",
                "prohibitions", "supported_event_types",
            )
        }
        interfaces = raw.get("memory_interfaces", {"input": [], "output": []})
        if not isinstance(interfaces, dict) or set(interfaces) != {"input", "output"}:
            raise ValueError("memory_interfaces must contain exactly input and output")
        for direction in ("input", "output"):
            value = interfaces[direction]
            if not isinstance(value, list) or not all(isinstance(item, str) and item.strip() for item in value):
                raise ValueError(f"memory_interfaces.{direction} must be a list of non-empty strings")
            if len(value) != len(set(value)):
                raise ValueError(f"memory_interfaces.{direction} must not contain duplicates")
        health = raw.get("health", "unknown")
        readiness = raw.get("readiness", "unknown")
        if not isinstance(health, str) or not health.strip():
            raise ValueError("health must be a non-empty string")
        if not isinstance(readiness, str) or not readiness.strip():
            raise ValueError("readiness must be a non-empty string")
        memory_sink = raw["memory_sink"]
        if not isinstance(memory_sink, str) or not memory_sink.strip():
            raise ValueError("memory_sink must be a non-empty relative path")
        if Path(memory_sink).is_absolute():
            raise ValueError("memory_sink must be a non-empty relative path")
        being_id = declared_id
        name = declared_name or "Mounted Being"
        sink = (mount_point / memory_sink).resolve()
        try:
            sink.relative_to(mount_point.resolve())
        except ValueError as exc:
            raise ValueError("memory_sink must remain inside the mounted being") from exc
        return cls(
            manifest_version=1,
            being_id=being_id,
            name=name,
            identity=identity,
            capabilities=list_fields["capabilities"],
            talents=list_fields["talents"],
            skills=list_fields["skills"],
            permissions=list_fields["permissions"],
            memory_sink=sink,
            senses=list_fields["senses"],
            tools=list_fields["tools"],
            prohibitions=list_fields["prohibitions"],
            memory_interfaces=MemoryInterfaces(tuple(interfaces["input"]), tuple(interfaces["output"])),
            health=health,
            readiness=readiness,
            supported_event_types=list_fields["supported_event_types"],
        )

    def capability_handshake(self) -> dict[str, Any]:
        return {
            "manifest_version": self.manifest_version,
            "being_id": self.being_id,
            "name": self.name,
            "identity": self.identity,
            "capabilities": list(self.capabilities),
            "talents": list(self.talents),
            "skills": list(self.skills),
            "permissions": list(self.permissions),
            "senses": list(self.senses),
            "tools": list(self.tools),
            "prohibitions": list(self.prohibitions),
            "memory_interfaces": {
                "input": list(self.memory_interfaces.input),
                "output": list(self.memory_interfaces.output),
            },
            "health": self.health,
            "readiness": self.readiness,
            "supported_event_types": list(self.supported_event_types),
        }
