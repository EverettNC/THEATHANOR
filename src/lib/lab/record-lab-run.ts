import { useProductLabStore } from "./store";
import { buildTestNotebookEntries } from "./write-test-notes";
import { useLabStore } from "@/lib/research/store";
import type { LabEvaluation } from "./types";

/** Stamp trail. Full notes on a click. Compact = one summary so auto-duty does not flood. */
export function recordLabRun(
  evaluation: LabEvaluation,
  notes: "full" | "compact" | "none" = "full",
): LabEvaluation {
  const stamped = useProductLabStore.getState().addEvaluation(evaluation);
  if (notes === "none") return stamped;
  const entries = buildTestNotebookEntries(stamped);
  const add = useLabStore.getState().addNotebook;
  const toWrite = notes === "compact" ? entries.slice(0, 1) : entries;
  for (const n of toWrite) add(n);
  return stamped;
}
