import { useEffect, useRef, useState } from "react";
import { Loader2, Play } from "lucide-react";
import {
  PROTOCOL_LAW,
  QEJC_PROTOCOL,
  runOne,
  type ProtocolRun,
  type TrialResult,
} from "@/lib/without-regret/repeat";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const KEY = "wr-qejc-protocol-v1";

function loadRun(): ProtocolRun | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    return JSON.parse(raw) as ProtocolRun;
  } catch {
    return null;
  }
}

function saveRun(run: ProtocolRun) {
  try {
    localStorage.setItem(KEY, JSON.stringify(run));
  } catch {
    /* ignore */
  }
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

export function QejcBench() {
  const [run, setRun] = useState<ProtocolRun | null>(null);
  const [live, setLive] = useState(false);
  const [last, setLast] = useState<TrialResult | null>(null);
  const stop = useRef(false);

  useEffect(() => {
    setRun(loadRun());
  }, []);

  async function go(rounds: number) {
    if (live) return;
    stop.current = false;
    setLive(true);
    const trials: TrialResult[] = [];
    for (let r = 1; r <= rounds; r += 1) {
      for (const c of QEJC_PROTOCOL) {
        if (stop.current) break;
        const t = runOne(c, r);
        trials.push(t);
        setLast(t);
        setRun({
          at: Date.now(),
          rounds,
          trials: [...trials],
          passed: trials.filter((x) => x.pass).length,
          total: trials.length,
          holds: trials.every((x) => x.pass),
        });
        await sleep(55);
      }
      if (stop.current) break;
    }
    setLive(false);
    setRun((cur) => {
      if (cur) saveRun(cur);
      return cur;
    });
  }

  const holds = run?.holds && run.total > 0;
  const score = run ? `${run.passed} / ${run.total}` : "— / —";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="accent">QEJC-01</Badge>
            <Badge variant="warn">Sim law · not metal</Badge>
            {holds ? (
              <Badge variant="success">Holds</Badge>
            ) : run ? (
              <Badge variant="default">Running record</Badge>
            ) : null}
          </div>
          <p className="mt-2 font-display text-4xl font-semibold tracking-tight md:text-5xl">
            {score}
          </p>
          <p className="mt-1 max-w-xl text-sm text-fg-muted">{PROTOCOL_LAW}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button className="min-h-11" disabled={live} onClick={() => void go(12)}>
            {live ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
            Run 12
          </Button>
          <Button
            variant="secondary"
            className="min-h-11"
            disabled={live}
            onClick={() => void go(48)}
          >
            Run 48
          </Button>
          {live && (
            <Button
              variant="outline"
              className="min-h-11"
              onClick={() => {
                stop.current = true;
              }}
            >
              Stop
            </Button>
          )}
        </div>
      </div>

      <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
        {QEJC_PROTOCOL.map((c) => {
          const mine = run?.trials.filter((t) => t.caseId === c.id) ?? [];
          const ok = mine.length > 0 && mine.every((t) => t.pass);
          const active = last?.caseId === c.id && live;
          return (
            <li
              key={c.id}
              className={cn(
                "rounded-lg border px-3 py-2.5",
                active && "border-accent/50 bg-accent-dim/40",
                !active && ok && "border-line bg-panel",
                !active && !ok && mine.length > 0 && "border-danger/40 bg-panel",
                !active && mine.length === 0 && "border-line bg-panel",
              )}
            >
              <p className="text-xs font-semibold uppercase tracking-wider text-fg-subtle">
                expect {c.expect}
                {mine.length ? ` · ${mine.filter((t) => t.pass).length}/${mine.length}` : ""}
              </p>
              <p className="mt-1 text-sm font-semibold text-fg">{c.name}</p>
              <p className="mt-1 text-xs leading-relaxed text-fg-muted">{c.why}</p>
            </li>
          );
        })}
      </ol>

      {run && run.trials.length > 0 && (
        <ol className="max-h-56 space-y-1 overflow-auto rounded-lg border border-line bg-night px-3 py-2 font-mono text-xs leading-relaxed text-fg-subtle">
          {run.trials.slice(-40).map((t, i) => (
            <li
              key={`${t.round}-${t.caseId}-${i}`}
              className={t.pass ? "text-fg-muted" : "text-danger"}
            >
              r{t.round} · {t.name} · got {t.got}
              {t.got === "twitch" ? ` · pair ${t.pair}` : ""} · {t.pass ? "PASS" : "FAIL"}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
