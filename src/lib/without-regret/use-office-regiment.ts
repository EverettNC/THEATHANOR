/**
 * Without Regret duty display. The walk lives in useAutoCrew.
 * Do not put a five-way live LLM wave on a timer — that froze the tab.
 */

import { countUnderBar, type RegimentTick } from "./regiment";
import { useCrewStatus } from "@/lib/lab/crew-status";

export function useOfficeRegiment() {
  const lastTick = useCrewStatus((s) => s.lastOffice);
  const error = useCrewStatus((s) => s.error);
  const open = countUnderBar();

  const last: RegimentTick | null = lastTick
    ? {
        at: lastTick.at,
        productId: lastTick.jobId,
        sku: lastTick.label.split(" · ")[0] ?? lastTick.jobId,
        name: lastTick.label,
        fit: lastTick.percent,
        underBar: lastTick.underBar,
        options: lastTick.options,
        live: false,
        dark: false,
        liveCount: 0,
        names: "Vesper, Canon, Quill, Forge, Warden",
        note: `${lastTick.label} · ${lastTick.percent}% · ${lastTick.options} options`,
      }
    : null;

  return { last, error, open, onDuty: true as const };
}