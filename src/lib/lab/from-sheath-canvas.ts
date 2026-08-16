/**
 * Pull Product Lab intake from the Sheath work canvas — Sheath-only scope.
 * P1–P4 are phases of the Connective Sheath product, not a free pass to
 * score the whole robot chassis.
 */

import {
  SHEATH_MATERIALS,
  SHEATH_META,
  SHEATH_MODEL_A1,
  SHEATH_PATENT_PLATES,
  SHEATH_PHYSICAL_SPECS,
  formatSheathEngineeringLock,
  phaseById,
  type SheathPhaseId,
} from "@/lib/sheath/architecture";
import type { SheathCanvasMode } from "@/lib/sheath/canvas";
import { evaluateProduct } from "./evaluate";
import type { ProductCategory, ProductIntake } from "./types";

export interface SheathCanvasTestContext {
  phaseId: SheathPhaseId;
  mode: SheathCanvasMode;
  upperText: string;
  lowerText: string;
  plateOverride?: string | null;
  showDimensions: boolean;
  showSpecs: boolean;
}

/** Phase names what layer of the Sheath stack is under review — still Sheath. */
function phaseToCategory(phaseId: SheathPhaseId): ProductCategory {
  if (phaseId === 1) return "silicone-elastomer";
  if (phaseId === 2) return "pvdf-piezo";
  if (phaseId === 3) return "litz-coil";
  // P4 = Sheath interface to field / readiness — electronics + isolation, not limb actuator BOM
  if (phaseId === 4) return "electronics";
  return "silicone-elastomer";
}

function phaseLayerLabel(phaseId: SheathPhaseId): string {
  if (phaseId === 1) return "barrier / dielectric matrix";
  if (phaseId === 2) return "sensory highways (PMMA + PVDF in Sheath)";
  if (phaseId === 3) return "parasitic power / Litz in lower anchor";
  return "Sheath-side field interface (Stardust wake — housing only)";
}

/** Build intake locked to Connective Sheath Model A1. */
export function intakeFromSheathCanvas(ctx: SheathCanvasTestContext): ProductIntake {
  const phase = phaseById(ctx.phaseId);
  const plateNote = ctx.plateOverride
    ? SHEATH_PATENT_PLATES.find((p) => p.src === ctx.plateOverride)
    : null;
  const layer = phaseLayerLabel(ctx.phaseId);

  const specsBlock = [
    `## SCOPE LOCK`,
    `SHEATH-ONLY TEST. Product under test: ${SHEATH_META.name} Model A1.`,
    `Do NOT evaluate full robot limbs, shop-air trunks, or third-party chassis BOM.`,
    `Phase ${phase.code} is a layer of the Sheath stack (${layer}), not a free redesign of the body.`,
    ``,
    `## Model`,
    `${SHEATH_MODEL_A1.name} · ${SHEATH_MODEL_A1.class}`,
    SHEATH_MODEL_A1.summary,
    ``,
    `## Canvas frame`,
    `Phase: ${phase.code} — ${phase.title} (${phase.subtitle})`,
    `Layer under review: ${layer}`,
    `Mode: ${ctx.mode}`,
    `Upper type: ${ctx.upperText}`,
    `Lower type: ${ctx.lowerText}`,
    plateNote
      ? `Plate: ${plateNote.fig} · ${plateNote.title} · ${plateNote.note}`
      : `Plate: phase default ${phase.plate}`,
    `Dims overlay: ${ctx.showDimensions ? "on" : "off"} · Specs overlay: ${ctx.showSpecs ? "on" : "off"}`,
    ``,
    `## Physical specs (Model A1 — Sheath envelope)`,
    ...SHEATH_PHYSICAL_SPECS.map((s) => `- ${s.label}: ${s.value} — ${s.detail}`),
    ``,
    `## Materials (Sheath composite)`,
    ...SHEATH_MATERIALS.map((m) => `- ${m.name}: ${m.role}. ${m.why}`),
    ``,
    formatSheathEngineeringLock(),
    ``,
    `## Phase stack (this layer only)`,
    ...phase.stack.map((s) => `- ${s}`),
    ``,
    `## Phase claim`,
    phase.claim,
    ``,
    `## Visual (Sheath product)`,
    phase.visual,
  ].join("\n");

  const useCase = [
    `SCOPE: SHEATH ONLY. Canvas test of ${SHEATH_META.name} Model A1 — mind house / physical firewall.`,
    `Air-gap law: the Sheath dielectric material provides the gap — not free-float magnetic levitation. Magnets assist power/command/shock only.`,
    `Layer under review: phase ${phase.code} (${layer}).`,
    phase.pitch,
    `Protects (Sheath): ${phase.protects.join("; ")}.`,
    `Compounds into next Sheath layer: ${phase.compoundsInto}`,
    `Out of scope for this run: full limb micro-pneumatics, central compressors, chassis motor selection, patient-contact end-effectors.`,
    ctx.mode === "blueprint"
      ? "Review mode: blueprint — dimensional / construction fitness of the Sheath."
      : ctx.mode === "pitch"
        ? "Review mode: pitch — Sheath claim integrity for distribution."
        : "Review mode: product — Sheath plate as shown on canvas.",
  ].join(" ");

  return {
    name: `${SHEATH_MODEL_A1.name} · ${phase.code} ${phase.title}`,
    vendor: "Christman · THE ATHANOR",
    partNumber: `SHEATH-A1-${phase.code}`,
    category: phaseToCategory(ctx.phaseId),
    // Always Sheath — P4 is still the collar/interface, not "test Stardust chassis"
    targetSystem: "sheath",
    useCase,
    specs: specsBlock,
    datasheetNote: `Canvas · SHEATH-ONLY · phase ${phase.code} · engineering lock 2026-08-09 · plate ${plateNote?.src ?? phase.plate} · Smooth-On / TE PVDF / New England Wire Litz / Toshiba LTO-class anchors`,
    claims: {
      cotsAvailable: true,
      datasheetInHand: true,
      traumaAwareCompliance: true,
      // Sheath is sovereign / isolation-first; decentralized body is out of scope
      decentralizedFriendly: false,
      offlineEdgeOk: true,
      isolationSafe: true,
    },
  };
}

/** Default P1 canvas lock for a Robotics desk click. */
export function defaultSheathTestContext(
  phaseId: SheathPhaseId = 1,
): SheathCanvasTestContext {
  return {
    phaseId,
    mode: "product",
    upperText: "THE SHEATH",
    lowerText: "Model A1 · Air-gap gateway",
    plateOverride: null,
    showDimensions: true,
    showSpecs: true,
  };
}

/** Evaluate only — stamp trail + notebook notes at the call site via store.addEvaluation. */
export function runTestFromSheathCanvas(ctx: SheathCanvasTestContext) {
  const intake = intakeFromSheathCanvas(ctx);
  const evaluation = evaluateProduct(intake);
  return { evaluation };
}
