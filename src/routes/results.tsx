import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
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
  improvementsApproved?: number;
  error?: string;
};
type Waiting = { id: string; title: string; body: string; at: number; product: string };
type Approval = { id: string; product: string; what: string; by: string; at: number; source: string; withdrawnAt?: number; kind?: string };
type Person = { desk: string; name: string; filed: number; held: number; dark: number; onNotice: boolean };
type Round = { at: number; filed: string[]; held: { name: string; numbers: string[] }[]; dark: string[] };
type Results = {
  bar: number;
  products: Product[];
  approvals: Approval[];
  people: Person[];
  floor: {
    step: string;
    spine: { id: string; name: string; done: number | null }[];
    rounds: (Round & { step: string; advanced: boolean })[];
  };
  crew: (Round & { label: string; percent: number })[];
  filings: { id: string; title: string; body: string; at: number; crew: boolean; approved: boolean }[];
  waiting: Waiting[];
};

const when = (at: number) =>
  new Date(at).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

// The lab's verdict words, in plain language.
const VERDICT: Record<string, string> = {
  "proceed-paper": "Cleared on paper",
  proceed: "Cleared",
  caution: "Caution",
  hold: "On hold",
};

// One page for every result, read straight from the server each minute.
// Everett's column is the only place an approval comes from: the lab clears on paper,
// the floor files work, and neither one is Everett's approval.
function ResultsPage() {
  const [r, setR] = useState<Results | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [find, setFind] = useState("");

  const load = useCallback(
    () =>
      fetch("/api/results")
        .then((x) => (x.ok ? x.json() : Promise.reject(new Error(`results ${x.status}`))))
        .then((j: Results) => {
          setR(j);
          setError(null);
        })
        .catch((e: unknown) => setError(e instanceof Error ? e.message : "results unreachable")),
    [],
  );

  useEffect(() => {
    void load();
    const id = window.setInterval(() => void load(), 60_000);
    return () => window.clearInterval(id);
  }, [load]);

  const post = async (body: object) => {
    const x = await fetch("/api/approvals", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!x.ok) {
      const j = (await x.json().catch(() => ({}))) as { error?: string };
      setError(j.error ?? `approval ${x.status}`);
      return;
    }
    await load();
  };

  const approveDesign = (p: Product) => {
    const what = window.prompt(`What are you approving on ${p.label}?`, "Design approved. Not validated.");
    if (what && what.trim()) void post({ product: p.id, what });
  };

  if (!r) {
    return (
      <AthanorShell>
        <p className={error ? "text-amber" : "text-fg-muted"}>{error ? `Results did not load: ${error}` : "Reading the lab."}</p>
      </AthanorShell>
    );
  }

  const live = r.approvals.filter((a) => !a.withdrawnAt);
  const approvalFor = (id: string) => live.filter((a) => a.product === id);
  const q = find.trim().toLowerCase();
  const shown = [...r.products]
    .filter((p) => !q || `${p.label} ${p.family} ${p.id}`.toLowerCase().includes(q))
    .sort((a, b) => (b.fit ?? -1) - (a.fit ?? -1));
  const scored = r.products.filter((p) => typeof p.fit === "number");
  const measured = scored.filter((p) => (p.empirical ?? 0) > 0).length;
  const atBar = scored.filter((p) => (p.fit ?? 0) >= r.bar).length;
  const notice = r.people.filter((p) => p.onNotice);

  return (
    <AthanorShell>
      <div className="space-y-10">
        <header className="space-y-3">
          <Badge variant="accent">Test results</Badge>
          <h1 className="font-display text-3xl font-bold text-fg md:text-4xl">What is being tested</h1>
          <p className="max-w-3xl text-lg text-fg">
            {scored.length} products on the bench · {live.length} approved by Everett · {atBar} at the {r.bar}% bar ·{" "}
            {measured} physically measured.
          </p>
          <p className="max-w-3xl text-sm text-fg-muted">
            Fit is the design scored against the spec. Measured is a part on the bench. Only Everett approves.
          </p>
          {error ? <p className="text-sm text-amber">{error}</p> : null}
          <input
            value={find}
            onChange={(e) => setFind(e.target.value)}
            placeholder="Find a product: sheath, glove, earpiece…"
            className="w-full max-w-xl rounded-lg border border-line bg-panel px-4 py-3 text-base text-fg placeholder:text-fg-3"
          />
        </header>

        <section className="rounded-xl border border-accent bg-panel px-5 py-4">
          <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-accent">Right now</p>
          <ul className="space-y-1 text-base text-fg">
            <li>
              QEJC-01 floor is on step {r.floor.step}
              {r.floor.spine.find((x) => x.id === r.floor.step)?.name ? ` (${r.floor.spine.find((x) => x.id === r.floor.step)?.name})` : ""}.{" "}
              {r.floor.rounds[0]
                ? `Last round ${when(r.floor.rounds[0].at)}: ${r.floor.rounds[0].filed.length} of 5 filed.`
                : "No round yet."}
            </li>
            <li>
              {r.crew[0]
                ? `Mara's eight are on ${r.crew[0].label} (${r.crew[0].percent}%). Last round ${when(r.crew[0].at)}: ${r.crew[0].filed.length} filed.`
                : "Mara's eight have not run a round yet."}
            </li>
            <li>
              {r.waiting.length
                ? `${r.waiting.length} improvements are waiting on you. Nothing moves a score until you approve it into the design.`
                : "No improvements waiting on you."}
            </li>
            <li>Nothing has been physically measured yet. Passing on paper needs the design record to close its gaps; passing for real needs a part on the bench.</li>
          </ul>
        </section>

        {notice.length ? (
          <section className="rounded-xl border border-amber px-4 py-3">
            <p className="font-semibold text-amber">On notice: three misses in a row</p>
            <p className="text-sm text-fg">{notice.map((p) => `${p.name} (${p.desk})`).join(" · ")}</p>
          </section>
        ) : null}

        <section className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-accent">Waiting on you · approve into the design</h2>
          <p className="text-sm text-fg-muted">
            Approving puts the improvement into that product&apos;s design record and the lab scores it again.
            Withdraw it from the product row any time.
          </p>
          {r.waiting.length === 0 ? <p className="text-fg-muted">Nothing waiting.</p> : null}
          {r.waiting.map((w) => (
            <details key={w.id} className="rounded-xl border border-line bg-panel px-4 py-3">
              <summary className="cursor-pointer text-sm text-fg">
                {when(w.at)} · {w.title}
              </summary>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-fg-muted">{w.body}</p>
              <button
                type="button"
                onClick={() => void post({ noteId: w.id })}
                className="mt-3 rounded-md border border-accent px-3 py-1 text-sm text-accent"
              >
                Approve into the design
              </button>
            </details>
          ))}
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-accent">Products, best fit first</h2>
          {q && shown.length === 0 ? (
            <p className="text-lg text-amber">Nothing on the bench matches “{find}”. Nobody is testing it.</p>
          ) : null}
          <div className="overflow-x-auto rounded-xl border border-line">
            <table className="w-full text-left text-sm">
              <thead className="bg-panel text-fg-3">
                <tr>
                  <th className="px-3 py-2">Product</th>
                  <th className="px-3 py-2 text-right">Fit</th>
                  <th className="px-3 py-2">Lab verdict</th>
                  <th className="px-3 py-2">Measured</th>
                  <th className="px-3 py-2">Everett</th>
                  <th className="px-3 py-2">Holding it back</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((p) => {
                  const mine = approvalFor(p.id);
                  return (
                    <tr key={p.id} className="border-t border-line align-top">
                      <td className="px-3 py-3">
                        <p className="font-medium text-fg">{p.label}</p>
                        <p className="text-xs text-fg-3">{p.family}</p>
                      </td>
                      {p.error ? (
                        <td colSpan={5} className="px-3 py-3 text-amber">Could not score: {p.error}</td>
                      ) : (
                        <>
                          <td className={`px-3 py-3 text-right text-base font-semibold ${(p.fit ?? 0) >= r.bar ? "text-accent" : "text-fg"}`}>
                            {p.fit}%
                            {p.improvementsApproved ? (
                              <span className="block text-xs font-normal text-fg-3">
                                {p.improvementsApproved} improvement{p.improvementsApproved > 1 ? "s" : ""} in
                              </span>
                            ) : null}
                          </td>
                          <td className="px-3 py-3 text-fg">{VERDICT[p.verdict ?? ""] ?? p.verdict}</td>
                          <td className="px-3 py-3 text-fg-muted">{p.empirical ? `${p.empirical}%` : "Not yet"}</td>
                          <td className="px-3 py-3">
                            {mine.length ? (
                              mine.map((a) => (
                                <div key={a.id} className="mb-2">
                                  <p className="font-semibold text-accent">
                                    {a.kind === "improvement" ? "Improvement approved" : "Approved"} by {a.by}
                                  </p>
                                  <p className="text-xs text-fg">{a.what}</p>
                                  <p className="text-xs text-fg-3">{when(a.at)}</p>
                                  <button
                                    type="button"
                                    onClick={() => void post({ withdraw: a.id })}
                                    className="mt-1 text-xs text-fg-3 underline"
                                  >
                                    Withdraw
                                  </button>
                                </div>
                              ))
                            ) : (
                              <button
                                type="button"
                                onClick={() => approveDesign(p)}
                                className="rounded-md border border-line px-2 py-1 text-xs text-fg hover:border-accent"
                              >
                                Not approved · Approve
                              </button>
                            )}
                          </td>
                          <td className="px-3 py-3 text-xs text-fg-muted">
                            {p.blockers?.length ? p.blockers.map((b) => <p key={b} className="mb-1">{b}</p>) : "Nothing on record"}
                          </td>
                        </>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-accent">Who worked · last 20 rounds</h2>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {r.people.map((p) => (
              <div key={`${p.desk}-${p.name}`} className={`rounded-lg border px-3 py-2 ${p.onNotice ? "border-amber" : "border-line"}`}>
                <p className="font-semibold text-fg">{p.name}</p>
                <p className="text-xs text-fg-3">{p.desk}</p>
                <p className="text-sm text-fg-muted">
                  filed {p.filed} · held {p.held} · dark {p.dark}
                  {p.onNotice ? <span className="text-amber"> · on notice</span> : null}
                </p>
              </div>
            ))}
          </div>
        </section>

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
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-accent">Latest filed work, in full</h2>
          {r.filings.map((f) => (
            <details key={f.id} className="rounded-xl border border-line bg-panel px-4 py-3">
              <summary className="cursor-pointer text-sm text-fg">
                {when(f.at)} · {f.crew ? "Mara's eight" : "Floor"} · {f.title}
              </summary>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-fg-muted">{f.body}</p>
            </details>
          ))}
        </section>
      </div>
    </AthanorShell>
  );
}
