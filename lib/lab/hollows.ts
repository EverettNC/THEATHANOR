/** What is on Drawing 001. Seen vs said. No invented sizes. */

export const TRACE_LAW = {
  plate: "Drawing 001 — Stardust Micro-Node Matrix",
  src: "/stardust/drawing-001-limb-matrix.jpg",
  rule: "Seen on the plate. Said by Everett. Not measured. No mm, no Hz, no bar.",
} as const;

export type TraceKind = "seen" | "said" | "not-on-plate";

export interface Trace {
  id: string;
  n: string;
  kind: TraceKind;
  name: string;
  note: string;
}

export const TRACES: Trace[] = [
  {
    id: "skin",
    n: "01",
    kind: "seen",
    name: "Outer black plate",
    note: "Hard skin. The wall of the limb. Honeycomb sits inside it, not on top of it.",
  },
  {
    id: "gold-face",
    n: "02",
    kind: "seen",
    name: "Gold facing",
    note: "Thin bright layer just inside the black plate. Looks like a sheet or deposited film, not a fat bar.",
  },
  {
    id: "honeycomb",
    n: "03",
    kind: "seen",
    name: "Orange honeycomb lattice",
    note: "Fills the wall thickness. Cells are open. Gold veins run through the cells. This is the micro-node field.",
  },
  {
    id: "bore",
    n: "04",
    kind: "seen",
    name: "Circular through-void",
    note: "Large round hollow near the bottom of the cut. Goes through the lattice. Empty. This is a chamber, not a cell.",
  },
  {
    id: "slot",
    n: "05",
    kind: "seen",
    name: "Rectangular slot",
    note: "Centered in the lattice. Different shape than the circular void. Second chamber.",
  },
  {
    id: "qejc",
    n: "06",
    kind: "not-on-plate",
    name: "QEJC pair",
    note: "Not drawn as boxes on this plate. You said the hollows charge QEJC. The pair has no pocket labeled yet.",
  },
  {
    id: "heat",
    n: "07",
    kind: "said",
    name: "Heat path",
    note: "You said: process heat moves through the hollow chambers, charges the nodes, charges QEJC, leaves the body. No central dump. Not labeled on the plate.",
  },
  {
    id: "sheath",
    n: "08",
    kind: "not-on-plate",
    name: "Sheath",
    note: "Not this plate. Sheath is its own picture. Intelligence is not in this wall.",
  },
];

export const WORKING_READ = {
  twoVoids:
    "Two different voids are on the plate: a circular bore and a rectangular slot. They are not the same hole.",
  pick: "Working pick until a coupon proves otherwise: circular bore is the heat and charge path. Rectangular slot is the pair pocket. Honeycomb cells stay structure and node field. Gold facing is the bus, not the chamber.",
  why: "Aerospace honeycomb keeps cells for stiffness and uses a dedicated bore for fluid. Mixing heat and hardware in one cell field is how you cook the skin.",
  notMeasured: "No diameter. No wall thickness. No degrees. Those wait on the coupon.",
} as const;
