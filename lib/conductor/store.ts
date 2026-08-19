import { create } from "zustand";
import { persist } from "zustand/middleware";
import { providerById, type ProviderId } from "./catalog";
import { cleanKey } from "./clean-key";

export interface ConductorSlot {
  id: string;
  name: string;
  enabled: boolean;
  provider: ProviderId;
  baseUrl: string;
  model: string;
  apiKey: string;
  maxTokens: number;
  noThink: boolean;
}

export interface SlotPayload {
  id: string;
  name: string;
  baseUrl: string;
  model: string;
  apiKey: string;
  maxTokens: number;
  noThink: boolean;
}

function slot(
  id: string,
  name: string,
  provider: ProviderId,
  model: string,
): ConductorSlot {
  const p = providerById(provider);
  return {
    id,
    name,
    enabled: true,
    provider,
    baseUrl: p.baseUrl,
    model,
    apiKey: "",
    maxTokens: 2800,
    noThink: true,
  };
}

const DEFAULT_SLOTS: ConductorSlot[] = [
  slot("lane-1", "NVIDIA Super", "nvidia", "nvidia/nemotron-3-super-120b-a12b"),
  slot("lane-2", "NVIDIA Ultra", "nvidia", "nvidia/nemotron-3-ultra-550b-a55b"),
  slot("lane-3", "NVIDIA Llama", "nvidia", "meta/llama-3.3-70b-instruct"),
];

interface ConductorState {
  slots: ConductorSlot[];
  forceOffline: boolean;
  lastTest: { at: number; ok: boolean; via: string; ms: number; note: string } | null;
  setForceOffline: (v: boolean) => void;
  patchSlot: (id: string, patch: Partial<ConductorSlot>) => void;
  setProvider: (id: string, provider: ProviderId) => void;
  setLastTest: (t: ConductorState["lastTest"]) => void;
  reset: () => void;
  livePayload: () => SlotPayload[];
}

export const useConductor = create<ConductorState>()(
  persist(
    (set, get) => ({
      slots: DEFAULT_SLOTS,
      forceOffline: false,
      lastTest: null,

      setForceOffline: (v) => set({ forceOffline: v }),

      patchSlot: (id, patch) =>
        set((s) => ({
          slots: s.slots.map((slot) =>
            slot.id === id
              ? {
                  ...slot,
                  ...patch,
                  apiKey: patch.apiKey !== undefined ? cleanKey(patch.apiKey) : slot.apiKey,
                }
              : slot,
          ),
        })),

      setProvider: (id, provider) => {
        const p = providerById(provider);
        set((s) => ({
          slots: s.slots.map((slot) =>
            slot.id === id
              ? {
                  ...slot,
                  provider,
                  baseUrl: p.baseUrl || slot.baseUrl,
                  model: p.models[0]?.id || slot.model,
                }
              : slot,
          ),
        }));
      },

      setLastTest: (t) => set({ lastTest: t }),

      reset: () => set({ slots: DEFAULT_SLOTS, forceOffline: false, lastTest: null }),

      livePayload: () => {
        const s = get();
        if (s.forceOffline) return [];
        return s.slots
          .filter((slot) => slot.enabled && slot.apiKey.trim() && slot.model.trim() && slot.baseUrl.trim())
          .map((slot) => ({
            id: slot.id,
            name: slot.name,
            baseUrl: slot.baseUrl.trim(),
            model: slot.model.trim(),
            apiKey: slot.apiKey.trim(),
            maxTokens: slot.maxTokens,
            noThink: slot.noThink,
          }));
      },
    }),
    { name: "wr-conductor-v1", partialize: (s) => ({ slots: s.slots, forceOffline: s.forceOffline }) },
  ),
);
