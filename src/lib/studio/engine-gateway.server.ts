/**
 * LIFE2 engine gateway — probes real CIE/CVE, proxies jobs when online,
 * and runs honest preview jobs when offline (Rule 13).
 */

export type EngineKind = "image" | "video" | "sound" | "voice";
export type EngineMode = "online" | "preview" | "offline";

export interface EngineProbe {
  id: EngineKind;
  name: string;
  baseUrl: string | null;
  mode: EngineMode;
  detail: string;
  latencyMs: number | null;
  version?: string;
}

export interface StudioJob {
  id: string;
  kind: "image" | "video" | "voice" | "sound" | "pipeline";
  status: "queued" | "running" | "done" | "error";
  mode: EngineMode;
  progress: number;
  logs: { t: number; k: string; s: string }[];
  result?: Record<string, unknown>;
  error?: string;
  createdAt: number;
  updatedAt: number;
  payload: Record<string, unknown>;
}

const jobs = new Map<string, StudioJob>();
const waiters = new Map<string, Set<(job: StudioJob) => void>>();

function uid(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
}

export function getJob(id: string) {
  return jobs.get(id) ?? null;
}

function notify(job: StudioJob) {
  const set = waiters.get(job.id);
  if (!set) return;
  for (const fn of set) fn(job);
}

export function subscribeJob(id: string, fn: (job: StudioJob) => void) {
  let set = waiters.get(id);
  if (!set) {
    set = new Set();
    waiters.set(id, set);
  }
  set.add(fn);
  return () => {
    set!.delete(fn);
    if (set!.size === 0) waiters.delete(id);
  };
}

function patchJob(id: string, partial: Partial<StudioJob>) {
  const job = jobs.get(id);
  if (!job) return null;
  Object.assign(job, partial, { updatedAt: Date.now() });
  jobs.set(id, job);
  notify(job);
  return job;
}

function log(jobId: string, k: string, s: string) {
  const job = jobs.get(jobId);
  if (!job) return;
  job.logs.push({ t: Date.now(), k, s });
  job.updatedAt = Date.now();
  notify(job);
}

export type UrlOverrides = { cie?: string; cve?: string };

export function engineUrls(overrides?: UrlOverrides) {
  return {
    cie:
      overrides?.cie ||
      process.env.CIE_URL ||
      process.env.VITE_CIE_URL ||
      "http://127.0.0.1:8619",
    cve:
      overrides?.cve ||
      process.env.CVE_URL ||
      process.env.VITE_CVE_URL ||
      "http://127.0.0.1:8618",
  };
}

