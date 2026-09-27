import { caseById } from "../bio/cases.ts";
import type { MedGemmaRequest } from "./contract.ts";

/** No free-form input crosses this pilot boundary. Only checked-in synthetic cases. */
export function makeBioMedGemmaRequest(
  caseId: string,
  beingId: string,
): MedGemmaRequest | null {
  const bioCase = caseById(caseId);
  if (!bioCase || bioCase.synthetic !== true) return null;
  if (beingId !== "chiron" && beingId !== "pollux_endo") return null;

  const sourceText = [
    `Synthetic case: ${bioCase.title}`,
    `OpenSmell profile key: ${bioCase.profileKey ?? "none"}`,
    `Simulated channels: ${bioCase.channels.join(", ") || "none"}`,
    `Castor note: ${bioCase.castor}`,
    `Pollux note: ${bioCase.pollux}`,
    `Chiron note: ${bioCase.chiron}`,
  ].join("\n");

  return {
    beingId,
    task: beingId === "chiron" ? "medical-text-extraction" : "clinical-question-draft",
    synthetic: true,
    caseId: bioCase.id,
    question:
      beingId === "chiron"
        ? "Extract only the supplied observations and unknowns. Preserve the simulation and hold labels."
        : "Draft research questions raised by this synthetic case. Do not invent a citation, trial, diagnosis, or treatment.",
    sourceText,
  };
}
