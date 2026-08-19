import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { ExpertId } from "./experts";
import type { ResearchResult } from "./synthesize";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: number;
  result?: ResearchResult;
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

interface LabState {
  sessions: ResearchSession[];
  activeSessionId: string | null;
  notebook: NotebookEntry[];
  createSession: (opts?: { mode?: "solo" | "team" | "full"; expertId?: ExpertId; title?: string }) => string;
  setActiveSession: (id: string | null) => void;
  appendMessage: (sessionId: string, message: ChatMessage) => void;
  deleteSession: (id: string) => void;
  addNotebook: (entry: Omit<NotebookEntry, "id" | "createdAt" | "updatedAt">) => string;
  updateNotebook: (id: string, patch: Partial<Pick<NotebookEntry, "title" | "body" | "tags" | "expertId">>) => void;
  deleteNotebook: (id: string) => void;
  hydrateFromVault: (data: {
    sessions: ResearchSession[];
    notebook: NotebookEntry[];
    activeSessionId: string | null;
  }) => void;
}

function uid() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export const useLabStore = create<LabState>()(
  persist(
    (set, get) => ({
      sessions: [],
      activeSessionId: null,
      notebook: [],

      hydrateFromVault: ({ sessions, notebook, activeSessionId }) => {
        const local = get();
        // Prefer whichever side has more of your work
        const useServerSessions =
          sessions.length >= local.sessions.length && sessions.length > 0;
        const useServerNotes =
          notebook.length >= local.notebook.length && notebook.length > 0;
        set({
          sessions: useServerSessions
            ? sessions
            : sessions.length === 0
              ? local.sessions
              : local.sessions.length >= sessions.length
                ? local.sessions
                : sessions,
          notebook: useServerNotes
            ? notebook
            : notebook.length === 0
              ? local.notebook
              : local.notebook.length >= notebook.length
                ? local.notebook
                : notebook,
          activeSessionId: activeSessionId ?? local.activeSessionId,
        });
      },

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
        const id = uid();
        const now = Date.now();
        set((s) => ({
          notebook: [
            { ...entry, id, createdAt: now, updatedAt: now },
            ...s.notebook,
          ].slice(0, 100),
        }));
        return id;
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
    { name: "aether-robotics-lab-v1" },
  ),
);
