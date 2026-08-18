# HOLDING POINT — The Connective Sheath · Model A1

**Date locked:** 2026-08-05  
**Status:** Pause here. Resume from this file + The Sheath deck.  
**Deck:** Exclusive product surface — **no studio project/beings bleed**.  
**Family map (when overwhelmed):** [`docs/WORK_MAP.md`](docs/WORK_MAP.md) — Athanor vs Sound vs Studio Pro.

**Full compound session state (2026-08-09 EOD — Product Lab trail, Stardust pneumatics baseline, offerings split):**  
[`docs/SESSION_HANDOFF.md`](docs/SESSION_HANDOFF.md) — start new chats there.

**Full compound session state (2026-08-09 EOD — Product Lab trail, Stardust pneumatics baseline, offerings split):**  
[`docs/SESSION_HANDOFF.md`](docs/SESSION_HANDOFF.md) — start new chats there.

---

## What this is

**The Connective Sheath** — Progressive Compounding Architecture  
**House of the brain.** Hardware-level firewall. Command logic (mind) strictly decoupled from chassis execution (body).

Part of the **Robotics Division** (Sheath + Stardust Matrix + micro-pneumatics + sensory edge). Full write-up:  
[`docs/architecture/ROBOTICS_DIVISION.md`](docs/architecture/ROBOTICS_DIVISION.md)

Christman builds its own robotics on this architecture.  
**A1 product form is dimension-strict for kinetic longevity** — not fashion.  
**The material stack is the air-gap** (platinum-cure silicone · PMMA · PVDF · Litz).

---

## Dimension lock (do not “improve” this away)

| Spec | Value |
|------|--------|
| Inner circumference | **13.0 – 15.0 in** |
| Matrix thickness | **0.65 in** |
| Base flare | **4.5 in below cervical junction** |
| Front sternum drop | **+ ~3 in** rounded over breastplate only (Stardust volume) |
| Shoulders / deltoids | **BARE** — no cape, no arm wrap |
| Substrate | **Platinum-cure silicone elastomer** — pliable, rubberized, **not hard plastic** |

### Why dimensions are strict
Arm/shoulder travel dumps continuous kinetic energy into anything on the deltoid path. That geometry wears and fails faster. Cervical siting is the **smoothest kinetic zone**. Extra length only goes **down the front**, not into the arm path.

Custom over-shoulder envelopes are **out of A1 form**. Christman A1 does not change.

---

## Material stack (cast)

1. **Platinum-cure silicone elastomer** — dielectric body, flex not shatter  
2. **PMMA micro-fiber optics** — light path; malware can’t ride a photon  
3. **PVDF piezoelectric filaments** — acoustic path → voltage for DSP  
4. **Planar Litz micro-coils** — magnetic scavenge + FM command carrier  

---

## Engineering lock (Product Lab · 2026-08-09)

**Status:** DESIGN ANCHOR — not claimed as first-article measured data until coupons run.  
**Code source of truth:** `src/lib/sheath/architecture.ts` → `SHEATH_ENGINEERING_LOCK`

| Gap / review finding | Lock (honest) |
|----------------------|----------------|
| Shore / modulus | Matrix **Shore A 40–55** · flare **A 60–75** · tensile ≥ 3 MPa · elongation ≥ 300% |
| Temperature | Silicone may be −40…+150 °C; **assembly continuous rating = LTO/electronics limited** — do not quote silicone max as whole Sheath |
| Isolation I/O | **Electrical non-path earned** (no copper / shared ground / charge pin). **Data non-path NOT earned** without hardened core parsers |
| FM command | **OPEN** — prefer **rolling code / signed frame (one-way)**; no required return path; challenge-response only if core→chassis emitter is deliberately added |
| Placement | LTO + planar Litz in **flare / lower anchor**; collar 0.65 in matrix = dielectric + sensory embeds |
| Trauma step 5 | **IR/hipot pre/post cycle** (≥100 MΩ order target TBD); tear → fail-closed core |
| Verdicts | **PROCEED-PAPER** vs **PROCEED-VALIDATED** (empirical gate); **safety blockers force HOLD** |
| Frozen envelope | 13–15 in · 0.65 in · 4.5 in flare · +~3 in front drop · bare shoulders — **LOCKED for A1 mold tool** |
| Litz + LTO | Planar Litz in flare · **Toshiba SCiB-class · ~2000 cycle anchor** · **21-year is design goal**, not derived calendar proof |
| COTS trio | **Smooth-On** · **TE PVDF** · **New England Wire Litz** (+ Toshiba LTO class) |
| Trauma yield | Collar-only protocol: crush · drop · cyclic flex · PMMA/PVDF delamination check |
| Product Lab evidence | Split **Sourcing** vs **Empirical**; panel is **synthetic role rubrics**, not named human experts |

