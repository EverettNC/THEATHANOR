/**
 * OpenSmell numbers that may be said in this room.
 * Source: claim lock 2026-07-17 / verified 2026-08-01.
 * If a sentence disagrees with this file, the file wins.
 */

export const CHANNELS = [
  "acetone",
  "isoprene",
  "ammonia",
  "benzene",
  "alkanes",
  "aldehydes",
  "hydrocarbons",
  "dimethyl_sulfide",
  "sulfur",
  "aliphatic_acids",
  "skatole",
  "ketones",
  "sebum_vocs",
  "lipid_oxidation",
  "ethanol_trace",
  "toluene",
  "ethane",
  "propanol",
  "butane",
  "methane_trace",
] as const;

export type Channel = (typeof CHANNELS)[number];

export type ProfileCategory =
  | "cancer"
  | "metabolic"
  | "infectious"
  | "neurological"
  | "psychiatric";

export type LiveProfile = {
  key: string;
  condition: string;
  category: ProfileCategory;
  channels: Channel[];
};

export const LIVE_PROFILES: LiveProfile[] = [
  { key: "alzheimers", condition: "Alzheimer's Disease", category: "neurological", channels: ["lipid_oxidation"] },
  { key: "bladder_cancer", condition: "Bladder Cancer", category: "cancer", channels: ["alkanes", "benzene"] },
  { key: "breast_cancer", condition: "Breast Cancer", category: "cancer", channels: ["aliphatic_acids", "hydrocarbons"] },
  { key: "c_diff", condition: "C. difficile", category: "infectious", channels: ["aliphatic_acids", "propanol", "skatole"] },
  { key: "colorectal_cancer", condition: "Colorectal Cancer", category: "cancer", channels: ["ammonia", "sulfur", "skatole"] },
  { key: "covid19", condition: "COVID-19", category: "infectious", channels: ["isoprene", "aldehydes"] },
  { key: "depressive_spiral", condition: "Depressive Spiral", category: "psychiatric", channels: ["dimethyl_sulfide", "acetone"] },
  { key: "diabetes_type1", condition: "Diabetes (Type 1)", category: "metabolic", channels: ["acetone"] },
  { key: "diabetes_type2", condition: "Diabetes (Type 2)", category: "metabolic", channels: ["acetone"] },
  { key: "fight_or_flight", condition: "Fight-or-Flight Escalation", category: "psychiatric", channels: ["isoprene", "ammonia"] },
  { key: "ketoacidosis", condition: "Ketoacidosis", category: "metabolic", channels: ["acetone", "propanol"] },
  { key: "liver_disease", condition: "Liver Disease", category: "metabolic", channels: ["dimethyl_sulfide"] },
  { key: "lung_cancer", condition: "Lung Cancer", category: "cancer", channels: ["alkanes", "benzene", "aldehydes"] },
  { key: "ovarian_cancer", condition: "Ovarian Cancer", category: "cancer", channels: ["aldehydes", "hydrocarbons"] },
  { key: "parkinsons", condition: "Parkinson's Disease", category: "neurological", channels: ["sebum_vocs", "aldehydes"] },
  { key: "pre_seizure", condition: "Pre-Seizure / Fit Warning", category: "psychiatric", channels: ["ammonia", "alkanes"] },
  { key: "prostate_cancer", condition: "Prostate Cancer", category: "cancer", channels: ["aldehydes", "ketones"] },
  { key: "rage_cortisol", condition: "Rage / Cortisol Spike", category: "psychiatric", channels: ["acetone", "isoprene"] },
  { key: "renal_failure", condition: "Renal Failure", category: "metabolic", channels: ["ammonia", "dimethyl_sulfide", "toluene"] },
  { key: "sepsis", condition: "Sepsis", category: "infectious", channels: ["aliphatic_acids", "ammonia", "dimethyl_sulfide"] },
  { key: "tuberculosis", condition: "Tuberculosis", category: "infectious", channels: ["alkanes"] },
];

export const CHANNEL_COUNT = 20;
export const LIVE_PROFILE_COUNT = 21;

export const DEGENERATE_PAIR = {
  a: "diabetes_type1",
  b: "diabetes_type2",
  shared: "acetone" as Channel,
  say: "Type 1 and Type 2 diabetes look nearly identical to it — both are acetone.",
} as const;

export const CLAIM_WALL = [
  "Simulation / synthetic — not clinical accuracy.",
  "Not FDA-approved. Not a diagnostic device.",
  "Not HIPAA-certified. HIPAA-aligned controls. PHI does not enter this room.",
  "Client owns data. This room does not keep a person.",
  DEGENERATE_PAIR.say,
] as const;

export function assertClaimLock(): string[] {
  const errors: string[] = [];
  if (CHANNELS.length !== CHANNEL_COUNT) {
    errors.push(`channels ${CHANNELS.length} ≠ ${CHANNEL_COUNT}`);
  }
  if (LIVE_PROFILES.length !== LIVE_PROFILE_COUNT) {
    errors.push(`live profiles ${LIVE_PROFILES.length} ≠ ${LIVE_PROFILE_COUNT}`);
  }
  const t1 = LIVE_PROFILES.find((p) => p.key === DEGENERATE_PAIR.a);
  const t2 = LIVE_PROFILES.find((p) => p.key === DEGENERATE_PAIR.b);
  if (!t1?.channels.includes("acetone") || !t2?.channels.includes("acetone")) {
    errors.push("degenerate pair missing acetone");
  }
  return errors;
}

/** Castor GitHub: device taps are NOT_YET_IMPLEMENTED. Never invent a mg/dL. */
export function readGlucose(): null {
  return null;
}

export function citationAllowed(source: string | null | undefined): boolean {
  return Boolean(source && source.trim() && source !== "NOT_YET_IMPLEMENTED");
}
