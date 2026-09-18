/**
 * Foreman rule: under 95% a specialist must return THREE options to test.
 * Architecture / class only — no invented MPNs.
 * Brand-new duty (QEJC / from scratch) has no vendor to pull a part from.
 */

import type { ExpertId } from "@/lib/research/experts";
import { VERDICT_THRESHOLDS, type ProductIntake, type SpecialistScore } from "./types";

type Trio = { path: string; alt: string; third: string };

const PNEUMO: Partial<Record<ExpertId, Trio>> = {
  mara: {
    path: "OPTION 1: Sheath FM wake → local valve sequence only; fail-closed HOLD on carrier drop — no chassis brain.",
    alt: "OPTION 2: zone isolation valves default bleed-to-safe + local pressure latch if HOLD risks trapped force near care contact.",
    third: "OPTION 3: one-zone coupon first. Do not grow a full-limb article until that zone holds.",
  },
  kai: {
    path: "OPTION 1: platinum-cure silicone bladder Shore A20–A30 under braided McKibben for trauma-aware muscle.",
    alt: "OPTION 2: Shore A40 band + bellows / rolling diaphragm on coarse DOF if McKibben fatigue is the risk.",
    third: "OPTION 3: same pour, second coupon in the locked Shore band before any catalog bladder.",
  },
  elena: {
    path: "OPTION 1: zone micro-compressor (arm / torso / hand) + isolation valves — crush-arm vascular isolate.",
    alt: "OPTION 2: per-joint micro-compressor only on critical care DOF if zone mass is the blocker.",
    third: "OPTION 3: one pocket + two lines + one valve as the first cut. Not a torso.",
  },
  amir: {
    path: "OPTION 1: local pressure loop + PWM / proportional valve; open-loop FM only for coarse bootstrap.",
    alt: "OPTION 2: bang-bang + local pressure deadband if proportional-valve lead time blocks first article.",
    third: "OPTION 3: sound-click the valve we make. Measure time-to-peak later. No invented Hz.",
  },
  leo: {
    path: "OPTION 1: McKibben force path + physical air-yield near care contact — not software-only limits.",
    alt: "OPTION 2: Pneunet chambers on fingers / fine DOF with McKibben on arm if soft contact is the priority.",
    third: "OPTION 3: pair left and right from the same pour. A lag is not a pair.",
  },
  rina: {
    path: "OPTION 1: class survey only — mini diaphragm + PWM fail-closed + medical silicone. Datasheets before BOM. No fake MPN.",
    alt: "OPTION 2: dual-shortlist the longest pole if a buyable class even exists. If it does not, MAKE.",
    third: "OPTION 3: first article is a coupon we cut. No public RFQ. No molder packet.",
  },
  felix: {
    path: "OPTION 1: body-side compressor budget; EMI keep-out sense vs PWM; muscle not on Sheath LTO.",
    alt: "OPTION 2: capacitive apportionment buffer at zone if compressor inrush trips edge rails.",
    third: "OPTION 3: valve driver not drawn until the coupon clicks. Do not invent a board.",
  },
  sophia: {
    path: "OPTION 1: fire-for-mm-only duty so Sheath mics stay viable — silence as a later measured target.",
    alt: "OPTION 2: schedule compressor bursts off-cycle from acoustic listening windows if noise is the risk.",
    third: "OPTION 3: field ack / light spare already locked. Do not open a new sensing program.",
  },
};

