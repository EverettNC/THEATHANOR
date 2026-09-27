/** MedGemma is a tool used by a named being, never a fleet resident or actuator. */
export const MEDGEMMA_TASKS = [
  "medical-text-extraction",
  "medical-image-description",
  "clinical-question-draft",
] as const;

export type MedGemmaTask = (typeof MEDGEMMA_TASKS)[number];

/** First release is synthetic-only. Each entry follows a recorded blueprint mandate. */
export const MEDGEMMA_PILOT_PERMISSIONS = {
  chiron: ["medical-text-extraction", "clinical-question-draft"],
  pollux_endo: ["medical-text-extraction", "clinical-question-draft"],
  histo: ["clinical-question-draft"],
  carbon_liaison: ["clinical-question-draft"],
} as const satisfies Record<string, readonly MedGemmaTask[]>;

export type PilotBeingId = keyof typeof MEDGEMMA_PILOT_PERMISSIONS;

export interface MedGemmaRequest {
  beingId: string;
  task: MedGemmaTask;
  synthetic: true;
  caseId: string;
  question: string;
  /** Text only in the first slice. Image transport needs a separate review. */
  sourceText: string;
}

export type MedGemmaResult =
  | {
      status: "answered";
      caseId: string;
      beingId: string;
      task: MedGemmaTask;
      model: string;
      output: string;
      reviewRequired: true;
      evidenceKind: "model-output-not-clinical-evidence";
    }
  | {
      status: "held";
      caseId: string;
      reason:
        | "invalid-request"
        | "unapproved-being-task"
        | "not-configured"
        | "endpoint-not-local"
        | "model-unavailable"
        | "empty-output";
    };

export function permittedPilotTask(beingId: string, task: string): boolean {
  const tasks = MEDGEMMA_PILOT_PERMISSIONS[beingId as PilotBeingId] as
    | readonly MedGemmaTask[]
    | undefined;
  return Boolean(tasks?.includes(task as MedGemmaTask));
}
