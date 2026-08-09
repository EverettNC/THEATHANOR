# Aether Robotics Lab → absorbed into THE ATHANOR

**Date:** 2026-08-08  
**Status:** Absorbed. Do not run a separate Aether app.

## What Aether was

Standalone **multi-expert research console** for AI · robotics · plastics:

- Research (team / solo / full lab)
- 8 specialists + Speak / Voices
- Library, notebook, briefs
- Port was **:8080** when alone

Local path (retired): `~/Downloads/aether-robotics-lab`  
Archive snapshot: `archive/aether-robotics-lab/` (source only)

## Where it lives now

| Aether surface | Athanor chamber |
|----------------|-----------------|
| Home / research console | **Intelligence** `/research` |
| Team | `/team` |
| Library | `/library` |
| Notebook | `/notebook` |
| Voices | `/voices` |

Athanor **supersets** Aether: same intelligence lab **plus** Sheath, Stardust, Integration, **Product Lab** (`/lab`), Foundry → Studio Pro.

Full compound merge (Aether + THESHEATH): [`COMPOUND_MERGE.md`](COMPOUND_MERGE.md).

## What we kept from Aether

- Unique research starters (soft gripper, glossy PC vision, sim-to-real soft contact, EMI in plastic base) merged into `src/lib/research/knowledge.ts`
- Notebook / voice localStorage migrated once from `aether-*` keys → `athanor-intelligence-v1` / `athanor-voices-v1`

## Law

**One compound.** Intelligence is Aether’s job inside THE ATHANOR.  
Do not resurrect a second :8080 research-only fork for day-to-day work.
