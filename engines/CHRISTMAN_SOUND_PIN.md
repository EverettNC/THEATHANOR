# Christman-Sound pin

**Canonical source (LAW):** https://github.com/EverettNC/Christman-Sound.git

That GitHub tree is the **correct** engine. New Sound code is written *for* that repo when Everett has bandwidth — not invented as a second fork inside Athanor. Home checkout tracks `origin/main`; monorepo `engines/` is a sync/cache only.

| Location | Role |
| --- | --- |
| GitHub `EverettNC/Christman-Sound` | **Canon** |
| `/Users/EverettN/Christman-Sound` | Working clone of canon |
| `engines/Christman-Sound` | Monorepo cache (not competing source) |
| CVE nested / LIFE2 copies | Fallbacks / storage only |

## Resolve order (scripts + CVE)

1. `CHRISTMAN_SOUND_ROOT` env  
2. `/Users/EverettN/Christman-Sound` (GitHub clone)  
3. `engines/Christman-Sound` (fallback cache)  
4. Nested under ChristmanVideoEngine (last resort)

## DSP

- Source: `christman_dsp.c` (in repo)  
- Built binary: `christman_dsp.so` (gitignored; live next to clone)

Do not drag-drop into the browser. Path/env is the mount.

## Diagnostics in Athanor (Foundry · Sound)

Wires the **existing** GitHub preflight/tracer — does not replace them.

| Tool | Script | API |
| --- | --- | --- |
| Preflight | `scripts/christman-sound-preflight.py` | `POST /api/studio/sound-diag` `{ "kind": "preflight" }` |
| Tracer | `scripts/christman-sound-tracer.py` | `POST /api/studio/sound-diag` `{ "kind": "tracer", "entry": "core" }` |

UI: Foundry → Sound → **Run preflight** / **Run tracer**.

## Preflight / tracer status (2026-08-06)

| Tool | GitHub `main` | Home `/Users/EverettN/Christman-Sound` |
| --- | --- | --- |
| **Tracer** | `christman_tracer_1.py` present, **no conflict markers** | Same (+ `christman_tracer.py` alias) |
| **Preflight** | **`c327764` on `main`** — Universal Preflight (Python + Frontend) live, **no markers** | Same file at home + monorepo cache |

New preflight flags: `--json` · `--autofix` · `--no-frontend` · `--quiet` · `--no-color`  
Published: https://github.com/EverettNC/Christman-Sound/blob/main/christman_preflight.py

