import { useEffect, useState } from "react";
import { useAutoCrew } from "@/lib/lab/use-auto-crew";
import { useCrewStatus } from "@/lib/lab/crew-status";

function deskLabel(desk: "central" | "without-regret") {
  return desk === "central" ? "Central Lab" : "Without Regret";
}

type WatchView = {
  holder: string;
  watch: string;
  step: string;
  stepName: string | null;
  rounds: { at: number; step: string; filed: string[]; held: { name: string }[]; dark: string[]; advanced: boolean }[];
  crew?: { rounds: { at: number; label: string; percent: number; filed: string[]; held: { name: string }[]; dark: string[] }[] };
};

function clock(at: number) {
  return new Date(at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

// The authority's line: who holds the floor, the step, and who worked last round.
function watchLine(w: WatchView): string {
  const head = `${w.holder} holds the floor · ${w.watch} keeps the watch · QEJC-01 step ${w.step}${w.stepName ? ` ${w.stepName}` : ""}`;
  const last = w.rounds.at(-1);
  if (!last) return `${head} · no round yet`;
  const parts = [`${last.filed.length} of 5 filed`];
  if (last.held.length) parts.push(`held: ${last.held.map((h) => h.name).join(", ")}`);
  if (last.dark.length) parts.push(`dark, not working: ${last.dark.join(", ")}`);
  const floor = `${head} · last round ${clock(last.at)} on ${last.step}: ${parts.join(" · ")}`;
  // Mara's eight, on the same server clock: which product, who filed an improvement.
  const c = w.crew?.rounds.at(-1);
  if (!c) return `${floor} · crew: no round yet`;
  const cp = [`filed: ${c.filed.join(", ") || "none"}`];
  if (c.held.length) cp.push(`held: ${c.held.map((h) => h.name).join(", ")}`);
  if (c.dark.length) cp.push(`dark: ${c.dark.join(", ")}`);
  return `${floor} · crew ${clock(c.at)} on ${c.label} (fit ${c.percent}%): ${cp.join(" · ")}`;
}

export function CrewDuty() {
  useAutoCrew();
  const last = useCrewStatus((s) => s.last);
  const error = useCrewStatus((s) => s.error);
  const [watch, setWatch] = useState<WatchView | null>(null);
  const [watchError, setWatchError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    const pull = () =>
      fetch("/api/watch")
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`watch ${r.status}`))))
        .then((w: WatchView) => {
          if (alive) {
            setWatch(w);
            setWatchError(null);
          }
        })
        .catch((e: unknown) => alive && setWatchError(e instanceof Error ? e.message : "watch unreachable"));
    void pull();
    const t = window.setInterval(pull, 60_000);
    return () => {
      alive = false;
      window.clearInterval(t);
    };
  }, []);

  return (
    <>
      <p
        className="border-b border-teal/25 bg-teal/10 px-4 py-2 text-xs leading-relaxed text-teal md:px-8"
        role="status"
      >
        {error ? (
          <span className="text-amber">Duty error · {error}</span>
        ) : last ? (
          <>
            On duty · {deskLabel(last.desk)} · {last.label} · {last.percent}%{" "}
            {last.underBar ? "· under 95" : "· at bar"} · {last.options} options
          </>
        ) : (
          "On duty · testers picking the next product"
        )}
      </p>
      <p
        className="border-b border-teal/25 px-4 py-2 text-xs leading-relaxed text-teal md:px-8"
        role="status"
      >
        {watchError ? (
          <span className="text-amber">Watch error · {watchError}</span>
        ) : watch ? (
          // The whole line opens Test results, where every result is in one place.
          <a href="/results" className="hover:underline">
            {watchLine(watch)} · open Test results
          </a>
        ) : (
          "Watch · reading the floor"
        )}
      </p>
    </>
  );
}
