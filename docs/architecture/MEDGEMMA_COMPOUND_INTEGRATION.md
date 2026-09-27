# MedGemma in THE ATHANOR — first integration and gates

**Status:** development pilot, synthetic input only. No clinical deployment or hardware action.
**Owner:** Christman AI Project. **Model:** Google MedGemma under HAI-DEF terms.

## What was inspected

- The 99 `THE-CHRISTMAN-AI-COMPOUND/agent-blueprints/{id}/README.md` mandates, not just the Athanor roster snapshot. The source repo's `AGENTS.md` says this tree is the blueprint home and forbids creating extra agent repos.
- Central Lab's one-conductor, three-door breakdown; `/lab` Product Lab; `/without-regret` private office; `/robotics`, `/sheath`, `/stardust`, `/integration`; `/fleet`, `/train`; and `/bio` Biological Testing.
- The current fleet yard is a 112-berth roster with 99 named blueprints and 13 reserved slots. `/train` records sessions and journals; a configured general inference provider writes a prompted journal. This is not proof that each blueprint's service is running.
- Central auto-crew is a client-side 12-second local catalog evaluator. Product Lab separates sourcing and empirical scores. Without Regret's five private testers file office tests with empirical zero. Research's eight synthetic specialist roles are a separate roster.

## Placement

MedGemma is **one shared, versioned medical text/image tool**. It is not a being, a Global Conductor replacement, a direct actuator, an emergency trigger, or the basis of a new fleet berth. A named being requests a task under its own mandate. The result is a candidate evidence packet that must pass independent review before any care decision.

| Domain | Existing owner | MedGemma role | Gate |
| --- | --- | --- | --- |
| Central Lab / Doctor | Global Conductor | Route an explicitly allowed medical task to a dedicated model service. Preserve requesting being, model/version, input class, and review state. | No implicit fallback to another model. No general research provider substitution. |
| Research / Intelligence | Eight research consult roles | Extract and organize medical material for a sourced brief. | Research persona is not a clinician signature. Verify quoted source spans separately. |
| Fleet / DuPage | 99 named blueprints in 112 berths | Available to selected beings based on the *blueprint mandate*, not a blanket permission. | No change to being identity, journal, protected status, or client-facing policy. |
| Biological Testing | Castor, Pollux, Chiron; OpenSmell synthetic room | Run known-answer synthetic cases; record errors, unknowns, and abstentions. | No PHI or fabricated device taps. Model output is not clinical evidence. |
| Robotics / Sheath | Mind-house isolation | Review medical/human factors requirements for a proposed interface. | No model output crosses as a raw command; keep isolation and hardware interlocks. |
| Stardust / Integration | Chassis and T1–T7 simulations | Analyze human factors and test reports after the fact. | No model control of joints, power, valves, or emergency path. Simulation pass is not empirical validation. |
| Product Lab / Testing Crew | Product scoring and test trail | Add a separate MedGemma competency/evidence record. | Never translate model benchmark scores into `empiricalPercent` or `proceed-validated`. |
| Without Regret | Vesper, Canon, Quill, Forge, Warden | Audit source, claim, measurement, and publication state for a particular result. | Keep its vault/team separate from Central Lab; working means filed work. |

## Named mandate examples

These are starting **task permissions**, not endorsements of autonomous clinical practice:

- **Chiron** curates medical knowledge and prepares training context: text extraction and question drafts.
- **Pollux (Endo)** researches endocrine patterns: text extraction and question drafts, with measurements sourced outside the model.
- **Histo** works on tissue histopathology: question drafts in the text-only slice; image analysis needs a separate image transport and clinical image validation phase.
- **Carbon Liaison** bridges patient and clinician: draft questions for human review, without issuing the answer as care direction.
- **Dike** checks assertions against validated research. **Aegis** guards outbound data and child protection. **Virtus** enforces identity/authorization. **Christman Laws Engine** checks intervention policy. These gates should evaluate the result independently; MedGemma cannot self-certify them.
- **Juno Moneta** owns urgency routing. **Asklepios** may consider clinical synthesis only in a later, separately evaluated workflow. **AlphaVox**, **AlphaWolf**, **Inferno**, **Sierra**, and **Castor** retain their user-facing jobs; the first pilot grants them no MedGemma call.

