import type { ExpertId } from "@/lib/research/experts";
import type { OfficeVault } from "./types";

export const TWO_HOURS = 2 * 60 * 60 * 1000;
export const ONE_DAY = 24 * 60 * 60 * 1000;

export type ClockState = "on-clock" | "idle-today" | "not-working";

export function clockState(lastFiled: number, now = Date.now()): ClockState {
  if (!lastFiled) return "not-working";
  if (now - lastFiled <= TWO_HOURS) return "on-clock";
  if (now - lastFiled <= ONE_DAY) return "idle-today";
  return "not-working";
}

export function lastFiledForOfficeMember(vault: OfficeVault, memberId: string): number {
  const notes = vault.notebook
    .filter((n) => n.expertId === memberId || n.tags.includes(memberId))
    .map((n) => n.updatedAt);
  return notes.length ? Math.max(...notes) : 0;
}

export function lastFiledForExpert(vault: OfficeVault, expertId: ExpertId | string): number {
  const notes = vault.notebook
    .filter((n) => n.expertId === expertId)
    .map((n) => n.updatedAt);
  const tests = vault.tests
    .filter((t) => t.leadExpertId === expertId)
    .map((t) => t.createdAt);
  const briefs = vault.sessions.flatMap((s) =>
    s.messages.flatMap((m) => {
      const hits = (m.result?.sections ?? []).some((sec) => sec.expertId === expertId);
      return hits ? [m.createdAt] : [];
    }),
  );
  const all = [...notes, ...tests, ...briefs];
  return all.length ? Math.max(...all) : 0;
}

export function lastDeskWrite(vault: OfficeVault): number {
  const times = [
    vault.updatedAt,
    ...vault.products.map((p) => p.updatedAt),
    ...vault.tests.map((t) => t.createdAt),
    ...vault.sessions.map((s) => s.updatedAt),
    ...vault.notebook.map((n) => n.updatedAt),
  ].filter(Boolean);
  return times.length ? Math.max(...times) : 0;
}

export function formatWhen(ts: number, now = Date.now()): string {
  if (!ts) return "never";
  const d = now - ts;
  if (d < 60_000) return "just now";
  if (d < 3_600_000) return `${Math.floor(d / 60_000)}m ago`;
  if (d < ONE_DAY) return `${Math.floor(d / 3_600_000)}h ago`;
  const days = Math.floor(d / ONE_DAY);
  if (days === 1) return "yesterday";
  if (days < 14) return `${days}d ago`;
  return new Date(ts).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
