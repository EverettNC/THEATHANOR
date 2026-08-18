# OpenSmell — Claim-locked papers

**Author:** Everett Nathaniel Christman  
**Status:** Canon · claim-locked 2026-07-17 / verified 2026-08-01  
**Repo:** https://github.com/The-ChristmanAI-Project/OpenSmell.git  

> 20 channels. 21 live profiles. Simulation is simulation. Not a diagnostic. Client owns data.



---

# Source: OpenSmell — Plain English (Claim-Locked).md

---
title: OpenSmell — Plain English (Claim-Locked)
type: explainer / claim-locked reference
status: LOCKED — numbers verified against repo 2026-08-01
tags: [opensmell, claim-lock, voc, biomarkers, plain-english, mom]
custody: TCAP-V-0024
---

# OpenSmell — the plain-English version

> Written the day Everett was explaining it to Mom and reached for "24 VOCs."
> It's **20**. Caught by his own [[Mandates — Hard Rules|claim lock]], exactly as designed.

**Source of truth:** `~/OpenSmell/opensmell_engine_truth.json` + `CLAIM_LOCK.md` (locked 2026-07-17).
If a slide or a sentence disagrees with those files, **the files win. Fix the sentence.**

## The one-sentence version

"It's a sensor that smells your breath, and it's learning which smells go with which illnesses."

## The numbers that are true

| What | Number |
|---|---|
| Sensor channels | **20** |
| Marker aliases | 23 |
| Live profiles (actively matched) | **21** |
| Full catalog | 26 |
| Research-only (not live) | 5 |
| Alert threshold | 0.7 |

**Not 24. Not 2,401.** Twenty channels, twenty-one live profiles.

## The 20 channels

acetone · isoprene · ammonia · benzene · alkanes · aldehydes · hydrocarbons ·
dimethyl sulfide · sulfur · aliphatic acids · skatole · ketones · sebum VOCs ·
lipid oxidation · ethanol trace · toluene · ethane · propanol · butane · methane trace

**Say it this way:** these are *proxy response bands*, not lab-grade GC-MS species.
It senses a family of smells, not one exact molecule. That honesty is what makes
the rest of it credible.

## What it's looking for — 21 live profiles

**Cancers (6)** — lung · breast · colorectal · prostate · bladder · ovarian
**Metabolic (5)** — Type 1 diabetes · Type 2 diabetes · ketoacidosis · liver disease · renal failure
**Infectious (4)** — sepsis · tuberculosis · C. difficile · COVID-19
**Neurological (2)** — Alzheimer's · Parkinson's
**Psychiatric / crisis (4)** — pre-seizure warning · fight-or-flight escalation · rage / cortisol spike · depressive spiral

That last group is the one nobody else is building. A sensor that can smell a
seizure coming, or smell a panic escalation before it lands, is a different kind
of tool than a cancer screen.

## For when someone asks "how does that even work?"

> Diabetic ketoacidosis makes breath smell faintly of acetone — nail polish
> remover. Nurses have used that for a hundred years. OpenSmell just does it
> continuously, across twenty channels at once, instead of one nose in one moment.

Lung cancer = alkanes + benzene + aldehydes **together**.
Sepsis = aliphatic acids + ammonia + dimethyl sulfide **together**.
It's the *combination* that names the condition, never a single smell.

## Always say

- **Simulation / synthetic — not clinical accuracy.**
- Not FDA-approved. Not a diagnostic device.
- Performance figures (77.81% injection accuracy · 96.19% detection rate ·
  87.2% synthetic separability · +0.42 conf–correctness · ~0% background false
  alert @0.7) are **closed-loop bio-simulation**, not patients.
- Type 1 and Type 2 diabetes look nearly identical to it — both are acetone.
  Say it out loud. It's a known degenerate pair, and admitting it builds trust.

## Never say

- Any clinical sensitivity or specificity stated as fact
- "Diagnoses" / "detects disease in patients" / "FDA approved" / "cleared"
- **2,401** or **2,400+** profiles — old docstring bloat, false
- Future targets written as though already measured
- Worldwide install counts without named sites

## Why it exists

Free. Open source. Apache 2.0. Given away.

