/**
 * Image Lab — CapCut / production-grade composition.
 * Screen blend, upper + lower type, grade, crop — the moves Everett just used.
 */

export type BlendMode =
  | "normal"
  | "screen"
  | "multiply"
  | "overlay"
  | "soft-light"
  | "lighten"
  | "darken"
  | "color-dodge";

export interface ImageAdjust {
  brightness: number;
  contrast: number;
  saturate: number;
  warmth: number;
  vignette: number;
  grain: number;
  blur: number;
}

export const DEFAULT_ADJUST: ImageAdjust = {
  brightness: 0,
  contrast: 0,
  saturate: 0,
  warmth: 0,
  vignette: 0,
  grain: 0,
  blur: 0,
};

export const BLEND_MODES: { id: BlendMode; label: string; hint: string }[] = [
  { id: "normal", label: "Normal", hint: "Straight overlay" },
  { id: "screen", label: "Screen", hint: "CapCut screen — lifts light" },
  { id: "multiply", label: "Multiply", hint: "Darken / depth" },
  { id: "overlay", label: "Overlay", hint: "Contrast punch" },
  { id: "soft-light", label: "Soft light", hint: "Gentle grade" },
  { id: "lighten", label: "Lighten", hint: "Keep brighter pixels" },
  { id: "darken", label: "Darken", hint: "Keep darker pixels" },
  { id: "color-dodge", label: "Color dodge", hint: "Hot glow" },
];

export interface TextLayer {
  text: string;
  zone: "upper" | "lower" | "center";
  color: string;
  size: number; // relative 0.02–0.1 of width
  bold?: boolean;
  bar?: boolean; // dim bar behind text
}

export async function loadImageEl(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("image load failed"));
    img.src = url;
  });
}

function canvasBlend(mode: BlendMode): GlobalCompositeOperation {
  const map: Record<BlendMode, GlobalCompositeOperation> = {
    normal: "source-over",
    screen: "screen",
    multiply: "multiply",
    overlay: "overlay",
    "soft-light": "soft-light",
    lighten: "lighten",
    darken: "darken",
    "color-dodge": "color-dodge",
  };
  return map[mode];
}

function drawWrapped(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxW: number,
  lineH: number,
) {
  const words = text.split(/\s+/);
  let line = "";
  let cy = y;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, cy);
      line = w;
      cy += lineH;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, cy);
  return cy;
}

function paintTextLayers(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  layers: TextLayer[],
) {
  for (const layer of layers) {
    if (!layer.text.trim()) continue;
    const size = Math.max(14, Math.round(w * (layer.size || 0.045)));
    const pad = w * 0.06;
    const maxW = w - pad * 2;
    ctx.font = `${layer.bold === false ? "600" : "700"} ${size}px Inter, system-ui, sans-serif`;
    const metrics = ctx.measureText(layer.text.slice(0, 40));
    const approxLines = Math.max(1, Math.ceil(metrics.width / maxW));
    const blockH = approxLines * size * 1.25 + size * 0.8;

    let top = h * 0.5;
    if (layer.zone === "upper") top = h * 0.06;
    if (layer.zone === "lower") top = h - blockH - h * 0.06;
    if (layer.zone === "center") top = h * 0.42;

    if (layer.bar) {
      ctx.fillStyle = "rgba(5,6,10,0.55)";
      ctx.fillRect(0, top - size * 0.4, w, blockH + size * 0.3);
    }

    ctx.fillStyle = layer.color || "#F4F6FA";
    drawWrapped(ctx, layer.text, pad, top + size, maxW, size * 1.25);
  }
}

export async function applyImageAdjust(
  sourceUrl: string,
  adj: ImageAdjust,
  textOverlay?: { text: string; color: string; size: number },
): Promise<string> {
  const layers: TextLayer[] = textOverlay?.text
    ? [
        {
          text: textOverlay.text,
          zone: "lower",
          color: textOverlay.color || "#F4F6FA",
          size: (textOverlay.size || 36) / 800,
          bar: true,
        },
      ]
    : [];
  return composeImage({
    baseUrl: sourceUrl,
    adj,
    texts: layers,
  });
}

