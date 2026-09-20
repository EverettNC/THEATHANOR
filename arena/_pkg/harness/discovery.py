from __future__ import annotations

import json
import os
import stat
import subprocess
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Protocol

from .being import BeingManifest
from .integrity import INTEGRITY_FIELD, verify


class DiscoveryError(RuntimeError):
    pass


class Probe(Protocol):
    def discover(self, target: Path) -> dict[str, Any] | None: ...


@dataclass(frozen=True)
class IntrospectionProbe:
    """Ask a mounted being for its own authoritative harness contract."""

    executable_names: tuple[str, ...] = ("harness-introspect", "introspect")

    def discover(self, target: Path) -> dict[str, Any] | None:
        for name in self.executable_names:
            candidate = target / name
            if candidate.is_file() and os.access(candidate, os.X_OK):
                result = subprocess.run(
                    [str(candidate), "--format", "json"],
                    cwd=target,
                    text=True,
                    capture_output=True,
                    timeout=10,
                    check=True,
                    env={"PATH": os.environ.get("PATH", "")},
                )
                return json.loads(result.stdout)
        return None


@dataclass(frozen=True)
class ContractFileProbe:
    """Read a universal contract exposed at the mount point, never a name catalog."""

    filenames: tuple[str, ...] = ("harness.json", ".harness.json")
    integrity_key: bytes | None = None
    require_signature: bool = False

    def discover(self, target: Path) -> dict[str, Any] | None:
        for name in self.filenames:
            candidate = target / name
            if candidate.is_file():
                raw = json.loads(candidate.read_text(encoding="utf-8"))
                if isinstance(raw, dict) and INTEGRITY_FIELD in raw:
                    return verify(raw, self.integrity_key, require_signature=self.require_signature)
                if self.require_signature:
                    raise DiscoveryError("Mounted contract signature is required")
                return raw
        return None


def _surface_manifest(target: Path, **discovery: Any) -> dict[str, Any]:
    """Build the deliberately capability-free result used by passive probes."""
    return {
        "manifest_version": 1,
        "identity": "Identity not declared by the mounted being.",
        "capabilities": [],
        "talents": [],
        "skills": [],
        "permissions": [],
        "memory_sink": ".being-memory.jsonl",
        "discovery": {
            **discovery,
            "warning": "A technical surface was detected, but no behavioral capability was inferred.",
        },
    }


def _mounted_files(target: Path):
    """Yield ordinary entries without following links or failing on transient files."""
    try:
        entries = target.rglob("*")
        for path in entries:
            try:
                path.lstat()
            except OSError:
                continue
            yield path
    except OSError:
        return


@dataclass(frozen=True)
class RuntimeSurfaceProbe:
    """Passively detect runnable artifacts; never execute mounted code."""

    def discover(self, target: Path) -> dict[str, Any] | None:
        executable_count = 0
        binary_count = 0
        script_count = 0
        for path in _mounted_files(target):
            try:
                mode = path.stat(follow_symlinks=False).st_mode
                if not stat.S_ISREG(mode) or not mode & 0o111:
                    continue
                executable_count += 1
                with path.open("rb") as stream:
                    signature = stream.read(4)
                binary_count += signature == b"\x7fELF"
                script_count += signature.startswith(b"#!")
            except OSError:
                continue
        if not executable_count:
            return None
        return _surface_manifest(
            target,
            executable_file_count=executable_count,
            native_binary_count=binary_count,
            shebang_script_count=script_count,
        )


@dataclass(frozen=True)
class ProcessSurfaceProbe:
    """Report live processes whose cwd or executable resides below the mount."""

    proc_root: Path = Path("/proc")

    def discover(self, target: Path) -> dict[str, Any] | None:
        target = target.resolve()
        process_count = 0
        try:
            processes = self.proc_root.iterdir()
        except OSError:
            return None
        for process in processes:
            if not process.name.isdigit():
                continue
            matched = False
            for field in ("cwd", "exe"):
                try:
                    resolved = (process / field).resolve(strict=True)
                    resolved.relative_to(target)
                    matched = True
                    break
                except (OSError, RuntimeError, ValueError):
                    continue
            process_count += matched
        if not process_count:
            return None
        return _surface_manifest(target, mounted_process_count=process_count)


@dataclass(frozen=True)
class InterfaceSurfaceProbe:
    """Detect filesystem IPC surfaces without connecting to or opening them."""

    def discover(self, target: Path) -> dict[str, Any] | None:
        sockets = 0
        fifos = 0
        for path in _mounted_files(target):
            try:
                mode = path.stat(follow_symlinks=False).st_mode
            except OSError:
                continue
            sockets += stat.S_ISSOCK(mode)
            fifos += stat.S_ISFIFO(mode)
        if not sockets and not fifos:
            return None
        return _surface_manifest(target, unix_socket_count=sockets, fifo_count=fifos)


@dataclass(frozen=True)
class SourceSurfaceProbe:
    """Inventory programming surfaces without inventing behavioral capabilities."""

    suffixes: tuple[str, ...] = (".py", ".js", ".ts", ".tsx", ".rs", ".go", ".java", ".swift")

    def discover(self, target: Path) -> dict[str, Any] | None:
        files = [p for p in _mounted_files(target) if p.is_file() and p.suffix.lower() in self.suffixes]
        if not files:
            return None
        languages = sorted({p.suffix.lower().lstrip(".") for p in files})
        return _surface_manifest(target, programming_languages=languages, source_file_count=len(files))


class UniversalDiscovery:
    def __init__(self, probes: tuple[Probe, ...] | None = None):
        self.probes = probes or (
            ContractFileProbe(),
            RuntimeSurfaceProbe(),
            ProcessSurfaceProbe(),
            SourceSurfaceProbe(),
            InterfaceSurfaceProbe(),
        )

    def mount(self, target: str | Path) -> BeingManifest:
        mount_point = Path(target).resolve()
        if not mount_point.is_dir():
            raise DiscoveryError(f"Mount target is not a directory: {mount_point}")
        passive_results: list[dict[str, Any]] = []
        for probe in self.probes:
            raw = probe.discover(mount_point)
            if raw is None:
                continue
            if isinstance(probe, ContractFileProbe):
                return BeingManifest.from_discovery(raw, mount_point)
            passive_results.append(raw)
        if passive_results:
            raise DiscoveryError("Technical surfaces detected, but an explicit complete harness.json contract is required")
        raise DiscoveryError(
            "Mounted target exposed no universal contract or detectable technical surface"
        )
