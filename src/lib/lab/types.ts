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

/**
 * proceed-paper = architecture package complete, no safety blockers, empirical may be 0
 * proceed-validated = same + empirical gate (coupons / first-article)
 * Safety blockers force HOLD (not one-step demotion to CAUTION)
 */
export type Verdict =
  | "proceed-validated"
  | "proceed-paper"
  | "caution"
  | "hold"
  | "reject";

/** Published cut lines — auditable */
export const VERDICT_THRESHOLDS = {
  proceedMinOverall: 75,
  proceedMinSourcing: 50,
  /** Coupons / first-article measurements — gates validated tier only */
  proceedMinEmpirical: 40,
  proceedRequiresNoSafetyBlockers: true,
  /** Safety blockers force HOLD regardless of fit score */
  safetyForcesHold: true,
  cautionMinOverall: 55,
  holdMinOverall: 40,
  /** Below this, a specialist must return three options to test — never a gap list alone */
  mustPrescribeBelow: 95,
} as const;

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
  /** Display: role only outward — synthetic rubric, not a named human sign-off */
  expertName: string;
  shortTitle: string;
  /** 0–100 fitness for this product in its role */
  score: number;
  /** How sure this rubric axis is — derived, not a fake multi-expert vote */
  confidence: number;
  pass: boolean;
  findings: string[];
  risks: string[];
  requiredNext: string[];
  /**
   * Options drawn from curated lab knowledge (research library) —
   * design forks the specialist is offering, not invented measurements.
   * Shown in a separate "offerings" area — not mixed into score findings.
   */
  researchOptions?: string[];
  /** Option 1 — architecture / class. Not invented measurements. */
  workingPath?: string;
  /** Option 2 if the first is blocked */
  alternate?: string;
  /** Option 3 — required when under mustPrescribeBelow */
  third?: string;
}

export type PackageAxisId =
  | "engine"
  | "power"
  | "speed"
  | "storage"
  | "package"
  | "control";

export interface PackageAxisScore {
  id: PackageAxisId;
  label: string;
  score: number;
  underBar: boolean;
  /** Three options to test — not library offerings */
  options: [string, string, string] | null;
}

/** One specialist's upgrade / design offerings for the trail */
export interface SpecialistOffering {
  expertId: ExpertId;
  role: string;
  items: string[];
}

export interface LabEvaluation {
  id: string;
  createdAt: number;
  intake: ProductIntake;
  specialistScores: SpecialistScore[];
  /**
   * Specialist offerings (research-library design forks) — separate from
   * score, blockers, and required-next gaps. This is what they are proposing.
   */
  offerings?: SpecialistOffering[];
  /** Panel-level USE THIS lines (roles under mustPrescribeBelow) */
  panelPrescription?: string[];
  /** Weighted overall 0–100 — “will this work for us” */
  overallPercent: number;
  /**
   * @deprecated Prefer sourcingPercent — kept so old notebook UI does not break
   */
  evidencePercent: number;
  /** Citation / package completeness 0–100 (not coupons) */
  sourcingPercent: number;
  /** Measured / first-article 0–100 — usually 0 until coupons claim results */
  empiricalPercent: number;
  verdict: Verdict;
  /** Published cut line text for audit */
  verdictRule: string;
  summary: string;
  blockers: string[];
  nextActions: string[];
  /**
   * Honest engine label — score is local; three-options prose
   * loads on Intelligence multi-agent. Library offerings stay separate.
   */
  engineNote?: string;
  /** Engine · Power · Speed · Storage · Package · Control */
  packageAxes?: PackageAxisScore[];
  /** Panel is synthetic roles, not human experts */
  panelNote?: string;
  /** Design-target consistency (power corners, etc.) */
  closureNote?: string;
  closurePass?: boolean;
  closureCornersPass?: number;
  closureCornersTotal?: number;

  /* ── Test trail (audit lineage) ── */
  /** Monotonic run number in this browser trail (1, 2, 3…) */
  trailRunNumber?: number;
  /** Stable subject key e.g. stardust/pneumatics · sheath/p1 · lab/general */
  trailSubject?: string;
  /** Human label for the subject lane */
  trailSubjectLabel?: string;
  /** Family: stardust | sheath | integration | lab */
  trailFamily?: "stardust" | "sheath" | "integration" | "lab";
  /** Prior run id on the same subject (if any) */
  trailPriorId?: string;
  trailPriorFit?: number;
  trailPriorVerdict?: Verdict;
  /** Fit delta vs prior same subject (percentage points) */
  trailFitDelta?: number;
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
