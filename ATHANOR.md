# THE ATHANOR — The Tower Furnace

Compound where tech meets the crucible.

## Chambers (accurate map)

| Chamber | Path | Role |
| --- | --- | --- |
| Compound | `/` | Home · Intelligence on top, Robotics below |
| **Intelligence Fleet** | `/fleet` `/train` | Top rack · 99 recorded + reserved · shared inference |
| **Papers** | `/papers` | DuPage · AlphaWolf LTP · OpenSmell · HNDL |
| **Robotics Division** | `/robotics` | Below the fleet · Sheath · Stardust · lab · trail |
| The Sheath | `/sheath` | House of the brain · A1 product deck |
| **Biological Testing** | `/bio` | Castor · Pollux · Chiron · OpenSmell sim · HIPAA-aligned · not the collar |
| Stardust | `/stardust` | Energy web · micro-pneumatics path |
| Integration | `/integration` | Mind + body under test |
| **Test Facility** | `/facility` | 3D campus for the whole fleet · one cell per recorded being · INTERNAL, STAYS HOME |
| **Intelligence Division** | `/research` | Mind systems + research console |
| Specialists | `/team` | Research consult only (not Robotics staff) |
| Library / Notebook / Voices | `/library` `/notebook` `/voices` | Intelligence wing |
| Foundry | `/foundry` | Production door · **Studio Pro :8090** |

**Split (do not blur):**

| Product | What it is | Where it lives |
| --- | --- | --- |
| **Christman AI Stack** | **Kids / care · Sanctuary · Forge · day-to-day home** | **http://localhost:3000/** · `~/Downloads/christman-ai-stack3` |
| **Christman-Sound** | Beings have **vocals** — mill, ToneScore, identity | GitHub clone `~/Christman-Sound` |
| **CHRISTMAN_STUDIO_PRO** | **Production studio** — image/video/cuts (incl. kids media) | Separate app **:8090** (not Athanor Foundry) |

**Never forget the kids on :3000.** Sound is not “studio bleed.” Studio production UI is. Beings speaking is Sound’s job.

## Canon

**Fleet Division** (112 berths · test + DuPage train) — full canon:
[`docs/architecture/FLEET_DIVISION.md`](docs/architecture/FLEET_DIVISION.md)

**Robotics Division** (physical infrastructure & integration) — full canon:
[`docs/architecture/ROBOTICS_DIVISION.md`](docs/architecture/ROBOTICS_DIVISION.md)

**The Connective Sheath** — house of the brain; hardware firewall; command decoupled from the body. Material stack *is* the air-gap (silicone · PMMA · PVDF · Litz).

**Stardust Matrix** — physical energy web of the chassis; readiness; energy apportionment; wear dispersed.

**Micro-pneumatics** — muscle at the joints (proximity principle). Sensory edge — Silicon Cochlea · Christman_Sound · OpenSmell.

**Integration** — cognitive-physical bridge under test (T1–T7).

## Destination repo

https://github.com/EverettNC/THEATHANOR.git  
**Pinned:** `main` · first commit `b5b2622` (Initial commit: THE ATHANOR compound)  
Local workbench is this git repo; `origin` tracks THEATHANOR.

## Absorbed products

| Former standalone | Now |
| --- | --- |
| **Aether Robotics Lab** | **Intelligence** chamber (`/research` · team · library · notebook · voices) — see `docs/origin/AETHER_ABSORBED.md` |

## Family index

**Full map of products, kids engines, care, teaching, ports, and GitHub:**  
[`docs/CHRISTMAN_FAMILY_INDEX.md`](docs/CHRISTMAN_FAMILY_INDEX.md)

Clinical G2: https://github.com/The-ChristmanAI-Project/AlphaWolfG2models.git  
Glove layer (peripheral · not A1 collar): https://github.com/The-ChristmanAI-Project/The-Glove-Layer-Universal-Neural-Interface-Sheet.git  
CPU-only assistive POC: `docs/assistive/CPU_ONLY_ASSISTIVE_POC.md`

## Engines · Christman-Sound (being vocals)

| Item | Value |
| --- | --- |
| **Role** | Beings have vocals — not production music plates |
| **GitHub (canon)** | https://github.com/EverettNC/Christman-Sound.git |
| **Working clone** | `/Users/EverettN/Christman-Sound` |
| **Ear** | Corti — https://github.com/EverettNC/CORTI.git |
| **Hardener** | CMI — https://github.com/EverettNC/CMI_hardened.git |
| **Also here** | `engines/Voice_Creation_Center` (voice registry / express path) |
| **Pin note** | `engines/CHRISTMAN_SOUND_PIN.md` |
| **Dead** | `christman_ear_canal` — do not restore |

**Image & video for product:** monorepo still holds `engines/ChristmanImageEngine` + `engines/ChristmanVideoEngine` so we can **show** Sheath/Stardust product (plates, demos, kids lessons).  
**Studio Pro** owns the full cut / project / beings production deck. Do **not** re-import that Foundry *UI* into the Sheath exclusive surface — engines are fine; studio vault bleed is not.

## Holding discipline

A1 cervical dim lock stays (see `HOLDING_POINT.md`). Gloves are chassis/sensory — not A1 collar geometry.

## Boss work map

When everything feels behind, open **[`docs/WORK_MAP.md`](docs/WORK_MAP.md)** — one-page family split, ports, and what already got cleaned.
