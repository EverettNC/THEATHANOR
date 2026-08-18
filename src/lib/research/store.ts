import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { ExpertId } from "./experts";
import type { ResearchResult } from "./synthesize";

/** One-time migrate Aether Robotics Lab localStorage → Athanor Intelligence */
function migrateAetherPersistKey(from: string, to: string) {
  if (typeof localStorage === "undefined") return;
  try {
    const legacy = localStorage.getItem(from);
    if (legacy && !localStorage.getItem(to)) {
      localStorage.setItem(to, legacy);
    }
  } catch {
    /* ignore private mode */
  }
}
migrateAetherPersistKey("aether-robotics-lab-v1", "athanor-intelligence-v1");

export type LabPhoto = {
  name: string;
  dataUrl: string;
};

export type LabSound = {
  name: string;
  dataUrl: string;
};

export type LabMotion = {
  name: string;
  /** Short clip preview if small enough; otherwise name-only */
  dataUrl?: string;
};

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: number;
  result?: ResearchResult;
  photos?: LabPhoto[];
  sounds?: LabSound[];
  motion?: LabMotion[];
  room?: {
    chamber: string;
    at: number;
    ambient: string;
  };
}

export interface NotebookEntry {
  id: string;
  title: string;
  body: string;
  tags: string[];
  expertId?: ExpertId;
  createdAt: number;
  updatedAt: number;
}

export interface ResearchSession {
  id: string;
  title: string;
  mode: "solo" | "team" | "full";
  expertId?: ExpertId;
  messages: ChatMessage[];
  updatedAt: number;
}

type NotebookDraft = Omit<NotebookEntry, "id" | "createdAt" | "updatedAt">;

interface LabState {
  sessions: ResearchSession[];
  activeSessionId: string | null;
  notebook: NotebookEntry[];
  createSession: (opts?: { mode?: "solo" | "team" | "full"; expertId?: ExpertId; title?: string }) => string;
  setActiveSession: (id: string | null) => void;
  appendMessage: (sessionId: string, message: ChatMessage) => void;
  deleteSession: (id: string) => void;
  addNotebook: (entry: NotebookDraft) => string;
  /** Atomic multi-note write — used by Product Lab so specialist notes don't race-lose */
  addNotebookMany: (entries: NotebookDraft[]) => string[];
  updateNotebook: (id: string, patch: Partial<Pick<NotebookEntry, "title" | "body" | "tags" | "expertId">>) => void;
  deleteNotebook: (id: string) => void;
}

function uid() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function mergeNotebook(a: NotebookEntry[], b: NotebookEntry[]): NotebookEntry[] {
  const byId = new Map<string, NotebookEntry>();
  // Prefer higher updatedAt; keep both stores' notes
  for (const n of a) byId.set(n.id, n);
  for (const n of b) {
    const prev = byId.get(n.id);
    if (!prev || (n.updatedAt ?? 0) >= (prev.updatedAt ?? 0)) byId.set(n.id, n);
  }
  // Also de-dupe near-identical product-lab titles+body prefixes (restored vs original)
  const seenContent = new Set<string>();
  const out: NotebookEntry[] = [];
  for (const n of [...byId.values()].sort((x, y) => y.updatedAt - x.updatedAt)) {
    const sig = `${n.title}::${n.body.slice(0, 80)}`;
    if (seenContent.has(sig)) continue;
    seenContent.add(sig);
    out.push(n);
  }
  return out.slice(0, 200);
}

export const useLabStore = create<LabState>()(
  persist(
    (set, get) => ({
      sessions: [],
      activeSessionId: null,
      notebook: [],

      createSession: (opts) => {
        const id = uid();
        const session: ResearchSession = {
          id,
          title: opts?.title ?? "New research thread",
          mode: opts?.mode ?? "team",
          expertId: opts?.expertId,
          messages: [],
          updatedAt: Date.now(),
        };
        set((s) => ({
          sessions: [session, ...s.sessions].slice(0, 40),
          activeSessionId: id,
        }));
        return id;
      },

      setActiveSession: (id) => set({ activeSessionId: id }),

      appendMessage: (sessionId, message) => {
        set((s) => ({
          sessions: s.sessions.map((sess) => {
            if (sess.id !== sessionId) return sess;
            const messages = [...sess.messages, message];
            const title =
              sess.messages.length === 0 && message.role === "user"
                ? message.content.slice(0, 64)
                : sess.title;
            return { ...sess, messages, title, updatedAt: Date.now() };
          }),
        }));
      },

      deleteSession: (id) => {
        const { activeSessionId } = get();
        set((s) => ({
          sessions: s.sessions.filter((x) => x.id !== id),
          activeSessionId: activeSessionId === id ? null : activeSessionId,
        }));
      },

      addNotebook: (entry) => {
        const ids = get().addNotebookMany([entry]);
        return ids[0]!;
      },

      addNotebookMany: (entries) => {
        if (!entries.length) return [];
        const now = Date.now();
        const created: NotebookEntry[] = entries.map((entry, i) => ({
          ...entry,
          expertId: entry.expertId,
          id: `${uid()}-${i}`,
          createdAt: now + i,
          updatedAt: now + i,
        }));
        set((s) => ({
          notebook: mergeNotebook(created, s.notebook),
        }));
        return created.map((c) => c.id);
      },

      updateNotebook: (id, patch) => {
        set((s) => ({
          notebook: s.notebook.map((n) =>
            n.id === id ? { ...n, ...patch, updatedAt: Date.now() } : n,
          ),
        }));
      },

      deleteNotebook: (id) => {
        set((s) => ({ notebook: s.notebook.filter((n) => n.id !== id) }));
      },
    }),
    {
      name: "athanor-intelligence-v1",
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<LabState>;
        const pNotes = Array.isArray(p.notebook) ? p.notebook : [];
        const cNotes = Array.isArray(current.notebook) ? current.notebook : [];
        return {
          ...current,
          ...p,
          notebook: mergeNotebook(pNotes, cNotes),
          sessions: Array.isArray(p.sessions) ? p.sessions : current.sessions,
          activeSessionId:
            p.activeSessionId !== undefined ? p.activeSessionId : current.activeSessionId,
        };
      },
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        // Merge vault notes so host-split / LS wipe can't orphan specialist notes
        void (async () => {
          try {
            const { vaultAllNotes, vaultPutNotes } = await import("@/lib/lab/vault");
            const vaultNotes = await vaultAllNotes();
            if (vaultNotes.length) {
              useLabStore.getState().addNotebookMany(
                vaultNotes.map((n) => ({
                  title: n.title,
                  body: n.body,
                  tags: n.tags,
                  expertId: n.expertId,
                })),
              );
            }
            // Mirror current notebook into vault
            await vaultPutNotes(useLabStore.getState().notebook);
          } catch (e) {
            console.warn("[intelligence] vault note merge skipped", e);
          }
        })();
      },
    },
  ),
);
