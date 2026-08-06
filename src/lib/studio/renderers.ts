/**
 * Studio preview renderers — honest browser-side previews when LIFE2 engines
 * are not mounted. Never claim XTTS / FFmpeg / CIE when those aren't running.
 */

import type {
  BeingId,
  CaptionStyle,
  ImageStyle,
  PlatformId,
  VideoTheme,
  VoiceDimensions,
} from "./types";
import { BEINGS, PLATFORMS } from "./types";

function beingAccent(id: BeingId) {
  return BEINGS.find((b) => b.id === id)?.accent ?? "#1FC8B8";
}

function hashSeed(input: string) {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(a: number) {
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const STYLE_PALETTE: Record<ImageStyle, [string, string, string]> = {
  steampunk: ["#0B0E14", "#1FC8B8", "#F5A623"],
  cinematic: ["#05060A", "#C7CDD9", "#1FC8B8"],
  tcap_brand: ["#0B0E14", "#1FC8B8", "#F4F6FA"],
  hope: ["#0B1420", "#5BE881", "#8FD9FF"],
  clinical: ["#0E1218", "#8A93A4", "#F4F6FA"],
};

export function platformSize(platform: PlatformId): { w: number; h: number } {
  const map: Record<PlatformId, { w: number; h: number }> = {
    instagram: { w: 1080, h: 1350 },
    tiktok: { w: 1080, h: 1920 },
    linkedin: { w: 1200, h: 628 },
    facebook: { w: 1200, h: 628 },
    x: { w: 1200, h: 628 },
    clapper: { w: 1080, h: 1920 },
  };
  // downscale for preview speed while keeping aspect
  const full = map[platform];
  const scale = 0.5;
  return { w: Math.round(full.w * scale), h: Math.round(full.h * scale) };
}

export async function renderStudioImage(opts: {
  prompt: string;
  style: ImageStyle;
  being: BeingId;
  platform: PlatformId;
  seed: number;
}): Promise<string> {
  const { w, h } = platformSize(opts.platform);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  const seed = opts.seed < 0 ? hashSeed(opts.prompt + opts.style + opts.being) : opts.seed;
  const rand = mulberry32(seed);
  const [bg, a1, a2] = STYLE_PALETTE[opts.style];
  const accent = beingAccent(opts.being);

  // base
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // atmospheric fields
  for (let i = 0; i < 6; i++) {
    const gx = rand() * w;
    const gy = rand() * h;
    const r = (0.2 + rand() * 0.45) * Math.max(w, h);
    const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, r);
    g.addColorStop(0, hexAlpha(i % 2 ? a1 : accent, 0.22));
    g.addColorStop(1, hexAlpha(bg, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  // geometric structure
  ctx.save();
  ctx.globalAlpha = 0.35;
  for (let i = 0; i < 18; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const s = 20 + rand() * 120;
    ctx.strokeStyle = i % 3 === 0 ? a2 : a1;
    ctx.lineWidth = 1 + rand() * 2;
    if (opts.style === "steampunk") {
      ctx.beginPath();
      ctx.arc(x, y, s * 0.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y, s * 0.25, 0, Math.PI * 2);
      ctx.stroke();
    } else if (opts.style === "clinical") {
      ctx.strokeRect(x, y, s, s * 0.6);
    } else {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + s, y + s * (rand() - 0.5));
      ctx.lineTo(x + s * 0.2, y + s);
      ctx.closePath();
      ctx.stroke();
    }
  }
  ctx.restore();

  // brand frame
  ctx.strokeStyle = hexAlpha(accent, 0.7);
  ctx.lineWidth = Math.max(2, w * 0.006);
  const m = w * 0.04;
  ctx.strokeRect(m, m, w - m * 2, h - m * 2);

  // wordmark
  ctx.fillStyle = "#F4F6FA";
  ctx.font = `600 ${Math.round(w * 0.028)}px Cinzel, serif`;
  ctx.fillText("THE CHRISTMAN AI PROJECT", m * 1.4, m * 2.2);

  ctx.fillStyle = accent;
  ctx.font = `700 ${Math.round(w * 0.055)}px Cinzel, serif`;
  const title = wrapText(ctx, opts.prompt.slice(0, 120) || "Untitled Frame", w - m * 3);
  let ty = h * 0.42;
  for (const line of title.slice(0, 4)) {
    ctx.fillText(line, m * 1.4, ty);
    ty += w * 0.065;
  }

  ctx.fillStyle = "#8A93A4";
  ctx.font = `500 ${Math.round(w * 0.022)}px Inter, sans-serif`;
  ctx.fillText(
    `${opts.style.toUpperCase()}  ·  ${opts.being.toUpperCase()}  ·  ${PLATFORMS[opts.platform].res}`,
    m * 1.4,
    h - m * 1.8,
  );

  ctx.fillStyle = hexAlpha(a2, 0.9);
  ctx.font = `500 ${Math.round(w * 0.018)}px JetBrains Mono, monospace`;
  ctx.fillText(`CHRISTMAN STUDIO ENGINE  ·  seed ${seed}`, m * 1.4, h - m * 1.1);

  return canvas.toDataURL("image/png");
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function hexAlpha(hex: string, a: number) {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${a})`;
}

export function synthesizeToneWav(opts: {
  seconds?: number;
  baseHz?: number;
  emotion?: string;
  dims?: VoiceDimensions;
}): string {
  const seconds = opts.seconds ?? 1.6;
  const sampleRate = 22050;
  const n = Math.floor(sampleRate * seconds);
  const base = opts.baseHz ?? 180;
  const dims = opts.dims;
  const porosity = dims?.porosity ?? 0.3;
  const cadence = dims?.cadence ?? 0.5;
  const timbre = dims?.timbre ?? 0.5;

  const samples = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / sampleRate;
    const env = Math.min(1, t * 8) * Math.min(1, (seconds - t) * 4);
    const vibrato = 1 + 0.012 * Math.sin(2 * Math.PI * (4 + cadence * 2) * t);
    const f1 = base * vibrato;
    const f2 = base * (1.5 + timbre * 0.5);
    const f3 = base * (2.2 + porosity * 0.4);
    let s =
      0.55 * Math.sin(2 * Math.PI * f1 * t) +
      0.28 * Math.sin(2 * Math.PI * f2 * t) +
      0.12 * Math.sin(2 * Math.PI * f3 * t);
    // breath noise for porosity
    s += (Math.random() * 2 - 1) * porosity * 0.08;
    samples[i] = s * env * 0.45;
  }
  return floatToWavDataUrl(samples, sampleRate);
}

export function synthesizeMusicLoop(opts: { theme: VideoTheme; seconds?: number }): string {
  const seconds = opts.seconds ?? 4;
  const sampleRate = 22050;
  const n = Math.floor(sampleRate * seconds);
  const samples = new Float32Array(n);
  const roots =
    opts.theme === "steampunk"
      ? [110, 138.59, 164.81, 146.83]
      : opts.theme === "cinema"
        ? [98, 123.47, 146.83, 174.61]
        : opts.theme === "high_contrast"
          ? [130.81, 164.81, 196, 246.94]
          : [120, 150, 180, 200];

  for (let i = 0; i < n; i++) {
    const t = i / sampleRate;
    const beat = Math.floor(t * 2) % roots.length;
    const f = roots[beat]!;
    const pad =
      0.2 * Math.sin(2 * Math.PI * f * t) +
      0.12 * Math.sin(2 * Math.PI * f * 1.5 * t) +
      0.08 * Math.sin(2 * Math.PI * f * 2 * t);
    const tick = Math.abs(Math.sin(Math.PI * t * 2)) ** 12 * 0.15;
    const env = 0.7 + 0.3 * Math.sin(2 * Math.PI * 0.25 * t);
    samples[i] = (pad + tick) * env * 0.35;
  }
  return floatToWavDataUrl(samples, sampleRate);
}

function floatToWavDataUrl(samples: Float32Array, sampleRate: number) {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  writeStr(view, 0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  writeStr(view, 8, "WAVE");
  writeStr(view, 12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(view, 36, "data");
  view.setUint32(40, samples.length * 2, true);
  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]!));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]!);
  return `data:audio/wav;base64,${btoa(binary)}`;
}

function writeStr(view: DataView, offset: number, str: string) {
  for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
}

export async function renderVideoStillSequence(opts: {
  title: string;
  being: BeingId;
  theme: VideoTheme;
  captionStyle: CaptionStyle;
  frames?: number;
  imageUrl?: string;
}): Promise<{ posterUrl: string; frames: string[]; durationSec: number }> {
  const frames = opts.frames ?? 8;
  const w = 960;
  const h = 540;
  const urls: string[] = [];
  const accent = beingAccent(opts.being);
  const themeBg =
    opts.theme === "steampunk"
      ? "#0B0E14"
      : opts.theme === "cinema"
        ? "#08090C"
        : opts.theme === "high_contrast"
          ? "#000000"
          : "#11151D";

  let bgImg: HTMLImageElement | null = null;
  if (opts.imageUrl) {
    bgImg = await loadImage(opts.imageUrl);
  }

  for (let i = 0; i < frames; i++) {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = themeBg;
    ctx.fillRect(0, 0, w, h);

    if (bgImg) {
      ctx.globalAlpha = 0.55;
      // ken burns
      const scale = 1 + i * 0.015;
      const sw = w * scale;
      const sh = h * scale;
      ctx.drawImage(bgImg, (w - sw) / 2 - i * 2, (h - sh) / 2, sw, sh);
      ctx.globalAlpha = 1;
    } else {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, hexAlpha(accent, 0.25));
      g.addColorStop(1, themeBg);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }

    // lower third
    ctx.fillStyle = "rgba(5,6,10,0.72)";
    ctx.fillRect(0, h - 120, w, 120);
    ctx.fillStyle = accent;
    ctx.fillRect(0, h - 120, 6, 120);

    ctx.fillStyle = "#F4F6FA";
    ctx.font = `700 28px Cinzel, serif`;
    ctx.fillText(opts.title.slice(0, 48) || "Christman Cut", 28, h - 68);

    const caption =
      opts.captionStyle === "kids_large"
        ? "You are safe. We are learning together."
        : opts.captionStyle === "dyslexia_friendly"
          ? "Take it one breath at a time."
          : "Dignity. Connection. Protection. Freedom.";

    ctx.fillStyle =
      opts.captionStyle === "high_contrast" || opts.captionStyle === "kids_large"
        ? "#F5A623"
        : "#C7CDD9";
    ctx.font =
      opts.captionStyle === "kids_large"
        ? `700 22px Inter, sans-serif`
        : `600 16px Inter, sans-serif`;
    ctx.fillText(caption, 28, h - 34);

    ctx.fillStyle = "#8A93A4";
    ctx.font = `500 12px JetBrains Mono, monospace`;
    ctx.fillText(
      `CVE STUDIO ENGINE  ·  ${opts.theme}  ·  frame ${i + 1}/${frames}  ·  ${opts.being}`,
      28,
      28,
    );

    urls.push(canvas.toDataURL("image/jpeg", 0.85));
  }

  return { posterUrl: urls[0]!, frames: urls, durationSec: frames * 0.5 };
}

function loadImage(url: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Failed to load image for video compose"));
    img.src = url;
  });
}

export function speakBrowser(text: string, being: BeingId): { engine: string; ok: boolean } {
  if (typeof window === "undefined" || !window.speechSynthesis) {
    return { engine: "none", ok: false };
  }
  const u = new SpeechSynthesisUtterance(text);
  u.rate = being === "alphawolf" ? 0.85 : being === "inferno" ? 0.9 : 1;
  u.pitch = being === "aegis" ? 1.1 : being === "derek" ? 0.95 : 1;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
  return { engine: "browser_speech_synthesis", ok: true };
}

export function analyzeToneFromText(text: string) {
  const lower = text.toLowerCase();
  let emotion = "neutral";
  let tonescore = 0.55;
  if (/love|safe|together|hope|dignity/.test(lower)) {
    emotion = "warm";
    tonescore = 0.88;
  } else if (/help|urgent|now|danger/.test(lower)) {
    emotion = "urgent";
    tonescore = 0.42;
  } else if (/calm|breath|slow|ground/.test(lower)) {
    emotion = "grounding";
    tonescore = 0.79;
  } else if (/curious|wonder|how|why/.test(lower)) {
    emotion = "curious";
    tonescore = 0.7;
  }
  return {
    emotion,
    tonescore,
    personality: emotion === "warm" ? "empathic" : emotion === "urgent" ? "protective" : "steady",
    engine: "studio_tone_engine",
  };
}

export function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}
