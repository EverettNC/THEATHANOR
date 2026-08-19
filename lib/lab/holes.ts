/** What is still missing. Desk owns every line. Everett does not fill these. */

export interface Hole {
  id: string;
  missing: string;
  why: string;
  owner: "desk" | "athanor-mac";
}

export const WAS_MISSING: Hole[] = [
  {
    id: "catalog",
    missing: "QEJC-01 was not a Product Lab SKU",
    why: "Catalog had a lone compressor, a lone valve, a lone McKibben. Never the pair. QEJC-01 is on the catalog now.",
    owner: "desk",
  },
  {
    id: "door",
    missing: "Without Regret was not a door on the compound",
    why: "Doors were Product Lab, Robotics, Intelligence, Sheath. Fifth door + Robotics nav added.",
    owner: "desk",
  },
  {
    id: "robotics-stream",
    missing: "Robotics workstreams never named the pair",
    why: "Muscle pointed at Stardust. No QEJC lane. Workstream added.",
    owner: "desk",
  },
  {
    id: "canon",
    missing: "ROBOTICS_DIVISION.md never said QEJC",
    why: "Classes were there. The product name was not. Pair is named in that file.",
    owner: "desk",
  },
  {
    id: "hollows",
    missing: "Hollows not traced on Drawing 001",
    why: "Traced. Two voids on the plate: circular bore and rectangular slot. Working pick: bore = heat, slot = pair pocket. No sizes invented.",
    owner: "desk",
  },
];

export const HOLES: Hole[] = [
  {
    id: "coupon",
    missing: "First coupon is still a sim",
    why: "Play now matches Drawing 001: wall + gold facing + honeycomb + bore + slot + dummy pair. First metal is the pair coupon — not a casing, not a sheath program.",
    owner: "desk",
  },
  {
    id: "k-value",
    missing: "K has a name, not a value",
    why: "Pair-match = time-to-peak Δ. Empty until a coupon repeats. Correct. Do not invent it.",
    owner: "desk",
  },
  {
    id: "mac-pull",
    missing: "Mac Doctor still shows the old four doors until it pulls",
    why: "Files are on GitHub. The Mac is a different machine. Pull is that machine’s job.",
    owner: "athanor-mac",
  },
];
