/**
 * Foreman rule: under mustPrescribeBelow, a specialist must return
 * USE THIS + ALTERNATE. Architecture / COTS class only — no invented MPNs.
 */

import type { ExpertId } from "@/lib/research/experts";
import { VERDICT_THRESHOLDS, type ProductIntake, type SpecialistScore } from "./types";

type Pair = { path: string; alt: string };

const PNEUMO: Partial<Record<ExpertId, Pair>> = {
  mara: {
    path: "USE THIS: Sheath FM wake → local valve sequence only; fail-closed HOLD on carrier drop — no chassis brain.",
    alt: "ALTERNATE: zone isolation valves default bleed-to-safe + local pressure latch if HOLD risks trapped force near care contact.",
  },
  kai: {
    path: "USE THIS: platinum-cure silicone bladder Shore A20–A30 under braided McKibben for trauma-aware muscle.",
    alt: "ALTERNATE: Shore A40 band + bellows / rolling diaphragm on coarse DOF if McKibben fatigue is the risk.",
  },
  elena: {
    path: "USE THIS: zone micro-compressor (arm / torso / hand) + isolation valves — crush-arm vascular isolate.",
    alt: "ALTERNATE: per-joint micro-compressor only on critical care DOF if zone mass is the blocker.",
  },
  amir: {
    path: "USE THIS: local pressure loop + PWM / proportional valve; open-loop FM only for coarse bootstrap.",
    alt: "ALTERNATE: bang-bang + local pressure deadband if proportional-valve lead time blocks first article.",
  },
  leo: {
    path: "USE THIS: McKibben force path + physical air-yield near care contact — not software-only limits.",
    alt: "ALTERNATE: Pneunet chambers on fingers / fine DOF with McKibben on arm if soft contact is the priority.",
  },
  rina: {
    path: "USE THIS: COTS survey — mini diaphragm compressors + SMC / Festo / Clippard-class valves + medical silicone; datasheets before BOM.",
    alt: "ALTERNATE: Parker / Nitto compressor class + Clippard only if Festo lead times slip — keep a dual shortlist.",
  },
  felix: {
    path: "USE THIS: body-side compressor budget; EMI keep-out sense vs PWM; muscle not on Sheath LTO.",
    alt: "ALTERNATE: capacitive apportionment buffer at zone if compressor inrush trips edge rails.",
  },
  sophia: {
    path: "USE THIS: fire-for-mm-only duty so Sheath mics stay viable — silence as a later measured target.",
    alt: "ALTERNATE: schedule compressor bursts off-cycle from acoustic listening windows if noise is the risk.",
  },
};

const SHEATH: Partial<Record<ExpertId, Pair>> = {
  mara: {
    path: "USE THIS: material air-gap isolation I/O map — optical / acoustic / magnetic only; no copper mind bus.",
    alt: "ALTERNATE: dual-path optical + magnetic with fail-closed if one modality is jammed — still no copper.",
  },
  kai: {
    path: "USE THIS: Smooth-On / Wacker platinum-cure Shore lock as design target + tensile / tear from datasheet band.",
    alt: "ALTERNATE: second grade shortlist (Dow / Momentive class) if primary Shore band fails coupon — still dielectric matrix.",
  },
  elena: {
    path: "USE THIS: freeze A1 envelope 13–15 in · 0.65 in · 4.5 in flare · bare shoulders — mold from locked dims.",
    alt: "ALTERNATE: redline only with Everett sign-off; do not grow over-shoulder or into limb geometry.",
  },
  felix: {
    path: "USE THIS: planar Litz + LTO-class core in flare; thermistors in pack; FM auth before claiming isolation.",
    alt: "ALTERNATE: split Litz current classes if continuous-temp vs pulse is the blocker — still no copper mind bus.",
  },
  rina: {
    path: "USE THIS: named COTS trio (silicone + PVDF + Litz) + mold-tool RFQ; longest-pole lead time on the trail.",
    alt: "ALTERNATE: second-source the longest pole first (Litz wind or mold) so first article is not single-vendor.",
  },
  leo: {
    path: "USE THIS: elastomer collar trauma-yield protocol (drop / crush) — matrix flexes, no hard shatter path.",
    alt: "ALTERNATE: flare coil-in-elastomer flex fatigue first if delamination at Litz / silicone is the risk.",
  },
  sophia: {
    path: "USE THIS: hardened optical frame parser + fail-closed photoreceiver before any absolute malware claim.",
    alt: "ALTERNATE: acoustic-only fail-closed command if optical SNR at 0.65 in is the first-article miss.",
  },
  amir: {
    path: "USE THIS: authenticated FM carrier, rate limits, fail-closed on unauthenticated induction (incl. external coil).",
    alt: "ALTERNATE: optical-only signed frames if magnetic carrier auth slips first article.",
  },
};

