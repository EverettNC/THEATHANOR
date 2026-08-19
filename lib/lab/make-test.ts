/** Make a test. Live lane writes the report. No invented K. */

import type { TestKind, TestStatus } from "./products";

export const MAKE_PRESETS = [
  {
    id: "cases",
    title: "Seven cases",
    kind: "mechanical" as TestKind,
    lane: "lane-2",
    leadId: "amir",
    leadName: "Amir Hassan",
    hint: "Run the law. Including one-side dead. Sim. Not metal.",
  },
  {
    id: "split",
    title: "Pair-asymmetry",
    kind: "mechanical" as TestKind,
    lane: "lane-2",
    leadId: "elena",
    leadName: "Elena Voss",
    hint: "Left rises, right does not — or reverse. HOLD both.",
  },
  {
    id: "stock",
    title: "Station 01 — stock",
    kind: "mechanical" as TestKind,
    lane: "lane-1",
    leadId: "rina",
    leadName: "Rina Okonkwo",
    hint: "Did we cut a blank we can hold?",
  },
  {
    id: "pocket",
    title: "Station 02 — one pocket",
    kind: "mechanical" as TestKind,
    lane: "lane-1",
    leadId: "rina",
    leadName: "Rina Okonkwo",
    hint: "One rectangular cut. Both seats in it.",
  },
  {
    id: "click",
    title: "Sound click",
    kind: "electrical" as TestKind,
    lane: "lane-2",
    leadId: "amir",
    leadName: "Amir Hassan",
    hint: "One click. One valve. Both sides sit on it.",
  },
  {
    id: "seen",
    title: "What we just did",
    kind: "mechanical" as TestKind,
    lane: "lane-1",
    leadId: "rina",
    leadName: "Rina Okonkwo",
    hint: "Write what happened. Silicon files it. No made-up numbers.",
  },
] as const;

export type MakePresetId = (typeof MAKE_PRESETS)[number]["id"];

export function presetById(id: string) {
  return MAKE_PRESETS.find((p) => p.id === id) ?? MAKE_PRESETS[0]!;
}

export function parseFiled(text: string): {
  status: TestStatus;
  summary: string;
  method: string;
  findings: string[];
  recommendations: string[];
  openIssues: string[];
} {
  const grab = (label: string) => {
    const re = new RegExp(`${label}\\s*:\\s*([\\s\\S]*?)(?=\\n[A-Z][A-Z ]+:|$)`, "i");
    return (text.match(re)?.[1] ?? "").trim();
  };
  const bullets = (block: string) =>
    block
      .split("\n")
      .map((l) => l.replace(/^[-*•]\s*/, "").trim())
      .filter(Boolean)
      .slice(0, 8);

  const rawStatus = grab("STATUS").toLowerCase();
  const status: TestStatus = rawStatus.includes("pass")
    ? "pass"
    : rawStatus.includes("fail")
      ? "fail"
      : "conditional";

  return {
    status,
    summary: grab("SUMMARY") || text.slice(0, 400),
    method: grab("METHOD") || "Filed from Make a test. Live lane. Not a datasheet.",
    findings: bullets(grab("FINDINGS")).length ? bullets(grab("FINDINGS")) : [text.slice(0, 280)],
    recommendations: bullets(grab("RECS")).length ? bullets(grab("RECS")) : ["Keep K empty until two coupons overlap."],
    openIssues: bullets(grab("ISSUES")),
  };
}

export const MAKE_SYSTEM = `You file a test for Without Regret. QEJC first article. Everett dreamed it. Silicon files.

Law: one rectangular cut, one valve, both sides sit on it. Pair matches by topology. Left-only is HOLD both. K = Δt peak L−R. Named. Empty until two coupons overlap (30 clicks, drop 3, medians inside each other's IQR). No invented bar, Hz, ms, cycle life, or K.

Write ONLY this shape:
STATUS: pass | fail | conditional
SUMMARY: two or three sentences. What was run. What is still empty.
METHOD: how this was run. Say sim if it was sim. Say metal if they held a part.
FINDINGS:
- fact
RECS:
- next physical step
ISSUES:
- what is still not proven

If they did not measure two coupons, STATUS cannot be pass on K. Sim pass is conditional. A limp is fail.`;
