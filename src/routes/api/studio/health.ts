import { createFileRoute } from "@tanstack/react-router";
import { probeEngines } from "@/lib/studio/engine-gateway.server";
import { probeStudioPro } from "@/lib/studio/studio-pro.server";

export const Route = createFileRoute("/api/studio/health")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const cie = url.searchParams.get("cie") || undefined;
        const cve = url.searchParams.get("cve") || undefined;
        const studioPro =
          url.searchParams.get("studioPro") ||
          process.env.STUDIO_PRO_URL ||
          undefined;
        const [engines, studio] = await Promise.all([
          probeEngines({ cie, cve }),
          probeStudioPro(studioPro),
        ]);
        const online = engines.filter((e) => e.mode === "online").length;
        return Response.json({
          ok: true,
          mesh: online > 0 ? "partial" : "preview",
          online,
          engines,
          studioPro: studio,
          life2: {
            path: "/Volumes/LIFE2",
            role: "storage",
            note:
              "LIFE2 is remote storage for engines. Foundry ties production to CHRISTMAN_STUDIO_PRO (:8090).",
          },
          targets: {
            cie: cie || process.env.CIE_URL || "http://127.0.0.1:8619",
            cve: cve || process.env.CVE_URL || "http://127.0.0.1:8618",
            studioPro: studio.url,
          },
          at: Date.now(),
        });
      },
    },
  },
});
