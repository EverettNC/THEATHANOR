/**
 * Central Lab standing duty. Mara's eight. Cheap local evaluate.
 * Oldest under-95 catalog product except QEJC (Without Regret's article).
 * They test. Under 95 they file three options. They do not sit.
 * Scores stay honest — this loop does not invent a 95.
 */

import { useEffect, useState } from "react";
import {
  CREW_BAR,
  latestByCatalog,
  nextCrewJob,
  optionCount,
  type CrewTick,
} from "./auto-crew";
import { PRODUCT_CATALOG, type CatalogFamily } from "./product-catalog";
import { useProductLabStore } from "./store";
import { runDeskJob, type DeskJob } from "./test-queue";
import type { LabEvaluation } from "./types";

const SKIP_ID = "qejc-01";
const NEXT_MS = 20_000;
const IDLE_MS = 45_000;

/** Same walk as nextCrewJob, minus QEJC. */
function nextCentralJob(history: LabEvaluation[]): DeskJob | null {
  const job = nextCrewJob(history);
  if (!job || job.id !== SKIP_ID) return job;
  const latest = latestByCatalog(history);
  let pick: { job: DeskJob; at: number } | null = null;
  for (const e of PRODUCT_CATALOG) {
    if (e.id === SKIP_ID) continue;
    const ev = latest.get(e.id);
    const needs = !ev || ev.overallPercent < CREW_BAR;
    if (!needs) continue;
    const at = ev?.createdAt ?? 0;
    const candidate: DeskJob = {
      id: e.id,
      label: e.label,
      family: e.family as CatalogFamily,
    };
    if (!pick || at < pick.at) pick = { job: candidate, at };
  }
  return pick?.job ?? null;
}

export function useCentralRegiment(enabled: boolean) {
  const [last, setLast] = useState<CrewTick | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) return;
    if (typeof window === "undefined") return;
    let cancelled = false;
    let busy = false;
    let timer: number | undefined;

    const schedule = (ms: number) => {
      if (cancelled) return;
      if (timer !== undefined) window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        job();
      }, ms);
    };

    const job = () => {
      if (busy || cancelled) return;
      busy = true;
      try {
        const history = useProductLabStore.getState().history;
        const pick = nextCentralJob(history);
        if (!pick) {
          schedule(IDLE_MS);
          return;
        }
        const ev = runDeskJob(pick.id);
        if (!cancelled) {
          setLast({
            at: Date.now(),
            desk: "central",
            jobId: pick.id,
            label: pick.label,
            percent: ev.overallPercent,
            empirical: ev.empiricalPercent ?? ev.evidencePercent ?? 0,
            verdict: ev.verdict,
            underBar: ev.overallPercent < CREW_BAR,
            options: optionCount(ev),
          });
          setError(null);
        }
        schedule(NEXT_MS);
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "Regiment missed.");
        }
        schedule(NEXT_MS);
      } finally {
        busy = false;
      }
    };

    job();
    return () => {
      cancelled = true;
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [enabled]);

  return { last, error, onDuty: enabled };
}
