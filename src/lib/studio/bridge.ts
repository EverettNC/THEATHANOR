import type { EngineId, LogLine } from "./types";
import type { ConnectionProfile } from "./connection";
import { DEFAULT_CONNECTION } from "./connection";

export interface MeshEngine {
  id: EngineId;
  name: string;
  baseUrl: string | null;
  mode: "online" | "preview" | "offline";
  detail: string;
  latencyMs: number | null;
  version?: string;
}

export interface StudioProHealth {
  url: string;
  online: boolean;
  latencyMs: number | null;
  mesh?: string;
  enginesOnline?: number;
  detail: string;
}

export interface MeshHealth {
  ok: boolean;
  mesh: "partial" | "preview" | "online";
  online: number;
  engines: MeshEngine[];
  studioPro?: StudioProHealth;
  life2?: {
    path: string;
    role: string;
    note: string;
  };
  targets?: { cie: string; cve: string; studioPro?: string };
  at: number;
}

export interface RemoteJob {
  id: string;
  kind: string;
  status: "queued" | "running" | "done" | "error";
  mode: "online" | "preview" | "offline";
  progress: number;
  logs: { t: number; k: string; s: string }[];
  result?: Record<string, unknown>;
  error?: string;
}

function connParams(conn?: Partial<ConnectionProfile>) {
  const c = { ...DEFAULT_CONNECTION, ...conn };
  const q = new URLSearchParams();
  if (c.cieUrl) q.set("cie", c.cieUrl);
  if (c.cveUrl) q.set("cve", c.cveUrl);
  if (c.studioProUrl) q.set("studioPro", c.studioProUrl);
  return q;
}

export async function fetchMeshHealth(
  conn?: Partial<ConnectionProfile>,
): Promise<MeshHealth> {
  const q = connParams(conn);
  const res = await fetch(`/api/studio/health?${q.toString()}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`health ${res.status}`);
  return res.json();
}

export async function startJob(
  kind: "image" | "video" | "voice" | "sound",
  payload: Record<string, unknown>,
  conn?: Partial<ConnectionProfile>,
): Promise<{ jobId: string; job: RemoteJob }> {
  const c = { ...DEFAULT_CONNECTION, ...conn };
  const res = await fetch("/api/studio/jobs", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      kind,
      payload: {
        ...payload,
        cieUrl: c.cieUrl,
        cveUrl: c.cveUrl,
        life2Path: c.life2Path,
      },
    }),
  });
  if (!res.ok) throw new Error(`job start failed ${res.status}`);
  return res.json();
}

export function streamJob(
  jobId: string,
  handlers: {
    onUpdate: (job: RemoteJob) => void;
    onDone?: (job: RemoteJob) => void;
    onError?: (err: string) => void;
  },
): () => void {
  const es = new EventSource(`/api/studio/jobs/${jobId}/stream`);

  const handle = (raw: MessageEvent) => {
    try {
      const job = JSON.parse(String(raw.data)) as RemoteJob;
      handlers.onUpdate(job);
      if (job.status === "done") handlers.onDone?.(job);
      if (job.status === "error") handlers.onError?.(job.error || "job error");
    } catch {
      /* ignore */
    }
  };

  es.addEventListener("snapshot", handle);
  es.addEventListener("update", handle);
  es.addEventListener("done", handle);
  es.addEventListener("error", () => {
    if (es.readyState === EventSource.CLOSED) {
      handlers.onError?.("stream closed");
    }
  });

  return () => es.close();
}

export function remoteLogsToLines(
  logs: { t: number; k: string; s: string }[],
): LogLine[] {
  return logs.map((l) => ({
    t: l.t,
    k: (["step", "ok", "warn", "err", "done", "sys"].includes(l.k)
      ? l.k
      : "step") as LogLine["k"],
    s: l.s,
  }));
}

export function waitForJob(
  jobId: string,
  onUpdate?: (job: RemoteJob) => void,
): Promise<RemoteJob> {
  return new Promise((resolve, reject) => {
    const stop = streamJob(jobId, {
      onUpdate: (job) => {
        onUpdate?.(job);
        if (job.status === "done") {
          stop();
          resolve(job);
        }
        if (job.status === "error") {
          stop();
          reject(new Error(job.error || "job failed"));
        }
      },
      onError: (err) => {
        if (err === "stream closed") {
          void fetch(`/api/studio/jobs?id=${encodeURIComponent(jobId)}`)
            .then((r) => r.json())
            .then((job: RemoteJob) => {
              if (job.status === "done") resolve(job);
              else if (job.status === "error") reject(new Error(job.error || "failed"));
              else reject(new Error(err));
            })
            .catch(reject);
        }
      },
    });
  });
}
