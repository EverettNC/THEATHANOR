import { useEffect, useState } from "react";
import { countOpenJobs, runCrewTick, type CrewTick } from "./auto-crew";
import { useProductLabStore } from "./store";

const TICK_MS = 4500;

/**
 * Starts the moment any Athanor room mounts.
 * Alternates Central Lab and Without Regret so one evaluate does not freeze the tab.
 */
export function useAutoCrew() {
  const [last, setLast] = useState<CrewTick | null>(null);
  const [error, setError] = useState<string | null>(null);
  const history = useProductLabStore((s) => s.history);
  const open = countOpenJobs(history);

  useEffect(() => {
    if (typeof window === "undefined") return;
    let cancelled = false;
    let busy = false;
    let n = 0;

    const tick = async () => {
      if (busy || cancelled) return;
      busy = true;
      n += 1;
      try {
        if (n % 2 === 1) {
          const central = runCrewTick();
          if (central && !cancelled) {
            setLast(central);
            setError(null);
          }
        } else {
          const { runOfficeCrewTick } = await import("@/lib/without-regret/auto-office");
          const office = runOfficeCrewTick();
          if (office && !cancelled) {
            setLast(office);
            setError(null);
          }
        }
      } catch (e) {
        if (!cancelled) {
          const msg = e instanceof Error ? `${e.message}` : "Crew tick failed";
          setError(msg);
          console.error("[auto-crew]", e);
        }
      } finally {
        busy = false;
      }
    };

    void tick();
    const id = window.setInterval(() => {
      void tick();
    }, TICK_MS);

    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, []);

  return { last, error, open };
}
