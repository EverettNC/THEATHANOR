import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  configToOverride,
  defaultConductorConfig,
  legacyKeys,
  stripKeys,
  type ConductorConfig,
  type ConductorOverride,
  type ProviderId,
  PROVIDER_SLOT_IDS,
  type ProviderSlot,
} from "./types";

interface ConductorState {
  config: ConductorConfig;
  setConfig: (patch: Partial<ConductorConfig>) => void;
  setSlot: (id: Exclude<ProviderId, "offline">, patch: Partial<ProviderSlot>) => void;
  setOrder: (order: ProviderId[]) => void;
  resetDefaults: () => void;
  toOverride: () => ConductorOverride;
}

export const useConductorStore = create<ConductorState>()(
  persist(
    (set, get) => ({
      config: defaultConductorConfig(),
      setConfig: (patch) =>
        set((s) => ({
          config: { ...s.config, ...patch, updatedAt: Date.now() },
        })),
      setSlot: (id, patch) =>
        set((s) => ({
          config: {
            ...s.config,
            updatedAt: Date.now(),
            slots: {
              ...s.config.slots,
              [id]: { ...s.config.slots[id], ...patch, id },
            },
          },
        })),
      setOrder: (order) =>
        set((s) => ({
          config: { ...s.config, order, updatedAt: Date.now() },
        })),
      resetDefaults: () => set({ config: defaultConductorConfig() }),
      toOverride: () => configToOverride(get().config),
    }),
    {
      name: "athanor-conductor-v2",
      // Keys are never written to this browser. They live in the server's drop box.
      partialize: (state) => ({ config: stripKeys(state.config) }),
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        const left = legacyKeys(state.config);
        if (!left.length) return;
        // An older Athanor kept keys here. Drop each into the server once, then wipe it.
        void import("./server").then(async ({ dropConductorKey }) => {
          for (const { id, key } of left) {
            try {
              await dropConductorKey({ data: { id, key } });
              state.setSlot(id, { apiKey: "" });
            } catch (err) {
              console.error(`[conductor] could not move the ${id} key into the drop box`, err);
            }
          }
        });
      },
      merge: (persisted, current) => {
        const incoming = persisted as { config?: ConductorConfig } | undefined;
        if (!incoming?.config) return current;
        const fresh = defaultConductorConfig();
        // Slot by slot over the defaults, so a field this browser never stored (apiKey) keeps its default.
        const slots = { ...fresh.slots } as ConductorConfig["slots"];
        for (const [key, saved] of Object.entries(incoming.config.slots ?? {})) {
          const base = (fresh.slots as Record<string, ProviderSlot>)[key];
          (slots as Record<string, ProviderSlot>)[key] = { ...base, ...(saved as ProviderSlot) };
        }
        // A config saved in this browser before a slot was retired may still carry it.
        for (const key of Object.keys(slots)) {
          if (!(PROVIDER_SLOT_IDS as readonly string[]).includes(key)) {
            delete (slots as Record<string, unknown>)[key];
          }
        }
        slots.nvidia2 = {
          ...fresh.slots.nvidia2,
          ...incoming.config.slots.nvidia2,
          id: "nvidia2",
        };
        slots.nebius = {
          ...fresh.slots.nebius,
          ...incoming.config.slots.nebius,
          id: "nebius",
        };
        let order = (incoming.config.order ?? fresh.order).filter(
          (id) => id === "offline" || (PROVIDER_SLOT_IDS as readonly string[]).includes(id),
        );
        if (!order.includes("nvidia2")) {
          const i = order.indexOf("nvidia");
          order =
            i >= 0
              ? [...order.slice(0, i + 1), "nvidia2", ...order.slice(i + 1)]
              : ["nvidia2", ...order];
        }
        if (!order.includes("nebius")) {
          const i = order.indexOf("nvidia2");
          order =
            i >= 0
              ? [...order.slice(0, i + 1), "nebius", ...order.slice(i + 1)]
              : ["nebius", ...order];
        }
        slots.opus5 = {
          ...fresh.slots.opus5,
          ...incoming.config.slots.opus5,
          id: "opus5",
        };
        if (!order.includes("opus5")) {
          const i = order.indexOf("nebius");
          order =
            i >= 0
              ? [...order.slice(0, i + 1), "opus5", ...order.slice(i + 1)]
              : [...order.filter((id) => id !== "custom"), "opus5", "custom"];
        }
        return {
          ...current,
          ...incoming,
          config: { ...fresh, ...incoming.config, slots, order },
        };
      },
    },
  ),
);
