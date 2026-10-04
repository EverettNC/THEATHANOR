import { createServerFn } from "@tanstack/react-start";
import { makeBioMedGemmaRequest } from "./bio-case";
import { runMedGemmaPilot } from "./client.server";
import type { MedGemmaResult } from "./contract";

/** Explicit local development button; never accepts source text from a browser. */
export const runSyntheticBioCase = createServerFn({ method: "POST" })
  .validator((input: { caseId: string; beingId: string }) => ({
    caseId: typeof input?.caseId === "string" ? input.caseId : "",
    beingId: typeof input?.beingId === "string" ? input.beingId : "",
  }))
  .handler(async ({ data }): Promise<MedGemmaResult> => {
    if (process.env.NODE_ENV === "production" || process.env.MEDGEMMA_PILOT_ENABLED !== "true") {
      return { status: "held", caseId: data.caseId, reason: "not-configured" };
    }
    const request = makeBioMedGemmaRequest(data.caseId, data.beingId);
    if (!request) return { status: "held", caseId: data.caseId, reason: "invalid-request" };
    return runMedGemmaPilot(request);
  });
