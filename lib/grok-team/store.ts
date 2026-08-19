import { create } from "zustand";
import { persist } from "zustand/middleware";
import { SEED_GROKS, type GrokBot } from "./bots";

export interface GrokMessage {
  id: string;
  botId: string;
  botName: string;
  role: "user" | "assistant";
  content: string;
  createdAt: number;
  live: boolean;
}

export interface GrokThread {
  id: string;
  title: string;
  mode: "one" | "floor";
  botId?: string;
  messages: GrokMessage[];
  updatedAt: number;
}

interface GrokTeamState {
  bots: GrokBot[];
  threads: GrokThread[];
  activeThreadId: string | null;
  hydrateFromVault: (data: {
    bots?: GrokBot[];
    threads?: GrokThread[];
    activeThreadId?: string | null;
  }) => void;
  addBot: (bot: { name: string; job: string; standingOrders?: string }) => string;
  removeBot: (id: string) => void;
  createThread: (opts: { mode: "one" | "floor"; botId?: string; title?: string }) => string;
  setActiveThread: (id: string | null) => void;
  appendMessage: (threadId: string, message: GrokMessage) => void;
  deleteThread: (id: string) => void;
}

function uid() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function mergeBots(saved?: GrokBot[]) {
  const extra = (saved ?? []).filter((b) => !b.seed && !SEED_GROKS.some((s) => s.id === b.id));
  const seeds = SEED_GROKS.map((seed) => {
    const prior = saved?.find((b) => b.id === seed.id);
    return prior ? { ...seed, job: prior.job || seed.job } : seed;
  });
  return [...seeds, ...extra];
}

export const useGrokTeam = create<GrokTeamState>()(
  persist(
    (set, get) => ({
      bots: SEED_GROKS,
      threads: [],
      activeThreadId: null,

      hydrateFromVault: ({ bots, threads, activeThreadId }) => {
        const local = get();
        const nextBots = mergeBots(bots && bots.length ? bots : local.bots);
        const nextThreads =
          threads && threads.length >= local.threads.length ? threads : local.threads;
        set({
          bots: nextBots,
          threads: nextThreads,
          activeThreadId: activeThreadId ?? local.activeThreadId,
        });
      },

      addBot: ({ name, job, standingOrders }) => {
        const id = uid();
        const clean = name.trim() || "Grok";
        const bot: GrokBot = {
          id,
          name: clean,
          callsign: "Custom",
          job: job.trim() || "Private Grok. Do the job Everett names.",
          standingOrders:
            standingOrders?.trim() ||
            `You are ${clean}, a private Grok on Everett's Without Regret team. Private office. Short. Honest. File work. No fluff. No fake numbers.`,
          createdAt: Date.now(),
          seed: false,
        };
        set((s) => ({ bots: [...s.bots, bot] }));
        return id;
      },

      removeBot: (id) => {
        set((s) => ({
          bots: s.bots.filter((b) => b.id !== id || b.seed),
        }));
      },

      createThread: ({ mode, botId, title }) => {
        const id = uid();
        const bot = get().bots.find((b) => b.id === botId);
        const thread: GrokThread = {
          id,
          title: title ?? (mode === "floor" ? "Floor" : bot?.name ?? "Grok"),
          mode,
          botId,
          messages: [],
          updatedAt: Date.now(),
        };
        set((s) => ({
          threads: [thread, ...s.threads].slice(0, 40),
          activeThreadId: id,
        }));
        return id;
      },

      setActiveThread: (id) => set({ activeThreadId: id }),

      appendMessage: (threadId, message) => {
        set((s) => ({
          threads: s.threads.map((t) => {
            if (t.id !== threadId) return t;
            const messages = [...t.messages, message];
            const title =
              t.messages.length === 0 && message.role === "user"
                ? message.content.slice(0, 56)
                : t.title;
            return { ...t, messages, title, updatedAt: Date.now() };
          }),
        }));
      },

      deleteThread: (id) => {
        const { activeThreadId } = get();
        set((s) => ({
          threads: s.threads.filter((t) => t.id !== id),
          activeThreadId: activeThreadId === id ? null : activeThreadId,
        }));
      },
    }),
    { name: "without-regret-grok-team-v1" },
  ),
);

export function lastBotWork(threads: GrokThread[], botId: string): number | null {
  let last: number | null = null;
  for (const t of threads) {
    for (const m of t.messages) {
      if (m.role === "assistant" && m.botId === botId && m.live) {
        if (last === null || m.createdAt > last) last = m.createdAt;
      }
    }
  }
  return last;
}
