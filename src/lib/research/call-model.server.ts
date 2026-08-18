/**
 * Shared OpenAI-compatible chat path for research + conductor.
 */

import {
  resolveProviders,
  type ResolvedProvider,
} from "@/lib/conductor/resolve.server";
import type { ConductorOverride } from "@/lib/conductor/types";

export interface ModelReply {
  content: string;
  provider: string;
  model: string;
  truncated: boolean;
}

export type ModelImage = { dataUrl: string };

export async function callProvider(
  p: ResolvedProvider,
  system: string,
  user: string,
  maxTokens?: number,
  images?: ModelImage[],
): Promise<ModelReply | null> {
  const tokens = maxTokens ?? p.maxTokens;
  try {
    const userContent =
      images && images.length > 0
        ? [
            { type: "text", text: user },
            ...images.map((img) => ({
              type: "image_url",
              image_url: { url: img.dataUrl },
            })),
          ]
        : user;

    const payload: Record<string, unknown> = {
      model: p.model,
      temperature: 0.4,
      max_tokens: tokens,
      messages: [
        ...(p.noThink ? [{ role: "system", content: "/no_think" }] : []),
        { role: "system", content: system },
        { role: "user", content: userContent },
      ],
    };
    if (p.name === "nvidia" || p.baseUrl.includes("nvidia.com")) {
      payload.chat_template_kwargs = { enable_thinking: p.noThink ? false : true };
    }

    const res = await fetch(`${p.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${p.apiKey}`,
      },
      body: JSON.stringify(payload),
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
        `[research] ${p.name} (${p.model}) hit the token ceiling (max_tokens=${tokens}).`,
      );
    }

    if (!content?.trim()) {
      const reasoned = choice?.message?.reasoning_content?.trim();
      console.error(
        `[research] ${p.name} (${p.model}) returned empty content` +
          (reasoned ? " (reasoning only)" : "") +
          " — falling back.",
      );
      return null;
    }

    console.info(
      `[research] live via ${p.name} (${p.model}), ` +
        `${body.usage?.completion_tokens ?? "?"} tokens` +
        `${truncated ? ", TRUNCATED" : ""}.`,
    );
    return { content, provider: p.name, model: p.model, truncated };
  } catch (err) {
    console.error(`[research] ${p.name} (${p.model}) request failed — falling back.`, err);
    return null;
  }
}

export async function callModel(
  system: string,
  user: string,
  conductor?: ConductorOverride | null,
  images?: ModelImage[],
): Promise<ModelReply | null> {
  const configured = resolveProviders(conductor);

  if (!configured.length) {
    console.warn(
      "[research] No inference provider configured. Serving offline lab-knowledge synthesis.",
    );
    return null;
  }

  for (const p of configured) {
    const out = await callProvider(p, system, user, undefined, images);
    if (out) return out;
  }

  console.error("[research] All configured providers failed. Serving offline synthesis.");
  return null;
}
