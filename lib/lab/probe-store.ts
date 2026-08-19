import { create } from "zustand";
import { persist } from "zustand/middleware";
import { PROBE_QUEUE } from "./probe";

export interface ProbeLog {
  at: number;
  jobId: string;
  title: string;
  status: string;
  via: string;
  live: boolean;
  summary: string;
  lockId: string;
  lockMatch: boolean;
  sameVerdict: boolean | null;
}

interface ProbeState {
  running: boolean;
  index: number;
  lastAt: number | null;
  lastTitle: string;
  lastStatus: string;
  lastLockId: string;
  drift: boolean;
  ticks: number;
  log: ProbeLog[];
  start: () => void;
  stop: () => void;
  record: (row: ProbeLog) => void;
}

export const useProbe = create<ProbeState>()(
  persist(
    (set) => ({
      running: false,
      index: 0,
      lastAt: null,
      lastTitle: "",
      lastStatus: "",
      lastLockId: "",
      drift: false,
      ticks: 0,
      log: [],
      start: () => set({ running: true }),
      stop: () => set({ running: false }),
      record: (row) =>
        set((s) => ({
          lastAt: row.at,
          lastTitle: row.title,
          lastStatus: row.status,
          lastLockId: row.lockId,
          drift: s.drift || !row.lockMatch,
          ticks: s.ticks + 1,
          index: (s.index + 1) % PROBE_QUEUE.length,
          log: [row, ...s.log].slice(0, 40),
        })),
    }),
    {
      name: "wr-probe-v2",
      partialize: (s) => ({
        running: s.running,
        index: s.index,
        lastAt: s.lastAt,
        lastTitle: s.lastTitle,
        lastStatus: s.lastStatus,
        lastLockId: s.lastLockId,
        drift: s.drift,
        ticks: s.ticks,
        log: s.log,
      }),
    },
  ),
);

