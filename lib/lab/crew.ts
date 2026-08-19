import { EXPERTS, type Expert, type ExpertId } from "@/lib/research/experts";
import type { NotebookEntry, ResearchSession } from "@/lib/research/store";
import type { TestResult } from "./products";

export type DutyStatus = "working" | "idle" | "silent";

export interface CrewDuty {
  expert: Expert;
  status: DutyStatus;
  lastAt: number | null;
  lastKind: "test" | "brief" | "note" | null;
  lastTitle: string | null;
  testsLed: number;
  briefs: number;
  notes: number;
}

const TWO_HOURS = 2 * 60 * 60 * 1000;
const DAY = 24 * 60 * 60 * 1000;

export function crewDuty(
  sessions: ResearchSession[],
  tests: TestResult[],
  notes: NotebookEntry[],
  now = Date.now(),
): CrewDuty[] {
  return EXPERTS.map((expert) => scoreExpert(expert, sessions, tests, notes, now));
}

function scoreExpert(
  expert: Expert,
  sessions: ResearchSession[],
  tests: TestResult[],
  notes: NotebookEntry[],
  now: number,
): CrewDuty {
  const ledTests = tests.filter((t) => t.leadExpertId === expert.id);
  const ownSessions = sessions.filter(
    (s) =>
      s.expertId === expert.id ||
      s.messages.some((m) => mentionsExpert(m.content, expert.id, expert.name)),
  );
  const ownNotes = notes.filter((n) => n.expertId === expert.id);

  let lastAt: number | null = null;
  let lastKind: CrewDuty["lastKind"] = null;
  let lastTitle: string | null = null;

  for (const t of ledTests) {
    if (lastAt === null || t.createdAt > lastAt) {
      lastAt = t.createdAt;
      lastKind = "test";
      lastTitle = t.title;
    }
  }
  for (const s of ownSessions) {
    if (lastAt === null || s.updatedAt > lastAt) {
      lastAt = s.updatedAt;
      lastKind = "brief";
      lastTitle = s.title;
    }
  }
  for (const n of ownNotes) {
    if (lastAt === null || n.updatedAt > lastAt) {
      lastAt = n.updatedAt;
      lastKind = "note";
      lastTitle = n.title || "Untitled note";
    }
  }

  let status: DutyStatus = "silent";
  if (lastAt !== null) {
    const age = now - lastAt;
    if (age <= TWO_HOURS) status = "working";
    else if (age <= DAY) status = "idle";
    else status = "silent";
  }

  return {
    expert,
    status,
    lastAt,
    lastKind,
    lastTitle,
    testsLed: ledTests.length,
    briefs: ownSessions.length,
    notes: ownNotes.length,
  };
}

function mentionsExpert(text: string, id: ExpertId, name: string) {
  const lower = text.toLowerCase();
  return lower.includes(id) || lower.includes(name.toLowerCase());
}

export function dutyLabel(status: DutyStatus) {
  if (status === "working") return "On the clock";
  if (status === "idle") return "Idle today";
  return "Not working";
}

export function formatAge(at: number | null, now = Date.now()) {
  if (!at) return "Never";
  const sec = Math.max(0, Math.floor((now - at) / 1000));
  if (sec < 60) return "Just now";
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 48) return `${hr}h ago`;
  const days = Math.floor(hr / 24);
  return `${days}d ago`;
}
