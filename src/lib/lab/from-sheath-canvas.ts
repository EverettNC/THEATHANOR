/**
 * Pull Product Lab intake from the Sheath work canvas — no manual form.
 * Uses live phase + Model A1 architecture already on the deck.
 */

import {
  SHEATH_MATERIALS,
  SHEATH_META,
  SHEATH_MODEL_A1,
  SHEATH_PATENT_PLATES,
  SHEATH_PHYSICAL_SPECS,
  phaseById,
  type SheathPhaseId,
} from "@/lib/sheath/architecture";
import type { SheathCanvasMode } from "@/lib/sheath/canvas";
import { evaluateProduct } from "./evaluate";
import type { LabEvaluation, ProductCategory, ProductIntake, TargetSystem } from "./types";
import { buildTestNotebookEntries } from "./write-test-notes";

export interface SheathCanvasTestContext {
  phaseId: SheathPhaseId;
  mode: SheathCanvasMode;
  upperText: string;
  lowerText: string;
  plateOverride?: string | null;
  showDimensions: boolean;
  showSpecs: boolean;
}

function phaseToTarget(phaseId: SheathPhaseId): TargetSystem {
  if (phaseId === 4) return "stardust";
  if (phaseId === 3) return "scavenge";
  return "sheath";
}

function phaseToCategory(phaseId: SheathPhaseId): ProductCategory {
  if (phaseId === 1) return "silicone-elastomer";
  if (phaseId === 2) return "pvdf-piezo";
  if (phaseId === 3) return "litz-coil";
  if (phaseId === 4) return "actuator-other";
  return "other";
}

/** Build a full Product Lab intake from whatever is on the Sheath canvas. */
export function intakeFromSheathCanvas(ctx: SheathCanvasTestContext): ProductIntake {
  const phase = phaseById(ctx.phaseId);
  const plateNote = ctx.plateOverride
    ? SHEATH_PATENT_PLATES.find((p) => p.src === ctx.plateOverride)
    : null;

  const specsBlock = [
    `## Model`,
    `${SHEATH_MODEL_A1.name} · ${SHEATH_MODEL_A1.class}`,
    SHEATH_MODEL_A1.summary,
    ``,
    `## Canvas frame`,
    `Phase: ${phase.code} — ${phase.title} (${phase.subtitle})`,
    `Mode: ${ctx.mode}`,
    `Upper type: ${ctx.upperText}`,
    `Lower type: ${ctx.lowerText}`,
    plateNote ? `Plate: ${plateNote.fig} · ${plateNote.title} · ${plateNote.note}` : `Plate: phase default ${phase.plate}`,
    `Dims overlay: ${ctx.showDimensions ? "on" : "off"} · Specs overlay: ${ctx.showSpecs ? "on" : "off"}`,
    ``,
    `## Physical specs (Model A1)`,
    ...SHEATH_PHYSICAL_SPECS.map((s) => `- ${s.label}: ${s.value} — ${s.detail}`),
    ``,
    `## Materials`,
    ...SHEATH_MATERIALS.map((m) => `- ${m.name}: ${m.role}. ${m.why}`),
    ``,
    `## Phase stack`,
    ...phase.stack.map((s) => `- ${s}`),
    ``,
    `## Phase claim`,
    phase.claim,
    ``,
    `## Visual`,
    phase.visual,
  ].join("\n");

  const useCase = [
    `Canvas test of ${SHEATH_META.name} · Progressive Compounding Architecture.`,
    `Active phase ${phase.code}: ${phase.title}. ${phase.pitch}`,
    `Protects: ${phase.protects.join("; ")}.`,
    `Compounds into: ${phase.compoundsInto}`,
    ctx.mode === "blueprint"
      ? "Review mode: blueprint — dimensional / construction fitness."
      : ctx.mode === "pitch"
        ? "Review mode: pitch — claim integrity for distribution."
        : "Review mode: product — plate as shipped on canvas.",
  ].join(" ");

  return {
    name: `${SHEATH_MODEL_A1.name} · ${phase.code} ${phase.title}`,
    vendor: "Christman · THE ATHANOR",
    partNumber: `SHEATH-A1-${phase.code}`,
    category: phaseToCategory(ctx.phaseId),
    targetSystem: phaseToTarget(ctx.phaseId),
    useCase,
    specs: specsBlock,
    datasheetNote: `Canvas · phase ${phase.code} · plate ${plateNote?.src ?? phase.plate}`,
    claims: {
      cotsAvailable: true,
      datasheetInHand: true,
      traumaAwareCompliance: true,
      decentralizedFriendly: phase.id === 4 || phase.id === 3,
      offlineEdgeOk: true,
      isolationSafe: true,
    },
  };
}

export function runTestFromSheathCanvas(ctx: SheathCanvasTestContext): {
  evaluation: LabEvaluation;
  notebookEntries: ReturnType<typeof buildTestNotebookEntries>;
} {
  const intake = intakeFromSheathCanvas(ctx);
  const evaluation = evaluateProduct(intake);
  const notebookEntries = buildTestNotebookEntries(evaluation);
  return { evaluation, notebookEntries };
}