export async function composeImage(opts: {
  baseUrl: string;
  overlayUrl?: string | null;
  blend?: BlendMode;
  overlayOpacity?: number; // 0–1
  adj?: ImageAdjust;
  texts?: TextLayer[];
}): Promise<string> {
  const adj = opts.adj ?? DEFAULT_ADJUST;
  const base = await loadImageEl(opts.baseUrl);
  const canvas = document.createElement("canvas");
  canvas.width = base.naturalWidth || base.width;
  canvas.height = base.naturalHeight || base.height;
  const ctx = canvas.getContext("2d")!;
  const w = canvas.width;
  const h = canvas.height;

  const b = 1 + adj.brightness / 100;
  const c = 1 + adj.contrast / 100;
  const s = 1 + adj.saturate / 100;
  ctx.filter = `brightness(${b}) contrast(${c}) saturate(${s}) blur(${adj.blur}px)`;
  ctx.drawImage(base, 0, 0, w, h);
  ctx.filter = "none";

  // CapCut-style overlay with blend (Screen is the move you used)
  if (opts.overlayUrl) {
    try {
      const over = await loadImageEl(opts.overlayUrl);
      ctx.save();
      ctx.globalAlpha = opts.overlayOpacity ?? 1;
      ctx.globalCompositeOperation = canvasBlend(opts.blend ?? "screen");
      // cover fit
      const scale = Math.max(w / over.naturalWidth, h / over.naturalHeight);
      const dw = over.naturalWidth * scale;
      const dh = over.naturalHeight * scale;
      ctx.drawImage(over, (w - dw) / 2, (h - dh) / 2, dw, dh);
      ctx.restore();
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
    } catch {
      /* skip bad overlay */
    }
  }

  if (adj.warmth !== 0) {
    ctx.fillStyle =
      adj.warmth > 0
        ? `rgba(232,168,56,${Math.abs(adj.warmth) / 280})`
        : `rgba(77,163,255,${Math.abs(adj.warmth) / 280})`;
    ctx.fillRect(0, 0, w, h);
  }

  if (adj.vignette > 0) {
    const g = ctx.createRadialGradient(w / 2, h / 2, h * 0.2, w / 2, h / 2, h * 0.75);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(1, `rgba(0,0,0,${adj.vignette / 120})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  if (adj.grain > 0) {
    const id = ctx.getImageData(0, 0, w, h);
    const d = id.data;
    const strength = adj.grain * 0.6;
    for (let i = 0; i < d.length; i += 12) {
      const n = (Math.random() - 0.5) * strength;
      d[i] = Math.min(255, Math.max(0, d[i]! + n));
      d[i + 1] = Math.min(255, Math.max(0, d[i + 1]! + n));
      d[i + 2] = Math.min(255, Math.max(0, d[i + 2]! + n));
    }
    ctx.putImageData(id, 0, 0);
  }

  if (opts.texts?.length) {
    paintTextLayers(ctx, w, h, opts.texts);
  }

  return canvas.toDataURL("image/png");
}

export async function cropImage(
  sourceUrl: string,
  crop: { x: number; y: number; w: number; h: number },
): Promise<string> {
  const img = await loadImageEl(sourceUrl);
  const sw = img.naturalWidth;
  const sh = img.naturalHeight;
  const canvas = document.createElement("canvas");
  const cx = Math.floor(crop.x * sw);
  const cy = Math.floor(crop.y * sh);
  const cw = Math.floor(crop.w * sw);
  const ch = Math.floor(crop.h * sh);
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(img, cx, cy, cw, ch, 0, 0, cw, ch);
  return canvas.toDataURL("image/png");
}

export type AspectPreset = "original" | "1:1" | "4:5" | "9:16" | "16:9" | "1.91:1";

export async function reframeAspect(sourceUrl: string, aspect: AspectPreset): Promise<string> {
  if (aspect === "original") return sourceUrl;
  const img = await loadImageEl(sourceUrl);
  const ratios: Record<string, number> = {
    "1:1": 1,
    "4:5": 4 / 5,
    "9:16": 9 / 16,
    "16:9": 16 / 9,
    "1.91:1": 1.91,
  };
  const target = ratios[aspect] ?? 1;
  const sw = img.naturalWidth;
  const sh = img.naturalHeight;
  let cw = sw;
  let ch = sw / target;
  if (ch > sh) {
    ch = sh;
    cw = sh * target;
  }
  const cx = (sw - cw) / 2;
  const cy = (sh - ch) / 2;
  return cropImage(sourceUrl, { x: cx / sw, y: cy / sh, w: cw / sw, h: ch / sh });
}