Because a nurse's nose shouldn't be the only early-warning system a person gets,
and because the people who need catching earliest are the ones least likely to be
in the room with a nurse.

---

*Verified against the repo 2026-08-01 by Claude at Everett's request, mid-session,
while he was explaining it to Mom. The "24" was a tired man's memory at the end of
a very long day. The claim lock caught it — which is the whole reason he built it.*

---

<!-- CUSTODY-CHAIN v1 · machine-managed · do not hand-edit below -->
## Chain of custody — TCAP-V-0024

<!-- APPEND ONLY. Correct a wrong entry with a new one. Never edit or delete a line. -->

| # | date | custodian | originator | action | commit |
|---|---|---|---|---|---|
| 1 | 2026-08-02 | S-CLD-OP5 | unassigned | created | cf4daf0 |


---

# Source: CLAIM_LOCK.md

# OpenSmell — Claim Lock

**The Christman AI Project / Luma Cognify AI**  
**Effective:** 2026-07-17  
**Law:** Never bloat. Never lie. Never invent results.

---

## Source of truth (in this order)

1. `opensmell_engine_truth.json` — live inventory + headline sim metrics  
2. `VALIDATION.md` — flagship endurance + methodology  
3. `BIOMARKER_SPECIFICITY.md` — labeled experiment + marker honesty  
4. `SCORECARD.md` — per-profile sim recall and known collisions  
5. `INTENDED_USE.md` — what we are and are not  

If an outbound sentence conflicts with these files, **the files win**. Fix the sentence.

---

## Allowed public numbers (simulation only)

| Claim | Value | Note |
|-------|--------|------|
| Live profiles | **21** | Sensor-grounded; in `PROFILE_SIGNATURES` |
| Catalog | **26** | Includes research_only |
| Research-only | **5** | Not used in live matching |
| Sensor channels | **20** | Proxy response bands, not GC-MS species |
| Flagship injection accuracy | **77.81%** | 23,686 cycles, full noise (sim) |
| Flagship detection rate | **96.19%** | Same run (sim) |
| Controlled labeled group accuracy | **see SCORECARD / BIOMARKER** | Closed-loop sim |
| Conf–correctness | **+0.42** | Labeled sim |
| Background false-alert @0.7 | **~0%** | Labeled sim background |

Always attach: **simulation / synthetic — not clinical accuracy.**

---

## Forbidden until earned with real bio samples + clearance

- Any clinical sensitivity/specificity stated as fact  
- “Diagnoses,” “detects disease in patients,” “FDA approved,” “medical device cleared”  
- Inflated profile counts (**2,401**, **2400+**, “thousands of profiles”)  
- Future accuracy targets written as if already measured  
- Worldwide install counts without named sites  

---

## Historical bloat (do not reintroduce)

These appeared in older modules/scripts and are **false for live claims**:

- `2,401` / `2401` profile counts  
- Docstrings saying `2400+ profiles` while the live engine has 21  

Legacy modules (`open_smell.py`, `open_smell_human.py`) must not be cited as the production inventory. Production classifier: **`open_smell2.py`**.

---

## Lint checklist before any deck, video, grant, or post

- [ ] Profile count = 21 live (or 26 catalog with research split stated)  
- [ ] Accuracy figure cites sim + source report  
- [ ] “Not FDA-approved / not a diagnostic” present where medical audience  
- [ ] No 2401 / 2,401  
- [ ] Degenerate pairs (diabetes ketosis) described honestly if mentioned  


---

# Source: INTENDED_USE.md

# OpenSmell — Intended Use & Prohibited Claims

**The Christman AI Project / Luma Cognify AI**  
**Document version:** 1.0 — 2026-07-17  
**Status:** Screening-support / investigational software description  
**Not a marketing brochure.**

---

## Intended use (current)

OpenSmell is **screening-support software** that:

1. Accepts VOC-related sensor channel readings (hardware or simulation)  
2. Matches those readings against a fixed set of **literature-grounded, sensor-proxy profiles**  
3. Logs matches, confidence scores, and optional alerts for review by a human  
4. May optionally route alerts to other Christman AI Family systems for **care support workflows** (not diagnosis)

**Intended users (near-term):** researchers, developers, care-organization innovation teams, and institutional partners under research or investigational protocols.

