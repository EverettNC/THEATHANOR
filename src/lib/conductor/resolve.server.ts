/**
 * Server-only: merge Conductor UI override with process.env defaults.
 * Keys from the client win when present; otherwise env.
 */

import type { ConductorOverride, ProviderId } from "./types";
import {
  DEFAULT_NEBIUS_MODEL,
  DEFAULT_NEBIUS_URL,
  DEFAULT_NVIDIA_MODEL,
  DEFAULT_NVIDIA_MODEL_2,
  DEFAULT_NVIDIA_URL,
  DEFAULT_OPUS5_MODEL,
  DEFAULT_OPUS5_URL,
  PROVIDER_SLOT_IDS,
} from "./types";
import { ensureServerEnv, nvidiaKeySource, sanitizeApiKey } from "./load-env.server";
import { heldKey, heldSlots } from "./key-drop";

/** A local model server (Ollama) needs no key; it gets the placeholder it expects. */
function isLoopback(url: string | undefined): boolean {
  return Boolean(url && /^https?:\/\/(127\.0\.0\.1|localhost|\[::1\])(:|\/|$)/i.test(url));
}

export interface ResolvedProvider {
  name: string;
  baseUrl: string;
  apiKey: string | undefined;
  model: string;
  noThink: boolean;
  maxTokens: number;
}

function envProviders(): ResolvedProvider[] {
  ensureServerEnv();
  const thinkingOn = process.env.NVIDIA_THINKING === "on";
  return [
    {
      name: "nvidia",
      baseUrl: process.env.NVIDIA_BASE_URL ?? DEFAULT_NVIDIA_URL,
      apiKey: heldKey("nvidia") || sanitizeApiKey(process.env.NVIDIA_API_KEY),
      model: process.env.NVIDIA_MODEL ?? DEFAULT_NVIDIA_MODEL,
      noThink: !thinkingOn,
      maxTokens: Number(process.env.NVIDIA_MAX_TOKENS) || (thinkingOn ? 12000 : 8000),
    },
    {
      name: "nvidia2",
      baseUrl: process.env.NVIDIA_BASE_URL ?? DEFAULT_NVIDIA_URL,
      apiKey:
        heldKey("nvidia2") ||
        heldKey("nvidia") ||
        sanitizeApiKey(process.env.NVIDIA_API_KEY_2) ||
        sanitizeApiKey(process.env.NVIDIA_API_KEY),
      model: process.env.NVIDIA_MODEL_2 ?? DEFAULT_NVIDIA_MODEL_2,
      noThink: !thinkingOn,
      maxTokens: Number(process.env.NVIDIA_MAX_TOKENS_2) || 6000,
    },
    {
      name: "nebius",
      baseUrl: process.env.NEBIUS_BASE_URL ?? DEFAULT_NEBIUS_URL,
      apiKey: heldKey("nebius") || sanitizeApiKey(process.env.NEBIUS_API_KEY),
      model: process.env.NEBIUS_MODEL ?? DEFAULT_NEBIUS_MODEL,
      noThink: false,
      maxTokens: Number(process.env.NEBIUS_MAX_TOKENS) || 4000,
    },
    {
      name: "opus5",
      baseUrl: process.env.OPUS5_BASE_URL ?? DEFAULT_OPUS5_URL,
      apiKey:
        heldKey("opus5") ||
        sanitizeApiKey(process.env.OPUS5_API_KEY || process.env.ANTHROPIC_API_KEY),
      model: process.env.OPUS5_MODEL ?? DEFAULT_OPUS5_MODEL,
      noThink: false,
      maxTokens: Number(process.env.OPUS5_MAX_TOKENS) || 8000,
    },
  ];
}

export function resolveProviders(override?: ConductorOverride | null): ResolvedProvider[] {
  ensureServerEnv();
  if (override?.forceOffline) return [];

  const env = envProviders();
  const envByName = new Map(env.map((p) => [p.name, p]));

  if (!override?.providers?.length) {
    return env.filter((p) => p.apiKey);
  }

  const order =
    override.order?.filter((id) => id !== "offline") ??
    ([...PROVIDER_SLOT_IDS] as ProviderId[]);

  const byId = new Map(
    override.providers.filter((p) => p.enabled).map((p) => [p.id, p]),
  );

  const resolved: ResolvedProvider[] = [];

  for (const id of order) {
    if (id === "offline") continue;
    const slot = byId.get(id);
    if (!slot) continue;

    const envFallback = envByName.get(
      id === "custom" ? "" : id === "nvidia2" ? "nvidia2" : id,
    );
    const nvidiaKey = sanitizeApiKey(envByName.get("nvidia")?.apiKey);
    const slotKey = sanitizeApiKey(slot.apiKey);
    const baseUrl = (slot.baseUrl || envFallback?.baseUrl || DEFAULT_NVIDIA_URL).replace(/\/$/, "");
    const apiKey =
      slotKey ||
      heldKey(id) ||
      sanitizeApiKey(envFallback?.apiKey) ||
      (id === "nvidia" || id === "nvidia2" ? nvidiaKey : undefined) ||
      (isLoopback(baseUrl) ? "ollama" : undefined);
    if (!apiKey) continue;

    resolved.push({
      name: id,
      baseUrl,
      apiKey,
      model: slot.model || envFallback?.model || "unknown",
      noThink: slot.noThink ?? envFallback?.noThink ?? false,
      maxTokens: slot.maxTokens ?? envFallback?.maxTokens ?? 4000,
    });
  }

  if (!resolved.length) {
    return env.filter((p) => p.apiKey);
  }

  return resolved;
}

export function envKeyStatus() {
  ensureServerEnv();
  return {
    /** Slots whose key was dropped into this server. Names only. */
    held: heldSlots(),
    nvidiaEnv: Boolean(sanitizeApiKey(process.env.NVIDIA_API_KEY)),
    nvidiaSource: nvidiaKeySource(),
    nebiusEnv: Boolean(sanitizeApiKey(process.env.NEBIUS_API_KEY)),
    opus5Env: Boolean(
      sanitizeApiKey(process.env.OPUS5_API_KEY || process.env.ANTHROPIC_API_KEY),
    ),
    nvidiaModel: process.env.NVIDIA_MODEL ?? DEFAULT_NVIDIA_MODEL,
    nvidiaModel2: process.env.NVIDIA_MODEL_2 ?? DEFAULT_NVIDIA_MODEL_2,
    nebiusModel: process.env.NEBIUS_MODEL ?? DEFAULT_NEBIUS_MODEL,
    opus5Model: process.env.OPUS5_MODEL ?? DEFAULT_OPUS5_MODEL,
  };
}
