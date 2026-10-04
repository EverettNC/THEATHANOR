/**
 * One source of truth for the facility geometry.
 * Feeds the 3D view and the side panel. Nothing hand-places a box in the scene.
 *
 * World: metres, Y-up, +X east, +Z south, ground y = 0.
 * Pure function of the roster: same beings in, same campus out.
 */
import type { ClientFacing, FacilityBeing, FleetWing } from "./types.ts";
import { cellState, type CellState } from "./wiring.ts";

export const CELL = 3.2;
export const GAP = 0.6;
export const PITCH = CELL + GAP;
export const PAD = 2.2;
export const AISLE = 9;

/** Wings are built in this order, west to east. Only wings with residents get a building. */
export const WING_ORDER: readonly FleetWing[] = [
  "clinical",
  "guardians",
  "family",
  "kids-teach",
  "media",
  "library",
];

export type Cell = {
  beingId: string;
  name: string;
  role: string;
  wing: FleetWing;
  clientFacing: ClientFacing;
  /** 1-based position in roster order. Berth order, not rank. */
  berth: number;
  state: CellState;
  x: number;
  z: number;
  size: number;
};

export type WingBuilding = {
  wing: FleetWing;
  cols: number;
  rows: number;
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  cells: readonly Cell[];
};

export type NotPlaced = { beingId: string; name: string; reason: string };

export type Campus = {
  buildings: readonly WingBuilding[];
  cells: readonly Cell[];
  notPlaced: readonly NotPlaced[];
  /** Berths on the yard with no recorded being. Counted, never given names. */
  reservedBerths: number;
  bounds: { x0: number; x1: number; z0: number; z1: number };
};

export const NEVER_REASON = "Never client-side. Canon keeps this being out of any test cell.";

/**
 * `capacity` is the number of berths on the yard (FLEET_CAPACITY in the fleet
 * roster). It is passed in so the yard stays the one place that number lives.
 */
export function buildCampus(beings: readonly FacilityBeing[], capacity: number): Campus {
  const placed: { being: FacilityBeing; berth: number }[] = [];
  const notPlaced: NotPlaced[] = [];
  beings.forEach((being, i) => {
    if (being.clientFacing === "never" || being.wing === "not-public") {
      notPlaced.push({ beingId: being.id, name: being.name, reason: NEVER_REASON });
    } else {
      placed.push({ being, berth: i + 1 });
    }
  });

  const raw: { wing: FleetWing; cols: number; rows: number; w: number; d: number; items: typeof placed }[] = [];
  for (const wing of WING_ORDER) {
    const items = placed.filter((p) => p.being.wing === wing);
    if (items.length === 0) continue;
    const cols = Math.max(1, Math.ceil(Math.sqrt(items.length)));
    const rows = Math.ceil(items.length / cols);
    raw.push({
      wing,
      cols,
      rows,
      w: cols * PITCH - GAP + PAD * 2,
      d: rows * PITCH - GAP + PAD * 2,
      items,
    });
  }

  const totalW = raw.reduce((s, r) => s + r.w, 0) + Math.max(0, raw.length - 1) * AISLE;
  let cursor = -totalW / 2;
  const buildings: WingBuilding[] = [];
  const cells: Cell[] = [];

  for (const r of raw) {
    const x0 = cursor;
    const z0 = 0;
    const wingCells: Cell[] = r.items.map((p, i) => {
      const col = i % r.cols;
      const row = Math.floor(i / r.cols);
      return {
        beingId: p.being.id,
        name: p.being.name,
        role: p.being.role,
        wing: p.being.wing,
        clientFacing: p.being.clientFacing,
        berth: p.berth,
        state: cellState(p.being.id),
        x: x0 + PAD + CELL / 2 + col * PITCH,
        z: z0 + PAD + CELL / 2 + row * PITCH,
        size: CELL,
      };
    });
    buildings.push({
      wing: r.wing,
      cols: r.cols,
      rows: r.rows,
      x0,
      x1: x0 + r.w,
      z0,
      z1: z0 + r.d,
      cells: wingCells,
    });
    cells.push(...wingCells);
    cursor += r.w + AISLE;
  }

  const maxZ = buildings.reduce((m, b) => Math.max(m, b.z1), 0);
  const margin = 14;
  return {
    buildings,
    cells,
    notPlaced,
    reservedBerths: Math.max(0, capacity - beings.length),
    bounds: {
      x0: -totalW / 2 - margin,
      x1: totalW / 2 + margin,
      z0: -margin,
      z1: maxZ + margin,
    },
  };
}
