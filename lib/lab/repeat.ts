/** QEJC control-law protocol. Sim. Not metal. Not a K value. */

import { freshCoupon, sendWill, toggle, type CouponState } from "./coupon";

export type Outcome = "twitch" | "hold" | "heard-silent";

export interface TrialCase {
  id: string;
  name: string;
  sound: boolean;
  field: boolean;
  light: boolean;
  left?: boolean;
  right?: boolean;
  /** After the will, kill both comms to prove fail-closed mid-move. */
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
    why: "One valve. Both seats. Pair twitches.",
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
  {
    id: "split-left",
    name: "Left dead · right live",
    sound: true,
    field: true,
    light: true,
    left: false,
    right: true,
    expect: "hold",
    why: "One side did not rise. HOLD both. A limp is not a pair.",
  },
  {
    id: "split-right",
    name: "Right dead · left live",
    sound: true,
    field: true,
    light: true,
    left: true,
    right: false,
    expect: "hold",
    why: "One side did not rise. HOLD both. A limp is not a pair.",
  },
];

export interface TrialResult {
  round: number;
  caseId: string;
  name: string;
  expect: Outcome;
  got: Outcome;
  pass: boolean;
  pair: "together" | "asymmetric" | "n/a";
}

export interface ProtocolRun {
  at: number;
  rounds: number;
  trials: TrialResult[];
  passed: number;
  total: number;
  holds: boolean;
  digest: string;
}

export function outcomeOf(s: CouponState): Outcome {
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
    left: c.left ?? true,
    right: c.right ?? true,
    log: [] as string[],
  };
  s = sendWill(s);
  if (c.dropComms) {
    if (s.field) s = toggle(s, "field");
    if (s.light) s = toggle(s, "light");
  }
  const got = outcomeOf(s);
  const pair: TrialResult["pair"] =
    got === "twitch" ? "together" : s.last?.reason === "pair-asymmetric" ? "asymmetric" : "n/a";
  return {
    round,
    caseId: c.id,
    name: c.name,
    expect: c.expect,
    got,
    pass: got === c.expect,
    pair,
  };
}

export function runProtocol(rounds: number): ProtocolRun {
  const trials: TrialResult[] = [];
  for (let r = 1; r <= rounds; r += 1) {
    for (const c of QEJC_PROTOCOL) {
      trials.push(runOne(c, r));
    }
  }
  const passed = trials.filter((t) => t.pass).length;
  const run = {
    at: Date.now(),
    rounds,
    trials,
    passed,
    total: trials.length,
    holds: passed === trials.length,
    digest: "",
  };
  run.digest = digestOf(run);
  return run;
}

export function digestOf(run: Pick<ProtocolRun, "trials">) {
  const rows = run.trials
    .filter((t) => t.round === 1)
    .map((t) => `${t.caseId}:${t.expect}:${t.got}:${t.pass ? "1" : "0"}`);
  return rows.join("|");
}

export const PROTOCOL_LAW =
  "Software law only. Same seven inputs. Same seven outputs. Not metal. K empty.";

