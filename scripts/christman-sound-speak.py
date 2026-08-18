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
import shutil
import subprocess
import tempfile
import time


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


def _gtts_wav(text: str) -> str | None:
    try:
        from gtts import gTTS
    except Exception:
        return None
    try:
        mp3 = Path(tempfile.gettempdir()) / f"christman_gtts_{int(time.time() * 1000)}.mp3"
        gTTS(text=text, lang="en").save(str(mp3))
        if mp3.is_file() and mp3.stat().st_size > 200:
            return str(mp3)
    except Exception:
        return None
    return None


def _say_named(text: str, voice: str) -> str | None:
    if not shutil.which("say"):
        return None
    aiff = Path(tempfile.gettempdir()) / f"christman_say_{int(time.time() * 1000)}.aiff"
    wav = aiff.with_suffix(".wav")
    try:
        cmd = ["say", "-o", str(aiff), text]
        if voice:
            cmd[1:1] = ["-v", voice]
        subprocess.run(cmd, check=True, timeout=30)
        if shutil.which("afconvert"):
            subprocess.run(
                ["afconvert", "-f", "WAVE", "-d", "LEI16", str(aiff), str(wav)],
                check=True,
                timeout=10,
            )
            if wav.is_file():
                return str(wav)
        if aiff.is_file():
            return str(aiff)
    except Exception:
        return None
    finally:
        if aiff.is_file() and wav.is_file():
            aiff.unlink(missing_ok=True)
    return None


def main() -> int:
    text = ""
    being = "derek"
    emotion = "warm"
    voice = ""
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
        if args[i] == "--voice" and i + 1 < len(args):
            voice = args[i + 1]
            i += 2
            continue
        if args[i] == "--voice" and i + 1 < len(args):
            voice = args[i + 1]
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

    result = None
    try:
        from CHRISTMAN_EAR_CANAL.SPEAK import speak

        result = speak(
            text,
            emotion=emotion,
            being=being,
            play=False,
            allow_fallback=True,
        )
    except Exception as e:
        result = {"status": "failed", "engine": "none", "error": f"SPEAK import failed: {e}", "wav": None}

    # If SPEAK only had say fallback or failed, try gTTS (no torch) then say with named voice
    wav = result.get("wav") if result else None
    engine_used = (result or {}).get("engine")
    if not wav or engine_used == "macos_say_fallback":
        gtts_wav = _gtts_wav(text)
        if gtts_wav:
            result = {
                "status": "spoken",
                "engine": "gtts",
                "wav": gtts_wav,
                "played": False,
                "being": being,
                "error": None,
            }
        elif voice and voice != "default":
            say_wav = _say_named(text, voice)
            if say_wav:
                result = {
                    "status": "spoken",
                    "engine": "macos_say",
                    "wav": say_wav,
                    "played": False,
                    "being": being,
                    "voice": voice,
                    "error": None,
                }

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