**Intended setting:** laboratory, research pilot, or controlled care-research environment — not as a standalone diagnostic in routine clinical care.

---

## What OpenSmell is not

| Not | Why |
|-----|-----|
| **Not FDA-approved** | No clearance or approval has been obtained |
| **Not a clinical diagnostic device** | Does not establish, rule out, or confirm disease |
| **Not a substitute for a clinician** | Humans retain decision authority |
| **Not a claim of clinical accuracy** | Published metrics to date are **simulation / synthetic** unless a later study states otherwise |
| **Not a data-harvest product** | Client owns biological signals; never sold |

---

## Prohibited claims (outbound and product UI)

Do **not** state or imply, in any language or medium:

1. That OpenSmell **diagnoses** cancer, infection, neurological disease, or any condition  
2. That simulation accuracy **is** clinical sensitivity/specificity  
3. That the system is **FDA approved**, CE marked, or cleared (until true)  
4. That MQ-135-class sensors **chemically identify named species** (e.g. “benzene”) as GC-MS would — channels are **proxy bands**  
5. That there are **2,401** (or similar inflated) live profiles — live set is **21**  
6. That diabetes type 1 and type 2 are **VOC-separated** — they are grouped as ketosis when inseparable  
7. That alert routing **treats** or **medically intervenes** without a human and appropriate clinical process  

---

## Allowed claims (when true and sourced)

- Inventory: 21 live / 26 catalog / 5 research_only / 20 channels  
- Simulation metrics as measured in `VALIDATION.md`, `BIOMARKER_SPECIFICITY.md`, `SCORECARD.md`  
- “Screening-support,” “investigational,” “research use,” “not for diagnosis”  
- Hardware BOM approximate cost and wiring  
- Client data sovereignty and Dignity Clause  
- That a regulatory / clinical evidence path is **being prepared** (not completed)  

---

## Labeling snippet (copy for demos and packages)

> OpenSmell is screening-support software. Not FDA-approved. Not for clinical diagnosis.  
> Current performance figures are from closed-loop simulation unless otherwise stated.  
> Sensor channel names are response-band proxies. Client owns all biological data.

---

## Device system description (high level)

| Element | Description |
|---------|-------------|
| Software | `open_smell2.py` classifier, alert router, audit CSV logging |
| Hardware (optional) | Arduino-class MCU + MQ-135-class gas sensor + optional draw fan |
| Data | Local logs; client-controlled; no sale of biometrics |
| Optional link | Christman AI Family alert routing (research / care-support context) |

Regulatory class, Q-Sub content, and risk file live under `regulatory/` when those drafts exist.

---

## Contact

**Everett Nathaniel Christman**  
Founder — The Christman AI Project  
Operating under Luma Cognify AI  

© 2025–2026 The Christman AI Project. All Rights Reserved.  


---

# Source: README.md

# OpenSmell

### Olfactory intelligence & VOC screening-support engine  
**The Christman AI Project — Luma Cognify AI**  
**Everett Nathaniel Christman**  
**Under Constance Care Collective — Hope · Healing · Cure**

---

> *Built for Constance.*  
> *The body tells the truth chemically long before it shows up physically.  
> OpenSmell is built to listen — honestly, early, and without harvesting anyone’s biology.*

---

## Purpose

OpenSmell listens to **volatile organic compounds (VOCs)** as **screening-support** signals — not as a diagnosis, not as an FDA-cleared device, and not as a data-harvest product.

| It is | It is not |
|-------|-----------|
| Continuous / research-ready VOC **proxy** classification | A clinical diagnostic |
| Low-cost hardware path (~$15–25) + full software sim | GC-MS species identification |
| Auditable local logs; **client owns data** | A biometric marketplace |
| Part of the Christman care constellation (optional alert routing) | A cure or treatment order |

**Live inventory (source of truth: `opensmell_engine_truth.json`):**  
**21** live sensor-grounded profiles · **26** catalog · **5** research-only (excluded from live matching) · **20** proxy channels.

---

## Progression (where we actually are)

Status date: **2026-07-19**. Only measured work is listed as done.

### Done

