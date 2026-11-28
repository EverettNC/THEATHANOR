/** Conductor — Everett controls which brain the compound talks to. */

export type ProviderId =
  | "nvidia"
  | "nvidia2"
  | "nebius"
  | "opus5"
  | "custom"
  | "offline";

export const PROVIDER_SLOT_IDS = [
  "nvidia",
  "nvidia2",
  "nebius",
  "opus5",
  "custom",
] as const;

export interface ProviderSlot {
  id: ProviderId;
  /** Shown in UI */
  label: string;
  enabled: boolean;
  baseUrl: string;
  model: string;
  /**
   * Never a real secret at rest. Real keys go through the drop box (key-drop.ts) into
   * server memory only. This field carries only a non-secret placeholder such as
   * "ollama" for a local slot, and is stripped before anything is written to this browser.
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
/** Default live brain — Super. Ultra is heavy only. */
export const DEFAULT_NVIDIA_MODEL = "nvidia/nemotron-3-super-120b-a12b";
/** Heavy only — same NIM key */
export const DEFAULT_NVIDIA_MODEL_2 = "nvidia/nemotron-3-ultra-550b-a55b";
export const DEFAULT_NEBIUS_URL = "https://api.studio.nebius.com/v1";
/** Open-weight workhorse on Nebius Studio — change in Conductor if they issued you another. */
export const DEFAULT_NEBIUS_MODEL = "meta-llama/Llama-3.3-70B-Instruct";
export const DEFAULT_OPUS5_URL = "https://api.anthropic.com/v1";
/** Claude family seat — model field is the drop-box, change if Anthropic ships another id. */
export const DEFAULT_OPUS5_MODEL = "claude-opus-4-5";

export function defaultConductorConfig(): ConductorConfig {
  return {
    order: ["nvidia", "nvidia2", "nebius", "opus5", "custom"],
    forceOffline: false,
    liveLabAssist: false,
    updatedAt: Date.now(),
    slots: {
      nvidia: {
        id: "nvidia",
        label: "NVIDIA Super",
        enabled: true,
        baseUrl: DEFAULT_NVIDIA_URL,
        model: DEFAULT_NVIDIA_MODEL,
        apiKey: "",
        maxTokens: 8000,
        noThink: true,
      },
      nvidia2: {
        id: "nvidia2",
        label: "NVIDIA Ultra · heavy",
        enabled: true,
        baseUrl: DEFAULT_NVIDIA_URL,
        model: DEFAULT_NVIDIA_MODEL_2,
        apiKey: "",
        maxTokens: 8000,
        noThink: true,
      },
      nebius: {
        id: "nebius",
        label: "Nebius Studio",
        enabled: false,
        baseUrl: DEFAULT_NEBIUS_URL,
        model: DEFAULT_NEBIUS_MODEL,
        apiKey: "",
        maxTokens: 4000,
        noThink: false,
      },
      opus5: {
        id: "opus5",
        label: "Opus 5 · Claude family",
        enabled: false,
        baseUrl: DEFAULT_OPUS5_URL,
        model: DEFAULT_OPUS5_MODEL,
        apiKey: "",
        maxTokens: 8000,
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
    providers: PROVIDER_SLOT_IDS.filter((id) => cfg.slots[id]?.enabled)
      .map((id) => {
        const s = cfg.slots[id];
        return {
          id,
          enabled: s.enabled,
          baseUrl: s.baseUrl.trim(),
          model: s.model.trim(),
          apiKey: (s.apiKey ?? "").trim() || undefined,
          maxTokens: s.maxTokens,
          noThink: s.noThink,
        };
      }),
  };
}

/**
 * The config as it may be written to this browser: every apiKey removed.
 * Removed, not blanked, so a slot's non-secret default (local Ollama) comes back on load.
 */
export function stripKeys(cfg: ConductorConfig): ConductorConfig {
  const slots = {} as ConductorConfig["slots"];
  for (const id of PROVIDER_SLOT_IDS) {
    const { apiKey: _drop, ...rest } = cfg.slots[id];
    slots[id] = rest as ProviderSlot;
  }
  return { ...cfg, slots };
}

/**
 * Keys an older Athanor left in browser storage, so they can be dropped into the
 * server once and then wiped from the browser. Defaults that are not secrets are skipped.
 */
export function legacyKeys(cfg: ConductorConfig): { id: (typeof PROVIDER_SLOT_IDS)[number]; key: string }[] {
  const fresh = defaultConductorConfig();
  const out: { id: (typeof PROVIDER_SLOT_IDS)[number]; key: string }[] = [];
  for (const id of PROVIDER_SLOT_IDS) {
    const key = cfg.slots[id]?.apiKey?.trim();
    if (key && key !== fresh.slots[id].apiKey) out.push({ id, key });
  }
  return out;
}
