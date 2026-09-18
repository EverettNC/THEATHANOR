# Christman-Sound pin

**Canonical source (LAW):** https://github.com/EverettNC/Christman-Sound.git

`christman_ear_canal` is dead. Do not restore it. Do not import it.

Corti is the cochlea: https://github.com/EverettNC/CORTI.git  
CMI hardener: https://github.com/EverettNC/CMI_hardened.git  
Read CMI `ORGANS.md` before touching hearing.

| Location | Role |
| --- | --- |
| GitHub `EverettNC/Christman-Sound` | **Canon** |
| `/Users/EverettN/Christman-Sound` | Working clone of canon |
| Athanor `engines/Christman-Sound` | **Gone.** Do not recache. |

## Resolve order

1. `CHRISTMAN_SOUND_ROOT` env
2. `/Users/EverettN/Christman-Sound` (GitHub clone)

No monorepo fallback. No VideoEngine nested copy.

Mouth: `christman_voice_sdk.synthesis.voice_synthesis`.
