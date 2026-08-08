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

/**
 * Inference providers, in priority order.
 *
 * All of these speak the OpenAI /v1/chat/completions shape, so switching
 * providers is a base-URL + model swap — nothing else in the lab changes.
 *
 * NVIDIA NIM (build.nvidia.com) is primary: free developer tier, no card,
 * OpenAI-compatible, and the same account that carries DGX Cloud access.
 */
interface Provider {
  name: string;
  baseUrl: string;
  apiKey: string | undefined;
  model: string;
  /**
   * Reasoning models (Nemotron 3 Ultra, etc.) spend the token budget thinking
   * out loud and return deliberation in `content` instead of the brief — which
   * breaks the `##` section parser downstream. `/no_think` keeps reasoning in
   * the separate `reasoning_content` field and leaves `content` clean.
   *
   * Set NVIDIA_THINKING=on to let the model reason (raise maxTokens if you do).
   */
  noThink: boolean;
  maxTokens: number;
}

const NVIDIA_THINKING = process.env.NVIDIA_THINKING === "on";

function providers(): Provider[] {
  return [
    {
      name: "nvidia",
      baseUrl: process.env.NVIDIA_BASE_URL ?? "https://integrate.api.nvidia.com/v1",
      apiKey: process.env.NVIDIA_API_KEY,
      model: process.env.NVIDIA_MODEL ?? "nvidia/nemotron-3-ultra-550b-a55b",
      noThink: !NVIDIA_THINKING,
      /**
       * Measured: 2800 tokens produced only 3 of 8 expert sections before the
       * ceiling cut it off (~30 tok/s, ~92s). Eight sections plus summary,
       * open questions, and experiments needs roughly 8000.
       */
      maxTokens: Number(process.env.NVIDIA_MAX_TOKENS) || (NVIDIA_THINKING ? 12000 : 8000),
    },
    {
      name: "xai",
      baseUrl: process.env.XAI_BASE_URL ?? "https://api.x.ai/v1",
      apiKey: process.env.XAI_API_KEY,
      model: process.env.XAI_MODEL ?? "grok-4.5",
      noThink: false,
      maxTokens: 2800,
    },
  ];
}

interface ModelReply {
  content: string;
  provider: string;
  model: string;
  /** Response hit max_tokens — later expert sections may be missing. */
  truncated: boolean;
}

async function callProvider(
  p: Provider,
  system: string,
  user: string,
): Promise<ModelReply | null> {
  try {
    const res = await fetch(`${p.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${p.apiKey}`,
      },
      body: JSON.stringify({
        model: p.model,
        temperature: 0.4,
        max_tokens: p.maxTokens,
        messages: [
          ...(p.noThink ? [{ role: "system", content: "/no_think" }] : []),
          { role: "system", content: system },
          { role: "user", content: user },
        ],
      }),
    });

    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      console.error(
        `[research] ${p.name} (${p.model}) HTTP ${res.status} — falling back. ${detail.slice(0, 500)}`,
      );
      return null;
    }

    const body = (await res.json()) as {
      choices?: {
        message?: { content?: string; reasoning_content?: string };
        finish_reason?: string;
      }[];
      usage?: { completion_tokens?: number };
    };

    const choice = body.choices?.[0];
    const content = choice?.message?.content ?? null;
    const truncated = choice?.finish_reason === "length";

    if (truncated) {
      console.warn(
        `[research] ${p.name} (${p.model}) hit the token ceiling ` +
          `(max_tokens=${p.maxTokens}). Brief may be missing later experts — ` +
          `raise NVIDIA_MAX_TOKENS. Serving what came back, flagged as partial.`,
      );
    }

    if (!content?.trim()) {
      const reasoned = choice?.message?.reasoning_content?.trim();
      console.error(
        `[research] ${p.name} (${p.model}) returned empty content` +
          (reasoned ? " (reasoning only — model never emitted an answer)" : "") +
          " — falling back.",
      );
      return null;
    }

    console.info(
      `[research] live brief via ${p.name} (${p.model}), ` +
        `${body.usage?.completion_tokens ?? "?"} tokens, thinking=${p.noThink ? "off" : "on"}` +
        `${truncated ? ", TRUNCATED" : ""}.`,
    );
    return { content, provider: p.name, model: p.model, truncated };
  } catch (err) {
    console.error(`[research] ${p.name} (${p.model}) request failed — falling back.`, err);
    return null;
  }
}

/**
 * Try each configured provider in order. Returns null only when every
 * provider is unconfigured or failed — the caller then renders the
 * offline lab-knowledge brief, which the UI stamps "Lab knowledge".
 */
async function callModel(system: string, user: string): Promise<ModelReply | null> {
  const configured = providers().filter((p) => p.apiKey);

  if (!configured.length) {
    console.warn(
      "[research] No inference provider configured (set NVIDIA_API_KEY or XAI_API_KEY). " +
        "Serving offline lab-knowledge synthesis.",
    );
    return null;
  }

  for (const p of configured) {
    const out = await callProvider(p, system, user);
    if (out) return out;
  }

  console.error("[research] All configured providers failed. Serving offline synthesis.");
  return null;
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

    const live = await callModel(system, user);
    if (live) {
      const result = parseModelResponse(live.content, experts, knowledge, data.query);

      // Tell the truth on the face of the brief: which model wrote it, and
      // whether every expert actually got a turn before the ceiling hit.
      const missing = experts.length - result.sections.length;
      result.modelNote =
        `Live brief · ${live.provider} · ${live.model}` +
        (live.truncated || missing > 0
          ? ` · PARTIAL — ${result.sections.length} of ${experts.length} specialists reported` +
            ` before the token ceiling. Raise NVIDIA_MAX_TOKENS for the full panel.`
          : ` · all ${experts.length} specialists reported.`);

      return result;
    }

    return synthesizeOffline(data);
  });
