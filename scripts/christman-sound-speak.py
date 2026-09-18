#!/usr/bin/env python3
"""
HARPO bridge — GitHub Christman-Sound mill. Emit JSON on stdout.

Root: CHRISTMAN_SOUND_ROOT or ~/Christman-Sound.
christman_ear_canal is dead. No engines/ cache. No Apple say. No gTTS.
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
    raise SystemExit(
        json.dumps(
            {
                "ok": False,
                "error": "Christman-Sound root not found. Set CHRISTMAN_SOUND_ROOT.",
            }
        )
    )


def resolve_plate(root: Path, being: str) -> Path | None:
    name = being.strip().lower() or "daniel"
    aliases = {
        "derek": "daniel",
        "brockston": "daniel",
        "default": "daniel",
    }
    stem = aliases.get(name, name)
    centers = [
        root / "models" / "reference_audio",
        root / "models" / "voices",
        Path.home() / "Voice_Creation_Center",
        Path(__file__).resolve().parent.parent / "engines" / "Voice_Creation_Center",
        Path.home() / "AlphaVox" / "data" / "voice_samples" / stem,
        Path.home() / "Cletus",
    ]
    filenames = [
        f"{stem}.wav",
        f"{stem}_voice.wav",
        "daniel.wav",
    ]
    for folder in centers:
        if not folder.is_dir():
            continue
        for fn in filenames:
            candidate = folder / fn
            if candidate.is_file() and candidate.stat().st_size > 1000:
                return candidate
    return None


def fail(root: Path, being: str, emotion: str, error: str, engine: str = "none") -> int:
    print(
        json.dumps(
            {
                "ok": False,
                "root": str(root),
                "status": "failed",
                "engine": engine,
                "wav": None,
                "being": being,
                "emotion": emotion,
                "error": error,
                "played": False,
            }
        )
    )
    return 1


def main() -> int:
    being = "daniel"
    emotion = "warm"
    voice = ""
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
        if args[i] in ("--no-fallback", "--no_fallback", "--allow-fallback"):
            i += 1
            continue
        positional.append(args[i])
        i += 1
    text = " ".join(positional).strip() or os.environ.get("SPEAK_TEXT", "").strip()
    if not text:
        print(json.dumps({"ok": False, "error": "text required"}))
        return 2

    root = resolve_root()
    sys.path.insert(0, str(root))
    sdk = root / "christman_voice_sdk"
    if sdk.is_dir():
        sys.path.insert(0, str(sdk))
    os.chdir(root)

    if (root / "CHRISTMAN_EAR_CANAL").exists():
        return fail(root, being, emotion, "christman_ear_canal is dead. Do not restore it.")

    plate = resolve_plate(root, being)
    if plate is None:
        return fail(root, being, emotion, "No house plate on disk. Voice Creation Center owns the packs.")

    try:
        from christman_voice_sdk.synthesis.voice_synthesis import SpeechSynthesisEngine
    except Exception as e:
        return fail(root, being, emotion, f"Sound mill import failed: {e}")

    mill = SpeechSynthesisEngine(reference_audio=str(plate))
    wav = mill.generate_speech_audio(
        text,
        emotion_params={"emotion": emotion},
        play_audio=False,
    )
    engine = getattr(mill, "last_engine", "none") or "none"
    if engine in {"macos_say_fallback", "macos_say", "christman_dsp"}:
        return fail(
            root,
            being,
            emotion,
            "House mill did not speak. Native/DSP fallback is blocked.",
            engine=engine,
        )
    if not wav or not Path(str(wav)).is_file() or Path(str(wav)).stat().st_size < 1000:
        return fail(
            root,
            being,
            emotion,
            getattr(mill, "last_error", None) or "Sound mill wrote no wav.",
            engine=engine,
        )

    out = {
        "ok": True,
        "root": str(root),
        "status": "spoken",
        "engine": engine,
        "wav": str(wav),
        "being": being,
        "emotion": emotion,
        "voice": voice or None,
        "plate": str(plate),
        "error": None,
        "played": False,
        "bytes": Path(str(wav)).stat().st_size,
    }
    print(json.dumps(out))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
