#!/usr/bin/env python3
"""
HARPO bridge — run Christman dependency tracer on a Sound entry point, emit JSON.

Default entry: core (Christman-Sound core.py). Also useful: SPEAK, TONE, christman_preflight.
"""
from __future__ import annotations

import importlib.util
import json
import os
import sys
from pathlib import Path
from typing import Any


def resolve_root() -> Path:
    env = os.environ.get("CHRISTMAN_SOUND_ROOT", "").strip()
    if env and Path(env).is_dir():
        return Path(env).resolve()
    home = Path.home() / "Christman-Sound"
    if home.is_dir() and (home / "christman_tracer_1.py").is_file():
        return home.resolve()
    here = Path(__file__).resolve().parent.parent / "engines" / "Christman-Sound"
    if here.is_dir() and (here / "christman_tracer_1.py").is_file():
        return here.resolve()
    raise SystemExit(
        json.dumps(
            {
                "ok": False,
                "error": "Christman-Sound root not found. Set CHRISTMAN_SOUND_ROOT.",
            }
        )
    )


def load_tracer_module(root: Path):
    path = root / "christman_tracer_1.py"
    if not path.is_file():
        raise FileNotFoundError(f"christman_tracer_1.py missing under {root}")
    spec = importlib.util.spec_from_file_location("christman_tracer_1", path)
    if spec is None or spec.loader is None:
        raise ImportError("cannot load christman_tracer_1")
    mod = importlib.util.module_from_spec(spec)
    # Disable ANSI when loading side-effect free; main not called
    sys.modules["christman_tracer_1"] = mod
    spec.loader.exec_module(mod)
    return mod


def junction_to_dict(j: Any, *, max_children: int = 40) -> dict:
    children = getattr(j, "children", None) or []
    status = getattr(j, "status", None)
    status_val = status.value if hasattr(status, "value") else str(status)
    return {
        "name": getattr(j, "name", ""),
        "status": status_val,
        "depth": getattr(j, "depth", 0),
        "load_time_ms": getattr(j, "load_time_ms", 0),
        "error": getattr(j, "error", "") or "",
        "fix": getattr(j, "fix", "") or "",
        "filepath": getattr(j, "filepath", "") or "",
        "children": [junction_to_dict(c, max_children=max_children) for c in children[:max_children]],
        "children_truncated": max(0, len(children) - max_children),
    }


def main() -> int:
    entry = "core"
    depth = 8
    args = sys.argv[1:]
    i = 0
    while i < len(args):
        if args[i] == "--entry" and i + 1 < len(args):
            entry = args[i + 1]
            i += 2
            continue
        if args[i] == "--depth" and i + 1 < len(args):
            depth = int(args[i + 1])
            i += 2
            continue
        if not args[i].startswith("-"):
            entry = args[i]
        i += 1

    root = resolve_root()
    os.chdir(root)
    if str(root) not in sys.path:
        sys.path.insert(0, str(root))

    try:
        mod = load_tracer_module(root)
        # Quiet colors for any residual prints
        if hasattr(mod, "C"):
            mod.C.disable()
        tracer = mod.DependencyTracer(project_dir=str(root), verbose=False)
        tree = tracer.trace(entry, max_depth=depth)
    except Exception as e:
        print(
            json.dumps(
                {
                    "ok": False,
                    "error": str(e),
                    "root": str(root),
                    "entry": entry,
                    "tool": "christman_tracer_1",
                }
            )
        )
        return 1

    clean = int(getattr(tracer, "clean_count", 0) or 0)
    broken = int(getattr(tracer, "broken_count", 0) or 0)
    broken_nodes = []
    for b in getattr(tracer, "broken_nodes", None) or []:
        # DependencyTracer stores Junction objects
        name = getattr(b, "name", None)
        if name is not None:
            broken_nodes.append(
                {
                    "name": str(name),
                    "error": str(getattr(b, "error", "") or ""),
                    "fix": str(getattr(b, "fix", "") or ""),
                    "filepath": str(getattr(b, "filepath", "") or ""),
                    "status": getattr(getattr(b, "status", None), "value", str(getattr(b, "status", ""))),
                }
            )
        elif isinstance(b, (list, tuple)) and len(b) >= 1:
            broken_nodes.append(
                {
                    "name": str(b[0]),
                    "error": str(b[1]) if len(b) > 1 else "",
                    "fix": str(b[2]) if len(b) > 2 else "",
                }
            )
        else:
            broken_nodes.append({"name": str(b), "error": "", "fix": ""})

    total = clean + broken
    out = {
        "ok": broken == 0 and clean > 0,
        "tool": "christman_tracer_1",
        "root": str(root),
        "entry": entry,
        "depth": depth,
        "github": "https://github.com/EverettNC/Christman-Sound.git",
        "clean_count": clean,
        "broken_count": broken,
        "modules_visited": len(getattr(tracer, "visited", {}) or getattr(tracer, "visited", set()) or []),
        "total_ms": getattr(tracer, "total_ms", 0),
        "pass_rate_pct": round(clean / max(1, total) * 100),
        "broken_nodes": broken_nodes[:40],
        "tree": junction_to_dict(tree) if tree is not None else None,
        "dsp": {
            "c": (root / "christman_dsp.c").is_file(),
            "so": (root / "christman_dsp.so").is_file(),
        },
    }
    print(json.dumps(out))
    return 0 if out["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
