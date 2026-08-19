import { useEffect, useRef, useState } from "react";
import { Loader2, Play } from "lucide-react";
import {
  digestOf,
  PROTOCOL_LAW,
  QEJC_PROTOCOL,
  runOne,
  type ProtocolRun,
  type TrialResult,
} from "@/lib/lab/repeat";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const KEY = "wr-qejc-protocol-v1";

const ENGLISH: Record<string, { ask: string; must: string }> = {
  nominal: {
    ask: "Everything is on. Sound, field, light, both seats.",
    must: "The joint must move. Both sides. That is a twitch.",
  },
  spare: {
    ask: "Field is dead. Light is still up.",
    must: "The joint must still move. Light is the spare 'I heard you.'",
  },
  dark: {
    ask: "Field and light are both dead.",
    must: "Nothing moves. HOLD. No ack, no twitch.",
  },
  silent: {
    ask: "Sound is dead. The will still arrives.",
    must: "Heard, but the valve stays shut. Muscle does not move.",
  },
  drop: {
    ask: "It started to move, then comms died.",
    must: "It stops and HOLDs. No drift. No limp.",
  },
  "split-left": {
    ask: "Left seat is dead. Right is live.",
    must: "HOLD both. One side only is a limp. A limp is not this product.",
  },
  "split-right": {
    ask: "Right seat is dead. Left is live.",
    must: "HOLD both. Same law. The pair does not limp.",
  },
};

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
        const next: ProtocolRun = {
          at: Date.now(),
          rounds,
          trials: [...trials],
          passed: trials.filter((x) => x.pass).length,
          total: trials.length,
          holds: trials.every((x) => x.pass),
          digest: digestOf({ trials }),
        };
        setRun(next);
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
  const englishLast = last ? ENGLISH[last.caseId] : null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="accent">QEJC-01</Badge>
            <Badge variant="warn">This is a sim · not a first article</Badge>
            {holds ? (
              <Badge variant="success">Law held</Badge>
            ) : run ? (
              <Badge variant="default">Running record</Badge>
            ) : null}
          </div>
          <p className="mt-2 font-display text-4xl font-semibold tracking-tight md:text-5xl">
            {score}
          </p>
          <p className="mt-1 max-w-xl text-sm text-fg-muted">
            {run
              ? holds
                ? "The rulebook agrees with itself. That is not K. That is not metal. It means the software did what we said the joint must do."
                : "One of the rules broke in the sim. The case in red is the hole."
              : "Seven situations. We ask: if this happens, does the joint do what we swore it would. Not a coupon. Not a number."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button className="min-h-11" disabled={live} onClick={() => void go(12)}>
            {live ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
            Run 12
          </Button>
          <Button variant="secondary" className="min-h-11" disabled={live} onClick={() => void go(48)}>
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

      {englishLast && last && (
        <div className="rounded-[var(--radius-md)] border border-accent/30 bg-accent-dim/20 px-4 py-3">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-accent">
            Last case · {last.name} · {last.pass ? "did the right thing" : "broke"}
          </p>
          <p className="mt-1 text-sm text-fg">{englishLast.ask}</p>
          <p className="mt-1 text-sm text-fg-muted">{englishLast.must}</p>
        </div>
      )}

      <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {QEJC_PROTOCOL.map((c) => {
          const mine = run?.trials.filter((t) => t.caseId === c.id) ?? [];
          const ok = mine.length > 0 && mine.every((t) => t.pass);
          const active = last?.caseId === c.id && live;
          const en = ENGLISH[c.id];
          return (
            <li
              key={c.id}
              className={cn(
                "rounded-[var(--radius-md)] border px-3 py-2.5",
                active && "border-accent/50 bg-accent-dim/40",
                !active && ok && "border-border bg-bg-elevated",
                !active && !ok && mine.length > 0 && "border-danger/40 bg-bg-elevated",
                !active && mine.length === 0 && "border-border bg-bg-elevated",
              )}
            >
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-fg-subtle">
                {mine.length ? `${mine.filter((t) => t.pass).length}/${mine.length} held` : "not run"}
              </p>
              <p className="mt-1 text-sm font-semibold">{c.name}</p>
              <p className="mt-1 text-xs leading-relaxed text-fg-muted">{en?.must ?? c.why}</p>
            </li>
          );
        })}
      </ol>

      <p className="text-xs text-fg-subtle">{PROTOCOL_LAW}</p>
    </div>
  );
}
