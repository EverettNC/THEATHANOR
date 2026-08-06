/**
 * The Sheath work canvas — paints product plate + Model A1 callouts.
 */

import {
  SHEATH_MODEL_A1,
  SHEATH_PHASES,
  SHEATH_PHYSICAL_SPECS,
  type SheathPhaseId,
} from "./architecture";

export type SheathCanvasMode = "product" | "blueprint" | "pitch";

export interface SheathCanvasState {
  phaseId: SheathPhaseId;
  mode: SheathCanvasMode;
  /** 0–1 zoom of the product plate */
  plateScale: number;
  showSpecs: boolean;
  showDimensions: boolean;
  upperText: string;
  lowerText: string;
  /** Override phase plate with patent/product still */
  plateOverride?: string | null;
}

const imgCache = new Map<string, HTMLImageElement>();

function loadImage(src: string): Promise<HTMLImageElement> {
  const hit = imgCache.get(src);
  if (hit?.complete && hit.naturalWidth) return Promise.resolve(hit);
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      imgCache.set(src, img);
      resolve(img);
    };
    img.onerror = () => reject(new Error(`Failed to load ${src}`));
    img.src = src;
  });
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function coverDraw(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  scale = 1,
) {
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  const ir = iw / ih;
  const tr = w / h;
  let dw: number;
  let dh: number;
  if (ir > tr) {
    dh = h * scale;
    dw = dh * ir;
  } else {
    dw = w * scale;
    dh = dw / ir;
  }
  const dx = x + (w - dw) / 2;
  const dy = y + (h - dh) / 2;
  ctx.drawImage(img, dx, dy, dw, dh);
}

