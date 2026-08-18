import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { LabEvaluation } from "./types";
import { stampTrail, exportTrailMarkdown, trailChronological } from "./trail";
import type { FirstArticleRecord } from "./first-article";

interface ProductLabState {
  history: LabEvaluation[];
  lastId: string | null;
  /** Next trail run number (monotonic) */
  nextRunNumber: number;
  /** The one article the lab has built (forks locked — not a coupon) */
  firstArticle: FirstArticleRecord | null;
  /** Stamp trail lineage, persist, return stamped evaluation */
  addEvaluation: (ev: LabEvaluation) => LabEvaluation;
  lockFirstArticle: (ev: LabEvaluation) => void;
  removeEvaluation: (id: string) => void;
  clearHistory: () => void;
  getById: (id: string) => LabEvaluation | undefined;
  /** Full trail markdown for download / audit */
  exportMarkdown: () => string;
  chronological: () => LabEvaluation[];
}

export const useProductLabStore = create<ProductLabState>()(
  persist(
    (set, get) => ({
      history: [],
      lastId: null,
      nextRunNumber: 1,
      firstArticle: null,

      addEvaluation: (ev) => {
        const { history, nextRunNumber } = get();
        const stamped = stampTrail(ev, history, nextRunNumber);
        set({
          history: [stamped, ...history].slice(0, 200),
          lastId: stamped.id,
          nextRunNumber: nextRunNumber + 1,
        });
        return stamped;
      },

      lockFirstArticle: (ev) =>
        set({
          firstArticle: {
            id: "fa-arm-l",
            label: ev.intake.name,
            partNumber: ev.intake.partNumber,
            builtAt: ev.createdAt,
            trailRunId: ev.id,
            trailRunNumber: ev.trailRunNumber,
            fit: ev.overallPercent,
            verdict: ev.verdict,
          },
        }),

      removeEvaluation: (id) =>
        set((s) => ({
          history: s.history.filter((h) => h.id !== id),
          lastId: s.lastId === id ? null : s.lastId,
        })),

      clearHistory: () => set({ history: [], lastId: null }),

      getById: (id) => get().history.find((h) => h.id === id),

      exportMarkdown: () => exportTrailMarkdown(get().history),

      chronological: () => trailChronological(get().history),
    }),
    {
      name: "athanor-product-lab-v1",
      // Keep nextRunNumber coherent if rehydrated history exists without it
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<ProductLabState>;
        const history = Array.isArray(p.history) ? p.history : current.history;
        const maxRun = history.reduce(
          (m, h) => Math.max(m, h.trailRunNumber ?? 0),
          0,
        );
        return {
          ...current,
          ...p,
          history,
          firstArticle: p.firstArticle ?? current.firstArticle ?? null,
          nextRunNumber: Math.max(p.nextRunNumber ?? 1, maxRun + 1, current.nextRunNumber),
        };
      },
    },
  ),
);
