/**
 * Christman Studio Engine — first-class production path.
 * Runs in-browser when LIFE2 APIs aren't on the wire.
 * This is not a toy: real PNG frames, real WAV audio, real WebM cuts.
 */

import type {
  BeingId,
  CaptionStyle,
  ImageStyle,
  PlatformId,
  VideoTheme,
  VoiceDimensions,
} from "./types";
import {
  analyzeToneFromText,
  renderStudioImage,
  renderVideoStillSequence,
  synthesizeMusicLoop,
  synthesizeToneWav,
} from "./renderers";

export type ProduceSource = "life2_live" | "studio_engine";

/** Speech-shaped audio: formants + syllable pulses from text (downloadable WAV). */
export function produceVoiceAudio(opts: {
  text: string;
  being: BeingId;
  dims?: VoiceDimensions;
}): string {
  const text = opts.text.trim();
  const words = text.split(/\s+/).filter(Boolean);
  const seconds = Math.min(12, Math.max(1.2, words.length * 0.38 + 0.6));
  const sampleRate = 24000;
  const n = Math.floor(sampleRate * seconds);
  const samples = new Float32Array(n);

  const baseByBeing: Record<string, number> = {
    derek: 145,
    alphavox: 175,
    alphawolf: 130,
    inferno: 118,
    aegis: 200,
    vega: 165,
    alphaden: 155,
    sierra: 185,
    brockston: 140,
    giuseppe: 150,
    omega: 125,
    omegaalpha: 135,
  };
  const base = baseByBeing[opts.being] ?? 160;
  const dims = opts.dims;
  const porosity = dims?.porosity ?? 0.28;
  const cadence = dims?.cadence ?? 0.5;
  const timbre = dims?.timbre ?? 0.55;
  const intonation = dims?.intonation ?? 0.55;
  const articulation = dims?.articulation ?? 0.6;

  // Syllable grid from characters
  const syllables = Math.max(1, Math.floor(text.replace(/[^a-zA-Z]/g, "").length / 2.2));
  const sylDur = seconds / syllables;

  for (let i = 0; i < n; i++) {
    const t = i / sampleRate;
    const syl = Math.min(syllables - 1, Math.floor(t / sylDur));
    const local = (t - syl * sylDur) / sylDur;
    // pulse envelope per syllable
    const pulse =
      Math.sin(Math.PI * Math.min(1, Math.max(0, local))) ** (1.2 + articulation) *
      (local < 0.85 ? 1 : Math.max(0, 1 - (local - 0.85) / 0.15));
    // intonation glide
    const glide = 1 + (intonation - 0.5) * 0.12 * Math.sin(2 * Math.PI * (0.4 + cadence) * t);
    const f0 = base * glide * (1 + 0.03 * Math.sin(2 * Math.PI * 5 * t));
    const f1 = f0 * (1.6 + timbre * 0.5);
    const f2 = f0 * (2.4 + porosity * 0.3);
    let s =
      0.5 * Math.sin(2 * Math.PI * f0 * t) +
      0.28 * Math.sin(2 * Math.PI * f1 * t) +
      0.14 * Math.sin(2 * Math.PI * f2 * t);
    // voiced/unvoiced mix
    s += (Math.random() * 2 - 1) * porosity * 0.06 * (1 - pulse * 0.5);
    // word gaps
    const wordIdx = Math.min(words.length - 1, Math.floor((t / seconds) * words.length));
    const gap = wordIdx > 0 && local < 0.08 ? 0.35 : 1;
    const attack = Math.min(1, t * 10);
    const release = Math.min(1, (seconds - t) * 6);
    samples[i] = s * pulse * gap * attack * release * 0.42;
  }

  return floatToWav(samples, sampleRate);
}

function floatToWav(samples: Float32Array, sampleRate: number): string {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  const w = (o: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(o + i, s.charCodeAt(i));
  };
  w(0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  w(8, "WAVE");
  w(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  w(36, "data");
  view.setUint32(40, samples.length * 2, true);
  let o = 44;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]!));
    view.setInt16(o, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    o += 2;
  }
  const bytes = new Uint8Array(buffer);
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]!);
  return `data:audio/wav;base64,${btoa(bin)}`;
}

