import type { ExpertId } from "@/lib/research/experts";

/** Where this part is meant to live in the Robotics stack */
export type TargetSystem =
  | "sheath"
  | "stardust"
  | "pneumatics"
  | "scavenge"
  | "sensory"
  | "chassis"
  | "general";

/** COTS / product class for the lab intake */
export type ProductCategory =
  | "micro-compressor"
  | "proportional-valve"
  | "silicone-elastomer"
  | "pvdf-piezo"
  | "litz-coil"
  | "lto-cell"
  | "sensor"
  | "actuator-other"
  | "electronics"
  | "structure-plastic"
  | "software-framework"
  | "other";

export type Verdict = "proceed" | "caution" | "hold" | "reject";

export interface ProductIntake {
  name: string;
  vendor: string;
  partNumber: string;
  category: ProductCategory;
  targetSystem: TargetSystem;
  /** Why you want it — duty cycle, joint, patient contact, etc. */
  useCase: string;
  /** Specs, datasheet claims, voltages, pressure, Shore, cycles */
  specs: string;
  /** Optional URL or note where datasheet lives */
  datasheetNote: string;
  /** Structured claims the submitter asserts */
  claims: {
    cotsAvailable: boolean;
    datasheetInHand: boolean;
    traumaAwareCompliance: boolean;
    decentralizedFriendly: boolean;
    offlineEdgeOk: boolean;
    isolationSafe: boolean; // won't hardwire mind to body
  };
}

export interface SpecialistScore {
  expertId: ExpertId;
  expertName: string;
  shortTitle: string;
  /** 0–100 fitness for this product in its role */
  score: number;
  /** How sure the specialist is given the evidence you provided */
  confidence: number;
  pass: boolean;
  findings: string[];
  risks: string[];
  requiredNext: string[];
}

export interface LabEvaluation {
  id: string;
  createdAt: number;
  intake: ProductIntake;
  specialistScores: SpecialistScore[];
  /** Weighted overall 0–100 — “will this work for us” */
  overallPercent: number;
  /** Evidence quality 0–100 — low if you left fields empty */
  evidencePercent: number;
  verdict: Verdict;
  summary: string;
  blockers: string[];
  nextActions: string[];
  /**
   * Honest engine label — architecture gate is local/instant;
   * live model consults are Research via Conductor.
   */
  engineNote?: string;
}

export const CATEGORY_LABELS: Record<ProductCategory, string> = {
  "micro-compressor": "Micro-compressor (joint-local)",
  "proportional-valve": "Proportional valve",
  "silicone-elastomer": "Platinum-cure silicone / elastomer",
  "pvdf-piezo": "PVDF piezo film / filament",
  "litz-coil": "Litz / induction coil",
  "lto-cell": "LTO / long-life lithium core",
  sensor: "Sensor / sensory edge",
  "actuator-other": "Other actuator",
  electronics: "Electronics / embedded",
  "structure-plastic": "Structure / engineering plastic",
  "software-framework": "Software / sim framework",
  other: "Other",
};

export const TARGET_LABELS: Record<TargetSystem, string> = {
  sheath: "Connective Sheath (mind house)",
  stardust: "Stardust Matrix (energy web)",
  pneumatics: "Micro-pneumatics (muscle)",
  scavenge: "Kinetic scavenging",
  sensory: "Sensory edge",
  chassis: "Chassis / frame",
  general: "General / multi-system",
};

export function emptyIntake(): ProductIntake {
  return {
    name: "",
    vendor: "",
    partNumber: "",
    category: "other",
    targetSystem: "general",
    useCase: "",
    specs: "",
    datasheetNote: "",
    claims: {
      cotsAvailable: true,
      datasheetInHand: false,
      traumaAwareCompliance: false,
      decentralizedFriendly: false,
      offlineEdgeOk: false,
      isolationSafe: false,
    },
  };
}
