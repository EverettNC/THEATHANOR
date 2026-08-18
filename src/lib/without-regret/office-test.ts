/**
 * Without Regret testers only. Not Central Lab. Not Mara's eight.
 */

import { OFFICE_TEAM, type OfficeMemberId } from "./office-team";
import { QEJC_SKU } from "./qejc";
import type { OfficeProduct, OfficeTest } from "./types";

function uid() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

type Trio = { path: string; alt: string; third: string };

const OFFICE_TRIO: Record<OfficeMemberId, Trio> = {
  vesper: {
    path: "OPTION 1: pair coupon only. Slot + two diaphragms + one fail-closed valve + sound click.",
    alt: "OPTION 2: freeze the sheath wall. Do not grow a chassis brain.",
    third: "OPTION 3: one joint pocket. Coupon is not K. Click is not K. No number until Everett files one.",
  },
  canon: {
    path: "OPTION 1: file locked vs open. K is named. K value empty. Empirical 0.",
    alt: "OPTION 2: mark owner-stated vs measured. Lived truth is not a coupon on file.",
    third: "OPTION 3: no public line until a coupon we made repeats.",
  },
  quill: {
    path: "OPTION 1: write the pair as we make it. No catalog language. No invented bar or Hz.",
    alt: "OPTION 2: first-article sentence only. Not a production casing.",
    third: "OPTION 3: internal locker copy. Not a press deck.",
  },
  forge: {
    path: "OPTION 1: we cut the mini-diaphragm. We pour McKibben A20–A30. We make the fail-closed valve.",
    alt: "OPTION 2: Drawing 001 slot is the pocket. Mount is not drawn. Do not invent Nm.",
    third: "OPTION 3: first article is the coupon. Buy list is bolts, screws, stock.",
  },
  warden: {
    path: "OPTION 1: inspect the clock. Working means they filed.",
    alt: "OPTION 2: fail-closed if field and light are both dark.",
    third: "OPTION 3: this office does not use Central Lab names.",
  },
};

export function officeTurnsForProduct(sku: string) {
  return OFFICE_TEAM.map((m) => {
    const t = OFFICE_TRIO[m.id];
    return {
      memberId: m.id,
      memberName: m.name,
      content: `${sku}\n${t.path}\n${t.alt}\n${t.third}\nEmpirical 0. K empty. Bench is not the number.`,
    };
  });
}

export function runOfficeProductTest(p: OfficeProduct): OfficeTest {
  const scratch =
    p.sku === QEJC_SKU || /QEJC|from scratch|we make/i.test(`${p.name} ${p.description}`);
  const options = officeTurnsForProduct(p.sku).flatMap((t) => t.content.split("\n").slice(1, 4));
  return {
    id: uid(),
    productId: p.id,
    kind: "office-gate",
    title: `${p.sku} · ${p.name} · under 95`,
    status: "caution",
    leadExpertId: "warden",
    leadExpertName: "Warden",
    summary: scratch
      ? `${p.name}. Without Regret testers: Vesper, Canon, Quill, Forge, Warden. Empirical 0. K empty. Coupon is not K. Bench is not the number.`
      : `${p.name}. Same five. Empirical 0. Under 95.`,
    method: "Without Regret office gate. Not Central Lab.",
    findings: OFFICE_TEAM.map((m) => `${m.name} · ${m.callsign}: coupon 0 · three options filed`),
    metrics: [
      { label: "Fit", value: "0%", ok: false },
      { label: "Empirical", value: "0%", ok: false },
    ],
    recommendations: options,
    openIssues: ["First coupon not cut.", "K value empty.", "Public share locked."],
    mfgReady: false,
    createdAt: Date.now(),
  };
}
