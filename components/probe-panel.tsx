import { PROBE } from "@/lib/lab/probe";
import { useProbe } from "@/lib/lab/probe-store";
import { DESIGN_LOCK } from "@/lib/lab/design-lock";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function ProbePanel() {
  const running = useProbe((s) => s.running);
  const lastAt = useProbe((s) => s.lastAt);
  const ticks = useProbe((s) => s.ticks);
  const log = useProbe((s) => s.log);
  const start = useProbe((s) => s.start);
  const stop = useProbe((s) => s.stop);

  const last = log[0];
  const prior = log[1];
  const identical = last && prior ? last.summary === prior.summary && last.lockId === prior.lockId : null;
  const ago = lastAt ? Math.max(0, Math.round((Date.now() - lastAt) / 1000)) : null;

  return (
    <section className="rounded-[var(--radius-lg)] border border-accent/30 bg-accent-dim/15 p-5 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={running ? "success" : "default"}>{running ? "ON THE BENCH" : "SITTING"}</Badge>
            <Badge variant="accent">Probe</Badge>
            <Badge variant="warn">SOFTWARE ONLY</Badge>
            {identical === true && <Badge variant="success">RETEST IDENTICAL</Badge>}
            {identical === false && <Badge variant="warn">DIGEST MOVED</Badge>}
          </div>
          <h2 className="mt-2 font-display text-xl font-semibold tracking-tight">{PROBE.name}</h2>
          <p className="mt-1 max-w-xl text-sm text-fg-muted">
            Same seven inputs. Same function. No model. No new math. This does not
            prove metal. K stays empty.
          </p>
          <p className="mt-2 font-mono text-xs text-fg-subtle">
            {DESIGN_LOCK.sku} · {DESIGN_LOCK.id}
          </p>
          <p className="mt-2 text-sm text-fg">
            {running
              ? last
                ? `${ticks} ticks · last ${ago}s ago · ${identical === true ? "same digest as last tick" : identical === false ? "digest changed — code moved" : "first tick"}`
                : "First tick starting."
              : "Off."}
          </p>
        </div>
        {running ? (
          <Button type="button" variant="outline" className="min-h-11" onClick={stop}>
            Stop Probe
          </Button>
        ) : (
          <Button type="button" className="min-h-11" onClick={start}>
            Start Probe
          </Button>
        )}
      </div>

      {last && (
        <p className="mt-4 break-all font-mono text-[11px] text-fg-subtle">
          digest · {last.summary}
        </p>
      )}

      {log.length > 0 && (
        <ul className="mt-4 divide-y divide-border rounded-[var(--radius-md)] border border-border bg-bg">
          {log.slice(0, 8).map((row, i) => {
            const same = log[i + 1] ? row.summary === log[i + 1]!.summary : null;
            return (
              <li key={row.at} className="flex flex-wrap items-baseline justify-between gap-2 px-4 py-2.5">
                <p className="text-xs text-fg-muted">
                  {new Date(row.at).toLocaleTimeString()} · {row.via}
                </p>
                <span
                  className={cn(
                    "text-xs font-semibold uppercase tracking-[0.12em]",
                    same === true ? "text-accent" : same === false ? "text-danger" : "text-fg-subtle",
                  )}
                >
                  {same === true ? "identical" : same === false ? "changed" : row.status}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
