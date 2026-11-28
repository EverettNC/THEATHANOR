import { createFileRoute } from "@tanstack/react-router";
import { ensureServerEnv } from "@/lib/conductor/load-env.server";
import { readWatch, runWatchRound, SPINE } from "@/lib/without-regret/watch.server";
import { readCrewWatch, runCrewWatchRound } from "@/lib/lab/crew-watch.server";

// GET: where the floor and the crew stand. POST: run one round of each (the 10-minute clock calls this).
// The floor (Vesper's five on QEJC-01) and the crew (Mara's eight on the catalog) run side by side;
// one failing does not stop the other, and each failure is reported, not swallowed.
export const Route = createFileRoute("/api/watch")({
  server: {
    handlers: {
      GET: async () => {
        const state = await readWatch();
        const step = SPINE.find((s) => s.id === state.step);
        const crew = await readCrewWatch();
        return Response.json({
          ...state,
          stepName: step?.name ?? null,
          rounds: state.rounds.slice(-10),
          crew: { rounds: crew.rounds.slice(-10) },
        });
      },
      POST: async ({ request }) => {
        ensureServerEnv();
        // ?crew=<product id> puts Mara's eight on that product this round.
        const focus = new URL(request.url).searchParams.get("crew") ?? undefined;
        const [floor, crew] = await Promise.allSettled([runWatchRound(), runCrewWatchRound(focus)]);
        const out = (r: PromiseSettledResult<unknown>) =>
          r.status === "fulfilled"
            ? r.value
            : { error: r.reason instanceof Error ? r.reason.message : "The round failed." };
        const failed = floor.status === "rejected" || crew.status === "rejected";
        return Response.json({ floor: out(floor), crew: out(crew) }, { status: failed ? 500 : 200 });
      },
    },
  },
});
