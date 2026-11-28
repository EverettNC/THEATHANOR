import { createFileRoute } from "@tanstack/react-router";
import { ensureServerEnv } from "@/lib/conductor/load-env.server";
import { readWatch, runWatchRound, SPINE } from "@/lib/without-regret/watch.server";

// GET: where the floor stands. POST: run one round now (the hourly clock calls this).
export const Route = createFileRoute("/api/watch")({
  server: {
    handlers: {
      GET: async () => {
        const state = await readWatch();
        const step = SPINE.find((s) => s.id === state.step);
        return Response.json({ ...state, stepName: step?.name ?? null, rounds: state.rounds.slice(-10) });
      },
      POST: async () => {
        ensureServerEnv();
        try {
          return Response.json(await runWatchRound());
        } catch (err) {
          return Response.json(
            { error: err instanceof Error ? err.message : "The round failed." },
            { status: 500 },
          );
        }
      },
    },
  },
});
