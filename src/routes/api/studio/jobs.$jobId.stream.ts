import { createFileRoute } from "@tanstack/react-router";
import { getJob, jobToSseStream } from "@/lib/studio/engine-gateway.server";

export const Route = createFileRoute("/api/studio/jobs/$jobId/stream")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const jobId = params.jobId;
        if (!getJob(jobId)) {
          return Response.json({ error: "not found" }, { status: 404 });
        }
        const stream = jobToSseStream(jobId);
        return new Response(stream, {
          headers: {
            "content-type": "text/event-stream; charset=utf-8",
            "cache-control": "no-cache, no-transform",
            connection: "keep-alive",
          },
        });
      },
    },
  },
});
