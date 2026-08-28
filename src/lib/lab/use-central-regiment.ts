/**
 * Central Lab duty display. The actual walk lives in useAutoCrew
 * (any Athanor room). This hook only reads the last stamp.
 */

import { countOpenJobs, type CrewTick } from "./auto-crew";
import { useCrewStatus } from "./crew-status";
import { useProductLabStore } from "./store";

export function useCentralRegiment(_enabled: boolean): {
  last: CrewTick | null;
  error: string | null;
  onDuty: true;
  open: number;
} {
  const last = useCrewStatus((s) => s.lastCentral);
  const error = useCrewStatus((s) => s.error);
  const history = useProductLabStore((s) => s.history);
  const open = countOpenJobs(history).open;
  return { last, error, onDuty: true, open };
}