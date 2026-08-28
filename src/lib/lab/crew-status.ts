import { create } from "zustand";
import type { CrewTick } from "./auto-crew";

type CrewStatus = {
  last: CrewTick | null;
  lastCentral: CrewTick | null;
  lastOffice: CrewTick | null;
  error: string | null;
  setTick: (tick: CrewTick) => void;
  setError: (error: string | null) => void;
};

export const useCrewStatus = create<CrewStatus>((set) => ({
  last: null,
  lastCentral: null,
  lastOffice: null,
  error: null,
  setTick: (tick) =>
    set((s) => ({
      last: tick,
      lastCentral: tick.desk === "central" ? tick : s.lastCentral,
      lastOffice: tick.desk === "without-regret" ? tick : s.lastOffice,
      error: null,
    })),
  setError: (error) => set({ error }),
}));
