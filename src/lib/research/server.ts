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

async function callGrok(system: string, user: string): Promise<string | null> {
  const apiKey = process.env.XAI_API_KEY;
  if (!apiKey) return null;

  try {
    const res = await fetch("https://api.x.ai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "grok-4.5",
        temperature: 0.4,
        max_tokens: 2800,
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
      }),
    });
    if (!res.ok) {
      console.error("[research] xAI error", res.status, await res.text().catch(() => ""));
      return null;
    }
    const body = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    return body.choices?.[0]?.message?.content ?? null;
  } catch (err) {
    console.error("[research] xAI fetch failed", err);
    return null;
  }
}

export const runResearch = createServerFn({ method: "POST" })
  .validator((input: { query: string; mode: "solo" | "team" | "full"; expertId?: string }) => {
    if (!input || typeof input.query !== "string") {
      throw new Error("Query required");
    }
    return normalizeRequest(input);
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

    const live = await callGrok(system, user);
    if (live) {
      return parseModelResponse(live, experts, knowledge, data.query);
    }

    return synthesizeOffline(data);
  });
