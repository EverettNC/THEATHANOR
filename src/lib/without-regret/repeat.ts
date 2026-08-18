/** QEJC control-law protocol. Sim. Not metal. Not a K value. */

import { freshCoupon, sendWill, toggle, type CouponState } from "./coupon";

export type Outcome = "twitch" | "hold" | "heard-silent";

export interface TrialCase {
  id: string;
  name: string;
  sound: boolean;
  field: boolean;
  light: boolean;
  dropComms?: boolean;
  expect: Outcome;
  why: string;
}

export const QEJC_PROTOCOL: TrialCase[] = [
  {
    id: "nominal",
    name: "All up",
    sound: true,
    field: true,
    light: true,
    expect: "twitch",
    why: "Sound moves the valve. Field acks. Pair twitches.",
  },
  {
    id: "spare",
    name: "Field dead · light spare",
    sound: true,
    field: false,
    light: true,
    expect: "twitch",
    why: "Light is the spare ack. Body still moves.",
  },
  {
    id: "dark",
    name: "Comms dark",
    sound: true,
    field: false,
    light: false,
    expect: "hold",
    why: "No ack. Fail-closed. HOLD.",
  },
  {
    id: "silent",
    name: "Sound dead",
    sound: false,
    field: true,
    light: true,
    expect: "heard-silent",
    why: "Will heard. Valve silent. Muscle does not move.",
  },
  {
    id: "drop",
    name: "Comms die mid-move",
    sound: true,
    field: true,
    light: true,
    dropComms: true,
    expect: "hold",
    why: "Ack gone after the twitch. Fail-closed. HOLD.",
  },
];

export interface TrialResult {
  round: number;
  caseId: string;
  name: string;
  expect: Outcome;
  got: Outcome;
  pass: boolean;
  pair: "together" | "n/a";
}

export interface ProtocolRun {
  at: number;
  rounds: number;
  trials: TrialResult[];
  passed: number;
  total: number;
  holds: boolean;
}

function outcomeOf(s: CouponState): Outcome {
  if (s.last?.kind === "hold") return "hold";
  if (s.last?.kind === "heard-silent") return "heard-silent";
  if (s.last?.kind === "twitch") return "twitch";
  return "hold";
}

export function runOne(c: TrialCase, round: number): TrialResult {
  let s = {
    ...freshCoupon(),
    sound: c.sound,
    field: c.field,
    light: c.light,
    log: [] as string[],
  };
  s = sendWill(s);
  if (c.dropComms) {
    if (s.field) s = toggle(s, "field");
    if (s.light) s = toggle(s, "light");
  }
  const got = outcomeOf(s);
  return {
    round,
    caseId: c.id,
    name: c.name,
    expect: c.expect,
    got,
    pass: got === c.expect,
    pair: got === "twitch" ? "together" : "n/a",
  };
}

export const PROTOCOL_LAW =
  "Sheath hub is the given. No vendor QEJC. We make the pair. Same five cases, over and over, until they hold. Sim is not metal. K stays empty.";
