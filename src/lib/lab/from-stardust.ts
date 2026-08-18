/**
 * Product Lab intake for Stardust chassis — separate from Sheath.
 * Body / muscle / micro-nodes under test, not the mind house.
 */

import {
  STARDUST_ENERGY_LOOP,
  STARDUST_META,
  STARDUST_PILLARS,
  STARDUST_PNEUMATICS_DESIGN_LOCKS,
  STARDUST_ZONES,
} from "@/lib/stardust/architecture";
import { evaluateProduct } from "./evaluate";
import type { ProductCategory, ProductIntake, TargetSystem } from "./types";

export type StardustFocus =
  | "full"
  | "micro-nodes"
  | "pneumatics"
  | "soft-touch"
  | "tactile";

function focusToCategory(focus: StardustFocus): ProductCategory {
  if (focus === "pneumatics") return "micro-compressor";
  if (focus === "soft-touch") return "actuator-other";
  if (focus === "tactile") return "sensor";
  if (focus === "micro-nodes") return "electronics";
  return "other";
}

function focusToTarget(focus: StardustFocus): TargetSystem {
  if (focus === "pneumatics" || focus === "soft-touch") return "pneumatics";
  if (focus === "tactile") return "sensory";
  return "stardust";
}

/** Build intake for a Stardust chassis review (not Sheath). */
export function intakeFromStardust(focus: StardustFocus = "full"): ProductIntake {
  // Fall back to full matrix if focus id is unknown / empty filter
  const filtered =
    focus === "full"
      ? STARDUST_PILLARS
      : STARDUST_PILLARS.filter((p) => p.id === focus);
  const pillars = filtered.length > 0 ? filtered : STARDUST_PILLARS;

  const focusLabel =
    focus === "full" || filtered.length === 0
      ? "full chassis matrix"
      : pillars[0]?.title ?? focus;

  const locks = STARDUST_PNEUMATICS_DESIGN_LOCKS;
  const pneumaticsLocks =
    focus === "pneumatics" || focus === "full"
      ? [
          ``,
          `## DESIGN LOCKS · Micro-pneumatics (specialist panel · architecture only)`,
          `Care context: ${locks.careContext}`,
          `Topology (Mechanics): ${locks.topology}`,
          `Muscle / materials (Soft Robotics · Plastics): ${locks.muscleMorphology}`,
          `Control architecture (Controls): ${locks.controlArchitecture}`,
          `Command path (AI Systems): ${locks.commandPath}`,
          `Electrical / acoustic (Electronics): ${locks.electricalAcoustic}`,
          `COTS survey class (Manufacturing): ${locks.cotsSurveyClass}`,
          `Envelope design targets (not measured):`,
          ...locks.envelopeDesignTargets.map((e) => `- ${e}`),
          `Honest: empirical stays 0 until coupon / first-article language is real. These locks close paper architecture gaps so the gate stops re-asking open forks.`,
        ]
      : [];

  const specsBlock = [
    `## SCOPE LOCK`,
    `STARDUST-ONLY TEST. Product under test: ${STARDUST_META.name}.`,
    `This is the physical execution layer (body) — NOT the Connective Sheath mind house.`,
    `Command/power arrive across the Sheath material air-gap (dielectric spacing; magnets assist only — no free-float maglev).`,
    `Focus: ${focusLabel}.`,
    ``,
    `## Meta`,
    `${STARDUST_META.name} · ${STARDUST_META.role}`,
    STARDUST_META.summary,
    `Mandate: ${STARDUST_META.mandate}`,
    ``,
    `## Pillars under review`,
    ...pillars.flatMap((p) => [
      `### ${p.title} (${p.short})`,
      p.body,
      ...p.bullets.map((b) => `- ${b}`),
      ``,
    ]),
    `## Body zones`,
    ...STARDUST_ZONES.map((z) => `- ${z.label}: ${z.note}`),
    ``,
    `## Architecture constraints`,
    `- No central computational nervous system in the chassis`,
    `- No central industrial air trunk — zone / joint-local micro-compressors (proximity)`,
    `- Trauma-aware yield (air compliance) near humans — dementia / memory-care contact path`,
    `- Tactile return must not hardwire copper into the AI core (acoustic/optical/magnetic only across material gap)`,
    `- Gloves / peripherals are chassis sensory — not A1 Sheath collar geometry`,
    ``,
    `## ENERGY LOOP (dry — full body product)`,
    `Law: ${STARDUST_ENERGY_LOOP.law}`,
    ...STARDUST_ENERGY_LOOP.chain.map((c, i) => `${i + 1}. ${c}`),
    `Chest plate: ${STARDUST_ENERGY_LOOP.chestPlateNote}`,
    `Grains: ${STARDUST_ENERGY_LOOP.grainNote}`,
    `- Kinetic / thermal return: PVDF harvest + Stardust apportionment toward Sheath LTO-class core — design target path, not measured Wh until first-article`,
    ...pneumaticsLocks,
  ].join("\n");

  const useCase = [
    `SCOPE: STARDUST ONLY. Chassis / pneumatic matrix test — body, not mind house.`,
    `Focus: ${focusLabel}.`,
    pillars.map((p) => p.body).join(" "),
    `Do not score Sheath isolation stack as the product under test; score body execution fitness.`,
  ].join(" ");

  return {
    name: `${STARDUST_META.name} · ${focusLabel}`,
    vendor: "Christman · THE ATHANOR",
    partNumber: `STARDUST-${focus === "full" ? "FULL" : focus.toUpperCase()}`,
    category: focusToCategory(focus),
    targetSystem: focusToTarget(focus),
    useCase,
    specs: specsBlock,
    datasheetNote: `Stardust architecture canon · focus ${focus} · body chassis (not mind house)`,
    claims: {
      cotsAvailable: true,
      datasheetInHand: true,
      traumaAwareCompliance: true,
      decentralizedFriendly: true,
      offlineEdgeOk: true,
      isolationSafe: true, // respects gap; does not hardwire mind
    },
  };
}

/** Evaluate only — stamp trail + notebook notes at the call site via store.addEvaluation. */
export function runTestFromStardust(focus: StardustFocus = "full") {
  const intake = intakeFromStardust(focus);
  const evaluation = evaluateProduct(intake);
  return { evaluation };
}
