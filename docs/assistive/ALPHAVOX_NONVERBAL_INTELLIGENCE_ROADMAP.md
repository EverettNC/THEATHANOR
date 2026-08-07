# AlphaVox — Nonverbal intelligence roadmap (held 2026-08-06)

**Status:** DIRECTION + HONEST SCOPE  
**Not claimed:** “mind-reading,” “first AI to interpret non-verbal human thought,” game-changing marketing without measured tasks.

---

## Why this exists

Everett’s bar: AlphaVox does not only process one-shot input. It **learns, adapts, and remembers** nuances of non-verbal communication — movement, sound, expression — for **accessibility**, with dignity.

That bar is real. The **language** around it must stay underpromised so partner rooms and families get truth.

---

## Outward framing (locked)

| Say | Don’t say |
| --- | --- |
| AAC / communication **bridge** | Mind-reading AI |
| Learns **this user’s** patterns with consent | Interprets all non-verbal human thought |
| Multimodal **support** (gaze, sound, click, presence) | Fully dynamic mind-to-speech as shipped fact |
| Predictive **assist** (suggest, confirm) | Auto-act without confirmation on high-stakes |
| Different approach, not the only one | Unprecedented / first / only |

Core directive still holds: *How can we help you love yourself more?*

---

## What already exists on disk (not greenfield)

| Area | Surface (AlphaVox) |
| --- | --- |
| Eye frames | `POST .../analyze-eye-tracking-v2` · `alphavox_interpreter.analyze_frame` |
| Nonverbal temporal | `/api/nonverbal/*` · TemporalNonverbalEngine · EyeTracker · gateway |
| LSTM toy labels | `train_lstm_model.py` (synthetic gaze/blink — **not** clinical proof) |
| Memory / learning routers | `/api/memory`, `/api/learning`, neural-learning |
| Sound / tone | Christman-Sound · formatting-feeling · written_tone |
| House memory law | Four-level · Moving Threshold · Lived truth / Lucas · Silicon Dementia |

**Prototype work is extension and wiring**, not inventing the category from zero.

---

## Vision pillars → honest build order

### 1. Continuous learning & adaptive intelligence

| Want | Honest step |
| --- | --- |
| Long-term pattern memory | Per-user **dated** pattern log (consent-gated); claims register discipline — latest ≠ current |
| Personalized models | Start with **calibrated thresholds** per user (click rhythm, blink baseline), not full custom nets day one |
| Reinforcement / auto-adjust | Explicit feedback: “was this right?” → adjust mapping; **never silent rewrite of lived mappings** |

### 2. Visual / eye

| Want | Honest step |
| --- | --- |
| OpenCV / MediaPipe / Tobii | Probe what `analyze_frame` and EyeTracker already return; document failure modes |
| Pattern mapping | Log **user-consented** gesture→meaning pairs; caregiver confirm for high-stakes |
| Predict intent before click | **Suggest**, don’t execute; show prediction + confidence; user/caregiver confirm |

### 3. Sound, click, micro-movement

| Want | Honest step |
| --- | --- |
| Phonetic lexicon of non-speech sounds | Local lexicon per user (Christman-Sound path); closed-loop, offline-first |
| Click as Morse-like codes | Configurable click grammar; exportable; editable by family |
| Context-aware | Past patterns + optional tone + noise floor (formatting-feeling + sound health) |

### 4. Predictive dialogue

| Want | Honest step |
| --- | --- |
| Intent forecasting | Ranked candidates from fused signals |
| Multi-modal fusion | Late fusion first: gaze band + sound token + click sequence → N-best phrases |
| Emotion from patterns | **Affective signal**, not diagnosis; never medical claim without lock |

---

## Prototype sequence (do this order)

1. **Inventory truth** — One page: what eye/nonverbal endpoints return today (fields, confidence, failure).  
2. **Consent + local log** — Opt-in session recorder: timestamp, modality, raw features, chosen meaning (user-confirmed). No cloud training dump by default.  
3. **Click grammar v0** — Double-click / long-click / rhythm → yes/no/help; adjustable; feedback loop.  
4. **Gaze band v0** — Left/right/center/blink as navigation + confirm; prediction = highlight next likely target only.  
5. **Fusion v0** — Same N-best phrase list from any combo of (3)+(4)+optional sound token.  
6. **Memory** — Per-user pattern file with dates; Lucas/salience only tags importance; **never erase** confirmed mappings (overlay safety).  
7. **Only then** — Heavier ML / MediaPipe upgrade if v0 accuracy plateaus **and** real consented data exists.

**Not first:** scrape “real-world eye datasets,” train black-box emotion nets, claim thought interpretation, silent auto-send.

---

## Ethics (non-negotiable)

- **Consent** for capture and for any training use.  
- **Edge default** — barn, grid down, still works (Cletus still goes).  
- **Caregiver override** on safety phrases.  
- **No mind-reading marketing** to families or partners.  
- **Yorkie / Cletus / Penny** — southern therapists, her spirit + Everett vision; public when **her** GitHub is ready. Grief for her son is **not** product copy unless she chooses that story.

---

## Yorkie (held as Everett shared)

- Buddy. Boosts her spirit; she doesn’t code.  
- Son died early from complications of autism.  
- Building **Cletus · Penny** (Southern AI therapists) with Everett’s vision — repos private until she opens GitHub.

This roadmap does not use that loss as a pitch. It keeps the door open for tools that honor non-verbal kids and the people who love them.

---

## Success metrics (when we measure)

- Time-to-first-successful-message for a new calibrated user  
- Confirmation rate of predictions (user accepted / rejected)  
- False-send rate (must stay near zero for high-stakes phrases)  
- Offline success (no cloud)  
- Caregiver-reported dignity (not only accuracy)

*Communicating with, not at.*
