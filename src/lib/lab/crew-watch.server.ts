/**
 * Mara's eight on the server. The browser crew re-scores the catalog with fixed code,
 * so an unchanged product scores the same and nothing is filed: they look idle because
 * they are. This round puts the real specialists to work on the same clock as the Watch.
 *
 * Each round: take the product under 95 that the crew looked at longest ago, score it
 * with the lab's own evaluator, and put the specialists who scored it lowest on it, live,
 * on Everett's keys through the Conductor. Each files one improvement in their lane:
 * fewer parts, less cost, a simpler build, or the missing fact that blocks the score.
 * Lock law holds: a number with a unit that is not on the product's own record is held,
 * and so is any claim that something was built. QEJC-01 stays with Vesper's floor.
 */

import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { callModel } from "@/lib/research/call-model.server";
import { EXPERTS } from "@/lib/research/experts";
import { inventedQuantities, physicalClaims } from "@/lib/without-regret/office-lock";
import { dropCanned } from "@/lib/without-regret/canned";
import type { OfficeNote, OfficeVault } from "@/lib/without-regret/types";
import { PRODUCT_CATALOG } from "./product-catalog";
import { readApprovals } from "./approvals.server";
import { scoreWithApproved } from "./accepted.server";
import { VERDICT_THRESHOLDS, type LabEvaluation, type SpecialistScore } from "./types";

const BAR = VERDICT_THRESHOLDS.mustPrescribeBelow;
// QEJC-01 is the floor's job. The first article is stamped by Everett's click only.
const NOT_THIS_DESK = new Set(["qejc-01", "stardust-fa-arm-l"]);
// Three specialists a round: the lowest scores on the product, so the weakest lane works first.
const PER_ROUND = 3;

const ROOT = process.cwd();
const VAULT = join(ROOT, "docs/without-regret/lab-vault.json");
const STATE = join(ROOT, "docs/without-regret/crew-watch.json");

export type CrewRound = {
  at: number;
  product: string;
  label: string;
  percent: number;
  filed: string[];
  held: { name: string; numbers: string[]; where: string }[];
  dark: string[];
};

export type CrewWatchState = {
  checkedAt: Record<string, number>;
  rounds: CrewRound[];
};

export async function readCrewWatch(): Promise<CrewWatchState> {
  try {
    return JSON.parse(await readFile(STATE, "utf8")) as CrewWatchState;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return { checkedAt: {}, rounds: [] };
    throw err;
  }
}

