/**
 * Which cells have a test client behind them.
 *
 * The facility ships no being. This table points at a test client that exists
 * elsewhere; it never contains one, and there is no default and no mock that
 * returns green. A cell absent from this table is unwired, and stays unwired
 * until a real adapter is written for it.
 */
export type WiredEntry = {
  /** Where the test client lives. */
  label: string;
  /** In-app route, or null when the client lives outside this app. */
  route: string | null;
  /** Where the client lives when it is outside this app. */
  repo?: string;
  note: string;
};

export const WIRED: Readonly<Record<string, WiredEntry>> = {
  alphawolf: {
    label: "AlphaWolf Arena",
    route: null,
    repo: "https://github.com/EverettNC/ALPHAWOLFTESTING",
    note: "14 scenarios and 2 negative controls. Adapter still unwired, so no real AlphaWolf result exists.",
  },
};

export type CellState = "wired" | "unwired";

export function cellState(beingId: string): CellState {
  return WIRED[beingId] ? "wired" : "unwired";
}
