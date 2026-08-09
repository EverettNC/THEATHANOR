/** Conductor — Everett controls which brain the compound talks to. */

export type ProviderId = "nvidia" | "xai" | "custom" | "offline";

export interface ProviderSlot {
  id: ProviderId;
  /** Shown in UI */
  label: string;
  enabled: boolean;
  baseUrl: string;
  model: string;
  /**
   * API key override. Empty = use server env (NVIDIA_API_KEY / XAI_API_KEY).
   * Stored only in this browser (localStorage). Sent to our server with each call.
   */
  apiKey: string;
  maxTokens: number;
  /** NVIDIA-style: send /no_think so content stays clean */
  noThink: boolean;
}

export interface ConductorConfig {
  /** Priority order of provider ids (first with a key wins) */
  order: ProviderId[];
  slots: Record<Exclude<ProviderId, "offline">, ProviderSlot>;
  /** Force offline lab-knowledge only */
  forceOffline: boolean;
  /** Use live model for Product Lab narrative notes (optional later) */
  liveLabAssist: boolean;
  updatedAt: number;
}

export const DEFAULT_NVIDIA_URL = "https://integrate.api.nvidia.com/v1";
export const DEFAULT_XAI_URL = "https://api.x.ai/v1";
export const DEFAULT_NVIDIA_MODEL = "nvidia/nemotron-3-ultra-550b-a55b";
export const DEFAULT_XAI_MODEL = "grok-4.5";

export function defaultConductorConfig(): ConductorConfig {
  return {
    order: ["nvidia", "xai", "custom"],
    forceOffline: false,
    liveLabAssist: false,
    updatedAt: Date.now(),
    slots: {
      nvidia: {
        id: "nvidia",
        label: "NVIDIA NIM",
        enabled: true,
        baseUrl: DEFAULT_NVIDIA_URL,
        model: DEFAULT_NVIDIA_MODEL,
        apiKey: "",
        maxTokens: 8000,
        noThink: true,
      },
      xai: {
        id: "xai",
        label: "xAI Grok",
        enabled: true,
        baseUrl: DEFAULT_XAI_URL,
        model: DEFAULT_XAI_MODEL,
        apiKey: "",
        maxTokens: 2800,
        noThink: false,
      },
      custom: {
        id: "custom",
        label: "Custom OpenAI-compatible",
        enabled: false,
        baseUrl: "http://127.0.0.1:11434/v1",
        model: "llama3.2",
        apiKey: "ollama",
        maxTokens: 4000,
        noThink: false,
      },
    },
  };
}

/** Payload sent with research / test calls (never logged in full) */
export interface ConductorOverride {
  forceOffline?: boolean;
  order?: ProviderId[];
  providers?: {
    id: ProviderId;
    enabled: boolean;
    baseUrl: string;
    model: string;
    apiKey?: string;
    maxTokens?: number;
    noThink?: boolean;
  }[];
}

export function configToOverride(cfg: ConductorConfig): ConductorOverride {
  if (cfg.forceOffline) return { forceOffline: true };
  return {
    forceOffline: false,
    order: cfg.order,
    providers: (["nvidia", "xai", "custom"] as const)
      .filter((id) => cfg.slots[id].enabled)
      .map((id) => {
        const s = cfg.slots[id];
        return {
          id,
          enabled: s.enabled,
          baseUrl: s.baseUrl.trim(),
          model: s.model.trim(),
          apiKey: s.apiKey.trim() || undefined,
          maxTokens: s.maxTokens,
          noThink: s.noThink,
        };
      }),
  };
}
