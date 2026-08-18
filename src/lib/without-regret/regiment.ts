/**
 * Without Regret testers pick the oldest product still under 95.
 * Test it. If under the bar, go find three options. They do not sit.
 * This loop does not invent a 95. Coupon, click, and bench are not K.
 */

import { CREW_BAR } from "@/lib/lab/auto-crew";
import type { OfficeProduct, OfficeTest } from "./types";
import { useOfficeVault } from "./vault";

export { CREW_BAR };

export type RegimentTick = {
  at: number;
  productId: string;
  sku: string;
  name: string;
  fit: number;
  underBar: boolean;
  options: number;
  live: boolean;
  dark: boolean;
  note: string;
  liveCount?: number;
  names?: string;
};

export function fitOf(
  test: { metrics?: { label: string; value: string }[] } | null | undefined,
): number | null {
  if (!test) return null;
  const fit = test.metrics?.find((m) => /fit/i.test(m.label));
  if (!fit) return null;
  const n = Number(String(fit.value).replace(/%/g, ""));
  return Number.isFinite(n) ? n : null;
}

export function latestTestFor(productId: string): OfficeTest | null {
  const tests = useOfficeVault.getState().tests ?? [];
  return tests.find((t) => t.productId === productId) ?? null;
}

function needsBar(productId: string): boolean {
  const last = latestTestFor(productId);
  const fit = fitOf(last);
  return last == null || fit == null || fit < CREW_BAR;
}

/** Oldest product still under CREW_BAR. Skip already-tried ids so they rotate. */
export function nextUnderBarProduct(skipIds?: Set<string>): OfficeProduct | null {
  const products = useOfficeVault.getState().products ?? [];
  let pick: OfficeProduct | null = null;
  let oldest = Number.POSITIVE_INFINITY;
  for (const p of products) {
    if (skipIds?.has(p.id)) continue;
    if (!needsBar(p.id)) continue;
    const at = latestTestFor(p.id)?.createdAt ?? 0;
    if (at < oldest) {
      oldest = at;
      pick = p;
    }
  }
  return pick;
}

export function countUnderBar(): number {
  const products = useOfficeVault.getState().products ?? [];
  let n = 0;
  for (const p of products) {
    if (needsBar(p.id)) n += 1;
  }
  return n;
}
