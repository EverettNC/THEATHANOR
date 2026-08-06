import { createFileRoute } from "@tanstack/react-router";
import {
  runSoundDiag,
  type SoundDiagKind,
} from "@/lib/studio/sound-diag.server";

export const Route = createFileRoute("/api/studio/sound-diag")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const body = (await request.json().catch(() => ({}))) as {
          kind?: string;
          entry?: string;
          depth?: number;
        };
        const kind = (body.kind === "tracer" ? "tracer" : "preflight") as SoundDiagKind;
        const result = await runSoundDiag(kind, {
          entry: body.entry,
          depth: body.depth,
        });
        return Response.json(result, { status: result.ok ? 200 : 200 });
      },
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const kind = (
          url.searchParams.get("kind") === "tracer" ? "tracer" : "preflight"
        ) as SoundDiagKind;
        const entry = url.searchParams.get("entry") || undefined;
        const depthRaw = url.searchParams.get("depth");
        const depth = depthRaw ? Number(depthRaw) : undefined;
        const result = await runSoundDiag(kind, { entry, depth });
        return Response.json(result);
      },
    },
  },
});
