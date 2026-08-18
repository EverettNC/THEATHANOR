/** Playable coupon. Qualitative sim. Not measured hardware. */

export type Channel = "sound" | "field" | "light";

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
  flexed: boolean;
  heat: number;
  last: CouponEvent | null;
  log: string[];
}

export function freshCoupon(): CouponState {
  return {
    sound: true,
    field: true,
    light: true,
    flexed: false,
    heat: 0,
    last: null,
    log: ["Coupon live. Sound moves. Field talks. Light is spare. Play it."],
  };
}

export function sendWill(s: CouponState, now = Date.now()): CouponState {
  const log = [...s.log];
  const push = (line: string) => {
    log.push(line);
    if (log.length > 14) log.shift();
  };

  push("Will left the sheath.");

  const ackVia: Channel | null = s.field ? "field" : s.light ? "light" : null;
  if (!ackVia) {
    push("No ack. Field dark. Light dark. HOLD.");
    return {
      ...s,
      flexed: false,
      last: { kind: "hold", reason: "no ack", at: now },
      log,
    };
  }

  push(ackVia === "field" ? "Ack on Litz (field)." : "Ack on PMMA (light spare).");

  if (!s.sound) {
    push("Will heard. PVDF dark. Valve silent. Muscle does not move.");
    return {
      ...s,
      flexed: false,
      last: { kind: "heard-silent", at: now },
      log,
    };
  }

  push("Valve click. Pair twitch. Heat into the hollow.");
  return {
    ...s,
    flexed: true,
    heat: Math.min(1, s.heat + 0.34),
    last: { kind: "twitch", at: now },
    log,
  };
}

export function toggle(s: CouponState, ch: Channel): CouponState {
  const next = { ...s, [ch]: !s[ch], log: [...s.log] };
  if (next.log.length > 14) next.log.shift();
  next.log.push(`${ch} ${next[ch] ? "up" : "killed"}.`);
  if (!next.field && !next.light && next.flexed) {
    next.flexed = false;
    next.log.push("Comms gone mid-move. HOLD.");
    next.last = { kind: "hold", reason: "comms dropped", at: Date.now() };
  }
  return next;
}