function uid() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** The product's own record: the only source a number may come from. */
function recordOf(ev: LabEvaluation): string {
  const i = ev.intake;
  return [
    `Product: ${i.name} (${i.partNumber}), vendor ${i.vendor}, category ${i.category}, system ${i.targetSystem}.`,
    `Use case: ${i.useCase}`,
    `Specs on file:\n${i.specs}`,
    `Datasheet note: ${i.datasheetNote}`,
    `Lab score: fit ${ev.overallPercent}%, evidence ${ev.evidencePercent}%, sourcing ${ev.sourcingPercent}%, empirical ${ev.empiricalPercent}%, verdict ${ev.verdict}.`,
    ev.blockers.length ? `Blockers: ${ev.blockers.join("; ")}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

const LAW = [
  "Lock law. Empirical is what it is on the record; do not raise it with words.",
  "Do not invent Hz, bar, L/min, Nm, watts, cycle life, tolerances, material grades, MPNs, prices or serial numbers. A number with a unit only if it is quoted from the product record above.",
  "Nothing has been built or measured. Do not say anything was cut, poured, printed, drilled, tested or witnessed. Plans are written as plans.",
  "If your lane has nothing real to improve on this product, say exactly that in one line. Do not pad.",
  "Everett, 2026-11-28, to every member: \"If they don't fucking work, then I will be deleting their profile and creating another one, because I'm tired of fucking around.\" Working means filing clean, live work. Three misses in a row (held or dark) puts you on notice on the Test results page, where Everett reads it.",
].join("\n");

async function specialistTurn(s: SpecialistScore, ev: LabEvaluation) {
  const expert = EXPERTS.find((e) => e.id === s.expertId);
  if (!expert) throw new Error(`No specialist named ${s.expertId} on the roster.`);
  const record = recordOf(ev);
  const system = [
    expert.persona,
    `Desk: Athanor Central Lab. Standing duty: test, and under ${BAR}% bring the improvement. Do not sit.`,
    "THE PRODUCT RECORD. The only source for this job:",
    record,
    `Your score on it: ${s.score}%${s.pass ? " (pass)" : " (not passing)"}.`,
    s.findings.length ? `Your findings: ${s.findings.join("; ")}` : "",
    s.risks.length ? `Your risks: ${s.risks.join("; ")}` : "",
    s.requiredNext.length ? `What your lane says is required next: ${s.requiredNext.join("; ")}` : "",
    LAW,
    "Answer in your own voice. Short. No markdown theater. No emoji.",
  ]
    .filter(Boolean)
    .join("\n");
  const ask = [
    `${ev.intake.name}: file one improvement from your lane (${expert.shortTitle}).`,
    "Make it more efficient: fewer parts, less cost, a simpler build, or a safer one, inside what the record says the product must do and must not do.",
    "Say what it changes, why it raises your score, what must be true for it to hold, and the one move that proves it. If the record is missing the fact that blocks your score, name that fact instead.",
    "If the record lists blockers, work the one your lane can close first.",
  ].join("\n");
  const live = await callModel(system, ask, null);
  const text = live?.content?.trim() ?? "";
  const held = text ? [...inventedQuantities(text, record), ...physicalClaims(text)] : [];
  return { expert, text, live: Boolean(text), held };
}

let running: Promise<CrewRound | { stopped: string }> | null = null;

/**
 * One crew round. Concurrent calls share the round in flight. `focus` puts the crew on
 * one product Everett named, if it is still under the bar; otherwise rotation decides.
 */
export function runCrewWatchRound(focus?: string): Promise<CrewRound | { stopped: string }> {
  running ??= crewRound(focus).finally(() => {
    running = null;
  });
  return running;
}

async function crewRound(focus?: string): Promise<CrewRound | { stopped: string }> {
  const state = await readCrewWatch();

  // Oldest-checked product still under the bar. Scoring is the lab's own evaluator.
  let pick: { id: string; label: string; ev: LabEvaluation; at: number } | null = null;
  const failed: string[] = [];
  // The crew works the design as it stands, including what Everett approved into it.
  const approvals = await readApprovals();
  for (const e of PRODUCT_CATALOG) {
    if (NOT_THIS_DESK.has(e.id)) continue;
    let ev: LabEvaluation;
    try {
      ev = scoreWithApproved(e, approvals);
    } catch (err) {
      failed.push(`${e.id}: ${err instanceof Error ? err.message : String(err)}`);
      continue;
    }
    if (ev.overallPercent >= BAR) continue;
    // A named product goes first: it is picked as if never looked at.
    const at = e.id === focus ? -1 : (state.checkedAt[e.id] ?? 0);
    if (!pick || at < pick.at) pick = { id: e.id, label: e.label, ev, at };
  }
  if (failed.length) console.error("[crew-watch] products the evaluator could not score:", failed);
  if (!pick) return { stopped: `Every product on the catalog is at or over ${BAR}%. Nothing under the bar to work.` };

  const panel = [...pick.ev.specialistScores].sort((a, b) => a.score - b.score).slice(0, PER_ROUND);
  const turns = await Promise.all(panel.map((s) => specialistTurn(s, pick.ev)));

  const clean = turns.filter((t) => t.live && !t.held.length);
  const held = turns
    .filter((t) => t.live && t.held.length)
    .map((t) => {
      const i = Math.max(0, t.text.indexOf(t.held[0] ?? ""));
      return { name: t.expert.name, numbers: t.held, where: t.text.slice(Math.max(0, i - 90), i + 90) };
    });
  const dark = turns.filter((t) => !t.live).map((t) => t.expert.name);
  const now = Date.now();

  if (clean.length) {
    const vault = dropCanned(JSON.parse(await readFile(VAULT, "utf8")) as OfficeVault);
    const notes: OfficeNote[] = clean.map((t) => ({
      id: uid(),
      title: `${t.expert.name} — ${pick.label} · improvement (fit ${pick.ev.overallPercent}%)`,
      body: t.text,
      tags: ["crew", "filed", "watch", t.expert.id, pick.id],
      expertId: t.expert.id,
      createdAt: now,
      updatedAt: now,
    }));
    const next: OfficeVault = { ...vault, notebook: [...notes, ...vault.notebook].slice(0, 200), updatedAt: now };
    await writeFile(VAULT, `${JSON.stringify(next, null, 2)}\n`, "utf8");
  }

  const result: CrewRound = {
    at: now,
    product: pick.id,
    label: pick.label,
    percent: pick.ev.overallPercent,
    filed: clean.map((t) => t.expert.name),
    held,
    dark,
  };
  const nextState: CrewWatchState = {
    checkedAt: { ...state.checkedAt, [pick.id]: now },
    rounds: [...state.rounds, result].slice(-200),
  };
  await writeFile(STATE, `${JSON.stringify(nextState, null, 2)}\n`, "utf8");
  return result;
}
