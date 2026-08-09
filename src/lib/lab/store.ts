import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { LabEvaluation } from "./types";

interface ProductLabState {
  history: LabEvaluation[];
  lastId: string | null;
  addEvaluation: (ev: LabEvaluation) => void;
  removeEvaluation: (id: string) => void;
  clearHistory: () => void;
  getById: (id: string) => LabEvaluation | undefined;
}

export const useProductLabStore = create<ProductLabState>()(
  persist(
    (set, get) => ({
      history: [],
      lastId: null,
      addEvaluation: (ev) =>
        set((s) => ({
          history: [ev, ...s.history].slice(0, 50),
          lastId: ev.id,
        })),
      removeEvaluation: (id) =>
        set((s) => ({
          history: s.history.filter((h) => h.id !== id),
          lastId: s.lastId === id ? null : s.lastId,
        })),
      clearHistory: () => set({ history: [], lastId: null }),
      getById: (id) => get().history.find((h) => h.id === id),
    }),
    { name: "athanor-product-lab-v1" },
  ),
);
