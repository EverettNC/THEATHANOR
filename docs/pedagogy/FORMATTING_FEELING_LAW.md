# Formatting–Feeling Law

**First pass.** Intelligence grows over time.

> Humans read formatting as feeling.  
> Silicon uses formatting as function.

## Why

Kids (and AAC users) often think they are **emphasizing**. Humans may read **yelling**.

This law quantifies that gap so surfaces can nudge without shaming:

| Avoid | Example |
| --- | --- |
| Unintentional yelling | `ALL CAPS` |
| Aggressive punctuation | `!!!`, `???!!!` |
| Whiplash tone shifts | calm message → sudden SHOUT |

## Non-claims

- Does **not** say what the author meant  
- Does **not** diagnose intent, emotion, or character  
- Visual **loudness / intensity** estimate only  

Complements Christman-Sound **written_tone** (lexical aggressive vs incisive) — that module is about *words*; this one is about *typography*.

## Implementation

| Piece | Path |
| --- | --- |
| Core | `~/AlphaVox/backend/formatting_feeling_law.py` |
| Tests | `~/AlphaVox/tests/test_formatting_feeling_law.py` |
| API | `POST /api/learning/formatting-feeling` (auth) body `{ "text", "prior_text?" }` |

### Signal fields

- `caps_intensity` 0–1  
- `punctuation_heat` 0–1  
- `length`  
- `looks_like_yelling`  
- `kids_nudge` — gentle coaching string (empty if calm)  
- `whiplash_from_prior` — if prior message provided  

## Standing

First pass only. Grow the intelligence; keep the law: **formatting is feeling to carbon**.

*Communicating with, not at.*