const STARDUST: Partial<Record<ExpertId, Pair>> = {
  mara: {
    path: "USE THIS: chassis I/O across the material gap only (acoustic / optical / magnetic) — no copper return into core.",
    alt: "ALTERNATE: fail-closed local hold if carrier is absent — no autonomous chassis brain.",
  },
  kai: {
    path: "USE THIS: soft-touch elastomer Shore A grade + PVDF film COTS for first limb coupon.",
    alt: "ALTERNATE: second Shore band if first coupon tears — still no rigid industrial arm as the care-contact path.",
  },
  elena: {
    path: "USE THIS: joint-local micro-compressor envelope per articulation zone — no central air trunk.",
    alt: "ALTERNATE: zone compressor + isolation valves if per-joint mass fails the envelope.",
  },
  felix: {
    path: "USE THIS: micro-node wake + local compressor draw budget; capacitive apportionment discharge path.",
    alt: "ALTERNATE: drop duty on non-critical zones first if rail inrush is the miss.",
  },
  rina: {
    path: "USE THIS: COTS mini-compressor + proportional valve + silicone bladder shortlist with datasheet links.",
    alt: "ALTERNATE: dual-vendor the compressor class so first article is not a single lead-time hostage.",
  },
  leo: {
    path: "USE THIS: soft-touch yield under unexpected resistance — air compliance, not a software limit only.",
    alt: "ALTERNATE: physical relief valve / bleed at care-contact DOF if software-only limits are the finding.",
  },
  sophia: {
    path: "USE THIS: tactile acoustic-return encoding so glove pressure never needs copper into Sheath.",
    alt: "ALTERNATE: optical strain on the same gap if acoustic SNR is the coupon miss.",
  },
  amir: {
    path: "USE THIS: FM wake for passive micro-nodes; fail-closed when carrier absent.",
    alt: "ALTERNATE: local latch + timed release if wake-only is too coarse for the first limb.",
  },
};

const GENERAL: Partial<Record<ExpertId, Pair>> = {
  mara: {
    path: "USE THIS: one system interface diagram + one high-leverage experiment before expanding scope.",
    alt: "ALTERNATE: freeze the isolation / command boundary first if the package still mixes mind and body.",
  },
  kai: {
    path: "USE THIS: attach datasheet grade + Shore / modulus / temp; shortlist two alternates.",
    alt: "ALTERNATE: hold BOM and run the coupon on the conservative grade if the primary sheet is missing numbers.",
  },
  elena: {
    path: "USE THIS: list envelope, loads, and duty-cycle numbers on the critical load path.",
    alt: "ALTERNATE: lock one joint / one zone first if the full envelope is not ready.",
  },
  amir: {
    path: "USE THIS: state control interface, bandwidth, and sensors for closed-loop use.",
    alt: "ALTERNATE: open-loop bootstrap with fail-closed default if the sensor set is not named.",
  },
  sophia: {
    path: "USE THIS: name modality, sample rate, and edge DSP path.",
    alt: "ALTERNATE: one-modality first article if multi-sensor fusion is still a claim.",
  },
  leo: {
    path: "USE THIS: specify compliance (Shore / yield) and contact safety under unexpected resistance.",
    alt: "ALTERNATE: physical yield path first; software current-limit is not the safety case.",
  },
  rina: {
    path: "USE THIS: confirm distributor, MOQ, and lead time — or name a COTS alternate.",
    alt: "ALTERNATE: dual-source the longest pole before locking the BOM.",
  },
  felix: {
    path: "USE THIS: specify voltage, current, bus, and EMI constraints.",
    alt: "ALTERNATE: isolate the noisy actuator rail from sense if the budget is still open.",
  },
};

function book(
  stardustOnly: boolean,
  sheathOnly: boolean,
  pneumo: boolean,
): Partial<Record<ExpertId, Pair>> {
  if (sheathOnly) return SHEATH;
  if (stardustOnly && pneumo) return PNEUMO;
  if (stardustOnly) return STARDUST;
  return GENERAL;
}

export function attachPrescriptions(
  scores: SpecialistScore[],
  intake: ProductIntake,
  text: string,
  stardustOnly: boolean,
  sheathOnly: boolean,
): { scores: SpecialistScore[]; panel: string[] } {
  const pneumo =
    intake.category === "micro-compressor" ||
    intake.category === "proportional-valve" ||
    intake.targetSystem === "pneumatics" ||
    /STARDUST-PNEUMATICS/i.test(intake.partNumber) ||
    /\bdistributed micro-pneumatics\b|\bmicro-pneumatic\b/i.test(text);

  const pairs = book(stardustOnly, sheathOnly, pneumo);
  const bar = VERDICT_THRESHOLDS.mustPrescribeBelow;
  const panel: string[] = [];

  const next = scores.map((s) => {
    if (s.score >= bar) return s;
    const pair = pairs[s.expertId];
    if (!pair) return s;
    panel.push(`${s.shortTitle}: ${pair.path}`);
    return { ...s, workingPath: pair.path, alternate: pair.alt };
  });

  return { scores: next, panel: panel.slice(0, 8) };
}