| Milestone | Evidence in repo |
|-----------|------------------|
| Single classify engine for sim + production path | `open_smell2.py` |
| Bio-realistic sim + continuous test harness | `opensmell_bio_sim.py`, `opensmell_test_loop.py` |
| Flagship sim endurance | `VALIDATION.md` — 23,686 cycles · **77.81%** injection accuracy · **96.19%** detection (sim, full noise) |
| Labeled sim specificity work + per-profile scorecard | `BIOMARKER_SPECIFICITY.md`, `SCORECARD.md` |
| Unit / integration tests | `python3 -m unittest test_open_smell2 test_alert_integration` (34 tests) |
| **Claim lock** (never inflated profile counts; no fantasy clinical claims) | `CLAIM_LOCK.md`, `scripts/claim_lint.py` |
| Intended use + prohibited claims | `INTENDED_USE.md` |
| **Notice package** for labs (methods, hardware, ask, reproduce) | `NOTICE_PACKAGE/` |
| Regulatory **drafts** (not filings) | `regulatory/` |
| Archive policy; past claim-lock bodies preserved | `ARCHIVE_POLICY.md`, `archives/` |

### In progress / next moves (in order)

| # | Move | Goal |
|---|------|------|
| **1** | **Sensor truth** | In progress — see [`SENSOR_TRUTH.md`](./SENSOR_TRUTH.md) (MQ-135 physics, L1–L3 protocol) |
| **2** | **License lock** | Resolve Apache file vs Sovereign README (`LICENSE_CLARITY.md`) before any MoU |
| **3** | **Lab / IRB outreach** | Ship `NOTICE_PACKAGE/` to people who can run real bio; non-diagnostic protocols |
| **4** | **Regulatory spine** | Counsel on Q-Sub / risk file; still **not** “FDA approved” |
| **5** | **Institutional kit** | On-prem research pilot packaging after notice converts |
| **6** | **Scale** | Multi-site and geography only on evidence |

We do **not** mark “worldwide hospitals” or “clinical accuracy” as complete. Those are earned.

---

## Honesty law (non-negotiable)

- **Simulation is simulation.** Never present sim metrics as clinical sensitivity/specificity.  
- **No inflated profile counts.** Live set is **21**, not thousands.  
- **Degenerate biology stays honest** (e.g. diabetes T1/T2 = ketosis group — not faked apart).  
- **Never erase the past** — corrections are archived (`ARCHIVE_POLICY.md`).  
- **No stubs** as finished work.  
- Channel names are **response-band proxies**, not GC-MS IDs.

Allowed public numbers: see `CLAIM_LOCK.md`.

---

## Notice package (for labs & partners)

Lab-facing pack — open in ~15 minutes:

```bash
# From repo root
chmod +x NOTICE_PACKAGE/reproduce.sh
./NOTICE_PACKAGE/reproduce.sh
```

| File | Contents |
|------|----------|
| [`NOTICE_PACKAGE/README.md`](./NOTICE_PACKAGE/README.md) | Pack index |
| [`NOTICE_PACKAGE/01_METHODS.md`](./NOTICE_PACKAGE/01_METHODS.md) | Classifier method + limits |
| [`NOTICE_PACKAGE/02_HARDWARE_STATION.md`](./NOTICE_PACKAGE/02_HARDWARE_STATION.md) | BOM, wiring, QC |
| [`NOTICE_PACKAGE/03_THE_ASK.md`](./NOTICE_PACKAGE/03_THE_ASK.md) | What we want from partners |
| [`NOTICE_PACKAGE/docs/`](./NOTICE_PACKAGE/docs/) | Scorecard, engine truth, intended use, validation snapshot |

Zip mirror: `archives/OpenSmell_NOTICE_PACKAGE_20260719.zip`

---

## Live profiles (21)

Categories: cancer · neurological · metabolic · infectious · psychiatric.

Full signatures and **simulation** per-profile recall: [`SCORECARD.md`](./SCORECARD.md).  
Research-only (not live): melanoma, multiple sclerosis, lupus, autism (preliminary), schizophrenia (preliminary).

Examples of live keys: `lung_cancer`, `alzheimers`, `ketoacidosis`, `sepsis`, `rage_cortisol`, `pre_seizure`, … (complete list in `opensmell_engine_truth.json`).

---

## How it works

