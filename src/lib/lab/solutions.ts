/**
 * System packages the market does not sell as a kit.
 * Architecture + class only. No invented MPNs. Empirical 0.
 */

import { evaluateProduct } from "./evaluate";
import type { ProductIntake } from "./types";
import type { LabEvaluation } from "./types";

export type SolutionId =
  | "sys-vascular-arm"
  | "sys-fm-failclosed"
  | "sys-fire-for-mm"
  | "sys-air-yield-care"
  | "sys-dual-rail"
  | "sys-acoustic-tactile";

export type SolutionSpec = {
  id: SolutionId;
  partNumber: string;
  name: string;
  gap: string;
  intake: ProductIntake;
};

function pack(opts: {
  id: SolutionId;
  partNumber: string;
  name: string;
  gap: string;
  useCase: string;
  specs: string[];
  category: ProductIntake["category"];
  targetSystem: ProductIntake["targetSystem"];
}): SolutionSpec {
  return {
    id: opts.id,
    partNumber: opts.partNumber,
    name: opts.name,
    gap: opts.gap,
    intake: {
      name: opts.name,
      vendor: "Christman · THE ATHANOR · system package",
      partNumber: opts.partNumber,
      category: opts.category,
      targetSystem: opts.targetSystem,
      useCase: opts.useCase,
      specs: [
        "## MARKET GAP",
        opts.gap,
        "This is a system package. Vendors sell pieces. Nobody sells this kit.",
        "",
        "## SCOPE LOCK",
        "STARDUST / body-side unless named Sheath interface. No fake MPN. Empirical 0.",
        "",
        "## Package",
        ...opts.specs,
        "",
        "## Must not",
        "- Invent bar / L/min / force to raise the score",
        "- Put muscle on Sheath LTO",
        "- Copper return into the mind house",
        "- Central industrial air trunk",
      ].join("\n"),
      datasheetNote:
        "System invention. Class survey only. Datasheets required before BOM. Not a USPTO claim on this desk.",
      claims: {
        cotsAvailable: true,
        datasheetInHand: false,
        traumaAwareCompliance: true,
        decentralizedFriendly: true,
        offlineEdgeOk: true,
        isolationSafe: true,
      },
    },
  };
}

export const SOLUTIONS: SolutionSpec[] = [
  pack({
    id: "sys-vascular-arm",
    partNumber: "SYS-VASCULAR-ARM",
    name: "Vascular-isolate arm zone",
    category: "micro-compressor",
    targetSystem: "pneumatics",
    gap: "Market sells a compressor or a valve. It does not sell crush-one-arm / remaining-zones-still-move as a care-contact architecture.",
    useCase:
      "SCOPE: STARDUST ONLY. Left-arm zone first. Zone micro-compressor + isolation valves. Crush or cut that arm — torso and other limbs keep air and motion. Not a shared trunk.",
    specs: [
      "Topology: zone compressor + isolation pair (USE THIS). Per-joint only if zone mass fails.",
      "Safety: vascular cut defaults documented (hold vs bleed).",
      "Next: envelope the left-arm mount. Datasheet shortlist. No MPN yet.",
    ],
  }),
  pack({
    id: "sys-fm-failclosed",
    partNumber: "SYS-FM-FAILCLOSED",
    name: "FM-drop fail-closed muscle",
    category: "proportional-valve",
    targetSystem: "pneumatics",
    gap: "Industrial arms fault to a PLC. Nobody sells fail-closed muscle when a dielectric mind-house carrier drops — no chassis brain.",
    useCase:
      "SCOPE: STARDUST + Sheath interface. Sheath FM wake → local valve sequence only. Carrier absent → HOLD or bleed-to-safe. No autonomous body CPU.",
    specs: [
      "Command: FM wake only. Local sequence. No chassis brain.",
      "Default: fail-closed HOLD. Alt: zone bleed if HOLD traps force near a person.",
      "Next: write the left-arm valve sequence. Name the default in the package.",
    ],
  }),
  pack({
    id: "sys-fire-for-mm",
    partNumber: "SYS-FIRE-FOR-MM",
    name: "Fire-for-mm acoustic-safe duty",
    category: "micro-compressor",
    targetSystem: "pneumatics",
    gap: "Shop compressors idle and roar. Care + an acoustic mind-house cannot use that. The market has no fire-for-mm duty class for a Sheath-mic keep-out.",
    useCase:
      "SCOPE: STARDUST ONLY. Compressor fires only for the exact mm of motion. Silence is a later measured target — claim the protocol, not the dB.",
    specs: [
      "Duty: burst for motion mm only. No idle roar.",
      "Alt: schedule bursts off-cycle from acoustic listening windows.",
      "Next: write the mic-safe measurement plan. No silence number without a coupon.",
    ],
  }),
  pack({
    id: "sys-air-yield-care",
    partNumber: "SYS-AIR-YIELD-CARE",
    name: "Air-yield care-contact joint",
    category: "silicone-elastomer",
    targetSystem: "pneumatics",
    gap: "Cobots limit current in software. This joint yields because air compresses. Market does not sell a McKibben care-contact joint as the safety case.",
    useCase:
      "SCOPE: STARDUST ONLY. Platinum-cure Shore A20–A30 bladder under braid. Physical yield under unexpected resistance. Software limit is not the safety case.",
    specs: [
      "Muscle: McKibben + Shore A20–A30. Alt: Shore A40 bellows on coarse DOF.",
      "Safety: physical air-yield at contact. Not a current-limit story.",
      "Next: coupon tear/fatigue on this arm zone. Pull a datasheet. No invented tensile.",
    ],
  }),
  pack({
    id: "sys-dual-rail",
    partNumber: "SYS-DUAL-RAIL",
    name: "Dual-rail body vs mind power",
    category: "electronics",
    targetSystem: "stardust",
    gap: "Robots share one pack. This chassis keeps muscle off the Sheath LTO. The market does not sell a mind-house / body-rail split.",
    useCase:
      "SCOPE: STARDUST body rail + Sheath LTO stay separate. Compressor inrush cannot brown out the sovereign core. Isolation holds if the body rail dies.",
    specs: [
      "Power: body-side rail for muscle. Sheath LTO is mind-house only.",
      "Alt: zone capacitive buffer if inrush trips the edge rail.",
      "Next: budget this zone draw and EMI. Still not Sheath LTO.",
    ],
  }),
  pack({
    id: "sys-acoustic-tactile",
    partNumber: "SYS-ACOUSTIC-TACTILE",
    name: "Acoustic tactile return · no copper",
    category: "sensor",
    targetSystem: "sensory",
    gap: "Gloves dump copper into a controller. This path is PVDF flex → high-frequency acoustic return across the material gap. No copper into the core.",
    useCase:
      "SCOPE: STARDUST gloves / AlphaWolf tactile. Pressure becomes acoustic. Sheath hears it. Zero exposed wiring into the AI core.",
    specs: [
      "Path: PVDF flex → HF acoustic pulse → Sheath. No copper mind bus.",
      "Alt: optical strain on the same gap if acoustic SNR misses coupon.",
      "Next: name encoding and a coupon SNR plan. Do not invent a number.",
    ],
  }),
];

export function evaluateSolution(id: SolutionId): LabEvaluation {
  const spec = SOLUTIONS.find((s) => s.id === id);
  if (!spec) throw new Error(`Unknown solution: ${id}`);
  return evaluateProduct(spec.intake);
}

export function getSolution(id: string): SolutionSpec | undefined {
  return SOLUTIONS.find((s) => s.id === id);
}
