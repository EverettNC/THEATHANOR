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
import { formatRoomForModel } from "./streams";
import type { ConductorOverride } from "@/lib/conductor/types";

function normalizeRequest(input: {
  query: string;
  mode: "solo" | "team" | "full";
  expertId?: string;
  conductor?: ConductorOverride;
  photos?: { name: string; dataUrl: string }[];
  room?: { chamber: string; at: number; ambient: string };
}): ResearchRequest & {
  conductor?: ConductorOverride;
  photos?: { name: string; dataUrl: string }[];
  room?: { chamber: string; at: number; ambient: string };
} {
  const query = (input.query ?? "").trim().slice(0, 4000);
  const mode = input.mode === "solo" || input.mode === "full" ? input.mode : "team";
  const expertId = input.expertId as ExpertId | undefined;
  const photos = (input.photos ?? [])
    .filter((p) => p && typeof p.dataUrl === "string" && p.dataUrl.startsWith("data:image/"))
    .slice(0, 4);
  return {
    query,
    mode,
    expertId,
    conductor: input.conductor,
    photos,
    room: input.room,
  };
}

export const runResearch = createServerFn({ method: "POST" })
  .validator(
    (input: {
      query: string;
      mode: "solo" | "team" | "full";
      expertId?: string;
      conductor?: ConductorOverride;
      photos?: { name: string; dataUrl: string }[];
      room?: { chamber: string; at: number; ambient: string };
    }) => {
      if (!input || typeof input.query !== "string") {
        throw new Error("Query required");
      }
      return normalizeRequest(input);
    },
  )
  .handler(async ({ data }): Promise<ResearchResult> => {
    if (!data.query && !(data.photos && data.photos.length)) {
      throw new Error("Open a stream — word, sight, or the room");
    }

    const experts = pickExperts(data);
    const knowledge = searchKnowledge(data.query || "lab photograph", 8);
    const system = buildSystemPrompt(experts, knowledge);
    const photoNote = data.photos?.length
      ? `\n${data.photos.length} photograph(s) attached. Look at them. Do not invent details that are not in the image.`
      : "";
    const roomBlock = data.room ? `\n\n${formatRoomForModel(data.room)}` : "";
    const user = `Research from the compound — not one door.\n${data.query || "Look at the attached streams."}\n\nMode: ${data.mode}${
      data.expertId ? ` (focus expert: ${data.expertId})` : ""
    }${photoNote}${roomBlock}\nRespond with the required section structure.`;

    const live = await callModel(
      system,
      user,
      data.conductor,
      data.photos?.map((p) => ({ dataUrl: p.dataUrl })),
    );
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
