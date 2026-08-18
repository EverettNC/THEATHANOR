/**
 * Consult lab gate — present, vote, let through or kill.
 * Not a chat. Not a compressed thumbnail lane.
 */

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { ArtifactKind } from "./consult-vault";
import { EXPERTS, type ExpertId } from "./experts";

export type GateVote = "through" | "kill" | "hold";
export type GateVerdict = "open" | "through" | "killed";

export type ConsultArtifact = {
  id: string;
  kind: ArtifactKind;
  name: string;
  mime: string;
  bytes: number;
  width?: number;
  height?: number;
};

export type ConsultVote = {
  who: "everett" | ExpertId;
  vote: GateVote;
  note: string;
  at: number;
};

export type FloorReply = {
  id: string;
  expertId: ExpertId;
  who: "everett" | ExpertId;
  content: string;
  at: number;
};

export type FloorCritique = {
  expertId: ExpertId;
  role: string;
  content: string;
  vote: GateVote;
  status?: "pending" | "done" | "failed";
  replies?: FloorReply[];
};

export type ConsultPresentation = {
  id: string;
  title: string;
  notes: string;
  chamber: string;
  ambient: string;
  /** Sponsored startup id, or "house" */
  startupId: string;
  startupName: string;
  createdAt: number;
  artifacts: ConsultArtifact[];
  votes: ConsultVote[];
  critiques: FloorCritique[];
  labStatus: "idle" | "running" | "done" | "failed";
  labNote: string;
  verdict: GateVerdict;
};

function uid() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

interface GateState {
  presentations: ConsultPresentation[];
  activeId: string | null;
  present: (
    p: Omit<
      ConsultPresentation,
      "id" | "createdAt" | "votes" | "verdict" | "critiques" | "labStatus" | "labNote"
    >,
  ) => string;
  setActive: (id: string | null) => void;
  setLabStatus: (id: string, labStatus: ConsultPresentation["labStatus"], labNote?: string) => void;
  applyLab: (id: string, critiques: FloorCritique[], labNote: string) => void;
  applyOne: (id: string, critique: FloorCritique, labNote?: string) => void;
  replyOnDesk: (id: string, expertId: ExpertId, reply: FloorReply) => void;
  seedDesks: (id: string) => void;
  castVote: (id: string, vote: ConsultVote) => void;
  decide: (id: string, verdict: "through" | "killed") => void;
  remove: (id: string) => void;
}

export const useConsultGate = create<GateState>()(
  persist(
    (set) => ({
      presentations: [],
      activeId: null,

      present: (p) => {
        const id = uid();
        const row: ConsultPresentation = {
          ...p,
          id,
          createdAt: Date.now(),
          votes: [],
          critiques: [],
          labStatus: "running",
          labNote: "",
          verdict: "open",
        };
        set((s) => ({
          presentations: [row, ...s.presentations].slice(0, 80),
          activeId: id,
        }));
        return id;
      },

      setActive: (id) => set({ activeId: id }),

      setLabStatus: (id, labStatus, labNote) => {
        set((s) => ({
          presentations: s.presentations.map((row) =>
            row.id === id
              ? { ...row, labStatus, labNote: labNote ?? row.labNote }
              : row,
          ),
        }));
      },

      applyLab: (id, critiques, labNote) => {
        const now = Date.now();
        set((s) => ({
          presentations: s.presentations.map((row) => {
            if (row.id !== id) return row;
            const prev = new Map((row.critiques ?? []).map((c) => [c.expertId, c]));
            const merged = critiques.map((c) => ({
              ...c,
              status: c.status ?? "done",
              replies: c.replies ?? prev.get(c.expertId)?.replies ?? [],
            }));
            const labVotes = merged.map((c) => ({
              who: c.expertId,
              vote: c.vote,
              note: c.content.slice(0, 280),
              at: now,
            }));
            const everett = row.votes.filter((v) => v.who === "everett");
            return {
              ...row,
              critiques: merged,
              labStatus: "done" as const,
              labNote,
              votes: [...everett, ...labVotes],
            };
          }),
        }));
      },

      seedDesks: (id) => {
        set((s) => ({
          presentations: s.presentations.map((row) => {
            if (row.id !== id) return row;
            const prev = new Map((row.critiques ?? []).map((c) => [c.expertId, c]));
            return {
              ...row,
              labStatus: "running" as const,
              critiques: EXPERTS.map((e) => ({
                expertId: e.id,
                role: e.shortTitle,
                content: prev.get(e.id)?.content ?? "",
                vote: prev.get(e.id)?.vote ?? ("hold" as const),
                status: "pending" as const,
                replies: prev.get(e.id)?.replies ?? [],
              })),
            };
          }),
        }));
      },

      applyOne: (id, critique, labNote) => {
        const now = Date.now();
        set((s) => ({
          presentations: s.presentations.map((row) => {
            if (row.id !== id) return row;
            const others = (row.critiques ?? []).filter((c) => c.expertId !== critique.expertId);
            const prev = (row.critiques ?? []).find((c) => c.expertId === critique.expertId);
            const next: FloorCritique = {
              ...critique,
              status: critique.status ?? "done",
              replies: critique.replies ?? prev?.replies ?? [],
            };
            const critiques = [...others, next];
            const done = critiques.filter((c) => c.status === "done" || c.status === "failed").length;
            const labVotes = critiques
              .filter((c) => c.status === "done")
              .map((c) => ({
                who: c.expertId,
                vote: c.vote,
                note: c.content.slice(0, 280),
                at: now,
              }));
            const everett = row.votes.filter((v) => v.who === "everett");
            return {
              ...row,
              critiques,
              labStatus: done >= 8 ? ("done" as const) : ("running" as const),
              labNote: labNote ?? row.labNote,
              votes: [...everett, ...labVotes],
            };
          }),
        }));
      },

      replyOnDesk: (id, expertId, reply) => {
        set((s) => ({
          presentations: s.presentations.map((row) => {
            if (row.id !== id) return row;
            return {
              ...row,
              critiques: (row.critiques ?? []).map((c) =>
                c.expertId === expertId
                  ? { ...c, replies: [...(c.replies ?? []), reply] }
                  : c,
              ),
            };
          }),
        }));
      },

      castVote: (id, vote) => {
        set((s) => ({
          presentations: s.presentations.map((row) => {
            if (row.id !== id || row.verdict !== "open") return row;
            const votes = [
              ...row.votes.filter((v) => v.who !== vote.who),
              vote,
            ];
            return { ...row, votes };
          }),
        }));
      },

      decide: (id, verdict) => {
        set((s) => ({
          presentations: s.presentations.map((row) =>
            row.id === id ? { ...row, verdict } : row,
          ),
        }));
      },

      remove: (id) =>
        set((s) => ({
          presentations: s.presentations.filter((p) => p.id !== id),
          activeId: s.activeId === id ? null : s.activeId,
        })),
    }),
    { name: "athanor-consult-gate-v1" },
  ),
);
