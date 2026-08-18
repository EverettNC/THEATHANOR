import type { LabPhoto } from "./store";

const MAX_EDGE = 1600;
const MAX_PHOTOS = 4;

export async function blobToCritiqueJpeg(blob: Blob, name: string): Promise<LabPhoto> {
  const bitmap = await createImageBitmap(blob);
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not read that photo");
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  return { name, dataUrl: canvas.toDataURL("image/jpeg", 0.82) };
}

export async function blobToCritiqueJpeg(blob: Blob, name: string): Promise<LabPhoto> {
  const bitmap = await createImageBitmap(blob);
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not read that photo");
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  return { name, dataUrl: canvas.toDataURL("image/jpeg", 0.82) };
}

export async function fileToLabPhoto(file: File): Promise<LabPhoto> {
  const raw = await file.arrayBuffer();
  const blob = new Blob([raw], { type: file.type || "image/jpeg" });
  const bitmap = await createImageBitmap(blob);
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not read that photo");
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
  return { name: file.name || "photo.jpg", dataUrl };
}

export async function filesToLabPhotos(
  files: FileList | File[],
  already: LabPhoto[],
): Promise<LabPhoto[]> {
  const room = MAX_PHOTOS - already.length;
  const list = Array.from(files)
    .filter((f) => f.type.startsWith("image/"))
    .slice(0, room);
  const next: LabPhoto[] = [];
  for (const f of list) {
    next.push(await fileToLabPhoto(f));
  }
  return [...already, ...next].slice(0, MAX_PHOTOS);
}
