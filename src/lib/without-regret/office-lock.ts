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