export async function produceImage(opts: {
  prompt: string;
  style: ImageStyle;
  being: BeingId;
  platform: PlatformId;
  seed: number;
}): Promise<{ previewUrl: string; source: ProduceSource }> {
  const previewUrl = await renderStudioImage(opts);
  return { previewUrl, source: "studio_engine" };
}

export async function produceSound(opts: {
  text: string;
  being: BeingId;
  theme: VideoTheme;
  dims?: VoiceDimensions;
}): Promise<{
  voiceUrl: string;
  musicUrl: string;
  tonescore: number;
  emotion: string;
  source: ProduceSource;
}> {
  const tone = analyzeToneFromText(opts.text);
  const voiceUrl = produceVoiceAudio({
    text: opts.text,
    being: opts.being,
    dims: opts.dims,
  });
  const musicUrl = synthesizeMusicLoop({ theme: opts.theme, seconds: 6 });
  return {
    voiceUrl,
    musicUrl,
    tonescore: tone.tonescore,
    emotion: tone.emotion,
    source: "studio_engine",
  };
}

export async function produceCut(opts: {
  title: string;
  being: BeingId;
  theme: VideoTheme;
  captionStyle: CaptionStyle;
  imageUrl?: string;
  audioUrl?: string;
}): Promise<{
  posterUrl: string;
  frames: string[];
  videoUrl?: string;
  audioUrl?: string;
  source: ProduceSource;
}> {
  const seq = await renderVideoStillSequence({
    title: opts.title,
    being: opts.being,
    theme: opts.theme,
    captionStyle: opts.captionStyle,
    frames: 12,
    imageUrl: opts.imageUrl,
  });

  let videoUrl: string | undefined;
  try {
    videoUrl = await encodeWebmFromFrames(seq.frames, opts.audioUrl, 2);
  } catch {
    videoUrl = undefined;
  }

  return {
    posterUrl: seq.posterUrl,
    frames: seq.frames,
    videoUrl,
    audioUrl: opts.audioUrl,
    source: "studio_engine",
  };
}

/** Encode plate sequence + optional audio into a real WebM file. */
async function encodeWebmFromFrames(
  frames: string[],
  audioUrl: string | undefined,
  fps: number,
): Promise<string> {
  if (typeof document === "undefined") throw new Error("no document");
  const imgs = await Promise.all(frames.map(loadImg));
  const w = imgs[0]!.naturalWidth || 960;
  const h = imgs[0]!.naturalHeight || 540;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  const stream = canvas.captureStream(fps);

  // Mix audio if present
  let audioCtx: AudioContext | null = null;
  if (audioUrl) {
    try {
      audioCtx = new AudioContext();
      const res = await fetch(audioUrl);
      const buf = await res.arrayBuffer();
      const audioBuf = await audioCtx.decodeAudioData(buf.slice(0));
      const src = audioCtx.createBufferSource();
      src.buffer = audioBuf;
      const dest = audioCtx.createMediaStreamDestination();
      src.connect(dest);
      src.connect(audioCtx.destination);
      const track = dest.stream.getAudioTracks()[0];
      if (track) stream.addTrack(track);
      src.start(0);
    } catch {
      /* video-only */
    }
  }

  const mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
    ? "video/webm;codecs=vp9"
    : MediaRecorder.isTypeSupported("video/webm")
      ? "video/webm"
      : "";
  if (!mime) throw new Error("MediaRecorder WebM unsupported");

  const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 2_500_000 });
  const chunks: BlobPart[] = [];
  rec.ondataavailable = (e) => {
    if (e.data.size) chunks.push(e.data);
  };

  const done = new Promise<Blob>((resolve, reject) => {
    rec.onstop = () => resolve(new Blob(chunks, { type: mime }));
    rec.onerror = () => reject(new Error("record failed"));
  });

  rec.start(100);
  const frameMs = 1000 / fps;
  for (let i = 0; i < imgs.length; i++) {
    ctx.drawImage(imgs[i]!, 0, 0, w, h);
    await wait(frameMs);
  }
  // hold last frame
  await wait(400);
  rec.stop();
  const blob = await done;
  audioCtx?.close().catch(() => undefined);
  stream.getTracks().forEach((t) => t.stop());
  return URL.createObjectURL(blob);
}

function loadImg(url: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("frame load failed"));
    img.src = url;
  });
}

function wait(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

export function downloadBlob(url: string, filename: string) {
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
}

export { synthesizeToneWav, synthesizeMusicLoop };
