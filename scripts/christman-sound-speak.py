#!/usr/bin/env python3
"""
HARPO bridge — call real Christman-Sound SPEAK and emit JSON on stdout.

Primary root: CHRISTMAN_SOUND_ROOT or /Users/EverettN/Christman-Sound
Fallback: engines/Christman-Sound next to this monorepo.

Never pretends success without a wav path.
"""
from __future__ import annotations

import json
import os
import sys
from pathlib import Path


def resolve_root() -> Path:
    env = os.environ.get("CHRISTMAN_SOUND_ROOT", "").strip()
    if env and Path(env).is_dir():
        return Path(env).resolve()
    home = Path.home() / "Christman-Sound"
    if home.is_dir():
        return home.resolve()
    # monorepo engines copy (may lack christman_dsp.so)
    here = Path(__file__).resolve().parent.parent / "engines" / "Christman-Sound"
    if here.is_dir():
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
    text = ""
    being = "derek"
    emotion = "warm"
    # argv: text [--being x] [--emotion y]
    args = sys.argv[1:]
    i = 0
    positional: list[str] = []
    while i < len(args):
        if args[i] == "--being" and i + 1 < len(args):
            being = args[i + 1]
            i += 2
            continue
        if args[i] == "--emotion" and i + 1 < len(args):
            emotion = args[i + 1]
            i += 2
            continue
        positional.append(args[i])
        i += 1
    text = " ".join(positional).strip() or os.environ.get("SPEAK_TEXT", "").strip()
    if not text:
        print(json.dumps({"ok": False, "error": "text required"}))
        return 2

    root = resolve_root()
    sys.path.insert(0, str(root))
    os.chdir(root)

    try:
        from CHRISTMAN_EAR_CANAL.SPEAK import speak
    except Exception as e:
        print(
            json.dumps(
                {
                    "ok": False,
                    "error": f"SPEAK import failed: {e}",
                    "root": str(root),
                }
            )
        )
        return 1

    try:
        result = speak(
            text,
            emotion=emotion,
            being=being,
            play=False,
            allow_fallback=True,
        )
    except Exception as e:
        print(json.dumps({"ok": False, "error": str(e), "root": str(root)}))
        return 1

    wav = result.get("wav")
    ok = result.get("status") == "spoken" and bool(wav) and Path(str(wav)).is_file()
    out = {
        "ok": ok,
        "root": str(root),
        "status": result.get("status"),
        "engine": result.get("engine"),
        "wav": wav,
        "being": result.get("being", being),
        "emotion": emotion,
        "error": result.get("error"),
        "played": result.get("played", False),
    }
    if ok and wav:
        out["bytes"] = Path(str(wav)).stat().st_size
    print(json.dumps(out))
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
