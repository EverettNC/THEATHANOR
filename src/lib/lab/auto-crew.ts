/**
 * Standing duty. Testers pick the next product themselves.
 * Test it. If under 95, file three options. Rotate to the oldest
 * unfinished product. They do not wait for Everett to assign a job.
 * Scores stay honest — this loop does not invent a 95.
 */

import {
  PRODUCT_CATALOG,
  type CatalogFamily,
} from "./product-catalog";
import {
  catalogIdFromPartNumber,
  type DeskJob,
} from "./test-queue";
import { getCatalogEntry } from "./product-catalog";
import { recordLabRun } from "./record-lab-run";
import { sameResult } from "./same-result";
import { useProductLabStore } from "./store";
import { VERDICT_THRESHOLDS, type LabEvaluation } from "./types";

export const CREW_BAR = VERDICT_THRESHOLDS.mustPrescribeBelow;

export type CrewTick = {
  at: number;
  desk: "central" | "without-regret";
  jobId: string;
  label: string;
  percent: number;
  empirical: number;
  verdict: string;
  underBar: boolean;
  options: number;
};

export function latestByCatalog(history: LabEvaluation[]): Map<string, LabEvaluation> {
  const latest = new Map<string, LabEvaluation>();
  for (const ev of history) {
    const id = catalogIdFromPartNumber(ev.intake.partNumber);
    if (!id) continue;
    const prev = latest.get(id);
    if (!prev || ev.createdAt >= prev.createdAt) latest.set(id, ev);
  }
  return latest;
}

const QEJC_ID = "qejc-01";

// When the crew last looked at each product, filed or not. A re-score that matches the
// last one on file is not filed, so rotation cannot ride on the trail's timestamps alone.
const checkedAt = new Map<string, number>();

/** Oldest unstamped product, else oldest product still under 95. */
export function nextCrewJob(
  history: LabEvaluation[],
  skipIds?: Set<string>,
): DeskJob | null {
  const latest = latestByCatalog(history);
  let pick: { job: DeskJob; at: number } | null = null;
  for (const e of PRODUCT_CATALOG) {
    if (skipIds?.has(e.id)) continue;
    const ev = latest.get(e.id);
    const needs = !ev || ev.overallPercent < CREW_BAR;
    if (!needs) continue;
    const at = Math.max(ev?.createdAt ?? 0, checkedAt.get(e.id) ?? 0);
    const job: DeskJob = { id: e.id, label: e.label, family: e.family as CatalogFamily };
    if (!pick || at < pick.at) pick = { job, at };
  }
  return pick?.job ?? null;
}

/** Central Lab walk — QEJC stays on Without Regret. */
export function nextCentralJob(
  history: LabEvaluation[],
  skipIds?: Set<string>,
): DeskJob | null {
  const skip = new Set(skipIds);
  skip.add(QEJC_ID);
  return nextCrewJob(history, skip);
}

export function countOpenJobs(history: LabEvaluation[]): { open: number; total: number } {
  const catalog = PRODUCT_CATALOG ?? [];
  const latest = latestByCatalog(Array.isArray(history) ? history : []);
  let open = 0;
  for (const e of catalog) {
    const ev = latest.get(e.id);
    if (!ev || ev.overallPercent < CREW_BAR) open += 1;
  }
  return { open, total: catalog.length };
}

export function optionCount(ev: LabEvaluation): number {
  return (ev.specialistScores ?? []).reduce(
    (n, s) => n + [s.workingPath, s.alternate, s.third].filter(Boolean).length,
    0,
  );
}

export function runCrewTick(skipIds?: Set<string>): CrewTick | null {
  const history = useProductLabStore.getState().history;
  const job = nextCentralJob(history, skipIds);
  if (!job) return null;
  const entry = getCatalogEntry(job.id);
  if (!entry) throw new Error(`Unknown desk job: ${job.id}`);
  let fresh: LabEvaluation;
  try {
    fresh = entry.run();
  } catch (err) {
    skipIds?.add(job.id);
    throw err;
  }
  checkedAt.set(job.id, Date.now());
  const prev = latestByCatalog(history).get(job.id);
  const ev = prev && sameResult(prev, fresh) ? prev : recordLabRun(fresh, "compact");
  return {
    at: Date.now(),
    desk: "central",
    jobId: job.id,
    label: job.label,
    percent: ev.overallPercent,
    empirical: ev.empiricalPercent ?? ev.evidencePercent ?? 0,
    verdict: ev.verdict,
    underBar: ev.overallPercent < CREW_BAR,
    options: optionCount(ev),
  };
}
