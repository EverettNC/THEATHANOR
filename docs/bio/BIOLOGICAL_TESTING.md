# Biological Testing — `/bio`

**Door:** http://127.0.0.1:8080/bio  
**Compound:** THE ATHANOR · not the sheath · not Foundry  
**Beings:** Castor (client) · Pollux (research) · Chiron (processor)  
**Canon:** https://github.com/EverettNC/Castor · Pollux · Chiron  
**Smell:** OpenSmell claim lock — 20 channels · 21 live · sim is sim  

Approved 2026-08-31. Separate room from `/sheath`. Health never walks into the collar.

## Law

- Never diagnose. Never treat. Never replace a clinician.
- Human in the loop for crisis.
- Stubs named. `NOT_YET_IMPLEMENTED` returns `None`. No fabricated glucose, citations, or VOC locks.
- Type 1 and Type 2 both map acetone. Say it.
- Client owns data. This room does not keep a person.

## HIPAA-aligned (not a certification)

This chamber is built so a covered-entity conversation is not theater. It is **not** a HIPAA certification and must never badge itself as one.

| Control | v1 |
|---|---|
| PHI | **Does not enter.** Cases are labeled `SYNTHETIC`. No names, MRNs, DOB, addresses. |
| Minimum necessary | Case files hold only what the drill needs. |
| Audit | Append-only chain of custody. No edit. No delete. |
| Integrity | Each entry hashes the previous. Tamper is a fail. |
| Access | Local lab (`127.0.0.1:8080`). Not a public clinic. |
| Integrity of devices | Castor device table stays unimplemented until a real tap exists. |
| Transmission | No PHI off-box. Export is synthetic audit JSON only. |
| Later, if real PHI | Encrypted at rest, BAA for any vendor, unique user IDs, emergency access — **new filing**. Not this page. |

A sticker that says HIPAA on a demo with fake Dexcom is a lie. We do not ship that.

## Chain of custody

Append-only. Same spirit as TCAP-V: correct a wrong line with a new line.

Fields: `seq`, `at`, `actor` (castor \| pollux \| chiron \| carbon), `action`, `caseId`, `detail`, `prevHash`, `hash`.

Actions: `ROOM_OPEN`, `CASE_LOADED`, `NOSE_READ`, `CASTOR_NOTE`, `POLLUX_NOTE`, `CHIRON_GAP`, `CHIRON_HOLD`, `EXPORT`.

## Floor

Chiron on top. Castor left. Pollux right. OpenSmell center. Study rail (claim-lock, yellow zone, papers).

v1 does not: Opus 5, Everett's meter, Asklepios, live Dexcom, a drug mill, the sheath.

## Tests (must pass)

- 20 channels, 21 live profiles
- T1 and T2 share acetone; ketoacidosis adds propanol
- `readGlucose()` is `null`
- Pollux will not emit a citation without a source tag
- Chiron emits `KNOWLEDGE_GAP_FLAG` when the mega-db has nothing
- Custody refuses mutate/delete; hash chain verifies
- No case without `synthetic: true`