## First code slice

`src/lib/medgemma/contract.ts` defines a narrow pilot allowlist and a result that always marks a model answer as requiring review. `client.server.ts` calls a configured **local OpenAI-compatible** MedGemma endpoint for caller-declared synthetic text only. It holds on invalid input, unapproved being/task, missing configuration, remote endpoints, network failure, and empty output. It does not change the Conductor's general provider order, the Product Lab score, a being's personal code, or an actuator. The `/bio` button now invokes it through a synthetic-only server function.

Configuration when a local MedGemma model server is available:

```text
MEDGEMMA_BASE_URL=http://127.0.0.1:8000/v1
MEDGEMMA_MODEL=<exact locally served model id>
```

The synthetic flag is a **caller assertion, not a PHI detector**. Keep this module internal while building authentication, data classification, a no-PHI test fixture loader, and audit persistence. Do not expose it as a public endpoint merely because the local service responds. The deployed model server and accepted HAI-DEF terms are separate prerequisites.

## Biological Testing button (second slice)

The `/bio` MedGemma case bench invokes a server function with only a checked-in case ID and the Fleet blueprint ID `chiron` or `pollux_endo`. The server composes the synthetic prompt from `BIO_CASES`; the browser cannot supply patient text. The Pollux room label maps to the recorded `pollux_endo` blueprint, rather than guessing that `pollux` is a Fleet ID.

To enable the **local development** pilot, start an OpenAI-compatible server that actually serves the chosen MedGemma model and set:

```text
MEDGEMMA_PILOT_ENABLED=true
MEDGEMMA_BASE_URL=http://127.0.0.1:8000/v1
MEDGEMMA_MODEL=<exact locally served model id>
```

The button records request/result/hold metadata in the existing in-memory Biological Testing custody chain. Export custody to keep the synthetic result and log together; a page reload loses this room's in-memory chain. This is not a durable clinical audit. Production mode holds the call until authentication, PHI controls, and an appropriate deployment review are implemented. A configured URL alone does not prove that the model is installed, licensed, loaded, or answering.

## Next slices, in order

1. **Case protocol:** define intended task, inclusion/exclusion, known-answer synthetic cases, source spans, abstention, errors, age/communication/device strata, and review form. Preserve model build, prompts, and exact inputs in an access-controlled test record. Keep source text out of routine logs.
2. **Biological Testing record:** make the manually invoked synthetic result durable and add a stable result reference. The current in-memory FNV chain is local tamper detection, not a clinical audit system or cryptographic signature.
3. **Fleet authorization:** derive permissions from reviewed blueprint mandates and actual service contracts. Do not infer that a roster display proves a live agent. A new being/task requires a reviewed entry and test cases.
4. **Independent checks:** Dike/source verification, Aegis/data boundary, Virtus/auth, Christman Laws/policy, Carbon Liaison/human release. Record each decision separately. A model's own confidence or statement is not a gate.
5. **Product Lab and Without Regret:** file competency findings and claim review in their own records. Do not award empirical credit from synthetic or paper-only runs.
6. **Image phase:** validate transport, modality, preprocessing, ground truth, subgroup performance, and clinician review before permitting Histo or another image specialist to call it. Speech/nonverbal sensing requires its own upstream components; MedGemma is not the sensor.
7. **Device path:** test the configured being → evidence → decision → human escalation → partner-selected watch/phone/tablet/other endpoint. Freeze versions, trace changes, monitor missed and false alerts, and define rollback. Hardware safety remains outside model control.

## External references

- Google MedGemma overview/model card: https://developers.google.com/health-ai-developer-foundations/medgemma and https://developers.google.com/health-ai-developer-foundations/medgemma/model-card
- Google HAI-DEF terms: https://developers.google.com/health-ai-developer-foundations/terms
- FDA 2026 discussion paper (request for feedback, not final guidance): https://www.fda.gov/medical-devices/digital-health-center-excellence/considerations-regulation-generative-ai-enabled-medical-devices-discussion-paper-and-request

For a potential device, evaluate the *final user-facing configured system* for its intended use, including the agent and tool interactions. MedGemma's general benchmarks do not establish that system's performance.
