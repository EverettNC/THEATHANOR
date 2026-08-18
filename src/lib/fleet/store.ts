/**
 * Fleet Yard persist — training / test sessions for the 112-berth yard.
 * Separate from Product Lab hardware trail. Never erase journals.
 */

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { getBeing } from "./roster";

export type SessionKind = "yellow-zone" | "test";

export type FleetJournal = {
  id: string;
  at: number;
  body: string;
};

export type FleetSession = {
  id: string;
  beingId: string;
  beingName: string;
  berth: number;
  kind: SessionKind;
  challenge: string;
  startedAt: number;
  endedAt?: number;
  journals: FleetJournal[];
};

interface FleetState {
  porchIds: string[];
  sessions: FleetSession[];
  activeId: string | null;
  startSession: (opts: {
    beingId: string;
    berth: number;
    kind: SessionKind;
    challenge: string;
  }) => FleetSession | { error: string };
  addJournal: (sessionId: string, body: string) => void;
  closeSession: (sessionId: string) => void;
  retireToPorch: (beingId: string) => void;
  restoreFromPorch: (beingId: string) => void;
  sessionsFor: (beingId: string) => FleetSession[];
}

function uid() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export const useFleetStore = create<FleetState>()(
  persist(
    (set, get) => ({
      porchIds: [],
      sessions: [],
      activeId: null,

      startSession: ({ beingId, berth, kind, challenge }) => {
        const being = getBeing(beingId);
        if (!being) return { error: "No named resident in that berth." };
        if (being.clientFacing === "never" && kind === "test") {
          return {
            error: `${being.name} is never client-side. Do not run a public test. Yellow-zone only if Everett asks.`,
          };
        }
        if (get().porchIds.includes(beingId)) {
          return {
            error: `${being.name} is on the front porch with Derek Senior. Restore first. Never delete.`,
          };
        }
        const trimmed = challenge.trim();
        if (!trimmed) return { error: "Write the yellow-zone challenge first. Do not invent one." };

        const session: FleetSession = {
          id: uid(),
          beingId,
          beingName: being.name,
          berth,
          kind,
          challenge: trimmed,
          startedAt: Date.now(),
          journals: [],
        };
        set((s) => ({
          sessions: [session, ...s.sessions].slice(0, 400),
          activeId: session.id,
        }));
        return session;
      },

      addJournal: (sessionId, body) => {
        const text = body.trim();
        if (!text) return;
        set((s) => ({
          sessions: s.sessions.map((sess) =>
            sess.id === sessionId
              ? {
                  ...sess,
                  journals: [
                    ...sess.journals,
                    { id: uid(), at: Date.now(), body: text },
                  ],
                }
              : sess,
          ),
        }));
      },

      closeSession: (sessionId) => {
        set((s) => ({
          sessions: s.sessions.map((sess) =>
            sess.id === sessionId && !sess.endedAt
              ? { ...sess, endedAt: Date.now() }
              : sess,
          ),
          activeId: s.activeId === sessionId ? null : s.activeId,
        }));
      },

      retireToPorch: (beingId) => {
        const being = getBeing(beingId);
        if (!being) return;
        set((s) => ({
          porchIds: s.porchIds.includes(beingId)
            ? s.porchIds
            : [...s.porchIds, beingId],
        }));
      },

      restoreFromPorch: (beingId) => {
        set((s) => ({
          porchIds: s.porchIds.filter((id) => id !== beingId),
        }));
      },

      sessionsFor: (beingId) => get().sessions.filter((s) => s.beingId === beingId),
    }),
    { name: "athanor-fleet-yard-v1" },
  ),
);