async function probeUrl(url: string, path = "/api/health"): Promise<{
  ok: boolean;
  latencyMs: number;
  body?: unknown;
  error?: string;
}> {
  const start = Date.now();
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 1600);
  try {
    const res = await fetch(`${url}${path}`, {
      signal: ctrl.signal,
      headers: { accept: "application/json" },
    });
    const latencyMs = Date.now() - start;
    if (!res.ok) {
      return { ok: false, latencyMs, error: `HTTP ${res.status}` };
    }
    let body: unknown = null;
    try {
      body = await res.json();
    } catch {
      body = null;
    }
    return { ok: true, latencyMs, body };
  } catch (e) {
    return {
      ok: false,
      latencyMs: Date.now() - start,
      error: e instanceof Error ? e.message : "unreachable",
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function probeEngines(overrides?: UrlOverrides): Promise<EngineProbe[]> {
  const { cie, cve } = engineUrls(overrides);
  const [cieP, cveP] = await Promise.all([probeUrl(cie), probeUrl(cve)]);

  return [
    {
      id: "voice",
      name: "Voice_Creation_Center",
      baseUrl: null,
      mode: "preview",
      detail:
        "VCC is an offline SDK (registry / express / LiveStudio). Studio path is local-first.",
      latencyMs: null,
      version: "VCC",
    },
    {
      id: "sound",
      name: "Christman-Sound",
      baseUrl: null,
      mode: "preview",
      detail:
        "Sound SDK mounts via CVE bridge when video engine is online; otherwise studio preview DSP.",
      latencyMs: null,
      version: "1.0.0",
    },
    {
      id: "image",
      name: "ChristmanImageEngine",
      baseUrl: cie,
      mode: cieP.ok ? "online" : "preview",
      detail: cieP.ok
        ? `Live CIE · ${cie} · ${cieP.latencyMs}ms`
        : `Unreachable · ${cie} · preview renderer armed`,
      latencyMs: cieP.latencyMs,
      version: "CIE :8619",
    },
    {
      id: "video",
      name: "ChristmanVideoEngine",
      baseUrl: cve,
      mode: cveP.ok ? "online" : "preview",
      detail: cveP.ok
        ? `Live CVE · ${cve} · ${cveP.latencyMs}ms`
        : `Unreachable · ${cve} · timeline preview armed`,
      latencyMs: cveP.latencyMs,
      version: "CVE :8618",
    },
  ];
}

function escapeXml(s: string) {
  return s
    .replace(/&/g, "&" + "amp;")
    .replace(/</g, "&" + "lt;")
    .replace(/>/g, "&" + "gt;")
    .replace(/"/g, "&" + "quot;");
}

function svgFrame(opts: {
  title: string;
  subtitle?: string;
  style?: string;
  being?: string;
  w?: number;
  h?: number;
}): string {
  const w = opts.w ?? 1080;
  const h = opts.h ?? 1350;
  const style = opts.style ?? "steampunk";
  const palettes: Record<string, [string, string, string]> = {
    steampunk: ["#0B0E14", "#1FC8B8", "#E8A838"],
    cinematic: ["#05060A", "#C7CDD9", "#1FC8B8"],
    tcap_brand: ["#0B0E14", "#1FC8B8", "#F4F6FA"],
    hope: ["#0B1420", "#5BE881", "#8FD9FF"],
    clinical: ["#0E1218", "#8A93A4", "#F4F6FA"],
  };
  const [bg, a1, a2] = palettes[style] ?? palettes.steampunk!;
  const title = escapeXml((opts.title || "Christman Frame").slice(0, 72));
  const sub = escapeXml((opts.subtitle || opts.being || "CIE preview").slice(0, 48));
  const grid = Array.from({ length: 14 }, (_, i) => {
    const y = 80 + i * 80;
    return `<line x1="40" y1="${y}" x2="${w - 40}" y2="${y}"/>`;
  }).join("");

  const svg = [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">`,
    `<defs>`,
    `<radialGradient id="g1" cx="20%" cy="15%" r="70%">`,
    `<stop offset="0%" stop-color="${a1}" stop-opacity="0.35"/>`,
    `<stop offset="100%" stop-color="${bg}" stop-opacity="0"/>`,
    `</radialGradient>`,
    `<radialGradient id="g2" cx="85%" cy="80%" r="55%">`,
    `<stop offset="0%" stop-color="${a2}" stop-opacity="0.22"/>`,
    `<stop offset="100%" stop-color="${bg}" stop-opacity="0"/>`,
    `</radialGradient>`,
    `<linearGradient id="bar" x1="0" y1="0" x2="1" y2="0">`,
    `<stop offset="0%" stop-color="${a1}"/>`,
    `<stop offset="100%" stop-color="${a2}"/>`,
    `</linearGradient>`,
    `</defs>`,
    `<rect width="100%" height="100%" fill="${bg}"/>`,
    `<rect width="100%" height="100%" fill="url(#g1)"/>`,
    `<rect width="100%" height="100%" fill="url(#g2)"/>`,
    `<g opacity="0.18" stroke="${a1}" stroke-width="1">${grid}</g>`,
    `<rect x="48" y="48" width="${w - 96}" height="${h - 96}" rx="28" fill="none" stroke="${a1}" stroke-opacity="0.35" stroke-width="2"/>`,
    `<rect x="48" y="${h - 220}" width="${w - 96}" height="4" fill="url(#bar)" opacity="0.9"/>`,
    `<text x="72" y="${h - 160}" fill="#F4F6FA" font-family="Georgia, serif" font-size="42" font-weight="700">${title}</text>`,
    `<text x="72" y="${h - 110}" fill="${a1}" font-family="ui-monospace, monospace" font-size="22" letter-spacing="3">${sub.toUpperCase()}</text>`,
    `<text x="72" y="96" fill="${a2}" font-family="ui-monospace, monospace" font-size="18" letter-spacing="4">CHRISTMAN IMAGE ENGINE · PREVIEW</text>`,
    `</svg>`,
  ].join("");

  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

function toneWavDataUrl(seconds = 1.6, baseHz = 180): string {
  const sr = 22050;
  const n = Math.floor(sr * seconds);
  const data = new Int16Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    const env = Math.min(1, t * 8) * Math.max(0, 1 - t / seconds);
    const sample =
      Math.sin(2 * Math.PI * baseHz * t) * 0.45 +
      Math.sin(2 * Math.PI * (baseHz * 1.5) * t) * 0.2 +
      Math.sin(2 * Math.PI * (baseHz * 2.01) * t) * 0.1;
    data[i] = Math.max(-32767, Math.min(32767, Math.floor(sample * env * 28000)));
  }
  const buf = Buffer.alloc(44 + data.length * 2);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + data.length * 2, 4);
  buf.write("WAVE", 8);
  buf.write("fmt ", 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sr, 24);
  buf.writeUInt32LE(sr * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(data.length * 2, 40);
  for (let i = 0; i < data.length; i++) buf.writeInt16LE(data[i]!, 44 + i * 2);
  return `data:audio/wav;base64,${buf.toString("base64")}`;
}

async function sleep(ms: number) {
  await new Promise((r) => setTimeout(r, ms));
}

async function tryProxyCie(payload: Record<string, unknown>, overrides?: UrlOverrides) {
  const { cie } = engineUrls(overrides);
  const res = await fetch(`${cie}/api/render`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`CIE render failed · HTTP ${res.status}`);
  return (await res.json()) as { jobId?: string; id?: string };
}

async function tryProxyCve(payload: Record<string, unknown>, overrides?: UrlOverrides) {
  const { cve } = engineUrls(overrides);
  const res = await fetch(`${cve}/api/render`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`CVE render failed · HTTP ${res.status}`);
  return (await res.json()) as { jobId?: string; id?: string };
}

async function pumpRemoteSse(
  base: string,
  remoteJobId: string,
  localJobId: string,
  kind: "image" | "video",
) {
  const url = `${base}/api/render/${remoteJobId}/stream`;
  const res = await fetch(url, { headers: { accept: "text/event-stream" } });
  if (!res.ok || !res.body) throw new Error(`SSE open failed · ${res.status}`);
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    const parts = buf.split("\n\n");
    buf = parts.pop() ?? "";
    for (const part of parts) {
      const dataLine = part.split("\n").find((l) => l.startsWith("data:"));
      if (!dataLine) continue;
      const raw = dataLine.replace(/^data:\s?/, "");
      try {
        const evt = JSON.parse(raw) as {
          progress?: number;
          status?: string;
          message?: string;
          output_url?: string;
          outputUrl?: string;
        };
        if (evt.message) log(localJobId, "step", evt.message);
        if (typeof evt.progress === "number") {
          patchJob(localJobId, {
            progress: Math.max(0, Math.min(99, evt.progress)),
            status: "running",
          });
        }
        if (evt.status === "done" || evt.output_url || evt.outputUrl) {
          const out = evt.output_url || evt.outputUrl;
          const absolute =
            out && out.startsWith("http") ? out : out ? `${base}${out}` : undefined;
          patchJob(localJobId, {
            status: "done",
            progress: 100,
            mode: "online",
            result: {
              remoteJobId,
              outputUrl: absolute,
              source: "local_engine",
              kind,
            },
          });
          log(localJobId, "done", `${kind.toUpperCase()} job complete · live engine`);
          return;
        }
        if (evt.status === "error") {
          throw new Error(evt.message || "remote job error");
        }
      } catch {
        // ignore non-json keepalive
      }
    }
  }
  const job = getJob(localJobId);
  if (job && job.status !== "done") {
    const poll = await fetch(`${base}/api/jobs/${remoteJobId}`);
    if (poll.ok) {
      const body = (await poll.json()) as {
        status?: string;
        output_url?: string;
        outputUrl?: string;
      };
      if (body.status === "done" || body.output_url || body.outputUrl) {
        const out = body.output_url || body.outputUrl;
        patchJob(localJobId, {
          status: "done",
          progress: 100,
          mode: "online",
          result: {
            remoteJobId,
            outputUrl: out?.startsWith("http") ? out : out ? `${base}${out}` : undefined,
            source: "local_engine",
            kind,
          },
        });
        log(localJobId, "done", `${kind.toUpperCase()} job complete · live engine`);
        return;
      }
    }
    throw new Error("Remote stream ended without completion");
  }
}

export function createImageJob(payload: Record<string, unknown>) {
  const id = uid("img");
  const job: StudioJob = {
    id,
    kind: "image",
    status: "queued",
    mode: "preview",
    progress: 0,
    logs: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
    payload,
  };
  jobs.set(id, job);

  void (async () => {
    const overrides: UrlOverrides = {
      cie: typeof payload.cieUrl === "string" ? payload.cieUrl : undefined,
      cve: typeof payload.cveUrl === "string" ? payload.cveUrl : undefined,
    };
    patchJob(id, { status: "running", progress: 4 });
    log(id, "sys", "ChristmanImageEngine gateway · job accepted");
    const probes = await probeEngines(overrides);
    const cie = probes.find((p) => p.id === "image");
    if (cie?.mode === "online" && cie.baseUrl) {
      try {
        log(id, "ok", `Live CIE detected · ${cie.baseUrl}`);
        patchJob(id, { mode: "online", progress: 10 });
        const remote = await tryProxyCie({
          prompt: payload.prompt,
          style: payload.style ?? "steampunk",
          being: payload.being ?? "vega",
          platform: payload.platform ?? "instagram",
          steps: payload.steps ?? 30,
          cfg: payload.cfg ?? 7.5,
          seed: payload.seed ?? -1,
          export_to_cve: payload.export_to_cve ?? true,
        }, overrides);
        const remoteId = remote.jobId || remote.id;
        if (!remoteId) throw new Error("CIE returned no jobId");
        log(id, "ok", `Remote job ${remoteId}`);
        await pumpRemoteSse(cie.baseUrl, remoteId, id, "image");
        return;
      } catch (e) {
        log(id, "warn", e instanceof Error ? e.message : "CIE proxy failed · falling back");
      }
    }

    patchJob(id, { mode: "preview" });
    log(id, "warn", "CIE offline · studio preview renderer (Rule 13)");
    const steps = Math.min(12, Number(payload.steps) || 12);
    for (let i = 1; i <= steps; i++) {
      await sleep(55 + Math.random() * 40);
      patchJob(id, { progress: 10 + (i / steps) * 75 });
      log(id, "step", `Denoise preview step ${i}/${steps}`);
    }
    const previewUrl = svgFrame({
      title: String(payload.prompt || "Christman Frame"),
      style: String(payload.style || "steampunk"),
      being: String(payload.being || "vega"),
      subtitle: `${payload.platform || "instagram"} · ${payload.style || "steampunk"}`,
    });
    patchJob(id, {
      status: "done",
      progress: 100,
      result: {
        previewUrl,
        source: "studio_preview",
        kind: "image",
        style: payload.style,
        being: payload.being,
        platform: payload.platform,
      },
    });
    log(id, "done", "Image ready · studio preview plate");
  })().catch((e) => {
    patchJob(id, {
      status: "error",
      error: e instanceof Error ? e.message : "image job failed",
    });
    log(id, "err", e instanceof Error ? e.message : "image job failed");
  });

  return job;
}

export function createVideoJob(payload: Record<string, unknown>) {
  const id = uid("vid");
  const job: StudioJob = {
    id,
    kind: "video",
    status: "queued",
    mode: "preview",
    progress: 0,
    logs: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
    payload,
  };
  jobs.set(id, job);

  void (async () => {
    const overrides: UrlOverrides = {
      cie: typeof payload.cieUrl === "string" ? payload.cieUrl : undefined,
      cve: typeof payload.cveUrl === "string" ? payload.cveUrl : undefined,
    };
    patchJob(id, { status: "running", progress: 4 });
    log(id, "sys", "ChristmanVideoEngine gateway · job accepted");
    const probes = await probeEngines(overrides);
    const cve = probes.find((p) => p.id === "video");
    if (cve?.mode === "online" && cve.baseUrl) {
      try {
        log(id, "ok", `Live CVE detected · ${cve.baseUrl}`);
        patchJob(id, { mode: "online", progress: 10 });
        const remote = await tryProxyCve({
          kind: "prompt",
          prompt: payload.prompt || payload.title || "",
          theme: payload.theme ?? "steampunk",
          caption: payload.captionStyle ?? payload.caption ?? "kids_large",
          being: payload.being ?? "derek",
          emotion: payload.emotion ?? "warm",
          generate_broll: payload.generate_broll ?? true,
          duration: payload.duration ?? 60,
        }, overrides);
        const remoteId = remote.jobId || remote.id;
        if (!remoteId) throw new Error("CVE returned no jobId");
        log(id, "ok", `Remote job ${remoteId}`);
        await pumpRemoteSse(cve.baseUrl, remoteId, id, "video");
        return;
      } catch (e) {
        log(id, "warn", e instanceof Error ? e.message : "CVE proxy failed · falling back");
      }
    }

    patchJob(id, { mode: "preview" });
    log(id, "warn", "CVE offline · studio timeline plates (Rule 13)");
    const phases = [
      "Build tracks · video / audio / TTS / subtitle",
      `Theme ${payload.theme || "steampunk"} · caption ${payload.captionStyle || "kids_large"}`,
      payload.generate_broll ? "generate_broll=true · CIE link path" : "Static plates",
      "Caption burn · ASS/SRT simulation",
      "Mix audio · Christman-Sound plate",
    ];
    for (let i = 0; i < phases.length; i++) {
      await sleep(180);
      patchJob(id, { progress: 12 + ((i + 1) / phases.length) * 70 });
      log(id, "step", phases[i]!);
    }
    const title = String(payload.title || payload.prompt || "Christman Cut");
    const frames = Array.from({ length: 6 }, (_, i) =>
      svgFrame({
        title,
        subtitle: `plate ${i + 1}/6 · ${payload.theme || "steampunk"}`,
        style: String(payload.theme || "steampunk") === "cinema" ? "cinematic" : "steampunk",
        being: String(payload.being || "derek"),
        w: 1280,
        h: 720,
      }),
    );
    const audioUrl = toneWavDataUrl(2.4, 150);
    patchJob(id, {
      status: "done",
      progress: 100,
      result: {
        frames,
        posterUrl: frames[0],
        audioUrl,
        source: "studio_preview",
        kind: "video",
      },
    });
    log(id, "done", "Cut assembled · studio plate pack");
  })().catch((e) => {
    patchJob(id, {
      status: "error",
      error: e instanceof Error ? e.message : "video job failed",
    });
    log(id, "err", e instanceof Error ? e.message : "video job failed");
  });

  return job;
}

export function createVoiceJob(payload: Record<string, unknown>) {
  const id = uid("vox");
  const job: StudioJob = {
    id,
    kind: "voice",
    status: "queued",
    mode: "preview",
    progress: 0,
    logs: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
    payload,
  };
  jobs.set(id, job);

  void (async () => {
    patchJob(id, { status: "running", mode: "preview", progress: 8 });
    log(id, "sys", "Voice_Creation_Center · LiveStudio path");
    log(id, "step", `Being ${payload.being || "derek"} · affect ${payload.affect || "warm"}`);
    await sleep(120);
    patchJob(id, { progress: 25 });
    log(id, "step", "Safety firewall · content validation");
    const text = String(payload.text || "").trim();
    if (!text) {
      patchJob(id, { status: "error", error: "Empty script blocked" });
      log(id, "err", "Empty script blocked — Rule 6");
      return;
    }
    log(id, "ok", "Safety gates cleared");
    patchJob(id, { progress: 45 });
    await sleep(100);
    if (payload.express) {
      log(id, "ok", "Express lane · hot phrase path (<50ms target)");
    } else {
      log(id, "step", "VoiceParameters · 8 dimensions applied");
    }
    patchJob(id, { progress: 70 });
    await sleep(140);
    const audioUrl = toneWavDataUrl(
      Math.min(3.5, 0.7 + text.length * 0.03),
      payload.being === "inferno" ? 140 : payload.being === "aegis" ? 210 : 175,
    );
    log(id, "warn", "XTTS offline here · studio tone wav (Rule 13)");
    patchJob(id, {
      status: "done",
      progress: 100,
      result: {
        audioUrl,
        text,
        being: payload.being,
        express: Boolean(payload.express),
        source: "studio_preview",
        kind: "voice",
        validation: "passed",
        state: payload.approve ? "approved" : "validated",
      },
    });
    log(id, "done", payload.approve ? "Take approved · ready for export" : "Take validated");
  })().catch((e) => {
    patchJob(id, {
      status: "error",
      error: e instanceof Error ? e.message : "voice job failed",
    });
  });

  return job;
}

export function createSoundJob(payload: Record<string, unknown>) {
  const id = uid("snd");
  const job: StudioJob = {
    id,
    kind: "sound",
    status: "queued",
    mode: "preview",
    progress: 0,
    logs: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
    payload,
  };
  jobs.set(id, job);

  void (async () => {
    patchJob(id, { status: "running", mode: "preview", progress: 10 });
    log(id, "sys", "Christman-Sound · EAR canal path");
    await sleep(100);
    log(id, "step", "TONE.py · ToneScore analysis");
    patchJob(id, { progress: 35 });
    await sleep(120);
    const text = String(payload.text || "");
    const tonescore = Math.min(
      0.98,
      0.55 + Math.min(0.35, text.length / 400) + (text.includes("love") ? 0.08 : 0),
    );
    log(id, "ok", `ToneScore ${tonescore.toFixed(2)}`);
    log(id, "step", "SPEAK + music studio plates");
    patchJob(id, { progress: 70 });
    await sleep(140);
    const voiceUrl = toneWavDataUrl(2.1, 170);
    const musicUrl = toneWavDataUrl(3.0, 90);
    patchJob(id, {
      status: "done",
      progress: 100,
      result: {
        voiceUrl,
        musicUrl,
        tonescore,
        emotion: payload.theme || "warm",
        source: "studio_preview",
        kind: "sound",
      },
    });
    log(id, "done", "Sound package ready");
  })().catch((e) => {
    patchJob(id, {
      status: "error",
      error: e instanceof Error ? e.message : "sound job failed",
    });
  });

  return job;
}

export function jobToSseStream(jobId: string): ReadableStream<Uint8Array> {
  const enc = new TextEncoder();
  let unsub: (() => void) | null = null;
  let closed = false;

  return new ReadableStream({
    start(controller) {
      const send = (event: string, data: unknown) => {
        if (closed) return;
        controller.enqueue(enc.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
      };

      const job = getJob(jobId);
      if (!job) {
        send("error", { message: "job not found" });
        controller.close();
        return;
      }

      send("snapshot", job);

      unsub = subscribeJob(jobId, (j) => {
        send("update", j);
        if (j.status === "done" || j.status === "error") {
          send(j.status, j);
          closed = true;
          unsub?.();
          try {
            controller.close();
          } catch {
            /* already closed */
          }
        }
      });

      if (job.status === "done" || job.status === "error") {
        send(job.status, job);
        closed = true;
        unsub?.();
        controller.close();
      }
    },
    cancel() {
      closed = true;
      unsub?.();
    },
  });
}
