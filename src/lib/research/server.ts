import { createServerFn } from "@tanstack/react-start";
import {
  buildSystemPrompt,
  parseModelResponse,
  pickExperts,
  synthesizeOffline,
  type ResearchRequest,
  type ResearchResult,
} from "./synthesize";
import { searchKnowledge } from "./knowledge";
import type { ExpertId } from "./experts";
import { callModel } from "./call-model.server";
import type { ConductorOverride } from "@/lib/conductor/types";

function normalizeRequest(input: {
  query: string;
  mode: "solo" | "team" | "full";
  expertId?: string;
  conductor?: ConductorOverride;
}): ResearchRequest & { conductor?: ConductorOverride } {
  const query = (input.query ?? "").trim().slice(0, 4000);
  const mode = input.mode === "solo" || input.mode === "full" ? input.mode : "team";
  const expertId = input.expertId as ExpertId | undefined;
  return { query, mode, expertId, conductor: input.conductor };
}

export const runResearch = createServerFn({ method: "POST" })
  .validator(
    (input: {
      query: string;
      mode: "solo" | "team" | "full";
      expertId?: string;
      conductor?: ConductorOverride;
    }) => {
      if (!input || typeof input.query !== "string") {
        throw new Error("Query required");
      }
      return normalizeRequest(input);
    },
  )
  .handler(async ({ data }): Promise<ResearchResult> => {
    if (!data.query) {
      throw new Error("Enter a research question");
    }

    const experts = pickExperts(data);
    const knowledge = searchKnowledge(data.query, 8);
    const system = buildSystemPrompt(experts, knowledge);
    const user = `Research question from the robotics lab:\n${data.query}\n\nMode: ${data.mode}${
      data.expertId ? ` (focus expert: ${data.expertId})` : ""
    }\nRespond with the required section structure.`;

    const live = await callModel(system, user, data.conductor);
    if (live) {
      const result = parseModelResponse(live.content, experts, knowledge, data.query);

      const missing = experts.length - result.sections.length;
      result.modelNote =
        `Live brief · ${live.provider} · ${live.model}` +
        (live.truncated || missing > 0
          ? ` · PARTIAL — ${result.sections.length} of ${experts.length} specialists reported` +
            ` before the token ceiling. Raise max tokens in Conductor for the full panel.`
          : ` · all ${experts.length} specialists reported.`);

      return result;
    }

    return synthesizeOffline(data);
  });
