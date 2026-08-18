/**
 * Single path for Product Lab / Sheath / Stardust tests:
 * evaluate → stamp trail → attach filed notes → persist trail → file notebook.
 *
 * Notes used to die in a race: multi-set notebook writes before persist
 * rehydration wiped the intelligence store. Trail now owns filed notes;
 * notebook is filled atomically and can be rebuilt from history.
 */

import type { LabEvaluation } from "./types";
import { useProductLabStore } from "./store";
import {
  buildTestNotebookEntries,
  type NotebookWrite,
} from "./write-test-notes";
import { buildDurableBundle } from "./vault";
import { useLabStore } from "@/lib/research/store";

export interface LabRunResult {
  evaluation: LabEvaluation;
  notes: NotebookWrite[];
  noteIds: string[];
  notesFiled: number;
}

function attachNotes(ev: LabEvaluation, notes: NotebookWrite[]): LabEvaluation {
  return {
    ...ev,
    filedNotes: notes,
    notesFiledAt: Date.now(),
    notesFiledCount: notes.length,
  };
}

/** File notes into intelligence notebook — batch, hydration-safe. */
export function fileNotesToNotebook(notes: NotebookWrite[]): string[] {
  if (notes.length === 0) return [];
  const store = useLabStore.getState();
  return store.addNotebookMany(notes);
}

/**
 * After trail stamp, build specialist notes, attach them to the evaluation
 * (source of truth on trail), and file them into the Notebook in one batch.
 */
export function recordLabRun(raw: LabEvaluation): LabRunResult {
  // Stamp trail first (needs run # before note titles)
  const stamped = useProductLabStore.getState().addEvaluation(raw);
  const notes = buildTestNotebookEntries(stamped);
  const withNotes = attachNotes(stamped, notes);
  const noteIds = fileNotesToNotebook(notes);
  const finalEv: LabEvaluation = {
    ...withNotes,
    notebookNoteIds: noteIds,
  };

  // Persist note snapshot on trail + durable vault (IndexedDB) via store patch
  useProductLabStore.getState().patchEvaluation(finalEv.id, {
    filedNotes: notes,
    notesFiledAt: finalEv.notesFiledAt,
    notesFiledCount: notes.length,
    notebookNoteIds: noteIds,
  });

  // Best-effort session backup every run (survives tab refresh within session)
  try {
    const lab = useProductLabStore.getState();
    const bundle = buildDurableBundle(
      lab.history,
      lab.nextRunNumber,
      lab.lastId,
      useLabStore.getState().notebook,
    );
    sessionStorage.setItem("athanor-last-lab-backup", JSON.stringify(bundle));
  } catch {
    /* ignore backup sidechannel */
  }

  return {
    evaluation: finalEv,
    notes,
    noteIds,
    notesFiled: noteIds.length,
  };
}

/** Rebuild notebook entries from trail history (missing / wiped notes). */
export function syncNotebookFromTrail(): { restored: number; runs: number } {
  const history = useProductLabStore.getState().history;
  const notebook = useLabStore.getState().notebook;
  const existingBodies = new Set(notebook.map((n) => `${n.title}::${n.body.slice(0, 120)}`));

  const toAdd: NotebookWrite[] = [];
  let runs = 0;

  for (const ev of history) {
    const notes =
      ev.filedNotes && ev.filedNotes.length > 0
        ? ev.filedNotes
        : buildTestNotebookEntries(ev);
    if (notes.length === 0) continue;
    runs += 1;
    for (const n of notes) {
      const key = `${n.title}::${n.body.slice(0, 120)}`;
      if (existingBodies.has(key)) continue;
      existingBodies.add(key);
      toAdd.push(n);
    }
    // Ensure trail also has filed notes for future syncs
    if (!ev.filedNotes?.length) {
      useProductLabStore.getState().patchEvaluation(ev.id, {
        filedNotes: notes,
        notesFiledAt: Date.now(),
        notesFiledCount: notes.length,
      });
    }
  }

  const ids = fileNotesToNotebook(toAdd);
  return { restored: ids.length, runs };
}