export async function paintSheathCanvas(
  canvas: HTMLCanvasElement,
  state: SheathCanvasState,
): Promise<void> {
  const w = 1280;
  const h = 720;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const phase = SHEATH_PHASES.find((p) => p.id === state.phaseId) ?? SHEATH_PHASES[0]!;

  // Void background
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, "#04050a");
  bg.addColorStop(0.45, "#0a1018");
  bg.addColorStop(1, "#06080f");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Soft teal bloom
  const bloom = ctx.createRadialGradient(w * 0.55, h * 0.42, 40, w * 0.55, h * 0.42, 420);
  bloom.addColorStop(0, "rgba(31,200,184,0.12)");
  bloom.addColorStop(1, "rgba(31,200,184,0)");
  ctx.fillStyle = bloom;
  ctx.fillRect(0, 0, w, h);

  // Product plate frame
  const frame = { x: 48, y: 72, w: state.mode === "blueprint" ? 700 : 820, h: 560 };
  ctx.save();
  roundRect(ctx, frame.x, frame.y, frame.w, frame.h, 18);
  ctx.clip();
  ctx.fillStyle = "#0b0e14";
  ctx.fillRect(frame.x, frame.y, frame.w, frame.h);

  try {
    const img = await loadImage(state.plateOverride || phase.plate);
    coverDraw(ctx, img, frame.x, frame.y, frame.w, frame.h, state.plateScale);
  } catch {
    ctx.fillStyle = "#1a2230";
    ctx.fillRect(frame.x, frame.y, frame.w, frame.h);
    ctx.fillStyle = "#8791a3";
    ctx.font = "16px Inter, system-ui, sans-serif";
    ctx.fillText("Plate loading…", frame.x + 24, frame.y + 40);
  }

  // Film grain
  if (state.mode !== "blueprint") {
    ctx.globalAlpha = 0.04;
    for (let i = 0; i < 900; i++) {
      const gx = frame.x + Math.random() * frame.w;
      const gy = frame.y + Math.random() * frame.h;
      ctx.fillStyle = Math.random() > 0.5 ? "#fff" : "#000";
      ctx.fillRect(gx, gy, 1, 1);
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  // Frame stroke
  ctx.strokeStyle = "rgba(31,200,184,0.35)";
  ctx.lineWidth = 1.5;
  roundRect(ctx, frame.x, frame.y, frame.w, frame.h, 18);
  ctx.stroke();

  // Corner ticks
  ctx.strokeStyle = "rgba(31,200,184,0.7)";
  ctx.lineWidth = 2;
  const tick = 18;
  // TL
  ctx.beginPath();
  ctx.moveTo(frame.x + 12, frame.y + 12 + tick);
  ctx.lineTo(frame.x + 12, frame.y + 12);
  ctx.lineTo(frame.x + 12 + tick, frame.y + 12);
  ctx.stroke();
  // TR
  ctx.beginPath();
  ctx.moveTo(frame.x + frame.w - 12 - tick, frame.y + 12);
  ctx.lineTo(frame.x + frame.w - 12, frame.y + 12);
  ctx.lineTo(frame.x + frame.w - 12, frame.y + 12 + tick);
  ctx.stroke();
  // BL
  ctx.beginPath();
  ctx.moveTo(frame.x + 12, frame.y + frame.h - 12 - tick);
  ctx.lineTo(frame.x + 12, frame.y + frame.h - 12);
  ctx.lineTo(frame.x + 12 + tick, frame.y + frame.h - 12);
  ctx.stroke();
  // BR
  ctx.beginPath();
  ctx.moveTo(frame.x + frame.w - 12 - tick, frame.y + frame.h - 12);
  ctx.lineTo(frame.x + frame.w - 12, frame.y + frame.h - 12);
  ctx.lineTo(frame.x + frame.w - 12, frame.y + frame.h - 12 - tick);
  ctx.stroke();

  // Header bar
  ctx.fillStyle = "rgba(4,5,10,0.82)";
  ctx.fillRect(0, 0, w, 56);
  ctx.fillStyle = "#1fc8b8";
  ctx.font = "600 11px JetBrains Mono, ui-monospace, monospace";
  ctx.letterSpacing = "0.18em";
  ctx.fillText("THE SHEATH  ·  MODEL A1  ·  PROGRESSIVE COMPOUNDING ARCHITECTURE", 48, 34);
  ctx.letterSpacing = "0";
  ctx.fillStyle = "#e8a838";
  ctx.font = "600 11px JetBrains Mono, ui-monospace, monospace";
  ctx.fillText(phase.code, w - 120, 34);

  // Upper / lower type on plate
  if (state.upperText) {
    ctx.fillStyle = "rgba(4,5,10,0.55)";
    ctx.fillRect(frame.x + 16, frame.y + 16, frame.w - 32, 44);
    ctx.fillStyle = "#f3f5f9";
    ctx.font = "600 18px Cinzel, Georgia, serif";
    ctx.fillText(state.upperText, frame.x + 28, frame.y + 44);
  }
  if (state.lowerText) {
    ctx.fillStyle = "rgba(4,5,10,0.55)";
    ctx.fillRect(frame.x + 16, frame.y + frame.h - 60, frame.w - 32, 44);
    ctx.fillStyle = "#1fc8b8";
    ctx.font = "500 15px Inter, system-ui, sans-serif";
    ctx.fillText(state.lowerText, frame.x + 28, frame.y + frame.h - 32);
  }

  // Right rail — phase + specs
  const railX = frame.x + frame.w + 28;
  const railW = w - railX - 40;

  ctx.fillStyle = "#f3f5f9";
  ctx.font = "700 28px Cinzel, Georgia, serif";
  const titleLines = wrapText(ctx, phase.title, railW);
  let ty = 100;
  for (const line of titleLines) {
    ctx.fillText(line, railX, ty);
    ty += 34;
  }
  ctx.fillStyle = "#1fc8b8";
  ctx.font = "500 16px Inter, system-ui, sans-serif";
  ctx.fillText(phase.subtitle, railX, ty + 8);

  ctx.fillStyle = "#c5ccd8";
  ctx.font = "400 13px Inter, system-ui, sans-serif";
  const claimLines = wrapText(ctx, phase.claim, railW);
  let cy = ty + 40;
  for (const line of claimLines) {
    ctx.fillText(line, railX, cy);
    cy += 18;
  }

  if (state.showSpecs) {
    cy += 16;
    ctx.fillStyle = "#e8a838";
    ctx.font = "600 10px JetBrains Mono, ui-monospace, monospace";
    ctx.fillText("MODEL A1 BASELINE", railX, cy);
    cy += 18;
    for (const spec of SHEATH_PHYSICAL_SPECS) {
      if (cy > h - 80) break;
      ctx.fillStyle = "#8791a3";
      ctx.font = "500 10px Inter, system-ui, sans-serif";
      ctx.fillText(spec.label.toUpperCase(), railX, cy);
      cy += 14;
      ctx.fillStyle = "#1fc8b8";
      ctx.font = "700 15px Cinzel, Georgia, serif";
      const vLines = wrapText(ctx, spec.value, railW);
      for (const vl of vLines) {
        ctx.fillText(vl, railX, cy);
        cy += 18;
      }
      cy += 10;
    }
  }

  // Dimension overlays on plate (blueprint-ish)
  if (state.showDimensions) {
    ctx.save();
    ctx.strokeStyle = "rgba(232,168,56,0.85)";
    ctx.fillStyle = "rgba(232,168,56,0.95)";
    ctx.lineWidth = 1.25;
    ctx.font = "600 11px JetBrains Mono, ui-monospace, monospace";

    // Circumference callout — mid plate horizontal
    const dY = frame.y + frame.h * 0.72;
    ctx.beginPath();
    ctx.moveTo(frame.x + 40, dY);
    ctx.lineTo(frame.x + frame.w - 40, dY);
    ctx.stroke();
    // end caps
    ctx.beginPath();
    ctx.moveTo(frame.x + 40, dY - 6);
    ctx.lineTo(frame.x + 40, dY + 6);
    ctx.moveTo(frame.x + frame.w - 40, dY - 6);
    ctx.lineTo(frame.x + frame.w - 40, dY + 6);
    ctx.stroke();
    ctx.fillText("Ø INNER 13.0–15.0 in", frame.x + 48, dY - 10);

    // Thickness vertical
    const tX = frame.x + frame.w * 0.88;
    ctx.beginPath();
    ctx.moveTo(tX, frame.y + frame.h * 0.28);
    ctx.lineTo(tX, frame.y + frame.h * 0.55);
    ctx.stroke();
    ctx.fillText("0.65 in MATRIX", tX - 100, frame.y + frame.h * 0.4);

    // Lower anchor
    const aY = frame.y + frame.h * 0.88;
    ctx.beginPath();
    ctx.moveTo(frame.x + frame.w * 0.25, aY);
    ctx.lineTo(frame.x + frame.w * 0.75, aY);
    ctx.stroke();
    ctx.fillText("LOWER ANCHOR 4.5 in FLARE", frame.x + frame.w * 0.28, aY + 16);
    ctx.restore();
  }

  // Footer
  ctx.fillStyle = "rgba(4,5,10,0.85)";
  ctx.fillRect(0, h - 40, w, 40);
  ctx.fillStyle = "#8791a3";
  ctx.font = "500 10px JetBrains Mono, ui-monospace, monospace";
  ctx.fillText(
    `${SHEATH_MODEL_A1.name}  ·  DIELECTRIC PLATINUM-CURE  ·  SYNAPTIC WEB  ·  ${phase.code}`,
    48,
    h - 16,
  );
  ctx.fillStyle = "#1fc8b8";
  ctx.fillText("CHRISTMAN", w - 120, h - 16);
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let cur = "";
  for (const word of words) {
    const test = cur ? `${cur} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && cur) {
      lines.push(cur);
      cur = word;
    } else {
      cur = test;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

export function sheathCanvasToDataUrl(canvas: HTMLCanvasElement): string {
  return canvas.toDataURL("image/png");
}