const SHEATH: Partial<Record<ExpertId, Trio>> = {
  mara: {
    path: "OPTION 1: material air-gap isolation I/O map — optical / acoustic / magnetic only; no copper mind bus.",
    alt: "OPTION 2: dual-path optical + magnetic with fail-closed if one modality is jammed — still no copper.",
    third: "OPTION 3: freeze the wall first. Do not grow a chassis brain to save a first article.",
  },
  kai: {
    path: "OPTION 1: Smooth-On / Wacker platinum-cure Shore lock as design target + tensile / tear from datasheet band.",
    alt: "OPTION 2: second grade shortlist (Dow / Momentive class) if primary Shore band fails coupon — still dielectric matrix.",
    third: "OPTION 3: coupon the matrix we pour. Do not shop a catalog liner.",
  },
  elena: {
    path: "OPTION 1: freeze A1 envelope 13–15 in · 0.65 in · 4.5 in flare · bare shoulders — mold from locked dims.",
    alt: "OPTION 2: redline only with Everett sign-off; do not grow over-shoulder or into limb geometry.",
    third: "OPTION 3: one flare coupon. Not a full collar until that coupon holds.",
  },
  felix: {
    path: "OPTION 1: planar Litz + LTO-class core in flare; thermistors in pack; FM auth before claiming isolation.",
    alt: "OPTION 2: split Litz current classes if continuous-temp vs pulse is the blocker — still no copper mind bus.",
    third: "OPTION 3: no board invented before the coupon. Driver stays unnamed.",
  },
  rina: {
    path: "OPTION 1: named class trio (silicone + PVDF + Litz). Longest-pole lead time on the trail. No fake MPN.",
    alt: "OPTION 2: second-source the longest pole first (Litz wind or mold) so first article is not single-source.",
    third: "OPTION 3: if nobody sells the article, MAKE it. Do not send a public RFQ.",
  },
  leo: {
    path: "OPTION 1: elastomer collar trauma-yield protocol (drop / crush) — matrix flexes, no hard shatter path.",
    alt: "OPTION 2: flare coil-in-elastomer flex fatigue first if delamination at Litz / silicone is the risk.",
    third: "OPTION 3: Sheath hub is the given. Do not open a new acoustic-materials program on this desk.",
  },
  sophia: {
    path: "OPTION 1: hardened optical frame parser + fail-closed photoreceiver before any absolute malware claim.",
    alt: "OPTION 2: acoustic-only fail-closed command if optical SNR at 0.65 in is the first-article miss.",
    third: "OPTION 3: field ack / light spare already locked. Third path is not a new sensor plant.",
  },
  amir: {
    path: "OPTION 1: authenticated FM carrier, rate limits, fail-closed on unauthenticated induction (incl. external coil).",
    alt: "OPTION 2: optical-only signed frames if magnetic carrier auth slips first article.",
    third: "OPTION 3: fail-closed on carrier loss. Do not invent a firmware stack before the coupon.",
  },
};

const STARDUST: Partial<Record<ExpertId, Trio>> = {
  mara: {
    path: "OPTION 1: chassis I/O across the material gap only (acoustic / optical / magnetic) — no copper return into core.",
    alt: "OPTION 2: fail-closed local hold if carrier is absent — no autonomous chassis brain.",
    third: "OPTION 3: one limb-zone coupon. Not the full chassis until that zone holds.",
  },
  kai: {
    path: "OPTION 1: soft-touch elastomer Shore A grade + PVDF film class for first limb coupon.",
    alt: "OPTION 2: second Shore band if first coupon tears — still no rigid industrial arm as the care-contact path.",
    third: "OPTION 3: pour the coupon ourselves if nobody sells the article.",
  },
  elena: {
    path: "OPTION 1: joint-local micro-compressor envelope per articulation zone — no central air trunk.",
    alt: "OPTION 2: zone compressor + isolation valves if per-joint mass fails the envelope.",
    third: "OPTION 3: pair pocket first. Not a production casing.",
  },
  felix: {
    path: "OPTION 1: micro-node = passive transponder class + separate muscle rail budget. Survey, no locked MPN.",
    alt: "OPTION 2: ID-only first coupon. Do not put a compressor on the node.",
    third: "OPTION 3: muscle rail stays off the Sheath pack. Do not invent a board.",
  },
  rina: {
    path: "OPTION 1: class shortlist with datasheet links if a buyable class exists. No fake MPN.",
    alt: "OPTION 2: dual-source the longest pole so first article is not a single lead-time hostage.",
    third: "OPTION 3: if the duty is brand new, MAKE. Do not send a public packet.",
  },
  leo: {
    path: "OPTION 1: soft-touch yield under unexpected resistance — air compliance, not a software limit only.",
    alt: "OPTION 2: physical relief valve / bleed at care-contact DOF if software-only limits are the finding.",
    third: "OPTION 3: matched pair from one pour. A lag is not a pair.",
  },
  sophia: {
    path: "OPTION 1: tactile acoustic-return encoding so glove pressure never needs copper into Sheath.",
    alt: "OPTION 2: optical strain on the same gap if acoustic SNR is the coupon miss.",
    third: "OPTION 3: field ack / light spare already locked. No new plant.",
  },
  amir: {
    path: "OPTION 1: FM wake for passive micro-nodes; fail-closed when carrier absent.",
    alt: "OPTION 2: local latch + timed release if wake-only is too coarse for the first limb.",
    third: "OPTION 3: sound clicks the valve. Do not invent firmware before the coupon.",
  },
};

