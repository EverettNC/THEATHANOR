import { MOTTO } from "./foundation";

export { MOTTO };

export type LedgerState = "locked" | "filed" | "open" | "empty";

export interface LedgerStep {
  id: string;
  when: string;
  step: string;
  lock: string;
  who: string;
  state: LedgerState;
}

/** Every step on record. If it is not here, it is not in the ledger. */
export const LEDGER: LedgerStep[] = [
  {
    id: "dream",
    when: "Before this desk",
    step: "The pair. Everett saw it work.",
    lock: "Lived truth. Hardware. Not a metaphor.",
    who: "Everett",
    state: "locked",
  },
  {
    id: "lab46",
    when: "Lab #46 · BODYWORK",
    step: "Locked path written on the plate",
    lock: "McKibben + local mini-diaphragm compressors + PWM fail-closed.",
    who: "THE ATHANOR Robotics · already on the plate",
    state: "locked",
  },
  {
    id: "robotics",
    when: "2026-08-08",
    step: "Robotics Division named the COTS classes",
    lock: "Geometry only. Mini-diaphragm. Fail-closed PWM. Platinum-cure A20–A30. We make the articles.",
    who: "docs/architecture/ROBOTICS_DIVISION.md",
    state: "locked",
  },
  {
    id: "draw001",
    when: "2026-08-18",
    step: "Drawing 001 — Stardust micro-node matrix",
    lock: "No central trunk. Power at the articulation. Hollows carry heat.",
    who: "Everett drawing",
    state: "locked",
  },
  {
    id: "qejc-name",
    when: "2026-08-18",
    step: "Named the product: QEJC-01",
    lock: "Quantum Entangled Joint Compressors. The pair is the SKU. Public locked until K repeats.",
    who: "This desk",
    state: "locked",
  },
  {
    id: "k-name",
    when: "2026-08-18",
    step: "Named K. Did not invent a number.",
    lock: "Pair-match = time-to-peak Δ left vs right. Value empty.",
    who: "This desk",
    state: "empty",
  },
  {
    id: "foundation",
    when: "2026-08-18",
    step: "Foundation pulled from THE ATHANOR. Stopped asking you to re-lock it.",
    lock: "Compressor · bellows · valve · topology · drive. Class locked. MPN open.",
    who: "This desk · from Lab #46 + Robotics",
    state: "locked",
  },
  {
    id: "athanor-audit",
    when: "2026-08-18",
    step: "Looked at THE ATHANOR through GitHub",
    lock: "compound-home had 4 doors. product-catalog had compressor/valve/McKibben as separate COTS — not the pair. robotics workstreams had no QEJC. Pair lived only in docs/without-regret/.",
    who: "Audit of EverettNC/THEATHANOR @ 137b51f7",
    state: "filed",
  },
  {
    id: "pair-on-athanor",
    when: "2026-08-18",
    step: "Put the pair on THE ATHANOR",
    lock: "QEJC-01 added to Product Lab catalog. Without Regret door on compound home + Robotics nav. Pair named in ROBOTICS_DIVISION.md.",
    who: "This desk",
    state: "filed",
  },
  {
    id: "gates",
    when: "2026-08-18",
    step: "Test-bay gates no longer ask Everett",
    lock: "Class metrics flip to LOCKED. Coupon / K-value stay empty. Correct.",
    who: "This desk",
    state: "filed",
  },
  {
    id: "hollows",
    when: "2026-08-18",
    step: "Traced hollows on Drawing 001",
    lock: "Seen: black plate, gold facing, orange honeycomb, circular bore, rectangular slot. Not on plate: QEJC boxes, sheath, sizes. Working pick: bore = heat, slot = pair pocket.",
    who: "This desk · Elena, Kai, Leo, Forge bounced",
    state: "filed",
  },
  {
    id: "qejc-loop",
    when: "2026-08-18",
    step: "QEJC repeat loop is the desk",
    lock: "Five cases: all up, light spare, comms dark, sound dead, mid-move drop. Sheath hub is the given. Sim law. Not metal. K empty.",
    who: "This desk",
    state: "filed",
  },
  {
    id: "from-scratch",
    when: "2026-08-18",
    step: "From scratch. No vendor QEJC.",
    lock: "Brand new duty. Buy bolts, screws, stock. Make the compressor, bladder, valve, mount, coupon. Class names are geometry, not purchase orders.",
    who: "Everett · this desk locked it",
    state: "locked",
  },
  {
    id: "coupon-metal",
    when: "next",
    step: "First coupon is still a sim",
    lock: "Wall + gold facing + honeycomb + circular bore + rectangular pocket + dummy pair. No invented Hz or bar.",
    who: "This desk",
    state: "open",
  },
  {
    id: "blueprint-lock",
    when: "2026-08-18",
    step: "Everett locked the six-point QEJC blueprint",
    lock: "Per-joint pair. No trunk. Brain inside sheath. Sound drives the valve. Hollows recycle heat. From scratch.",
    who: "Everett",
    state: "locked",
  },
  {
    id: "shop-answer",
    when: "2026-08-18",
    step: "Shop asked casing vs sheath. Silicon answered: pair coupon.",
    lock: "Do not machine a production casing first. Do not open a sheath-materials program. First article = slot + two diaphragms + one valve + sound click. TEG is a candidate, not the lock.",
    who: "This desk",
    state: "filed",
  },
];

