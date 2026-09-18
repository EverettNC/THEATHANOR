# THE ATHANOR

**Compound where tech meets the crucible.**  
Local workbench for **The Connective Sheath**, Stardust Chassis, Integration, and Intelligence.

**Split:**  
- **Christman-Sound** = beings have **vocals** (GitHub clone `~/Christman-Sound`; canal is dead)  
- **CIE / CVE** = image & video engines **kept here** under `engines/` for **showing products** (start when needed: `:8619` / `:8618`)  
- **CHRISTMAN_STUDIO_PRO** = full production *deck* (cuts / project vault / bays) — separate app `:8090`  

We need image/video. We address them as **engines + Studio**, not as Foundry stuffed into The Sheath.

| Item | Value |
|------|--------|
| **Repo** | https://github.com/EverettNC/THEATHANOR.git |
| **Local path** | this folder (`THEATHANOR` checkout / workbench) |
| **Dev port** | **`8080`** |
| **URL** | **http://localhost:8080** |
| **Stack** | TanStack Start · React 19 · Vite · Tailwind v4 |

---

## Port (the thing that confused you)

| Mode | Host | Port | Open in browser |
|------|------|------|-----------------|
| **Dev (normal)** | `0.0.0.0` | **8080** | http://localhost:8080 |
| Preview (prod build) | `0.0.0.0` | **8080** | http://localhost:8080 |

**Not** 5173, 3000, or 5174. Vite is locked to **8080** in `package.json` (`npm run dev`).

If the page won’t load:

1. Confirm something is listening: `curl -sf http://127.0.0.1:8080/`  
2. Or re-run: `sh startup.sh` (idempotent — starts only if 8080 is down)

---

## Spin up

```bash
# from this folder
npm install          # only if node_modules missing
npm run dev          # → http://localhost:8080
# or
sh startup.sh        # starts dev in background if port is free
```

Leave `npm run dev` running while you work. HMR updates the UI as you edit.

---

## Offices & what actually “works”

Think of the compound as **rooms**. **:8080 alone** opens every room.  
Some rooms are fully local; others need a **key** or a **side engine**.

| Office / door | URL | Works with only :8080? | What makes it *live* |
|---------------|-----|------------------------|----------------------|
| **Compound home** | http://localhost:8080/ | Yes | — |
| **Intelligence** (research desk) | `/research` | Yes (offline briefs) | **`XAI_API_KEY`** → live Grok specialists |
| **Team** (8 specialist offices) | `/team` | Yes (roster UI) | Same key for live consults from Research |
| **Library / Notebook / Voices** | `/library` `/notebook` `/voices` | Yes | Optional xAI TTS for Speak |
| **The Sheath** | `/sheath` | Yes | Product canvas — no extra server |
| **Stardust Chassis** | `/stardust` | Yes | Architecture UI — no extra server |
| **Integration** (T1–T7) | `/integration` | Yes | In-browser sim — no extra server |

### Right now on this machine (typical)

| Service | Port | Status you want |
|---------|------|-----------------|
| **THE ATHANOR** | **8080** | Must be up (this app) |
| Full Sensory Bridge | 8765 | Optional (family tools) — not required for Sheath / Research |
| Christman AI Stack | 3000 | Separate product — not required for Athanor doors |
| **CHRISTMAN_STUDIO_PRO** | **8090** | Separate product — music / video / image production |

---

## Power the Intelligence offices (live specialists)

1. Keep Athanor on **:8080**.
2. Export an xAI key in the **same shell** that starts the app (or your launch env):

```bash
export XAI_API_KEY="xai-..."   # your key
# then restart the app so the server process sees it
cd /path/to/this/folder
# stop old dev if needed, then:
npm run dev
```

3. Open **http://localhost:8080/research**  
   - Mode **Solo / Team / Full**  
   - Ask a question → specialists respond via **Grok** when the key is present  
   - Without the key you still get **offline synthesis** (library-grounded, not live model)

Team roster only (no chat): **http://localhost:8080/team**

---

## Quick product checklist

```text
1. Athanor          → :8080     sh startup.sh / npm run dev
2. XAI_API_KEY      → env       Intelligence live offices (optional)
```

You do **not** need Studio Pro, CIE/CVE, Brockston, or the big Stack for Sheath / Research / Integration / Stardust.

### Other scripts

| Command | What it does |
|---------|----------------|
| `npm run dev` | Dev server on **:8080** |
| `npm run build` | Production build + DB migrate |
| `npm run preview` | Serve built app on **:8080** |
| `npm run typecheck` | TypeScript check |
| `npm run lint` | ESLint |

---

## What’s inside (chambers)

Open **http://localhost:8080** then use the compound doors (or go direct):

| Chamber | Path | Role |
|---------|------|------|
| Compound (home) | `/` | Three/four doors |
| Intelligence | `/research` | Multi-expert mind lab (+ team, library, notebook, voices) |
| **The Sheath** | `/sheath` | Air-gapped dielectric housing of the AI core |
| **Stardust Chassis** | `/stardust` | Decentralized pneumatic body |
| Integration | `/integration` | Mind + body test scenarios (T1–T7) |
| Sign-in | `/login` | Better Auth (Google / X / optional email) |

### Canon (short)

- **The Sheath** isolates and protects the autonomous AI core from kinetic trauma and hardware-level malware — master command + physical firewall; mind decoupled from body.
- **Stardust Chassis** is the execution layer — no central brain; air-gap only.
- **A1 product form** is dimension-locked (cervical collar geometry). See `HOLDING_POINT.md` — do not “improve” dims away.

---

## Docs map (start here if lost)

| File | Why open it |
|------|-------------|
| **`README.md`** (this file) | Port, start, routes |
| **`ATHANOR.md`** | Chamber map, family index, Sound pin, GitHub |
| **`HOLDING_POINT.md`** | A1 dim lock, materials, phases P1–P4, pause/resume |
| **`docs/CHRISTMAN_FAMILY_INDEX.md`** | Full product / kids engines / care map |
| **`docs/sheath/`** | Sheath-specific notes |
| **`AGENTS.md`** | App-builder / sandbox contract (for agents) |

---

## Auth & data (local)

- **No `.env` required** for local preview: DB falls back to PGLite; auth uses the baked preview path when platform flags are set.
- On deploy, platform injects `DATABASE_URL` + auth creds.
- Sign-in is **on by default** in this stack — you may be signed out until you use `/login`.

---

## Holding discipline

- A1 cervical dimensions stay locked (`HOLDING_POINT.md`).
- Gloves / peripherals are **not** A1 collar geometry.
- Product surface stays exclusive — no studio beings bleed into the Sheath deck.

---

## Git

```text
origin  https://github.com/EverettNC/THEATHANOR.git
branch  main
```

Local folder name may be `THESHEATH`; remote product name is **THE ATHANOR**.

---

*If you’re staring at a blank tab: you’re on the wrong port. Use **8080**.*

---

## Absorbed: Aether Robotics Lab

The old standalone **Aether Robotics Lab** (research / specialists / library) is now the **Intelligence** chamber of this compound:

- `/research` · `/team` · `/library` · `/notebook` · `/voices`

Archive: `archive/aether-robotics-lab/` · note: `docs/origin/AETHER_ABSORBED.md`
