import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  configToOverride,
  defaultConductorConfig,
  type ConductorConfig,
  type ConductorOverride,
  type ProviderId,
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
    { name: "athanor-conductor-v1" },
  ),
);
