/**
 * Server-only: merge Conductor UI override with process.env defaults.
 * Keys from the client win when present; otherwise env.
 */

import type { ConductorOverride, ProviderId } from "./types";
import {
  DEFAULT_NVIDIA_MODEL,
  DEFAULT_NVIDIA_URL,
  DEFAULT_XAI_MODEL,
  DEFAULT_XAI_URL,
} from "./types";

export interface ResolvedProvider {
  name: string;
  baseUrl: string;
  apiKey: string | undefined;
  model: string;
  noThink: boolean;
  maxTokens: number;
}

const NVIDIA_THINKING = process.env.NVIDIA_THINKING === "on";

function envProviders(): ResolvedProvider[] {
  return [
    {
      name: "nvidia",
      baseUrl: process.env.NVIDIA_BASE_URL ?? DEFAULT_NVIDIA_URL,
      apiKey: process.env.NVIDIA_API_KEY,
      model: process.env.NVIDIA_MODEL ?? DEFAULT_NVIDIA_MODEL,
      noThink: !NVIDIA_THINKING,
      maxTokens: Number(process.env.NVIDIA_MAX_TOKENS) || (NVIDIA_THINKING ? 12000 : 8000),
    },
    {
      name: "xai",
      baseUrl: process.env.XAI_BASE_URL ?? DEFAULT_XAI_URL,
      apiKey: process.env.XAI_API_KEY,
      model: process.env.XAI_MODEL ?? DEFAULT_XAI_MODEL,
      noThink: false,
      maxTokens: 2800,
    },
  ];
}

export function resolveProviders(override?: ConductorOverride | null): ResolvedProvider[] {
  if (override?.forceOffline) return [];

  const env = envProviders();
  const envByName = new Map(env.map((p) => [p.name, p]));

  if (!override?.providers?.length) {
    return env.filter((p) => p.apiKey);
  }

  const order =
    override.order?.filter((id) => id !== "offline") ??
    (["nvidia", "xai", "custom"] as ProviderId[]);

  const byId = new Map(
    override.providers.filter((p) => p.enabled).map((p) => [p.id, p]),
  );

  const resolved: ResolvedProvider[] = [];

  for (const id of order) {
    if (id === "offline") continue;
    const slot = byId.get(id);
    if (!slot) continue;

    const envFallback = envByName.get(id === "custom" ? "" : id);
    const apiKey = (slot.apiKey?.trim() || envFallback?.apiKey || "").trim() || undefined;
    if (!apiKey) continue;

    resolved.push({
      name: id,
      baseUrl: (slot.baseUrl || envFallback?.baseUrl || DEFAULT_NVIDIA_URL).replace(/\/$/, ""),
      apiKey,
      model: slot.model || envFallback?.model || "unknown",
      noThink: slot.noThink ?? envFallback?.noThink ?? false,
      maxTokens: slot.maxTokens ?? envFallback?.maxTokens ?? 4000,
    });
  }

  // If override left nothing usable, fall back to env
  if (!resolved.length) {
    return env.filter((p) => p.apiKey);
  }

  return resolved;
}

export function envKeyStatus() {
  return {
    nvidiaEnv: Boolean(process.env.NVIDIA_API_KEY),
    xaiEnv: Boolean(process.env.XAI_API_KEY),
    nvidiaModel: process.env.NVIDIA_MODEL ?? DEFAULT_NVIDIA_MODEL,
    xaiModel: process.env.XAI_MODEL ?? DEFAULT_XAI_MODEL,
  };
}
