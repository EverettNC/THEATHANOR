/**
 * Durable trail vault — IndexedDB + import/export.
 *
 * localStorage alone is not safe (quota, host split localhost vs 127.0.0.1,
 * rehydrate races). The vault keeps every evaluation and notebook note
 * ever seen, and never hard-deletes without an archive snapshot.
 */

import type { LabEvaluation } from "./types";
import type { NotebookEntry } from "@/lib/research/store";

const DB_NAME = "athanor-lab-vault-v1";
const DB_VERSION = 1;
const STORE_RUNS = "runs";
const STORE_NOTES = "notes";
const STORE_SNAPSHOTS = "snapshots";
const STORE_META = "meta";

export type VaultSnapshot = {
  id: string;
  createdAt: number;
  reason: string;
  history: LabEvaluation[];
  notebook: NotebookEntry[];
  nextRunNumber: number;
};

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_RUNS)) {
        const s = db.createObjectStore(STORE_RUNS, { keyPath: "id" });
        s.createIndex("createdAt", "createdAt", { unique: false });
        s.createIndex("trailRunNumber", "trailRunNumber", { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_NOTES)) {
        const s = db.createObjectStore(STORE_NOTES, { keyPath: "id" });
        s.createIndex("updatedAt", "updatedAt", { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_SNAPSHOTS)) {
        const s = db.createObjectStore(STORE_SNAPSHOTS, { keyPath: "id" });
        s.createIndex("createdAt", "createdAt", { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, { keyPath: "key" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("IDB open failed"));
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("IDB tx failed"));
    tx.onabort = () => reject(tx.error ?? new Error("IDB tx aborted"));
  });
}

function getAll<T>(store: IDBObjectStore): Promise<T[]> {
  return new Promise((resolve, reject) => {
    const req = store.getAll();
    req.onsuccess = () => resolve((req.result as T[]) ?? []);
    req.onerror = () => reject(req.error);
  });
}

/** Strip heavy note bodies from evaluations for localStorage mirror only */
export function slimEvaluation(ev: LabEvaluation): LabEvaluation {
  const { filedNotes, ...rest } = ev;
  return {
    ...rest,
    // keep count; bodies live in notebook + vault runs store
    notesFiledCount: ev.notesFiledCount ?? filedNotes?.length ?? 0,
    filedNotes: undefined,
  };
}

export async function vaultPutRuns(runs: LabEvaluation[]): Promise<number> {
  if (!runs.length) return 0;
  const db = await openDb();
  try {
    const tx = db.transaction(STORE_RUNS, "readwrite");
    const store = tx.objectStore(STORE_RUNS);
    for (const r of runs) {
      // Always keep fuller record (prefer one with filedNotes)
      const existingReq = store.get(r.id);
      await new Promise<void>((resolve, reject) => {
        existingReq.onsuccess = () => {
          const prev = existingReq.result as LabEvaluation | undefined;
          const next =
            prev && (prev.filedNotes?.length ?? 0) > (r.filedNotes?.length ?? 0)
              ? { ...r, filedNotes: prev.filedNotes, notesFiledCount: prev.notesFiledCount ?? r.notesFiledCount }
              : r;
          store.put(next);
          resolve();
        };
        existingReq.onerror = () => reject(existingReq.error);
      });
    }
    await txDone(tx);
    return runs.length;
  } finally {
    db.close();
  }
}

export async function vaultPutNotes(notes: NotebookEntry[]): Promise<number> {
  if (!notes.length) return 0;
  const db = await openDb();
  try {
    const tx = db.transaction(STORE_NOTES, "readwrite");
    const store = tx.objectStore(STORE_NOTES);
    for (const n of notes) store.put(n);
    await txDone(tx);
    return notes.length;
  } finally {
    db.close();
  }
}

export async function vaultAllRuns(): Promise<LabEvaluation[]> {
  const db = await openDb();
  try {
    const tx = db.transaction(STORE_RUNS, "readonly");
    const rows = await getAll<LabEvaluation>(tx.objectStore(STORE_RUNS));
    await txDone(tx);
    return rows.sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
  } finally {
    db.close();
  }
}

export async function vaultAllNotes(): Promise<NotebookEntry[]> {
  const db = await openDb();
  try {
    const tx = db.transaction(STORE_NOTES, "readonly");
    const rows = await getAll<NotebookEntry>(tx.objectStore(STORE_NOTES));
    await txDone(tx);
    return rows.sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0));
  } finally {
    db.close();
  }
}