const GENERAL: Partial<Record<ExpertId, Trio>> = {
  mara: {
    path: "OPTION 1: one system interface diagram + one high-leverage experiment before expanding scope.",
    alt: "OPTION 2: freeze the isolation / command boundary first if the package still mixes mind and body.",
    third: "OPTION 3: one coupon. Not a product line.",
  },
  kai: {
    path: "OPTION 1: attach datasheet grade + Shore / modulus / temp; shortlist two more grades.",
    alt: "OPTION 2: hold BOM and run the coupon on the conservative grade if the primary sheet is missing numbers.",
    third: "OPTION 3: if nobody sells it, pour or cut it ourselves. No invented MPN.",
  },
  elena: {
    path: "OPTION 1: list envelope, loads, and duty-cycle numbers on the critical load path.",
    alt: "OPTION 2: lock one joint / one zone first if the full envelope is not ready.",
    third: "OPTION 3: first cut is the pocket, not the torso.",
  },
  amir: {
    path: "OPTION 1: state control interface, bandwidth, and sensors for closed-loop use.",
    alt: "OPTION 2: open-loop bootstrap with fail-closed default if the sensor set is not named.",
    third: "OPTION 3: sound / field / light triad already locked. Do not invent a stack.",
  },
  sophia: {
    path: "OPTION 1: name modality, sample rate, and edge DSP path.",
    alt: "OPTION 2: one-modality first article if multi-sensor fusion is still a claim.",
    third: "OPTION 3: field ack, light spare. No new sensing plant.",
  },
  leo: {
    path: "OPTION 1: specify compliance (Shore / yield) and contact safety under unexpected resistance.",
    alt: "OPTION 2: physical yield path first; software current-limit is not the safety case.",
    third: "OPTION 3: matched pair from one pour if it is a pair duty.",
  },
  rina: {
    path: "OPTION 1: confirm whether a buyable class even exists. If it does not, MAKE. No fake distributor.",
    alt: "OPTION 2: dual-source the longest pole only if two real classes exist.",
    third: "OPTION 3: first article is a coupon we cut. No public RFQ.",
  },
  felix: {
    path: "OPTION 1: specify voltage, current, bus, and EMI constraints.",
    alt: "OPTION 2: isolate the noisy actuator rail from sense if the budget is still open.",
    third: "OPTION 3: no board until the coupon clicks.",
  },
};

