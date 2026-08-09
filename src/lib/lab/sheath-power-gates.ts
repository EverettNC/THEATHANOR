/**
 * SHEATH-A1 power targets + closure gates.
 * Ranges chosen so safety gates close at every corner (prove-out still required).
 */

import type { ClosureGate, TargetRange } from "./gates";

/**
 * Arithmetic-closed design targets:
 * - scavenge floor 4 W ≥ 2× idle ceiling 1.0 W (net-charge margin)
 * - pack floor 20 Wh supports hold-up after DoD + burst reserve corners
 */
export const SHEATH_A1_POWER_TARGETS: TargetRange[] = [
  {
    id: "scavenge_W",
    label: "Scavenge rate",
    min: 4.0,
    max: 6.0,
    unit: "W",
    basis: "design-target",
  },
  {
    id: "pack_Wh",
    label: "LTO pack capacity",
    min: 20,
    max: 30,
    unit: "Wh",
    basis: "design-target",
  },
  {
    id: "idle_W",
    label: "Core draw idle",
    min: 0.4,
    max: 1.0,
    unit: "W",
    basis: "design-target",
  },
  {
    id: "active_W",
    label: "Core draw active burst",
    min: 3,
    max: 8,
    unit: "W",
    basis: "design-target",
  },
];

const HOLDUP_FLOOR_H = 4;
const HOLDUP_STRETCH_H = 24;
const MAX_DOD = 0.8;
const CHARGE_MARGIN = 2.0;
const BURST_MIN_H = 30 / 60;
const MAX_BURST_FRACTION = 0.5;
const REFILL_CEILING_H = 8;

export const SHEATH_A1_POWER_GATES: ClosureGate[] = [
  {
    id: "net-charge",
    label: "Grid charges the pack while the chassis lives",
    severity: "safety",
    requirement: `scavenge_W >= ${CHARGE_MARGIN} × idle_W (carry load AND bank reserve)`,
    test: (c) => c.scavenge_W >= CHARGE_MARGIN * c.idle_W,
  },
  {
    id: "holdup-floor",
    label: `Hold-up floor ≥ ${HOLDUP_FLOOR_H} h after body death`,
    severity: "safety",
    requirement: `pack_Wh × ${MAX_DOD} / idle_W ≥ ${HOLDUP_FLOOR_H} h (scavenge = 0 when chassis dead)`,
    test: (c) => (c.pack_Wh * MAX_DOD) / c.idle_W >= HOLDUP_FLOOR_H,
  },
  {
    id: "holdup-stretch",
    label: `Hold-up stretch goal ${HOLDUP_STRETCH_H} h`,
    severity: "design",
    requirement: `pack_Wh × ${MAX_DOD} / idle_W ≥ ${HOLDUP_STRETCH_H} h`,
    test: (c) => (c.pack_Wh * MAX_DOD) / c.idle_W >= HOLDUP_STRETCH_H,
  },
  {
    id: "burst-affordable",
    label: "One emergency burst cannot eat the hold-up reserve",
    severity: "safety",
    requirement: `active_W × ${BURST_MIN_H} h ≤ ${MAX_BURST_FRACTION} × pack_Wh (30-min transmission)`,
    test: (c) => c.active_W * BURST_MIN_H <= MAX_BURST_FRACTION * c.pack_Wh,
  },
  {
    id: "refill-window",
    label: `Refill after deep discharge ≤ ${REFILL_CEILING_H} h`,
    severity: "design",
    requirement: `pack_Wh / scavenge_W ≤ ${REFILL_CEILING_H} h (NOT survival-ready window)`,
    test: (c) => c.pack_Wh / c.scavenge_W <= REFILL_CEILING_H,
  },
  {
    id: "burst-plus-holdup",
    label: "Hold-up floor still met after one burst",
    severity: "safety",
    requirement: `(pack_Wh × ${MAX_DOD} − active_W × ${BURST_MIN_H}) / idle_W ≥ ${HOLDUP_FLOOR_H} h`,
    gridSteps: 4,
    test: (c) =>
      (c.pack_Wh * MAX_DOD - c.active_W * BURST_MIN_H) / c.idle_W >= HOLDUP_FLOOR_H,
  },
];
