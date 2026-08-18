/**
 * Without Regret testers only. Not Central Lab.
 * Vesper / Canon / Quill / Forge / Warden.
 * Does not call Mara's panel.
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
    path: "OPTION 1: pair coupon only. Slot + two diaphragms + one fail-closed valve + sound click. No vendor kit.",
    alt: "OPTION 2: freeze the sheath wall (given). Do not grow a chassis brain.",
    third: "OPTION 3: one joint pocket. Do not open a full-limb article until K is named from a coupon we made.",
  },
  canon: {
    path: "OPTION 1: file what is locked vs open. K is named. K value is empty. Empirical 0.",
    alt: "OPTION 2: mark owner-stated vs measured. Lived truth is not a coupon on file.",
    third: "OPTION 3: no public line until a coupon we made repeats.",
  },
  quill: {
    path: "OPTION 1: write the pair as we make it. No catalog language. No invented bar or Hz.",
    alt: "OPTION 2: first-article sentence only. Not a production casing. Not a sheath program.",
    third: "OPTION 3: internal locker copy. Not a press deck.",
  },
  forge: {
    path: "OPTION 1: we cut the mini-diaphragm. We pour McKibben A20–A30. We make the fail-closed valve.",
    alt: "OPTION 2: Drawing 001 slot is the pocket. Mount is not drawn. Correct. Do not invent Nm.",
    third: "OPTION 3: first article is the coupon. Buy list is bolts, screws, stock.",
  },
  warden: {
    path: "OPTION 1: inspect the clock. Working means they filed. Talk is idle.",
    alt: "OPTION 2: fail-closed if field and light are both dark. That is the hold.",
    third: "OPTION 3: this office does not use Central Lab names. Private roster only.",
  },
};

export function runOfficeProductTest(p: OfficeProduct): OfficeTest {
  const scratch = p.sku === QEJC_SKU || /QEJC|from scratch|we make/i.test(`${p.name} ${p.description}`);
  const options = OFFICE_TEAM.flatMap((m) => {
    const t = OFFICE_TRIO[m.id];
    return [`${m.name}: ${t.path}`, `${m.name}: ${t.alt}`, `${m.name}: ${t.third}`];
  });

  return {
    id: uid(),
    productId: p.id,
    kind: "office-gate",
    title: `${p.sku} · ${p.name} · under 95`,
    status: "caution",
    leadExpertId: "warden",
    leadExpertName: "Warden",
    summary: scratch
      ? `${p.name} on Without Regret. Office testers: Vesper, Canon, Quill, Forge, Warden. Not Central Lab. Empirical 0. Under 95 until a coupon we made repeats. Three options filed per person.`
      : `${p.name} on Without Regret. Same five. Not Mara's panel. Empirical 0. Under 95. Three options filed.`,
    method:
      "Without Regret office gate. Vesper leads. Warden inspects. Forge builds. Canon records. Quill writes. No Central Lab roster.",
    findings: OFFICE_TEAM.map((m) => `${m.name} · ${m.callsign}: coupon 0 · three options filed`),
    metrics: [
      { label: "Fit", value: "0%", ok: false },
      { label: "Empirical", value: "0%", ok: false },
      { label: "Roster", value: "office five", ok: true },
    ],
    recommendations: options,
    openIssues: [
      "First coupon not cut.",
      "K value empty.",
      "Public share locked.",
    ],
    mfgReady: false,
    createdAt: Date.now(),
  };
}
