import { createFileRoute } from "@tanstack/react-router";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { PRODUCT_CATALOG, FAMILY_LABEL } from "@/lib/lab/product-catalog";
import { VERDICT_THRESHOLDS } from "@/lib/lab/types";
import { readWatch, SPINE } from "@/lib/without-regret/watch.server";
import { readCrewWatch } from "@/lib/lab/crew-watch.server";
import type { OfficeVault } from "@/lib/without-regret/types";

// Every result in the lab on one read: each product scored now by the lab's own evaluator,
// where Vesper's floor stands, what Mara's eight did, and the latest filed work in full.
// A product the evaluator cannot score is reported with its error, never dropped.
export const Route = createFileRoute("/api/results")({
  server: {
    handlers: {
      GET: async () => {
        const products = PRODUCT_CATALOG.map((e) => {
          try {
            const ev = e.run();
            return {
              id: e.id,
              label: e.label,
              family: FAMILY_LABEL[e.family] ?? e.family,
              fit: ev.overallPercent,
              empirical: ev.empiricalPercent,
              verdict: ev.verdict,
              blockers: ev.blockers.slice(0, 3),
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
          .map((n) => ({ id: n.id, title: n.title, body: n.body, at: n.createdAt, crew: n.tags.includes("crew") }));
        return Response.json({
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
