/**
 * Full-quality consult vault.
 * 8K stills, productions, HTML — live in IndexedDB, not localStorage.
 * The fifth stream is the room; these are the objects of attention inside it.
 */

const DB = "athanor-consult-vault-v1";
const STORE = "blobs";

export type ArtifactKind = "image" | "video" | "audio" | "html" | "code" | "file";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export function kindFromFile(file: File): ArtifactKind {
  if (file.type.startsWith("image/")) return "image";
  if (file.type.startsWith("video/")) return "video";
  if (file.type.startsWith("audio/")) return "audio";
  if (file.type === "text/html" || /\.html?$/i.test(file.name)) return "html";
  if (
    /\.(py|cu|c|h|hpp|ts|tsx|js|jsx|rs|go|md|txt|json|toml|yml|yaml|shader|glsl)$/i.test(
      file.name,
    ) ||
    file.type.startsWith("text/") ||
    file.type.includes("python")
  ) {
    return "code";
  }
  return "file";
}

export function isReadableSource(name: string, mime?: string, kind?: ArtifactKind): boolean {
  if (kind === "code" || kind === "html") return true;
  if (mime && (mime.startsWith("text/") || mime.includes("python"))) return true;
  return /\.(py|cu|c|h|hpp|ts|tsx|js|jsx|rs|go|md|txt|json|toml|yml|yaml)$/i.test(name);
}

export async function vaultPut(id: string, blob: Blob): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(blob, id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export async function vaultGet(id: string): Promise<Blob | null> {
  const db = await openDb();
  const blob = await new Promise<Blob | null>((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    const req = tx.objectStore(STORE).get(id);
    req.onsuccess = () => resolve((req.result as Blob) ?? null);
    req.onerror = () => reject(req.error);
  });
  db.close();
  return blob;
}

export async function vaultDelete(id: string): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export function bytesLabel(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  if (n < 1024 * 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(1)} MB`;
  return `${(n / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}
