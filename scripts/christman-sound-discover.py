#!/usr/bin/env python3
"""
Scan Christman-Sound for live engines and new voice options.
Never invents a working engine. Emits JSON on stdout.
"""
from __future__ import annotations

import json
import os
import shutil
import subprocess
import sys
import time
from pathlib import Path


def resolve_root() -> Path | None:
    env = os.environ.get("CHRISTMAN_SOUND_ROOT", "").strip()
    if env and Path(env).is_dir():
        return Path(env).resolve()
    home = Path.home() / "Christman-Sound"
    if home.is_dir():
        return home.resolve()
    here = Path(__file__).resolve().parent.parent / "engines" / "Christman-Sound"
    if here.is_dir():
        return here.resolve()
    return None


def probe_import(mod: str) -> tuple[bool, str]:
    try:
        __import__(mod)
        return True, "ready"
    except Exception as e:
        return False, f"{type(e).__name__}: {e}".split("\n")[0][:160]


def macos_voices() -> list[dict]:
    if not shutil.which("say"):
        return []
    try:
        raw = subprocess.check_output(["say", "-v", "?"], text=True, timeout=8)
    except Exception:
        return []
    out = []
    for line in raw.splitlines():
        # Albert              en_US    # Hello! ...
        if "#" not in line:
            continue
        left, sample = line.split("#", 1)
        parts = left.split()
        if len(parts) < 2:
            continue
        name = parts[0]
        lang = parts[1]
        out.append(
            {
                "id": f"say:{name}",
                "name": name,
                "lang": lang,
                "source": "macos-say",
                "sample": sample.strip()[:80],
                "ready": True,
            }
        )
    return out


def wav_options(root: Path | None) -> list[dict]:
    dirs: list[Path] = [
        Path.home() / ".christman_ai" / "voice_profiles",
        Path.home() / "AlphaVox" / "data" / "voice_samples",
        Path(__file__).resolve().parent.parent / "engines" / "Voice_Creation_Center",
    ]
    if root:
        dirs.extend(
            [
                root / "models" / "voices",
                root / "models" / "reference_audio",
                root / "voices",
            ]
        )
    seen: set[str] = set()
    out: list[dict] = []
    for d in dirs:
        if not d.is_dir():
            continue
        for p in sorted(d.rglob("*.wav")):
            try:
                if p.stat().st_size < 1024:
                    continue
            except OSError:
                continue
            being = p.stem.lower().replace("_voice", "").replace("_reference", "")
            for junk in ("_15s", "_uvclass", "_1", "_2", "_3"):
                being = being.replace(junk, "")
            if "phrase" in being or being.startswith("ref_sample"):
                continue
            if "phrase" in being or being.startswith("ref_sample"):
                continue
            key = f"{being}:{p}"
            if key in seen:
                continue
            seen.add(key)
            out.append(
                {
                    "id": f"being:{being}",
                    "name": being,
                    "path": str(p),
                    "bytes": p.stat().st_size,
                    "source": "christman-wav",
                    "ready": True,
                }
            )
    return out


def express_beings() -> list[str]:
    idx = (
        Path(__file__).resolve().parent.parent
        / "engines"
        / "Voice_Creation_Center"
        / "express"
        / "express_index.json"
    )
    if not idx.is_file():
        return []
    try:
        data = json.loads(idx.read_text())
    except Exception:
        return []
    names = []
    for ph in data.get("phrases") or []:
        n = str(ph.get("being_name") or "").strip().lower()
        if n and n not in names:
            names.append(n)
    return names


def main() -> int:
    started = time.time()
    root = resolve_root()
    if root:
        sys.path.insert(0, str(root))

    engines = []

    def add_engine(id_: str, label: str, ready: bool, detail: str):
        engines.append({"id": id_, "label": label, "ready": ready, "detail": detail})

    add_engine("macos-say", "macOS say", bool(shutil.which("say")), "system vocal plate")
    gtts_ok, gtts_err = probe_import("gtts")
    add_engine("gtts", "gTTS", gtts_ok, "ready" if gtts_ok else gtts_err)
    sd_ok, sd_err = probe_import("sounddevice")
    add_engine("sounddevice", "Capture (sounddevice)", sd_ok, "ready" if sd_ok else sd_err)
    torch_ok, torch_err = probe_import("torch")
    add_engine("xtts", "Coqui XTTS", torch_ok, "ready" if torch_ok else torch_err)
    add_engine("gpt-sovits", "GPT-SoVITS", torch_ok, "needs torch" if not torch_ok else "probe torch only")
    add_engine("shorty", "Shorty voice engine", torch_ok, "needs torch" if not torch_ok else "probe torch only")

    sdk_ok = False
    sdk_err = "root missing"
    if root:
        try:
            from CHRISTMAN_EAR_CANAL.SPEAK import speak  # noqa: F401

            sdk_ok = True
            sdk_err = "SPEAK importable"
        except Exception as e:
            sdk_err = f"{type(e).__name__}: {e}".split("\n")[0][:160]
    add_engine("christman-speak", "Christman-Sound SPEAK", sdk_ok, sdk_err)

    xai = bool(os.environ.get("XAI_API_KEY", "").strip())
    add_engine("xai", "xAI neural TTS", xai, "key present" if xai else "no XAI_API_KEY")

    voices = macos_voices()
    wavs = wav_options(root)
    express = express_beings()

    # Dedup being ids from wavs + express
    beings = []
    seen_b = set()
    for w in wavs:
        if w["name"] not in seen_b:
            seen_b.add(w["name"])
            beings.append(w["name"])
    for n in express:
        if n not in seen_b:
            seen_b.add(n)
            beings.append(n)

    payload = {
        "ok": True,
        "root": str(root) if root else None,
        "scannedAt": int(time.time() * 1000),
        "durationMs": int((time.time() - started) * 1000),
        "engines": engines,
        "voices": voices,
        "wavs": wavs,
        "beings": beings,
        "counts": {
            "enginesReady": sum(1 for e in engines if e["ready"]),
            "engines": len(engines),
            "macosVoices": len(voices),
            "wavs": len(wavs),
            "beings": len(beings),
        },
        "speakWorks": sdk_ok or bool(shutil.which("say")),
    }
    print(json.dumps(payload))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
