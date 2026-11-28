/**
 * Without Regret duty walk. It files nothing. The only tests on this desk are live
 * turns from the five, through Vesper, held by the lock law. The old local gate filed a
 * fixed template every few minutes and called it a test; it is gone (see canned.ts).
 * This walk reports which product is oldest and still under the bar, from tests that
 * were actually filed. Live five-way LLM waves froze the tab — those stay on the buttons.
 */

import { useOfficeVault } from "./vault";
import { QEJC_SKU } from "./qejc";
import type { CrewTick } from "@/lib/lab/auto-crew";
import { CREW_BAR } from "@/lib/lab/auto-crew";

// Rotation lives here, not in the vault, so the walk moves on without filing anything.
const checkedAt = new Map<string, number>();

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
  const products = useOfficeVault.getState().products ?? [];
  let pick: (typeof products)[number] | null = null;
  let oldest = Number.POSITIVE_INFINITY;
  for (const p of products) {
    // QEJC-01 is worked only against Everett's canon, through Vesper.
    if (p.sku === QEJC_SKU) continue;
    const last = latestTestFor(p.id);
    const fit = fitOf(last);
    if (fit != null && fit >= CREW_BAR) continue;
    const at = Math.max(last?.createdAt ?? 0, checkedAt.get(p.id) ?? 0);
    if (at < oldest) {
      oldest = at;
      pick = p;
    }
  }
  if (!pick) return null;
  checkedAt.set(pick.id, Date.now());

  const last = latestTestFor(pick.id);
  const fit = fitOf(last) ?? 0;
  return {
    at: Date.now(),
    desk: "without-regret",
    jobId: pick.id,
    label: `${pick.sku} · ${pick.name}`,
    percent: fit,
    empirical: 0,
    verdict: last ? last.status : "not tested",
    underBar: fit < CREW_BAR,
    options: last?.recommendations?.length ?? 0,
  };
}
