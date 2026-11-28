import { createServerFn } from "@tanstack/react-start";
import { envKeyStatus, resolveProviders, type ResolvedProvider } from "./resolve.server";
import { absorbKey, heldSlots, releaseKey } from "./key-drop";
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
    const isOpus5 =
      p.name === "opus5" || p.baseUrl.includes("api.anthropic.com");
    const maxTokens = Math.min(Math.max(p.maxTokens, 64), 256);

    if (isOpus5) {
      const res = await fetch(`${p.baseUrl.replace(/\/$/, "")}/messages`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": p.apiKey ?? "",
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: p.model,
          max_tokens: maxTokens,
          system,
          messages: [{ role: "user", content: user }],
        }),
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
      let parsed: { content?: { type?: string; text?: string }[] };
      try {
        parsed = JSON.parse(raw) as typeof parsed;
      } catch {
        return { ok: false, err: { error: "Invalid JSON from Opus 5" } };
      }
      const content =
        parsed.content?.map((block) => block.text ?? "").join("").trim() || "";
      if (!content) {
        return { ok: false, err: { error: "Empty Opus 5 content. Check model name and key." } };
      }
      return { ok: true, data: { content, truncated: false } };
    }

    const body: Record<string, unknown> = {
      model: p.model,
      temperature: 0.2,
      max_tokens: maxTokens,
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

/** Drop box: the key goes into this server's memory only. The reply names the slot, never the key. */
export const dropConductorKey = createServerFn({ method: "POST" })
  .validator((input: { id: string; key: string }) => {
    if (!input || typeof input.id !== "string" || typeof input.key !== "string") {
      throw new Error("Drop needs a slot and a key.");
    }
    return { id: input.id, key: input.key };
  })
  .handler(async ({ data }) => {
    const id = absorbKey(data.id, data.key);
    return { ok: true as const, id, held: heldSlots() };
  });

export const releaseConductorKey = createServerFn({ method: "POST" })
  .validator((input: { id: string }) => {
    if (!input || typeof input.id !== "string") throw new Error("Release needs a slot.");
    return { id: input.id };
  })
  .handler(async ({ data }) => {
    const was = releaseKey(data.id);
    return { ok: true as const, released: was, held: heldSlots() };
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
          "No provider has a key. Drop a real key in a Conductor drop box.",
        tried,
        detail: `env nvidia=${env.nvidiaEnv} nebius=${env.nebiusEnv} opus5=${env.opus5Env}`,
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
