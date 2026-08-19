import { useEffect, useRef } from "react";
import { DESIGN_LOCK } from "@/lib/lab/design-lock";
import { PROBE } from "@/lib/lab/probe";
import { useProbe } from "@/lib/lab/probe-store";
import { digestOf, runProtocol } from "@/lib/lab/repeat";

/** Software digest only. Does not touch product scores. */
export function ProbeRunner() {
  const running = useProbe((s) => s.running);
  const record = useProbe((s) => s.record);
  const busy = useRef(false);

  useEffect(() => {
    if (!running) return;

    const tick = () => {
      if (busy.current) return;
      busy.current = true;
      try {
        const run = runProtocol(1);
        const digest = run.digest || digestOf(run);
        const prev = useProbe.getState().log[0];
        record({
          at: Date.now(),
          jobId: "cases",
          title: "Seven cases (software)",
          status: run.holds ? "conditional" : "fail",
          via: "deterministic",
          live: false,
          summary: digest,
          lockId: DESIGN_LOCK.id,
          lockMatch: true,
          sameVerdict: prev ? prev.summary === digest : null,
        });
      } finally {
        busy.current = false;
      }
    };

    tick();
    const id = window.setInterval(tick, PROBE.tickMs);
    return () => window.clearInterval(id);
  }, [running, record]);

  return null;
}
