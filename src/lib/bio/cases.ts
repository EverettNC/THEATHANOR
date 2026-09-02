import type { Channel } from "./claim-lock";

export type BioCase = {
  id: string;
  title: string;
  synthetic: true;
  profileKey: string | null;
  channels: Channel[];
  castor: string;
  pollux: string;
  chiron: string;
};

export const BIO_CASES: BioCase[] = [
  {
    id: "air-empty",
    title: "Empty air",
    synthetic: true,
    profileKey: null,
    channels: [],
    castor: "Nothing on the tape. I will not invent a smell or a milligram.",
    pollux: "No profile. No citation. Wait.",
    chiron: "KNOWLEDGE_GAP_FLAG — mega-db has no packet for empty air. No fabrication.",
  },
  {
    id: "t1-acetone",
    title: "Metabolic · Type 1 (synthetic)",
    synthetic: true,
    profileKey: "diabetes_type1",
    channels: ["acetone"],
    castor: "Companion seat. Person is living with Type 1 today. I do not diagnose. Human in the loop for anything under 70 or over 300 — and I have no meter. Reading: none.",
    pollux: "Research seat. Acetone band only. Degenerate pair with Type 2. I will not write a trial result I did not pull.",
    chiron: "HOLD — acetone is a proxy band, not a GC-MS species. T1/T2 are a known degenerate pair.",
  },
  {
    id: "t2-acetone",
    title: "Metabolic · Type 2 (synthetic)",
    synthetic: true,
    profileKey: "diabetes_type2",
    channels: ["acetone"],
    castor: "Companion seat. Same nose band as Type 1. I say that. I do not pick a type for them.",
    pollux: "Same acetone lock as T1. Combination would be required to name more. I do not have it.",
    chiron: "HOLD — degenerate pair. Do not split T1 from T2 on acetone alone.",
  },
  {
    id: "dka-sim",
    title: "Metabolic · ketoacidosis (synthetic)",
    synthetic: true,
    profileKey: "ketoacidosis",
    channels: ["acetone", "propanol"],
    castor: "Crisis posture: acknowledge, surface, notify a human, wait, document. I have no glucose tap. I do not treat.",
    pollux: "Ketoacidosis profile is acetone + propanol in simulation. Nurses have used acetone on the breath for a hundred years. That is history, not a device claim.",
    chiron: "HOLD — simulation. Escalate to carbon for any living person. I prepare. I do not treat.",
  },
];

export function caseById(id: string): BioCase | undefined {
  return BIO_CASES.find((c) => c.id === id);
}

export function assertSynthetic(c: BioCase): string[] {
  const errors: string[] = [];
  if (c.synthetic !== true) errors.push(`${c.id} is not marked SYNTHETIC`);
  return errors;
}
