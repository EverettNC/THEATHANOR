#!/usr/bin/env python3
"""
HARPO bridge — run Christman-Sound universal preflight, emit JSON on stdout.

Uses CHRISTMAN_SOUND_ROOT or /Users/EverettN/Christman-Sound, then monorepo engines/.
"""
from __future__ import annotations

import json
import os
import subprocess
import sys
from pathlib import Path


def resolve_root() -> Path:
    env = os.environ.get("CHRISTMAN_SOUND_ROOT", "").strip()
    if env and Path(env).is_dir():
        return Path(env).resolve()
    home = Path.home() / "Christman-Sound"
    if home.is_dir() and (home / "christman_preflight.py").is_file():
        return home.resolve()
    here = Path(__file__).resolve().parent.parent / "engines" / "Christman-Sound"
    if here.is_dir() and (here / "christman_preflight.py").is_file():
        return here.resolve()
    raise SystemExit(
        json.dumps(
            {
                "ok": False,
                "error": "Christman-Sound root not found. Set CHRISTMAN_SOUND_ROOT.",
            }
        )
    )


def main() -> int:
    # New Universal Preflight: recursive is default discovery; optional --no-frontend
    # for Sound-only engine trees (skip .tsx/.ts when scanning pure Python engines).
    no_frontend = "--frontend" not in sys.argv
    root = resolve_root()
    preflight = root / "christman_preflight.py"
    if not preflight.is_file():
        print(json.dumps({"ok": False, "error": "christman_preflight.py missing", "root": str(root)}))
        return 1

    cmd = [sys.executable, str(preflight), "--dir", str(root), "--json", "--no-color"]
    if no_frontend:
        cmd.append("--no-frontend")

    try:
        proc = subprocess.run(
            cmd,
            cwd=str(root),
            capture_output=True,
            text=True,
            timeout=180,
            env={**os.environ, "PYTHONPATH": str(root)},
        )
    except subprocess.TimeoutExpired:
        print(json.dumps({"ok": False, "error": "preflight timed out (180s)", "root": str(root)}))
        return 1
    except Exception as e:
        print(json.dumps({"ok": False, "error": str(e), "root": str(root)}))
        return 1

    raw = (proc.stdout or "").strip()
    # Preflight may print banner noise before JSON when not fully quiet — find object
    data = None
    if raw.startswith("{"):
        try:
            data = json.loads(raw)
        except json.JSONDecodeError:
            data = None
    if data is None:
        start = raw.find("{")
        end = raw.rfind("}")
        if start >= 0 and end > start:
            try:
                data = json.loads(raw[start : end + 1])
            except json.JSONDecodeError:
                data = None

    if data is None:
        print(
            json.dumps(
                {
                    "ok": False,
                    "error": "preflight did not emit JSON",
                    "root": str(root),
                    "exit_code": proc.returncode,
                    "stderr": (proc.stderr or "")[-800:],
                    "stdout_tail": raw[-800:],
                }
            )
        )
        return 1

    failed = int(data.get("failed") or 0)
    total = int(data.get("total") or 0)
    out = {
        "ok": failed == 0 and total > 0,
        "tool": "christman_preflight",
        "root": str(root),
        "exit_code": proc.returncode,
        "github": "https://github.com/EverettNC/Christman-Sound.git",
        "dsp": {
            "c": (root / "christman_dsp.c").is_file(),
            "so": (root / "christman_dsp.so").is_file(),
        },
        **data,
    }
    print(json.dumps(out))
    return 0 if out["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