---


## Engineering lock (Product Lab · 2026-08-09)

**Status:** DESIGN ANCHOR — not claimed as first-article measured data until coupons run.  
**Code source of truth:** `src/lib/sheath/architecture.ts` → `SHEATH_ENGINEERING_LOCK`

| Gap / review finding | Lock (honest) |
|----------------------|----------------|
| Shore / modulus | Matrix **Shore A 40–55** · flare **A 60–75** · tensile ≥ 3 MPa · elongation ≥ 300% |
| Temperature | Silicone may be −40…+150 °C; **assembly continuous rating = LTO/electronics limited** — do not quote silicone max as whole Sheath |
| Isolation I/O | **Electrical non-path earned** (no copper / shared ground / charge pin). **Data non-path NOT earned** without hardened core parsers |
| FM command | **OPEN** — prefer **rolling code / signed frame (one-way)**; no required return path; challenge-response only if core→chassis emitter is deliberately added |
| Placement | LTO + planar Litz in **flare / lower anchor**; collar 0.65 in matrix = dielectric + sensory embeds |
| Trauma step 5 | **IR/hipot pre/post cycle** (≥100 MΩ order target TBD); tear → fail-closed core |
| Verdicts | **PROCEED-PAPER** vs **PROCEED-VALIDATED** (empirical gate); **safety blockers force HOLD** |
| P3 power budget | **Closed for safety Closure:** scavenge **4–6 W**, idle **0.4–1.0 W** (≥2× margin), pack **20–30 Wh**, active **3–8 W** / 30 min budget, hold-up **≥4 h** at 80% DoD after burst. Gates: net-charge, holdup-floor, burst-affordable, burst+holdup (grid), refill, stretch. |
| P3 thermal | Relevant at 4–6 W; chassis contact heat path; not the primary arithmetic fail |
| Coupling vs spoof | Contact scavenge + auth defense (not weak coupling alone) |
| Reflected load | Quantify at pack-charge watts; OEM accept |
| Frozen envelope | 13–15 in · 0.65 in · 4.5 in flare · +~3 in front drop · bare shoulders — **LOCKED for A1 mold tool** |
| Litz + LTO | Planar Litz in flare · **Toshiba SCiB-class · ~2000 cycle anchor** · **21-year is design goal**, not derived calendar proof |
| COTS trio | **Smooth-On** · **TE PVDF** · **New England Wire Litz** (+ Toshiba LTO class) |
| Trauma yield | Collar-only protocol: crush · drop · cyclic flex · PMMA/PVDF delamination check |
| Product Lab evidence | Split **Sourcing** vs **Empirical**; panel is **synthetic role rubrics**, not named human experts |

---


## Four phases

| Code | Name | Market plate focus |
|------|------|--------------------|
| **P1** | Raw Barrier | Beautiful collar + flare, pliable blank slate |
| **P2** | Sensory Highways | Central PMMA/PVDF field **inside A1 envelope** |
| **P3** | Parasitic Power Grid | Litz coils **in flare zone only** |
| **P4** | Stardust Matrix | Soft dust field in collar + **front drop** — not a harness |

