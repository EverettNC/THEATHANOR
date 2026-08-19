import { createServerFn } from "@tanstack/react-start";
import {
  buildSystemPrompt,
  parseModelResponse,
  pickExperts,
  synthesizeOffline,
  type ResearchRequest,
  type ResearchResult,
} from "./synthesize";
import { callLive, type SlotPayload } from "@/lib/live/line";
import { searchKnowledge } from "./knowledge";
import type { ExpertId } from "./experts";

function normalizeRequest(input: {
  query: string;
  mode: "solo" | "team" | "full";
  expertId?: string;
}): ResearchRequest {
  const query = (input.query ?? "").trim().slice(0, 4000);
  const mode = input.mode === "solo" || input.mode === "full" ? input.mode : "team";
  const expertId = input.expertId as ExpertId | undefined;
  return { query, mode, expertId };
}

export const runResearch = createServerFn({ method: "POST" })
  .validator((input: {
    query: string;
    mode: "solo" | "team" | "full";
    expertId?: string;
    slots?: SlotPayload[];
  }) => {
    if (!input || typeof input.query !== "string") {
      throw new Error("Query required");
    }
    return { ...normalizeRequest(input), slots: Array.isArray(input.slots) ? input.slots.slice(0, 6) : [] };
  })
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

    const live = await callLive(system, [{ role: "user", content: user }], 2800, data.slots);
    if (live) {
      const parsed = parseModelResponse(live.text, experts, knowledge, data.query);
      return { ...parsed, usedLiveModel: true, modelNote: live.via };
    }

    return synthesizeOffline(data);
  });
