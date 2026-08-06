import { create } from "zustand";
import {
  createCoupleState,
  exportCoupleReport,
  resetCouple,
  runScenario,
  type CoupleState,
} from "./simulation";
import type { ScenarioId } from "./scenarios";

interface IntegrationStore extends CoupleState {
  run: (id: ScenarioId) => void;
  toggleCouple: () => void;
  setProfile: (p: "stardust" | "third-party") => void;
  restoreChassisPower: () => void;
  reset: () => void;
  exportReport: () => string;
}

export const useIntegrationStore = create<IntegrationStore>((set, get) => ({
  ...createCoupleState(),
  run: (id) => set(runScenario(get(), id)),
  toggleCouple: () =>
    set((s) => ({
      ...s,
      coupled: !s.coupled,
      logs: [
        {
          t: Date.now(),
          level: "info" as const,
          message: s.coupled ? "Decoupled — air-gap idle" : "Coupled — triad paths armed",
        },
        ...s.logs,
      ].slice(0, 80),
    })),
  setProfile: (p) => set({ chassisProfile: p }),
  restoreChassisPower: () =>
    set((s) => ({
      ...s,
      chassisPower: true,
      zoneAlive: {
        neck: true,
        torso: true,
        "arm-l": true,
        "arm-r": true,
        "hand-l": true,
        "hand-r": true,
      },
      logs: [
        { t: Date.now(), level: "info" as const, message: "Chassis power restored · zones reset" },
        ...s.logs,
      ].slice(0, 80),
    })),
  reset: () => set(resetCouple()),
  exportReport: () => exportCoupleReport(get()),
}));
