/**
 * Server-side probe of CHRISTMAN_STUDIO_PRO.
 * Foundry (Athanor) is the door; Studio Pro is the production house.
 */

export type StudioProStatus = {
  url: string;
  online: boolean;
  latencyMs: number | null;
  mesh?: string;
  enginesOnline?: number;
  detail: string;
};

function normalizeBase(url: string): string {
  return url.replace(/\/$/, "") || "http://127.0.0.1:8090";
}

export async function probeStudioPro(
  baseUrl?: string,
): Promise<StudioProStatus> {
  const url = normalizeBase(
    baseUrl ||
      process.env.STUDIO_PRO_URL ||
      process.env.VITE_STUDIO_PRO_URL ||
      "http://127.0.0.1:8090",
  );
  const started = Date.now();
  try {
    const res = await fetch(`${url}/api/studio/health`, {
      signal: AbortSignal.timeout(2500),
      cache: "no-store",
    });
    const latencyMs = Date.now() - started;
    if (!res.ok) {
      return {
        url,
        online: false,
        latencyMs,
        detail: `Studio Pro HTTP ${res.status} · start CHRISTMAN_STUDIO_PRO on :8090`,
      };
    }
    const body = (await res.json()) as {
      mesh?: string;
      online?: number;
    };
    return {
      url,
      online: true,
      latencyMs,
      mesh: body.mesh,
      enginesOnline: body.online,
      detail:
        body.online && body.online > 0
          ? `Studio Pro live · mesh ${body.mesh ?? "partial"} · ${body.online} engines online`
          : `Studio Pro live · mesh ${body.mesh ?? "preview"} · open for full production deck`,
    };
  } catch {
    return {
      url,
      online: false,
      latencyMs: Date.now() - started,
      detail:
        "Studio Pro unreachable · run CHRISTMAN_STUDIO_PRO (npm run dev → :8090)",
    };
  }
}
