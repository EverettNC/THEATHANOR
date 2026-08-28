import { useEffect } from "react";
import { countOpenJobs, runCrewTick } from "./auto-crew";
import { useCrewStatus } from "./crew-status";
import { useProductLabStore } from "./store";
import { useOfficeVault } from "@/lib/without-regret/vault";

const TICK_MS = 12_000;

function storesReady() {
  const lab = useProductLabStore.persist?.hasHydrated?.() ?? true;
  const office = useOfficeVault.persist?.hasHydrated?.() ?? true;
  return lab && office;
}

/**
 * Starts the moment any Athanor room mounts.
 * Alternates Central Lab and Without Regret. Local evaluate only —
 * no five-way live wave (that froze the tab).
 */
export function useAutoCrew() {
  const history = useProductLabStore((s) => s.history);
  const open = countOpenJobs(history);

  useEffect(() => {
    if (typeof window === "undefined") return;
    let cancelled = false;
    let busy = false;
    let n = 0;
    let interval: number | undefined;
    const failed = new Set<string>();
    const unsubs: Array<() => void> = [];

    const tick = async () => {
      if (busy || cancelled) return;
      busy = true;
      n += 1;
      try {
        const preferCentral = n % 2 === 1;
        if (preferCentral) {
          const central = runCrewTick(failed);
          if (central && !cancelled) {
            useCrewStatus.getState().setTick(central);
          } else {
            const { runOfficeCrewTick } = await import("@/lib/without-regret/auto-office");
            const office = runOfficeCrewTick();
            if (office && !cancelled) useCrewStatus.getState().setTick(office);
          }
        } else {
          const { runOfficeCrewTick } = await import("@/lib/without-regret/auto-office");
          const office = runOfficeCrewTick();
          if (office && !cancelled) {
            useCrewStatus.getState().setTick(office);
          } else {
            const central = runCrewTick(failed);
            if (central && !cancelled) useCrewStatus.getState().setTick(central);
          }
        }
      } catch (e) {
        if (!cancelled) {
          const msg = e instanceof Error ? e.message : "Crew tick failed";
          useCrewStatus.getState().setError(msg);
          console.error("[auto-crew]", e);
        }
      } finally {
        busy = false;
      }
    };

    const start = () => {
      if (cancelled || interval !== undefined) return;
      if (!storesReady()) return;
      void tick();
      interval = window.setInterval(() => {
        void tick();
      }, TICK_MS);
    };

    if (storesReady()) {
      start();
    } else {
      unsubs.push(useProductLabStore.persist.onFinishHydration(start));
      unsubs.push(useOfficeVault.persist.onFinishHydration(start));
    }

    return () => {
      cancelled = true;
      if (interval !== undefined) window.clearInterval(interval);
      for (const u of unsubs) u();
    };
  }, []);

  return { open };
}