/**
 * The Floor — sponsor roster.
 * Lane opens in the next six months (from 2026-08). Empty until Everett records a name.
 * No invented companies.
 */

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type SponsoredStartup = {
  id: string;
  name: string;
  oneLiner: string;
  addedAt: number;
};

const HOUSE: SponsoredStartup = {
  id: "house",
  name: "Christman house",
  oneLiner: "Family work on this floor — not a sponsored outside shop.",
  addedAt: 0,
};

interface StartupState {
  startups: SponsoredStartup[];
  addStartup: (name: string, oneLiner: string) => SponsoredStartup | { error: string };
  retireStartup: (id: string) => void;
}

export const useSponsoredStartups = create<StartupState>()(
  persist(
    (set, get) => ({
      startups: [],

      addStartup: (name, oneLiner) => {
        const n = name.trim();
        if (!n) return { error: "Name the company. Do not invent one." };
        if (get().startups.some((s) => s.name.toLowerCase() === n.toLowerCase())) {
          return { error: `${n} is already on the roster.` };
        }
        const row: SponsoredStartup = {
          id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
          name: n,
          oneLiner: oneLiner.trim(),
          addedAt: Date.now(),
        };
        set((s) => ({ startups: [...s.startups, row] }));
        return row;
      },

      retireStartup: (id) => {
        if (id === HOUSE.id) return;
        set((s) => ({ startups: s.startups.filter((x) => x.id !== id) }));
      },
    }),
    { name: "athanor-inception-startups-v1" },
  ),
);

export function houseStartup(): SponsoredStartup {
  return HOUSE;
}

export function allPresenters(recorded: SponsoredStartup[]): SponsoredStartup[] {
  return [HOUSE, ...recorded];
}
