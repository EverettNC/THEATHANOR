import { useProductLabStore } from "./store";
import { buildTestNotebookEntries } from "./write-test-notes";
import { useLabStore } from "@/lib/research/store";
import type { LabEvaluation } from "./types";

/** Stamp trail + write specialist notes. Call only from a user click. */
export function recordLabRun(evaluation: LabEvaluation): LabEvaluation {
  const stamped = useProductLabStore.getState().addEvaluation(evaluation);
  const notes = buildTestNotebookEntries(stamped);
  const add = useLabStore.getState().addNotebook;
  for (const n of notes) add(n);
  return stamped;
}
