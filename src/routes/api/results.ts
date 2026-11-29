import { createFileRoute } from "@tanstack/react-router";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { PRODUCT_CATALOG, FAMILY_LABEL } from "@/lib/lab/product-catalog";
import { VERDICT_THRESHOLDS } from "@/lib/lab/types";
import { readWatch, SPINE } from "@/lib/without-regret/watch.server";
import { readCrewWatch } from "@/lib/lab/crew-watch.server";
import type { OfficeVault } from "@/lib/without-regret/types";
import { readApprovals } from "@/lib/lab/approvals.server";
import { approvedImprovements, scoreWithApproved } from "@/lib/lab/accepted.server";

type Seen = { filed: string[]; held: { name: string }[]; dark: string[] };

// Who worked, from Warden's record and the crew's: every appearance in the last 20 rounds,
// oldest first. Three misses in a row (held or dark) puts a member on notice.
function roster(desk: string, rounds: Seen[]) {
  const m = new Map<string, { desk: string; name: string; filed: number; held: number; dark: number; trail: string[] }>();
  for (const r of rounds) {
    const mark = (name: string, kind: "filed" | "held" | "dark") => {
      const e = m.get(name) ?? { desk, name, filed: 0, held: 0, dark: 0, trail: [] };
      e[kind] += 1;
      e.trail.push(kind);
      m.set(name, e);
    };
    r.filed.forEach((n) => mark(n, "filed"));
    r.held.forEach((h) => mark(h.name, "held"));
    r.dark.forEach((n) => mark(n, "dark"));
  }
  return [...m.values()].map(({ trail, ...e }) => {
    const last3 = trail.slice(-3);
    return { ...e, onNotice: last3.length === 3 && last3.every((k) => k !== "filed") };
  });
}

// Every result in the lab on one read: each product scored now by the lab's own evaluator,
// where Vesper's floor stands, what Mara's eight did, and the latest filed work in full.
// A product the evaluator cannot score is reported with its error, never dropped.
export const Route = createFileRoute("/api/results")({
  server: {
    handlers: {
      GET: async () => {
        const approvals = await readApprovals();
        const products = PRODUCT_CATALOG.map((e) => {
          try {
            // Scored with any improvements Everett approved into the design.
            const ev = scoreWithApproved(e, approvals);
            return {
              id: e.id,
              label: e.label,
              family: FAMILY_LABEL[e.family] ?? e.family,
              fit: ev.overallPercent,
              empirical: ev.empiricalPercent,
              verdict: ev.verdict,
              blockers: ev.blockers.slice(0, 3),
              improvementsApproved: approvedImprovements(e.id, approvals).length,
            };
          } catch (err) {
            return { id: e.id, label: e.label, family: e.family, error: err instanceof Error ? err.message : String(err) };
          }
        });
        const floor = await readWatch();
        const crew = await readCrewWatch();
        const vault = JSON.parse(
          await readFile(join(process.cwd(), "docs/without-regret/lab-vault.json"), "utf8"),
        ) as OfficeVault;
        const filings = vault.notebook
          .filter((n) => n.tags.includes("watch"))
          .slice(0, 20)
          .map((n) => ({
            id: n.id,
            title: n.title,
            body: n.body,
            at: n.createdAt,
            crew: n.tags.includes("crew"),
            approved: approvals.some((a) => a.noteId === n.id && !a.withdrawnAt),
          }));
        const people = [
          ...roster("Without Regret floor", floor.rounds.slice(-20)),
          ...roster("Mara's eight", crew.rounds.slice(-20)),
        ];
        // Every crew improvement still waiting on Everett, newest first.
        const waiting = vault.notebook
          .filter((n) => n.tags.includes("crew") && !approvals.some((a) => a.noteId === n.id && !a.withdrawnAt))
          .slice(0, 40)
          .map((n) => ({ id: n.id, title: n.title, body: n.body, at: n.createdAt, product: n.tags[n.tags.length - 1] }));
        return Response.json({
          waiting,
          approvals,
          people,
          bar: VERDICT_THRESHOLDS.mustPrescribeBelow,
          products,
          floor: {
            step: floor.step,
            spine: SPINE.map((s) => ({
              id: s.id,
              name: s.name,
              done: floor.done.find((d) => d.step === s.id)?.at ?? null,
            })),
            rounds: floor.rounds.slice(-10).reverse(),
          },
          crew: crew.rounds.slice(-10).reverse(),
          filings,
        });
      },
    },
  },
});
