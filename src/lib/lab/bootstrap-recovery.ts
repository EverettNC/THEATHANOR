/**
 * One-shot merge of shipped recovery bundles into live stores.
 * Prevents in-memory persist races from wiping recovered trail/notes.
 */

import { useProductLabStore } from "./store";
import { useLabStore } from "@/lib/research/store";
import type { LabEvaluation } from "./types";
import type { ExpertId } from "@/lib/research/experts";
import { durableCommit } from "./vault";

const FLAG = "athanor-recovery-merged-v1";

type PersistShape<T> = { state?: T; version?: number };

export async function bootstrapLabRecovery(): Promise<{
  ran: boolean;
  runs: number;
  notes: number;
}> {
  if (typeof window === "undefined") return { ran: false, runs: 0, notes: 0 };

  // Always allow merge if recovery files exist — merge never shrinks
  type LabStateShape = {
    history?: LabEvaluation[];
    nextRunNumber?: number;
    lastId?: string | null;
  };
  type NoteShape = {
    id?: string;
    title: string;
    body: string;
    tags: string[];
    expertId?: ExpertId;
    createdAt?: number;
    updatedAt?: number;
  };
  type IntelStateShape = { notebook?: NoteShape[] };

  let labBundle: PersistShape<LabStateShape> | null = null;
  let intelBundle: PersistShape<IntelStateShape> | null = null;

  try {
    const [lr, ir] = await Promise.all([
      fetch("/recovery/merged-product-lab.json", { cache: "no-store" }),
      fetch("/recovery/merged-intelligence.json", { cache: "no-store" }),
    ]);
    if (lr.ok) labBundle = (await lr.json()) as PersistShape<LabStateShape>;
    if (ir.ok) intelBundle = (await ir.json()) as PersistShape<IntelStateShape>;
  } catch {
    return { ran: false, runs: 0, notes: 0 };
  }

  const recHist = labBundle?.state?.history ?? [];
  const recNotes = intelBundle?.state?.notebook ?? [];
  if (!recHist.length && !recNotes.length) return { ran: false, runs: 0, notes: 0 };

  const lab = useProductLabStore.getState();
  const beforeRuns = lab.history.length;
  const beforeNotes = useLabStore.getState().notebook.length;

  if (recHist.length) {
    lab.importHistory(recHist, labBundle?.state?.nextRunNumber);
  }

  if (recNotes.length) {
    useLabStore.getState().addNotebookMany(
      recNotes.map((n: NoteShape) => ({
        title: n.title,
        body: n.body,
        tags: n.tags?.length ? n.tags : ["product-lab", "recovered"],
        expertId: n.expertId,
      })),
    );
  }

  const after = useProductLabStore.getState();
  const notes = useLabStore.getState().notebook;
  await durableCommit({
    history: after.history,
    nextRunNumber: after.nextRunNumber,
    lastId: after.lastId,
    notebook: notes,
    reason: "bootstrap-recovery",
  });

  try {
    localStorage.setItem(
      FLAG,
      JSON.stringify({
        at: Date.now(),
        runs: after.history.length,
        notes: notes.length,
        beforeRuns,
        beforeNotes,
      }),
    );
  } catch {
    /* ignore */
  }

  return {
    ran: true,
    runs: after.history.length,
    notes: notes.length,
  };
}
