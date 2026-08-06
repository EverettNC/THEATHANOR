/**
 * CapCut-class timeline → real WebM export (canvas + MediaRecorder).
 */

import type { EditorClip, EditorProject, FxId } from "./editor-types";
import { projectDuration } from "./editor-types";

function loadImage(url: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("media load failed"));
    img.src = url;
  });
}

function applyFx(ctx: CanvasRenderingContext2D, w: number, h: number, fx: FxId) {
  if (fx === "none") return;
  if (fx === "vignette") {
    const g = ctx.createRadialGradient(w / 2, h / 2, h * 0.2, w / 2, h / 2, h * 0.75);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(1, "rgba(0,0,0,0.55)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
  if (fx === "teal_amber") {
    ctx.fillStyle = "rgba(31,200,184,0.12)";
    ctx.fillRect(0, 0, w, h);
    const g = ctx.createLinearGradient(0, h, w, 0);
    g.addColorStop(0, "rgba(232,168,56,0.14)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
  if (fx === "high_contrast") {
    ctx.fillStyle = "rgba(0,0,0,0.15)";
    ctx.fillRect(0, 0, w, h);
  }
  if (fx === "hope_glow") {
    const g = ctx.createRadialGradient(w * 0.3, h * 0.2, 0, w * 0.3, h * 0.2, h * 0.6);
    g.addColorStop(0, "rgba(91,232,129,0.18)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
  if (fx === "clinical_clean") {
    ctx.fillStyle = "rgba(200,210,220,0.08)";
    ctx.fillRect(0, 0, w, h);
  }
  if (fx === "grain") {
    const img = ctx.getImageData(0, 0, w, h);
    const d = img.data;
    for (let i = 0; i < d.length; i += 16) {
      const n = (Math.random() - 0.5) * 28;
      d[i] = Math.min(255, Math.max(0, d[i]! + n));
      d[i + 1] = Math.min(255, Math.max(0, d[i + 1]! + n));
      d[i + 2] = Math.min(255, Math.max(0, d[i + 2]! + n));
    }
    ctx.putImageData(img, 0, 0);
  }
  if (fx === "blur_soft") {
    ctx.fillStyle = "rgba(255,255,255,0.04)";
    ctx.fillRect(0, 0, w, h);
  }
}

function activeClips(clips: EditorClip[], t: number, track: EditorClip["track"]) {
  return clips.filter(
    (c) => c.track === track && t >= c.start && t < c.start + c.duration / c.speed,
  );
}

function transitionAlpha(clip: EditorClip, t: number): number {
  const local = t - clip.start;
  const dur = clip.duration / clip.speed;
  let a = clip.opacity;
  if (clip.transitionIn !== "none" && local < 0.4) {
    a *= local / 0.4;
  }
  if (clip.transitionOut !== "none" && local > dur - 0.4) {
    a *= Math.max(0, (dur - local) / 0.4);
  }
  return a;
}

export async function renderEditorFrame(
  project: EditorProject,
  t: number,
  canvas: HTMLCanvasElement,
  imageCache: Map<string, HTMLImageElement>,
) {
  const ctx = canvas.getContext("2d")!;
  const { width: w, height: h } = project;
  canvas.width = w;
  canvas.height = h;
  ctx.fillStyle = "#05060A";
  ctx.fillRect(0, 0, w, h);

  const vClips = activeClips(project.clips, t, "video");
  for (const clip of vClips) {
    if (clip.media === "image" || clip.media === "video") {
      let img = imageCache.get(clip.src);
      if (!img) {
        try {
          img = await loadImage(clip.src);
          imageCache.set(clip.src, img);
        } catch {
          continue;
        }
      }
      const a = transitionAlpha(clip, t);
      ctx.save();
      ctx.globalAlpha = a;
      // cover fit
      const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
      const dw = img.naturalWidth * scale;
      const dh = img.naturalHeight * scale;
      let dx = (w - dw) / 2;
      let dy = (h - dh) / 2;
      const local = t - clip.start;
      if (clip.transitionIn === "zoom") {
        const z = 1 + (1 - Math.min(1, local / 0.4)) * 0.08;
        ctx.translate(w / 2, h / 2);
        ctx.scale(z, z);
        ctx.translate(-w / 2, -h / 2);
      }
      if (clip.transitionIn === "slide_left") {
        dx += (1 - Math.min(1, local / 0.4)) * w * 0.3;
      }
      if (clip.transitionIn === "slide_up") {
        dy += (1 - Math.min(1, local / 0.4)) * h * 0.25;
      }
      ctx.drawImage(img, dx, dy, dw, dh);
      applyFx(ctx, w, h, clip.fx);
      ctx.restore();
    }
  }

  const tClips = activeClips(project.clips, t, "text");
  for (const clip of tClips) {
    const text = clip.text || clip.label;
    const a = transitionAlpha(clip, t);
    ctx.save();
    ctx.globalAlpha = a;
    // caption bar
    ctx.fillStyle = "rgba(5,6,10,0.72)";
    ctx.fillRect(0, h - 110, w, 110);
    ctx.fillStyle = "#1FC8B8";
    ctx.fillRect(0, h - 110, 6, 110);
    ctx.fillStyle = "#F4F6FA";
    const size =
      clip.captionStyle === "kids_large"
        ? 42
        : clip.captionStyle === "cinema"
          ? 36
          : 28;
    ctx.font = `700 ${size}px Inter, system-ui, sans-serif`;
    ctx.fillText(text.slice(0, 64), 28, h - 48);
    ctx.restore();
  }

  // playhead chrome (not for export - caller can skip)
  return canvas;
}

export async function exportEditorWebm(
  project: EditorProject,
  onProgress?: (p: number) => void,
): Promise<string> {
  const canvas = document.createElement("canvas");
  canvas.width = project.width;
  canvas.height = project.height;
  const fps = project.fps;
  const duration = projectDuration(project.clips);
  const stream = canvas.captureStream(fps);
  const cache = new Map<string, HTMLImageElement>();

  // Audio mix from audio clips (best-effort first clip)
  let audioCtx: AudioContext | null = null;
  const audioClips = project.clips.filter((c) => c.track === "audio" && c.src);
  if (audioClips.length) {
    try {
      audioCtx = new AudioContext();
      const dest = audioCtx.createMediaStreamDestination();
      for (const clip of audioClips.slice(0, 3)) {
        const res = await fetch(clip.src);
        const buf = await res.arrayBuffer();
        const decoded = await audioCtx.decodeAudioData(buf.slice(0));
        const src = audioCtx.createBufferSource();
        src.buffer = decoded;
        src.playbackRate.value = clip.speed;
        const gain = audioCtx.createGain();
        gain.gain.value = clip.volume;
        src.connect(gain);
        gain.connect(dest);
        src.start(clip.start);
      }
      const track = dest.stream.getAudioTracks()[0];
      if (track) stream.addTrack(track);
    } catch {
      /* video only */
    }
  }

  const mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
    ? "video/webm;codecs=vp9"
    : "video/webm";
  const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 4_000_000 });
  const chunks: BlobPart[] = [];
  rec.ondataavailable = (e) => {
    if (e.data.size) chunks.push(e.data);
  };
  const done = new Promise<Blob>((resolve, reject) => {
    rec.onstop = () => resolve(new Blob(chunks, { type: mime }));
    rec.onerror = () => reject(new Error("export failed"));
  });

  rec.start(100);
  const frames = Math.ceil(duration * fps);
  for (let i = 0; i < frames; i++) {
    const t = i / fps;
    await renderEditorFrame(project, t, canvas, cache);
    onProgress?.(i / frames);
    await new Promise((r) => setTimeout(r, 1000 / fps));
  }
  rec.stop();
  const blob = await done;
  audioCtx?.close().catch(() => undefined);
  stream.getTracks().forEach((t) => t.stop());
  onProgress?.(1);
  return URL.createObjectURL(blob);
}
