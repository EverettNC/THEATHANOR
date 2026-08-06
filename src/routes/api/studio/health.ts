import { createFileRoute } from "@tanstack/react-router";
import { probeEngines } from "@/lib/studio/engine-gateway.server";

export const Route = createFileRoute("/api/studio/health")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const cie = url.searchParams.get("cie") || undefined;
        const cve = url.searchParams.get("cve") || undefined;
        const engines = await probeEngines({ cie, cve });
        const online = engines.filter((e) => e.mode === "online").length;
        return Response.json({
          ok: true,
          mesh: online > 0 ? "partial" : "preview",
          online,
          engines,
          life2: {
            path: "/Volumes/LIFE2",
            role: "storage",
            note:
              "LIFE2 is the remote storage volume that holds the four engines. Engine APIs (CIE :8619, CVE :8618) must be running for live mesh status.",
          },
          targets: {
            cie: cie || process.env.CIE_URL || "http://127.0.0.1:8619",
            cve: cve || process.env.CVE_URL || "http://127.0.0.1:8618",
          },
          at: Date.now(),
        });
      },
    },
  },
});