/** Brand-new duty. Nobody sells a QEJC. Buy bolts and stock. Make the pair. */
const FROM_SCRATCH: Partial<Record<ExpertId, Trio>> = {
  mara: {
    path: "OPTION 1: pair coupon only — slot + two diaphragms + one fail-closed valve + sound click. No vendor kit.",
    alt: "OPTION 2: freeze the sheath wall (given) so the coupon never grows a chassis brain.",
    third: "OPTION 3: one joint pocket. Do not open a full-limb article until K is named from a coupon we made.",
  },
  kai: {
    path: "OPTION 1: pour McKibben platinum-cure Shore A20–A30 ourselves. No catalog bladder.",
    alt: "OPTION 2: same pour, second coupon in that Shore band if the first tears. Still our pour.",
    third: "OPTION 3: mini-diaphragm body we cut. Class is a shape. Not a Parker / Nitto buy.",
  },
  elena: {
    path: "OPTION 1: rectangular pair-pocket from Drawing 001 slot. Load path into the limb not drawn yet — correct.",
    alt: "OPTION 2: two diaphragms + one valve in that pocket. Not a production casing.",
    third: "OPTION 3: no central trunk. Per-joint pair. Do not hose the limbs.",
  },
  amir: {
    path: "OPTION 1: PWM proportional fail-closed valve we make. Sound clicks it.",
    alt: "OPTION 2: one pulse, then trim the lagging side. The band is K. Empty until we measure.",
    third: "OPTION 3: fail-closed if field and light are both dark. Do not invent firmware.",
  },
  sophia: {
    path: "OPTION 1: field ack, light spare. Already locked. Do not open a sensing program.",
    alt: "OPTION 2: if the wrong joint heard something, it has no field address — fail-closed.",
    third: "OPTION 3: local transducer at the joint, not a whole-body speaker.",
  },
  leo: {
    path: "OPTION 1: left and right from the same pour. A lag is not a pair.",
    alt: "OPTION 2: matched volumes and matched orifices first. Acoustic simultaneity is a bonus.",
    third: "OPTION 3: shared plenum only if twins + trim fail on the coupon.",
  },
  rina: {
    path: "OPTION 1: MAKE the pair. BUY bolts, screws, stock only. That is the whole buy list.",
    alt: "OPTION 2: first article is the coupon we cut. No molder. No public packet.",
    third: "OPTION 3: matched-set — same pour, calibrated as a pair after we build them.",
  },
  felix: {
    path: "OPTION 1: sound in, valve click, air twitch, field ack. That is the coupon.",
    alt: "OPTION 2: driver not drawn. Public share locked.",
    third: "OPTION 3: muscle off the Sheath pack. Do not invent a board.",
  },
};

/** Brand-new duty. Nobody sells it. No vendor to pull a part from. */
export function isBrandNewDuty(intake: ProductIntake, text = ""): boolean {
  const blob = `${intake.name} ${intake.partNumber} ${intake.vendor} ${intake.useCase} ${intake.specs} ${text}`;
  if (
    /QEJC|quantum.?entangled.?joint|from scratch|no vendor|we make the pair|brand new duty|nobody sells/i.test(
      blob,
    )
  ) {
    return true;
  }
  if (!intake.claims.cotsAvailable && /none|n\/a|make|scratch/i.test(intake.vendor)) {
    return true;
  }
  return false;
}

function book(
  stardustOnly: boolean,
  sheathOnly: boolean,
  pneumo: boolean,
  scratch: boolean,
): Partial<Record<ExpertId, Trio>> {
  if (scratch) return FROM_SCRATCH;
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

  const pairs = book(stardustOnly, sheathOnly, pneumo, isBrandNewDuty(intake, text));
  const bar = VERDICT_THRESHOLDS.mustPrescribeBelow;
  const panel: string[] = [];

  const next = scores.map((s) => {
    if (s.score >= bar) return s;
    const trio = pairs[s.expertId];
    if (!trio) return s;
    panel.push(`${s.shortTitle}: ${trio.path} | ${trio.alt} | ${trio.third}`);
    return {
      ...s,
      workingPath: trio.path,
      alternate: trio.alt,
      third: trio.third,
    };
  });

  return { scores: next, panel: panel.slice(0, 8) };
}
