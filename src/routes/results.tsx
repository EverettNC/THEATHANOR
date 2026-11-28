import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { pageHead } from "@/lib/athanor/page-title";
import { AthanorShell } from "@/components/athanor/shell";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/results")({
  ...pageHead("Test results"),
  component: ResultsPage,
});

type Product = {
  id: string;
  label: string;
  family: string;
  fit?: number;
  empirical?: number;
  verdict?: string;
  blockers?: string[];
  error?: string;
};
type Results = {
  bar: number;
  products: Product[];
  floor: {
    step: string;
    spine: { id: string; name: string; done: number | null }[];
    rounds: { at: number; step: string; filed: string[]; held: { name: string; numbers: string[] }[]; dark: string[]; advanced: boolean }[];
  };
  crew: { at: number; label: string; percent: number; filed: string[]; held: { name: string; numbers: string[] }[]; dark: string[] }[];
  filings: { id: string; title: string; body: string; at: number; crew: boolean }[];
};

const when = (at: number) =>
  new Date(at).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

// One page for every result. Read straight from the server each minute, so it never
// shows a browser's stale copy. What is measured and what is not are said in words.
function ResultsPage() {
  const [r, setR] = useState<Results | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    const load = () =>
      fetch("/api/results")
        .then((x) => (x.ok ? x.json() : Promise.reject(new Error(`results ${x.status}`))))
        .then((j: Results) => alive && (setR(j), setError(null)))
        .catch((e: unknown) => alive && setError(e instanceof Error ? e.message : "results unreachable"));
    void load();
    const id = window.setInterval(load, 60_000);
    return () => {
      alive = false;
      window.clearInterval(id);
    };
  }, []);

  if (error) return <AthanorShell><p className="text-amber">Results did not load: {error}</p></AthanorShell>;
  if (!r) return <AthanorShell><p className="text-fg-muted">Reading the lab.</p></AthanorShell>;

  const scored = r.products.filter((p) => typeof p.fit === "number");
  const atBar = scored.filter((p) => (p.fit ?? 0) >= r.bar).length;
  const measured = scored.filter((p) => (p.empirical ?? 0) > 0).length;
  const sorted = [...r.products].sort((a, b) => (b.fit ?? -1) - (a.fit ?? -1));

  return (
    <AthanorShell>
      <div className="space-y-10">
        <header className="space-y-3">
          <Badge variant="accent">Test results</Badge>
          <h1 className="font-display text-3xl font-bold text-fg md:text-4xl">Every result in the lab</h1>
          <p className="max-w-3xl text-lg text-fg">
            {scored.length} products scored · {atBar} at the {r.bar}% bar · {measured} physically measured.
          </p>
          <p className="max-w-3xl text-sm text-fg-muted">
            Fit is the design scored against the spec. Measured is a part on the bench. Nothing is
            called validated until it is measured.
          </p>
        </header>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-accent">QEJC-01 floor · step {r.floor.step}</h2>
          <ol className="flex flex-wrap gap-2">
            {r.floor.spine.map((s) => (
              <li
                key={s.id}
                className={`rounded-lg border px-3 py-2 text-sm ${s.done ? "border-accent text-fg" : s.id === r.floor.step ? "border-amber text-amber" : "border-line text-fg-3"}`}
              >
                <span className="font-bold">{s.id}</span> {s.name}
                {s.done ? <span className="block text-xs text-fg-muted">on file {when(s.done)}</span> : null}
              </li>
            ))}
          </ol>
          <ul className="space-y-1 text-sm">
            {r.floor.rounds.map((x) => (
              <li key={x.at} className="text-fg-muted">
                <span className="text-fg">{when(x.at)} · step {x.step}</span> · filed {x.filed.join(", ") || "none"}
                {x.held.length ? ` · held ${x.held.map((h) => `${h.name} (${h.numbers.join(", ")})`).join("; ")}` : ""}
                {x.dark.length ? ` · dark ${x.dark.join(", ")}` : ""}
                {x.advanced ? " · step advanced" : ""}
              </li>
            ))}
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-accent">Products, best fit first</h2>
          <div className="overflow-x-auto rounded-xl border border-line">
            <table className="w-full text-left text-sm">
              <thead className="bg-panel text-fg-3">
                <tr>
                  <th className="px-3 py-2">Product</th>
                  <th className="px-3 py-2">Family</th>
                  <th className="px-3 py-2 text-right">Fit</th>
                  <th className="px-3 py-2">Verdict</th>
                  <th className="px-3 py-2 text-right">Measured</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((p) => (
                  <tr key={p.id} className="border-t border-line">
                    <td className="px-3 py-2 text-fg">{p.label}</td>
                    <td className="px-3 py-2 text-fg-muted">{p.family}</td>
                    {p.error ? (
                      <td colSpan={3} className="px-3 py-2 text-amber">Could not score: {p.error}</td>
                    ) : (
                      <>
                        <td className={`px-3 py-2 text-right font-semibold ${(p.fit ?? 0) >= r.bar ? "text-accent" : "text-fg"}`}>{p.fit}%</td>
                        <td className="px-3 py-2 text-fg-muted">{p.verdict}</td>
                        <td className="px-3 py-2 text-right text-fg-muted">{p.empirical ? `${p.empirical}%` : "not yet"}</td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-accent">Mara's eight · last rounds</h2>
          <ul className="space-y-1 text-sm">
            {r.crew.length === 0 ? <li className="text-fg-muted">No crew round yet.</li> : null}
            {r.crew.map((x) => (
              <li key={x.at} className="text-fg-muted">
                <span className="text-fg">{when(x.at)} · {x.label} ({x.percent}%)</span> · filed {x.filed.join(", ") || "none"}
                {x.held.length ? ` · held ${x.held.map((h) => `${h.name} (${h.numbers.join(", ")})`).join("; ")}` : ""}
                {x.dark.length ? ` · dark ${x.dark.join(", ")}` : ""}
              </li>
            ))}
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-accent">Latest filed work, in full</h2>
          {r.filings.map((f) => (
            <details key={f.id} className="rounded-xl border border-line bg-panel px-4 py-3">
              <summary className="cursor-pointer text-sm text-fg">
                {when(f.at)} · {f.crew ? "Crew" : "Floor"} · {f.title}
              </summary>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-fg-muted">{f.body}</p>
            </details>
          ))}
        </section>
      </div>
    </AthanorShell>
  );
}
