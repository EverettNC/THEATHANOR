import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { LabEvaluation } from "./types";
import { stampTrail, exportTrailMarkdown, trailChronological } from "./trail";
import {
  durableCommit,
  mergeEvaluations,
  slimEvaluation,
  vaultAllRuns,
} from "./vault";
import { useLabStore } from "@/lib/research/store";

interface ProductLabState {
  history: LabEvaluation[];
  lastId: string | null;
  /** Next trail run number (monotonic) — never decreases on merge */
  nextRunNumber: number;
  /** Soft-cleared archives (recoverable until browser wiped) */
  archivedHistory: LabEvaluation[];
  /** Stamp trail lineage, persist, return stamped evaluation */
  addEvaluation: (ev: LabEvaluation) => LabEvaluation;
  /** Patch a run after stamp (e.g. attach filed notes) */
  patchEvaluation: (id: string, patch: Partial<LabEvaluation>) => void;
  removeEvaluation: (id: string) => void;
  /** Soft-clear: moves history to archive + vault snapshot, does not hard-wipe vault */
  clearHistory: () => void;
  /** Merge external runs (import / vault restore) without dropping locals */
  importHistory: (runs: LabEvaluation[], nextRunNumber?: number) => number;
  /** Pull from IndexedDB vault and merge */
  restoreFromVault: () => Promise<number>;
  getById: (id: string) => LabEvaluation | undefined;
  exportMarkdown: () => string;
  chronological: () => LabEvaluation[];
}

function maxRun(history: LabEvaluation[]): number {
  return history.reduce((m, h) => Math.max(m, h.trailRunNumber ?? 0), 0);
}

function scheduleDurable(get: () => ProductLabState, reason: string) {
  // Defer so notebook store can settle in same tick
  queueMicrotask(() => {
    try {
      const s = get();
      const notebook = useLabStore.getState().notebook;
      void durableCommit({
        history: s.history,
        nextRunNumber: s.nextRunNumber,
        lastId: s.lastId,
        notebook,
        reason,
      });
    } catch (e) {
      console.error("[lab-store] durable schedule failed", e);
    }
  });
}

export const useProductLabStore = create<ProductLabState>()(
  persist(
    (set, get) => ({
      history: [],
      lastId: null,
      nextRunNumber: 1,
      archivedHistory: [],

      addEvaluation: (ev) => {
        const { history, nextRunNumber } = get();
        const stamped = stampTrail(ev, history, nextRunNumber);
        set({
          history: [stamped, ...history].slice(0, 500),
          lastId: stamped.id,
          nextRunNumber: nextRunNumber + 1,
        });
        scheduleDurable(get, "lab-run");
        return stamped;
      },

      patchEvaluation: (id, patch) => {
        set((s) => ({
          history: s.history.map((h) => (h.id === id ? { ...h, ...patch } : h)),
        }));
        scheduleDurable(get, "lab-patch");
      },

      removeEvaluation: (id) => {
        const s = get();
        const removed = s.history.find((h) => h.id === id);
        set({
          history: s.history.filter((h) => h.id !== id),
          lastId: s.lastId === id ? null : s.lastId,
          archivedHistory: removed
            ? [removed, ...s.archivedHistory].slice(0, 500)
            : s.archivedHistory,
        });
        scheduleDurable(get, "lab-remove-archive");
      },

      clearHistory: () => {
        const s = get();
        // Snapshot first via durable, then soft-clear UI history
        void durableCommit({
          history: s.history,
          nextRunNumber: s.nextRunNumber,
          lastId: s.lastId,
          notebook: useLabStore.getState().notebook,
          reason: "archive-before-clear",
        });
        set({
          archivedHistory: [...s.history, ...s.archivedHistory].slice(0, 500),
          history: [],
          lastId: null,
          // KEEP nextRunNumber — never renumber trail
        });
      },

      importHistory: (runs, nextRunNumber) => {
        const s = get();
        const merged = mergeEvaluations(s.history, runs).slice(0, 500);
        const nr = Math.max(
          s.nextRunNumber,
          nextRunNumber ?? 1,
          maxRun(merged) + 1,
        );
        set({
          history: merged,
          nextRunNumber: nr,
          lastId: merged[0]?.id ?? s.lastId,
        });
        scheduleDurable(get, "import");
        return merged.length;
      },

      restoreFromVault: async () => {
        const vaultRuns = await vaultAllRuns();
        if (!vaultRuns.length) return 0;
        return get().importHistory(vaultRuns);
      },

      getById: (id) => get().history.find((h) => h.id === id),

      exportMarkdown: () => exportTrailMarkdown(get().history),

      chronological: () => trailChronological(get().history),
    }),
    {
      name: "athanor-product-lab-v1",
      // Slim mirror only — full bodies + vault live in IndexedDB
      partialize: (s) => ({
        history: s.history.map(slimEvaluation),
        lastId: s.lastId,
        nextRunNumber: s.nextRunNumber,
        archivedHistory: s.archivedHistory.map(slimEvaluation).slice(0, 100),
      }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<ProductLabState>;
        const pHist = Array.isArray(p.history) ? p.history : [];
        const cHist = Array.isArray(current.history) ? current.history : [];
        const pArch = Array.isArray(p.archivedHistory) ? p.archivedHistory : [];
        const cArch = Array.isArray(current.archivedHistory) ? current.archivedHistory : [];
        const history = mergeEvaluations(pHist, cHist).slice(0, 500);
        const archivedHistory = mergeEvaluations(pArch, cArch).slice(0, 500);
        const nextRunNumber = Math.max(
          p.nextRunNumber ?? 1,
          current.nextRunNumber,
          maxRun(history) + 1,
          maxRun(archivedHistory) + 1,
        );
        return {
          ...current,
          history,
          archivedHistory,
          lastId: p.lastId ?? current.lastId ?? history[0]?.id ?? null,
          nextRunNumber,
        };
      },
      onRehydrateStorage: () => (state) => {
        // After LS rehydrate, merge IndexedDB vault (async) so we never drop vaulted runs
        if (!state) return;
        void (async () => {
          try {
            const vaultRuns = await vaultAllRuns();
            if (vaultRuns.length) {
              useProductLabStore.getState().importHistory(vaultRuns);
            }
          } catch (e) {
            console.warn("[lab-store] vault rehydrate merge skipped", e);
          }
        })();
      },
    },
  ),
);
