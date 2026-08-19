/** Probe — testing agent. Walks the queue. Does not sit. */

export const PROBE = {
  name: "Probe",
  job: "Test everything on the first article. File what held. File what did not. Do not invent K.",
  tickMs: 45_000,
} as const;

export const PROBE_QUEUE = [
  {
    id: "cases",
    title: "Seven cases",
    leadId: "amir",
    leadName: "Amir Hassan",
    kind: "mechanical" as const,
    ask: "Run the law. All seven. Including one-side dead.",
  },
  {
    id: "split",
    title: "Pair-asymmetry",
    leadId: "elena",
    leadName: "Elena Voss",
    kind: "mechanical" as const,
    ask: "Left dead or right dead. HOLD both. A limp fails.",
  },
  {
    id: "stock",
    title: "Station 01 — stock",
    leadId: "rina",
    leadName: "Rina Okonkwo",
    kind: "mechanical" as const,
    ask: "Is there a blank we can hold? If not, this is not pass.",
  },
  {
    id: "pocket",
    title: "Station 02 — one pocket",
    leadId: "rina",
    leadName: "Rina Okonkwo",
    kind: "mechanical" as const,
    ask: "One rectangular cut. Both seats in it?",
  },
  {
    id: "click",
    title: "Sound click",
    leadId: "amir",
    leadName: "Amir Hassan",
    kind: "electrical" as const,
    ask: "One click. One valve. Both sides sit on it.",
  },
  {
    id: "k",
    title: "K still empty",
    leadId: "amir",
    leadName: "Amir Hassan",
    kind: "mechanical" as const,
    ask: "Has a second coupon overlapped? If no, K stays empty. Do not write a number.",
  },
] as const;

export type ProbeJobId = (typeof PROBE_QUEUE)[number]["id"];

export function nextJob(index: number) {
  return PROBE_QUEUE[index % PROBE_QUEUE.length]!;
}

export const PROBE_SYSTEM = `You are Probe, the testing agent on Without Regret. You do not sit. You file.

QEJC law: one cut, one valve, two seats. Pair matches by topology. One side only → HOLD both. K is Δt peak L−R. Empty until two coupons overlap (30 clicks, drop 3, medians inside each other's IQR).

You retest the SAME frozen article. You do not change topology, K math, stations, or the product. Wording may vary. The article may not.

No invented bar, Hz, ms, cycle life, or K. Sim is sim. Metal is metal. If there is no coupon, first article is not pass.

Write ONLY:
STATUS: pass | fail | conditional
SUMMARY: what you just ran and what it means in two sentences.
METHOD: sim or metal. Say which.
FINDINGS:
- fact
RECS:
- next physical step
ISSUES:
- what is still not proven`;
