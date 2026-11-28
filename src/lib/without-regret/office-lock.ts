/**
 * Lock law, enforced on the desk instead of trusted to the model:
 * "No invented numbers. Do not invent bar, L/min, Hz, Nm, watts, or cycle life."
 *
 * Every measured quantity in an office brief (a number with a unit) must already
 * be in Everett's structure on file. Anything else is held: the brief is not filed
 * and the held quantities are shown, so nothing lands in the record on a model's word.
 */

const UNITS = [
  "mm", "cm", "µm", "um", "nm", "m",
  "N·m", "N\\.m", "Nm", "kN", "N",
  "bar", "psi", "kPa", "MPa", "Pa",
  "THz", "GHz", "MHz", "kHz", "Hz",
  "°C", "°F", "°",
  "%",
  "VDC", "VAC", "kV", "mV", "V",
  "µA", "uA", "mA", "A",
  "µs", "us", "ms", "s", "sec", "seconds", "min", "minutes", "hr", "hrs", "hours", "h",
  "kS/s", "S/s", "Ω", "ohm", "dB",
  "kW", "W", "L/min", "lb", "kg", "g",
  "cycles", "clicks",
];

const UNIT_ALT = UNITS.sort((a, b) => b.length - a.length).join("|");

/** A number (with optional range or dimensions) followed by a unit. */
const QUANTITY = new RegExp(
  `(?<![\\w.])\\d+(?:[.,]\\d+)?(?:\\s?(?:[×x–-]|to)\\s?\\d+(?:[.,]\\d+)?)*\\s?(?:${UNIT_ALT})(?![\\w/])`,
  "g",
);

function norm(s: string): string {
  return s.replace(/\s+/g, "").replace(/,/g, "").replace(/[–]/g, "-").toLowerCase();
}

/** Quantities in `brief` that do not appear in `canon`. Empty means the brief may be filed. */
export function inventedQuantities(brief: string, canon: string): string[] {
  const onFile = norm(canon);
  const found = brief.match(QUANTITY) ?? [];
  const held: string[] = [];
  for (const q of found) {
    const n = norm(q);
    if (!onFile.includes(n) && !held.includes(q.trim())) held.push(q.trim());
  }
  return held;
}

/**
 * Nothing physical has been made on this desk. A brief that says a coupon was cut,
 * poured, drilled, measured or witnessed, or counts coupons up from zero, is a claim
 * of work that did not happen. Those lines are held with the invented numbers.
 * Caught 2026-11-28: "Coupons made: 0 → 1 (this step)" in a talk-only round.
 */
const PHYSICAL_CLAIMS: RegExp[] = [
  /coupons?\s+(?:made|cut|poured|on file)\s*:?\s*0\s*(?:→|->|to)\s*[1-9]\d*/gi,
  /coupons?\s+(?:made|cut|poured|on file)\s*:?\s*[1-9]\d*(?!\s*(?:→|->|to))/gi,
  /\b(?:we|i|forge|vesper|canon|quill|warden)\s+(?:cut|poured|drilled|machined|milled|measured|clicked|witnessed|cast|built)\b(?!\s+(?:will|when|after|until|nothing|no\b))/gi,
  /\bfirst\s+(?:metal|coupon)\s+(?:is|was|has been|got)\s+(?:cut|made|poured)\b/gi,
];

// A claim inside a condition or a plan is not a claim: "until the first coupon is cut",
// "before first metal cut", "we will cut", "no coupon has been cut".
const NOT_YET = /\b(?:until|before|after|when|once|unless|if|will|shall|to be|not yet|no|nothing|never|awaiting|pending|then)\b[^.\n]{0,40}$/i;

export function physicalClaims(brief: string): string[] {
  const held: string[] = [];
  for (const re of PHYSICAL_CLAIMS) {
    re.lastIndex = 0;
    for (const m of brief.matchAll(re)) {
      const before = brief.slice(Math.max(0, (m.index ?? 0) - 48), m.index ?? 0);
      if (NOT_YET.test(before)) continue;
      const line = m[0].trim();
      if (!held.includes(line)) held.push(line);
    }
  }
  return held;
}
