import { createFileRoute } from "@tanstack/react-router";
import { runSoundDiscovery } from "@/lib/sound/discover.server";

export const Route = createFileRoute("/api/studio/sound-discover")({
  server: {
    handlers: {
      GET: async () => {
        const result = await runSoundDiscovery();
        return Response.json(result);
      },
    },
  },
});
