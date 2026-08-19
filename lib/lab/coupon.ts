/** Playable coupon. Qualitative sim. Not measured hardware. */

export type Channel = "sound" | "field" | "light";
export type Side = "left" | "right";

export type CouponEvent =
  | { kind: "will"; at: number }
  | { kind: "ack"; via: Channel; at: number }
  | { kind: "twitch"; at: number }
  | { kind: "hold"; reason: string; at: number }
  | { kind: "heard-silent"; at: number };

export interface CouponState {
  sound: boolean;
  field: boolean;
  light: boolean;
  left: boolean;
  right: boolean;
  flexed: boolean;
  heat: number;
  last: CouponEvent | null;
  log: string[];
}

export const FLOOR_MIX = {
  sound: "PVDF — effector. Drives the local valve. Air moves the muscle.",
  field: "Litz — will + ack. Magnetic comms. Does not shove the braid.",
  light: "PMMA — spare ack. If field dies, light still proves the will arrived.",
  hold: "No ack (field and light both dark) → fail-closed. HOLD.",
  split: "One side dead → HOLD both. A limp is not a pair.",
  pickedBy: "Office pick from main-lab triad. Not waiting on a new concept.",
} as const;

export function freshCoupon(): CouponState {
  return {
    sound: true,
    field: true,
    light: true,
    left: true,
    right: true,
    flexed: false,
    heat: 0,
    last: null,
    log: ["Coupon live. One cut. One valve. Both sides sit on it."],
  };
}

function pushLine(log: string[], line: string) {
  const next = [...log, line];
  if (next.length > 14) next.shift();
  return next;
}

export function sendWill(s: CouponState, now = Date.now()): CouponState {
  let log = pushLine(s.log, "Will arrives.");

  const ackVia: Channel | null = s.field ? "field" : s.light ? "light" : null;
  if (!ackVia) {
    return {
      ...s,
      flexed: false,
      last: { kind: "hold", reason: "no ack", at: now },
      log: pushLine(log, "No ack. Field dark. Light dark. HOLD."),
    };
  }

  log = pushLine(
    log,
    ackVia === "field" ? "Ack on field." : "Ack on light (spare).",
  );

  if (!s.sound) {
    return {
      ...s,
      flexed: false,
      last: { kind: "heard-silent", at: now },
      log: pushLine(log, "Will heard. Sound dark. Valve silent. Muscle does not move."),
    };
  }

  if (!s.left || !s.right) {
    const dead = !s.left && !s.right ? "both seats" : !s.left ? "left" : "right";
    return {
      ...s,
      flexed: false,
      last: { kind: "hold", reason: "pair-asymmetric", at: now },
      log: pushLine(
        log,
        `Click landed. ${dead} did not rise. HOLD both. A limp is not a pair.`,
      ),
    };
  }

  return {
    ...s,
    flexed: true,
    heat: Math.min(1, s.heat + 0.34),
    last: { kind: "twitch", at: now },
    log: pushLine(log, "One valve. Both sides. Twitch. Heat into the hollow."),
  };
}

export function rest(s: CouponState): CouponState {
  return { ...s, flexed: false, heat: Math.max(0, s.heat - 0.12) };
}

export function toggle(s: CouponState, ch: Channel): CouponState {
  const next = { ...s, [ch]: !s[ch], log: pushLine(s.log, `${ch} ${!s[ch] ? "up" : "killed"}.`) };
  if (!next.field && !next.light && next.flexed) {
    next.flexed = false;
    next.log = pushLine(next.log, "Comms gone mid-move. HOLD.");
    next.last = { kind: "hold", reason: "comms dropped", at: Date.now() };
  }
  return next;
}

export function toggleSide(s: CouponState, side: Side): CouponState {
  const next = {
    ...s,
    [side]: !s[side],
    log: pushLine(s.log, `${side} ${!s[side] ? "up" : "dead"}.`),
  };
  if (next.flexed && (!next.left || !next.right)) {
    next.flexed = false;
    next.log = pushLine(next.log, "One side dropped mid-move. HOLD both.");
    next.last = { kind: "hold", reason: "pair-asymmetric", at: Date.now() };
  }
  return next;
}
