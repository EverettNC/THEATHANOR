/**
 * Without Regret testers work this desk without Everett assigning.
 * Same rule: test the product. Under 95, file three options. Repeat.
 */

import { saveOfficeVault } from "./persist.server";
import { runOfficeProductTest } from "./office-test";
import { useOfficeVault } from "./vault";
import type { CrewTick } from "@/lib/lab/auto-crew";
import { CREW_BAR } from "@/lib/lab/auto-crew";

function latestTestFor(productId: string) {
  const tests = useOfficeVault.getState().tests;
  return tests.find((t) => t.productId === productId) ?? null;
}

function fitOf(test: { metrics?: { label: string; value: string }[] } | null): number | null {
  if (!test) return null;
  const fit = test.metrics?.find((m) => /fit/i.test(m.label));
  if (!fit) return null;
  const n = Number(String(fit.value).replace(/%/g, ""));
  return Number.isFinite(n) ? n : null;
}

export function runOfficeCrewTick(): CrewTick | null {
  const vault = useOfficeVault.getState();
  const products = vault.products ?? [];
  if (products.length === 0) return null;

  let pick = products[0];
  let oldest = Number.POSITIVE_INFINITY;
  for (const p of products) {
    const last = latestTestFor(p.id);
    const fit = fitOf(last);
    const needs = last == null || fit == null || fit < CREW_BAR;
    if (!needs) continue;
    const at = last?.createdAt ?? 0;
    if (at < oldest) {
      oldest = at;
      pick = p;
    }
  }

  const last = latestTestFor(pick.id);
  const fit = fitOf(last);
  if (last && fit != null && fit >= CREW_BAR) return null;

  const rec = runOfficeProductTest(pick);
  vault.fileProductTest(rec);
  const snap = useOfficeVault.getState().snapshot();
  void saveOfficeVault({ data: snap }).catch(() => {
    /* locker write is best-effort */
  });

  const nextFit = fitOf(rec) ?? 0;
  return {
    at: Date.now(),
    desk: "without-regret",
    jobId: pick.id,
    label: `${pick.sku} · ${pick.name}`,
    percent: nextFit,
    empirical: 0,
    verdict: rec.status,
    underBar: nextFit < CREW_BAR,
    options: rec.recommendations?.length ?? 0,
  };
}
