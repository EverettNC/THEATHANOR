import { createFileRoute } from "@tanstack/react-router";
import {
  createImageJob,
  createSoundJob,
  createVideoJob,
  createVoiceJob,
  getJob,
} from "@/lib/studio/engine-gateway.server";

export const Route = createFileRoute("/api/studio/jobs")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const body = (await request.json()) as {
          kind?: string;
          payload?: Record<string, unknown>;
        };
        const kind = body.kind;
        const payload = body.payload ?? {};
        let job;
        switch (kind) {
          case "image":
            job = createImageJob(payload);
            break;
          case "video":
            job = createVideoJob(payload);
            break;
          case "voice":
            job = createVoiceJob(payload);
            break;
          case "sound":
            job = createSoundJob(payload);
            break;
          default:
            return Response.json({ error: "unknown kind" }, { status: 400 });
        }
        return Response.json({ jobId: job.id, job });
      },
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const id = url.searchParams.get("id");
        if (!id) return Response.json({ error: "id required" }, { status: 400 });
        const job = getJob(id);
        if (!job) return Response.json({ error: "not found" }, { status: 404 });
        return Response.json(job);
      },
    },
  },
});
