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
      /** Last failure detail (HTTP body snippet) — safe, no secrets */
      detail?: string;
    };

type CallOk = { content: string; truncated: boolean };
type CallErr = { error: string; status?: number };

async function callChat(
  p: ResolvedProvider,
  system: string,
  user: string,
): Promise<{ ok: true; data: CallOk } | { ok: false; err: CallErr }> {
  try {
    const body: Record<string, unknown> = {
      model: p.model,
      temperature: 0.2,
      max_tokens: Math.min(Math.max(p.maxTokens, 64), 256),
      messages: [
        ...(p.noThink ? [{ role: "system", content: "/no_think" }] : []),
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    };

    // Nemotron / NVIDIA thinking models: prefer clean content for probes
    if (p.name === "nvidia" || p.baseUrl.includes("nvidia.com")) {
      body.chat_template_kwargs = { enable_thinking: !p.noThink ? true : false };
    }

    const res = await fetch(`${p.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${p.apiKey}`,
      },
      body: JSON.stringify(body),
    });

    const raw = await res.text();
    if (!res.ok) {
      return {
        ok: false,
        err: {
          status: res.status,
          error: `HTTP ${res.status}: ${raw.slice(0, 280).replace(/\s+/g, " ")}`,
        },
      };
    }

    let parsed: {
      choices?: {
        message?: { content?: string; reasoning_content?: string };
        finish_reason?: string;
      }[];
    };
    try {
      parsed = JSON.parse(raw) as typeof parsed;
    } catch {
      return { ok: false, err: { error: "Invalid JSON from provider" } };
    }

    const choice = parsed.choices?.[0];
    const content =
      choice?.message?.content?.trim() ||
      choice?.message?.reasoning_content?.trim() ||
      "";
    if (!content) {
      return {
        ok: false,
        err: {
          error:
            "Empty model content (and no reasoning). Check model name and key scope.",
        },
      };
    }
    return {
      ok: true,
      data: {
        content,
        truncated: choice?.finish_reason === "length",
      },
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`[conductor] ${p.name} probe failed`, msg);
    return { ok: false, err: { error: `Network/fetch: ${msg}` } };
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
    const failures: string[] = [];

    if (!providers.length) {
      const env = envKeyStatus();
      return {
        ok: false,
        error:
          "No provider has a usable API key. Paste a real key in Conductor (not $NVIDIA_API_KEY), or put NVIDIA_API_KEY in project .env and restart the app.",
        tried,
        detail: `env nvidia=${env.nvidiaEnv} nebius=${env.nebiusEnv} xai=${env.xaiEnv}`,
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
      if (out.ok) {
        return {
          ok: true,
          provider: p.name,
          model: p.model,
          latencyMs: Date.now() - t0,
          sample: out.data.content.slice(0, 240),
        };
      }
      failures.push(`${p.name}: ${out.err.error}`);
    }

    return {
      ok: false,
      error: "All configured providers failed the probe.",
      tried,
      detail: failures.join(" · ").slice(0, 600),
    };
  });
