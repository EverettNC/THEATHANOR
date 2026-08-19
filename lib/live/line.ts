/** Live brains. NVIDIA first. No Grok. No Anthropic. Never log secrets. */

import { BLOCKED_HOSTS, chatUrl, isBlockedUrl } from "@/lib/conductor/catalog";
import { cleanKey } from "@/lib/conductor/clean-key";

export type LiveHit = { text: string; via: string };

export type SlotPayload = {
  id: string;
  name: string;
  baseUrl: string;
  model: string;
  apiKey: string;
  maxTokens: number;
  noThink: boolean;
};

function envSlots(): SlotPayload[] {
  const out: SlotPayload[] = [];
  const one = process.env.NVIDIA_API_KEY?.trim();
  const two = process.env.NVIDIA_API_KEY_2?.trim();
  const three = process.env.NVIDIA_API_KEY_3?.trim();
  if (one) {
    out.push({
      id: "env-1",
      name: "env NVIDIA 1",
      baseUrl: "https://integrate.api.nvidia.com/v1",
      model: process.env.NVIDIA_MODEL || "nvidia/nemotron-3-super-120b-a12b",
      apiKey: one,
      maxTokens: 2800,
      noThink: true,
    });
  }
  if (two) {
    out.push({
      id: "env-2",
      name: "env NVIDIA 2",
      baseUrl: "https://integrate.api.nvidia.com/v1",
      model: process.env.NVIDIA_MODEL_2 || "nvidia/nemotron-3-ultra-550b-a55b",
      apiKey: two,
      maxTokens: 2800,
      noThink: true,
    });
  }
  if (three) {
    out.push({
      id: "env-3",
      name: "env NVIDIA 3",
      baseUrl: "https://integrate.api.nvidia.com/v1",
      model: process.env.NVIDIA_MODEL_3 || "meta/llama-3.3-70b-instruct",
      apiKey: three,
      maxTokens: 2800,
      noThink: true,
    });
  }
  return out;
}

function sanitizeSlots(input: SlotPayload[] | undefined): SlotPayload[] {
  if (!Array.isArray(input)) return [];
  const out: SlotPayload[] = [];
  for (const raw of input.slice(0, 6)) {
    if (!raw || typeof raw !== "object") continue;
    const apiKey = cleanKey(String(raw.apiKey ?? ""));
    const baseUrl = String(raw.baseUrl ?? "").trim();
    const model = String(raw.model ?? "").trim();
    if (!apiKey || !baseUrl || !model) continue;
    if (isBlockedUrl(baseUrl)) continue;
    if (apiKey.length > 800 || model.length > 160) continue;
    out.push({
      id: String(raw.id ?? "slot").slice(0, 40),
      name: String(raw.name ?? "lane").slice(0, 40),
      baseUrl,
      model,
      apiKey,
      maxTokens: Math.min(8000, Math.max(256, Number(raw.maxTokens) || 2800)),
      noThink: Boolean(raw.noThink),
    });
  }
  return out;
}

type ChatResult =
  | { ok: true; text: string }
  | { ok: false; status: number; detail: string };

async function chat(
  slot: SlotPayload,
  system: string,
  messages: { role: string; content: string }[],
  maxTokens: number,
): Promise<ChatResult> {
  const url = chatUrl(slot.baseUrl);
  if (!url || isBlockedUrl(url)) return { ok: false, status: 0, detail: "Bad URL." };
  const apiKey = cleanKey(slot.apiKey);
  if (!apiKey) return { ok: false, status: 0, detail: "No key in this lane. Paste did not stick." };

  const body: Record<string, unknown> = {
    model: slot.model,
    temperature: 0.35,
    max_tokens: Math.min(slot.maxTokens, maxTokens),
    messages: [{ role: "system", content: system }, ...messages],
    stream: false,
  };
  if (slot.noThink) {
    body.chat_template_kwargs = { enable_thinking: false };
  }

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(body),
    });
    const raw = await res.text();
    if (!res.ok) {
      let detail = raw.slice(0, 240);
      try {
        const j = JSON.parse(raw) as { detail?: string; title?: string; message?: string };
        detail = j.detail || j.message || j.title || detail;
      } catch {
        /* plain text */
      }
      console.error("[conductor]", slot.name, res.status);
      return { ok: false, status: res.status, detail: String(detail).slice(0, 240) };
    }
    const json = JSON.parse(raw) as { choices?: { message?: { content?: string } }[] };
    const text = json.choices?.[0]?.message?.content?.trim() || "";
    if (!text) return { ok: false, status: res.status, detail: "Empty reply from the model." };
    return { ok: true, text };
  } catch {
    console.error("[conductor] fetch failed", slot.name);
    return { ok: false, status: 0, detail: "Network failed reaching the provider." };
  }
}

function explainFail(status: number, detail: string, key: string) {
  const nim = cleanKey(key).startsWith("nvapi-");
  if (status === 401 || /authentication required|authentication failed|unauthorized/i.test(detail)) {
    if (!nim) {
      return "NVIDIA said authentication failed. This is not a NIM key. Get one at build.nvidia.com — it starts with nvapi-. NGC / nvcr.io keys will not work here.";
    }
    return `NVIDIA rejected the key (${status}). ${detail}. Generate a new NIM key at build.nvidia.com and paste only the key — no Bearer, no quotes.`;
  }
  if (status === 403) {
    return `NVIDIA forbade this call (${detail}). Key may be valid but this model is not enabled on that key. Try Super first.`;
  }
  if (status === 404) {
    return `Model not found on that endpoint. Check the model id.`;
  }
  if (status === 429) {
    return "NVIDIA rate-limited this key. Wait and retry, or use another lane.";
  }
  return detail || `Provider ${status || "down"}.`;
}

export async function callLive(
  system: string,
  messages: { role: "user" | "assistant"; content: string }[],
  maxTokens = 1600,
  pasted?: SlotPayload[],
): Promise<LiveHit | null> {
  const chain = [...sanitizeSlots(pasted), ...envSlots()];
  const seen = new Set<string>();
  for (const slot of chain) {
    const key = `${slot.baseUrl}|${slot.model}|${slot.id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const hit = await chat(slot, system, messages, maxTokens);
    if (hit.ok) return { text: hit.text, via: slot.name };
  }
  return null;
}

export async function pingSlot(slot: SlotPayload): Promise<{ ok: boolean; ms: number; note: string; via: string }> {
  const started = Date.now();
  if (isBlockedUrl(slot.baseUrl) || BLOCKED_HOSTS.some((h) => slot.baseUrl.includes(h))) {
    return { ok: false, ms: 0, note: "Blocked host. No Grok. No Anthropic.", via: slot.name };
  }
  const hit = await chat(
    slot,
    "Reply with the single word READY.",
    [{ role: "user", content: "ping" }],
    16,
  );
  const ms = Date.now() - started;
  if (hit.ok) return { ok: true, ms, note: `Live · ${slot.model} · ${ms}ms`, via: slot.name };
  return { ok: false, ms, note: explainFail(hit.status, hit.detail, slot.apiKey), via: slot.name };
}

export function lineStatus() {
  return {
    nvidia: Boolean(process.env.NVIDIA_API_KEY),
    nvidia2: Boolean(process.env.NVIDIA_API_KEY_2),
    nvidia3: Boolean(process.env.NVIDIA_API_KEY_3),
    grok: false,
    anthropic: false,
  };
}
