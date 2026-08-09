/**
 * Product Lab intake for Stardust chassis — separate from Sheath.
 * Body / muscle / micro-nodes under test, not the mind house.
 */

import {
  STARDUST_META,
  STARDUST_PILLARS,
  STARDUST_ZONES,
} from "@/lib/stardust/architecture";
import { evaluateProduct } from "./evaluate";
import type { ProductCategory, ProductIntake, TargetSystem } from "./types";
import { buildTestNotebookEntries } from "./write-test-notes";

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
    `- No central industrial air trunk — joint-local micro-compressors (proximity)`,
    `- Trauma-aware yield (air compliance) near humans`,
    `- Tactile return must not hardwire copper into the AI core (acoustic/optical/magnetic only across material gap)`,
    `- Gloves / peripherals are chassis sensory — not A1 Sheath collar geometry`,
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

export function runTestFromStardust(focus: StardustFocus = "full") {
  const intake = intakeFromStardust(focus);
  const evaluation = evaluateProduct(intake);
  const notebookEntries = buildTestNotebookEntries(evaluation);
  return { evaluation, notebookEntries };
}
