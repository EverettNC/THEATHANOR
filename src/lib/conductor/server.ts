import { createServerFn } from "@tanstack/react-start";
import { envKeyStatus, resolveProviders, type ResolvedProvider } from "./resolve.server";
import type { ConductorOverride } from "./types";

export type ProbeResult =
  | {
      ok: true;
      provider: string;
      model: string;
      latencyMs: number;
      sample: string;
    }
  | {
      ok: false;
      provider?: string;
      error: string;
      tried: string[];
    };

async function callChat(
  p: ResolvedProvider,
  system: string,
  user: string,
): Promise<{ content: string; truncated: boolean } | null> {
  try {
    const res = await fetch(`${p.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${p.apiKey}`,
      },
      body: JSON.stringify({
        model: p.model,
        temperature: 0.2,
        max_tokens: Math.min(p.maxTokens, 256),
        messages: [
          ...(p.noThink ? [{ role: "system", content: "/no_think" }] : []),
          { role: "system", content: system },
          { role: "user", content: user },
        ],
      }),
    });

    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      console.error(`[conductor] ${p.name} probe HTTP ${res.status}`, detail.slice(0, 300));
      return null;
    }

    const body = (await res.json()) as {
      choices?: {
        message?: { content?: string };
        finish_reason?: string;
      }[];
    };
    const content = body.choices?.[0]?.message?.content?.trim() ?? "";
    if (!content) return null;
    return {
      content,
      truncated: body.choices?.[0]?.finish_reason === "length",
    };
  } catch (err) {
    console.error(`[conductor] ${p.name} probe failed`, err);
    return null;
  }
}

export const getConductorEnvStatus = createServerFn({ method: "GET" }).handler(async () => {
  return envKeyStatus();
});

export const probeConductor = createServerFn({ method: "POST" })
  .validator((input: { conductor?: ConductorOverride }) => ({
    conductor: input?.conductor ?? null,
  }))
  .handler(async ({ data }): Promise<ProbeResult> => {
    const providers = resolveProviders(data.conductor);
    const tried: string[] = [];

    if (!providers.length) {
      return {
        ok: false,
        error:
          "No provider has an API key. Paste a key in Conductor or set NVIDIA_API_KEY / XAI_API_KEY on the server.",
        tried,
      };
    }

    for (const p of providers) {
      tried.push(`${p.name}:${p.model}`);
      const t0 = Date.now();
      const out = await callChat(
        p,
        "You are the Athanor Conductor probe. Reply in one short sentence.",
        "Confirm you are online for THE ATHANOR Product Lab. Say ready.",
      );
      if (out) {
        return {
          ok: true,
          provider: p.name,
          model: p.model,
          latencyMs: Date.now() - t0,
          sample: out.content.slice(0, 240),
        };
      }
    }

    return {
      ok: false,
      error: "All configured providers failed the probe.",
      tried,
    };
  });