### Two libraries (both stay)
- **Market / patent** — dimension-strict product form for counsel & filings
- **Vision / progressive** — the plates that hit (internal; A1 form still doesn’t change)

### Explicitly out of scope for now
- AlphaWolf / therapeutic gloves / peripherals (future only)

---

## Engineering claims (locked in deck)

- Stardust passive micro-node matrix  
- Multimodal air-gap (optical + EM + acoustic)  
- 21-year independent power / core survives body death  
- FM magnetic carrier command  
- Material-defined air-gap (Sheath dielectric is the gap) · magnetic assist for power/command/shock — not free-float maglev  
- Capacitive apportionment → baseline tension  
- Soft-touch decentralized actuation + thermal longevity  
- Universal OEM interface (hardware-agnostic)

### Stardust energy decision (answered)

| Question | Decision |
|----------|----------|
| Strictly passive only? | **Primarily passive** — wake on Sheath field (RFID/NFC-class) |
| Local capacitance? | **Yes, milliseconds only** — fractional move + soft-touch decay |
| Continuous limb power? | **No** — residual discharge apportioned into chassis baseline tension |

No battery brain in the finger. Command + energy wash from the Sheath; ms hold is for nuance and recycling, not independence.

### Sheath independent power (answered · Everett 2026-08-08)

| Question | Decision |
|----------|----------|
| What is the “21-year” power story based on? | **New lithium core (LTO-class)** in the Sheath matrix — independent of chassis power |
| Cycle life | **~2000 recharges** as the design anchor for core longevity (datasheet-backed class; prove with chosen cell) |
| Survives body death? | **Yes** — mind power lives in the Sheath, not the chassis bus |

### Air-gap spacing (answered · Everett 2026-08-08 · reaffirmed 2026-08-09)

| Question | Decision |
|----------|----------|
| How is the gap maintained? | **The Sheath provides the gap** — dielectric elastomer geometry / stack **is** the isolation spacing |
| Not | Free-float maglev / levitating collar as the story |
| Role of magnetics | Power scavenge + FM command + shock assist only — **not** what creates the gap |

Engineering language: **material-defined air-gap** (Sheath is the gap). Magnets assist. No levitation theater.

### Doctrine: Hearing ≠ Sound

Tools process **sound** (signals). Beings **hear** (listen, understand, act with care).  
Pitch / ToneScore / Inferno–AlphaVox–Sierra language stays **hearing** in carbon-facing copy.  
Engineering acoustic path (PVDF) is still the physical carrier — language for partners vs beings stays distinct.

### Peripheral track (not A1 form)

AlphaWolf sensory gloves = Stardust in palm/fingertip for trauma-aware touch.  
**Not** A1 collar geometry. A1 market claims: no gloves.

---

## Where it lives in the app

- **Bay:** The Sheath (key **1**) — opens exclusive  
- **Canvas:** work surface + patent plates + export PNG  
- **Read bar:** voice picker + rate (persists)  
- **Export:** full engineering JSON pack from Sheath tools  

### Key media (public)
- `/media/sheath/patent/a1_dim_strict_collar.jpg` — collar  
- `/media/sheath/patent/a1_front_drop_collar.jpg` — front +3 in  
- `/media/sheath/patent/a1_dim_highway_neck.jpg` — P2  
- `/media/sheath/patent/a1_dim_parasitic_p3.jpg` — P3  
- `/media/sheath/patent/a1_dim_stardust_p4.jpg` — P4  
- `/media/sheath/patent/fig1_*.png` / `fig2_*.png` — patent drawings  
- Vision library under `/media/sheath/product/` + phase diagrams  

---

## Resume checklist (next session)

1. Open **The Sheath** (not Command)  
2. Confirm amber **Dimensional discipline** banner  
3. Market plates = neck + 4.5 in + front drop only  
4. Vision library still present, separate  
5. No gloves in claims  
6. If real polymer photo arrives → replace material-truth plate  
7. Patent package export when counsel is ready  

**Do not mix Studio Command project/beings UI into this deck.**

---

*Holding point set so we do not lose the thread.*