```
[Human body] → VOC emissions
      ↓
[MQ-135-class sensor] → analog proxy (or software bio-sim)
      ↓
[MCU serial / host] → channel intensities 0..1
      ↓
[open_smell2.classify] → coverage × intensity × specificity
      ↓
[Alert threshold default 0.7] → optional Family routing (care-support)
      ↓
[CSV audit log] → client-owned trail
```

Cognitive cortex diagram (generated from live engine stats):

```bash
python3 generate_cortex_diagram.py   # → opensmell_cognitive_cortex.html
```

---

## Quick start

### Simulation (no hardware)

```bash
pip install colorama
python3 opensmell_test_loop.py
# or full notice reproduce:
./NOTICE_PACKAGE/reproduce.sh
```

### Hardware (optional)

| Component | Approx. |
|-----------|---------|
| Arduino Nano / Uno class | ~$8–12 |
| MQ-135 module | ~$3–5 |
| Jumpers / USB | ~$4 |
| **Typical total** | **~$15–25** |

```
MQ VCC  → 5V
MQ GND  → GND
MQ AOUT → A0
```

```bash
pip install pyserial colorama
# Upload station firmware when available; see NOTICE_PACKAGE/02_HARDWARE_STATION.md
```

---

## Architecture notes

- **Classifier:** specificity-aware confidence in `open_smell2.py` (documented in notice methods).  
- **Resonance-Q™:** proprietary framing for efficient local processing on ordinary hardware — not a claim of clinical clearance.  
- **Security direction:** post-quantum options via project crypto libraries where integrated; institutional hardening is ongoing.  
- **Regulatory:** drafts under `regulatory/`. **Not FDA-approved. Not a clinical diagnostic.**

---

## Core docs

| Doc | Role |
|-----|------|
| [`CLAIM_LOCK.md`](./CLAIM_LOCK.md) | Allowed / forbidden claims |
| [`SCORECARD.md`](./SCORECARD.md) | Per-profile **sim** scorecard |
| [`INTENDED_USE.md`](./INTENDED_USE.md) | Intended use + prohibited claims |
| [`VALIDATION.md`](./VALIDATION.md) | Flagship sim methodology |
| [`BIOMARKER_SPECIFICITY.md`](./BIOMARKER_SPECIFICITY.md) | Marker discrimination history |
| [`NOTICE_PACKAGE/`](./NOTICE_PACKAGE/) | Lab-facing pack |
| [`LICENSE_CLARITY.md`](./LICENSE_CLARITY.md) | License instrument decision still open |
| [`ARCHIVE_POLICY.md`](./ARCHIVE_POLICY.md) | Never erase the past |
| [`regulatory/`](./regulatory/) | Q-Sub / risk / labeling **drafts** |
| [`SENSOR_TRUTH.md`](./SENSOR_TRUTH.md) | MQ-135 research: physics, proxy map, L1–L3 experiments |

---

## Dignity Clause

Built for populations medicine often fails — nonverbal people, dementia care, veterans, neurodivergent people, cancer families.

**Biological data is never sold, harvested, or commodified.**  
Clients own their data. Always.

---

## License

**On disk today:** root [`LICENSE`](./LICENSE) is **Apache License 2.0** text.  
README previously referenced a Sovereign Architecture License — **those two statements conflict**.  

Until counsel locks one instrument, see [`LICENSE_CLARITY.md`](./LICENSE_CLARITY.md).  
**Dignity, client ownership, and no biometric harvest remain non-negotiable** regardless of open-source terms.  
Commercial institutional deployment still requires a signed agreement when that path is chosen.

---

## Carbon–Silicon Symbiosis (CSS)

Every Christman system answers to CSS: symbiosis before scale, truth over optics, role integrity, sacred information, departure over corruption. Full axioms are project law — not marketing copy.

> *Any system that sacrifices humanity, dignity, memory, or trust for performance, optics, or control is not CSS — regardless of capability.*  
> — Everett N. Christman

---

## Author

**Everett Nathaniel Christman**  
Founder — The Christman AI Project  
Operating under Luma Cognify AI  

*"How can we help you love yourself more?"*

---

© 2025–2026 The Christman AI Project. All Rights Reserved.  
Resonance-Q™ is a trademark of Everett Nathaniel Christman.