export async function vaultTakeSnapshot(
  reason: string,
  history: LabEvaluation[],
  notebook: NotebookEntry[],
  nextRunNumber: number,
): Promise<string> {
  const db = await openDb();
  try {
    const id = `snap_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    const snap: VaultSnapshot = {
      id,
      createdAt: Date.now(),
      reason,
      history: history.map((h) => ({ ...h })),
      notebook: notebook.map((n) => ({ ...n })),
      nextRunNumber,
    };
    const tx = db.transaction(STORE_SNAPSHOTS, "readwrite");
    tx.objectStore(STORE_SNAPSHOTS).put(snap);
    // Keep last 40 snapshots
    const all = await getAll<VaultSnapshot>(tx.objectStore(STORE_SNAPSHOTS));
    all.sort((a, b) => b.createdAt - a.createdAt);
    for (const old of all.slice(40)) {
      tx.objectStore(STORE_SNAPSHOTS).delete(old.id);
    }
    await txDone(tx);
    return id;
  } finally {
    db.close();
  }
}

export async function vaultListSnapshots(): Promise<
  Array<Pick<VaultSnapshot, "id" | "createdAt" | "reason"> & { runs: number; notes: number }>
> {
  const db = await openDb();
  try {
    const tx = db.transaction(STORE_SNAPSHOTS, "readonly");
    const all = await getAll<VaultSnapshot>(tx.objectStore(STORE_SNAPSHOTS));
    await txDone(tx);
    return all
      .sort((a, b) => b.createdAt - a.createdAt)
      .map((s) => ({
        id: s.id,
        createdAt: s.createdAt,
        reason: s.reason,
        runs: s.history.length,
        notes: s.notebook.length,
      }));
  } finally {
    db.close();
  }
}

export async function vaultGetSnapshot(id: string): Promise<VaultSnapshot | null> {
  const db = await openDb();
  try {
    const tx = db.transaction(STORE_SNAPSHOTS, "readonly");
    const snap = await new Promise<VaultSnapshot | null>((resolve, reject) => {
      const req = tx.objectStore(STORE_SNAPSHOTS).get(id);
      req.onsuccess = () => resolve((req.result as VaultSnapshot) ?? null);
      req.onerror = () => reject(req.error);
    });
    await txDone(tx);
    return snap;
  } finally {
    db.close();
  }
}

/** Merge two evaluation lists by id — never drop either side */
export function mergeEvaluations(a: LabEvaluation[], b: LabEvaluation[]): LabEvaluation[] {
  const byId = new Map<string, LabEvaluation>();
  for (const h of a) byId.set(h.id, h);
  for (const h of b) {
    const prev = byId.get(h.id);
    if (!prev) {
      byId.set(h.id, h);
      continue;
    }
    byId.set(h.id, {
      ...prev,
      ...h,
      filedNotes:
        (h.filedNotes?.length ?? 0) >= (prev.filedNotes?.length ?? 0)
          ? h.filedNotes
          : prev.filedNotes,
      notesFiledCount: Math.max(
        h.notesFiledCount ?? 0,
        prev.notesFiledCount ?? 0,
        h.filedNotes?.length ?? 0,
        prev.filedNotes?.length ?? 0,
      ),
      specialistScores:
        (h.specialistScores?.length ?? 0) >= (prev.specialistScores?.length ?? 0)
          ? h.specialistScores
          : prev.specialistScores,
    });
  }
  return [...byId.values()].sort((x, y) => (y.createdAt ?? 0) - (x.createdAt ?? 0));
}

export function mergeNotebookEntries(a: NotebookEntry[], b: NotebookEntry[]): NotebookEntry[] {
  const byId = new Map<string, NotebookEntry>();
  const sig = new Set<string>();
  const out: NotebookEntry[] = [];
  for (const n of [...a, ...b].sort((x, y) => (y.updatedAt ?? 0) - (x.updatedAt ?? 0))) {
    if (byId.has(n.id)) continue;
    const s = `${n.title}::${(n.body || "").slice(0, 100)}`;
    if (sig.has(s)) continue;
    byId.set(n.id, n);
    sig.add(s);
    out.push(n);
  }
  return out.slice(0, 500);
}

export type DurableBundle = {
  version: 1;
  exportedAt: number;
  origin?: string;
  productLab: {
    history: LabEvaluation[];
    nextRunNumber: number;
    lastId: string | null;
  };
  intelligence: {
    notebook: NotebookEntry[];
    sessions?: unknown[];
    activeSessionId?: string | null;
  };
};

export function buildDurableBundle(
  history: LabEvaluation[],
  nextRunNumber: number,
  lastId: string | null,
  notebook: NotebookEntry[],
): DurableBundle {
  return {
    version: 1,
    exportedAt: Date.now(),
    origin: typeof location !== "undefined" ? location.origin : undefined,
    productLab: { history, nextRunNumber, lastId },
    intelligence: { notebook },
  };
}

/** After every successful lab run — vault + snapshot throttle */
let lastSnapAt = 0;
export async function durableCommit(opts: {
  history: LabEvaluation[];
  nextRunNumber: number;
  lastId: string | null;
  notebook: NotebookEntry[];
  reason: string;
}): Promise<void> {
  try {
    await vaultPutRuns(opts.history);
    await vaultPutNotes(opts.notebook);
    const now = Date.now();
    // Snapshot at most every 2 minutes unless forced by clear/import
    const force = /clear|import|restore|archive/i.test(opts.reason);
    if (force || now - lastSnapAt > 120_000) {
      await vaultTakeSnapshot(
        opts.reason,
        opts.history,
        opts.notebook,
        opts.nextRunNumber,
      );
      lastSnapAt = now;
    }
    // Mirror a slim JSON backup in localStorage under a separate key (best-effort)
    try {
      const slimHist = opts.history.slice(0, 50).map(slimEvaluation);
      const payload = JSON.stringify({
        at: now,
        runs: slimHist.length,
        nextRunNumber: opts.nextRunNumber,
        ids: slimHist.map((h) => h.id),
      });
      localStorage.setItem("athanor-lab-vault-meta", payload);
    } catch {
      /* quota — ignore meta */
    }
  } catch (e) {
    console.error("[vault] durableCommit failed", e);
  }
}
