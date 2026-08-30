/**
 * Load project `.env` into process.env for server fns.
 * Vite does not put NVIDIA_API_KEY / XAI_API_KEY on process.env by default.
 * Never import this from client code.
 */

import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

let loaded = false;

export function ensureServerEnv(): void {
  if (loaded) return;
  loaded = true;

  // Common roots: cwd when vite runs is project root
  const candidates = [
    resolve(process.cwd(), ".env"),
    resolve(process.cwd(), ".env.local"),
  ];

  for (const file of candidates) {
    if (!existsSync(file)) continue;
    try {
      const text = readFileSync(file, "utf8");
      for (const raw of text.split("\n")) {
        const line = raw.trim();
        if (!line || line.startsWith("#")) continue;
        const eq = line.indexOf("=");
        if (eq < 0) continue;
        const key = line.slice(0, eq).trim();
        if (!key || process.env[key] !== undefined) continue;
        let val = line.slice(eq + 1).trim();
        if (
          (val.startsWith('"') && val.endsWith('"')) ||
          (val.startsWith("'") && val.endsWith("'"))
        ) {
          val = val.slice(1, -1);
        }
        process.env[key] = val;
      }
    } catch {
      /* ignore unreadable env */
    }
  }
}

/** Strip junk from pasted keys; reject placeholder $VAR forms. */
export function sanitizeApiKey(raw: string | undefined | null): string | undefined {
  if (!raw) return undefined;
  let k = raw.trim();
  if (
    (k.startsWith('"') && k.endsWith('"')) ||
    (k.startsWith("'") && k.endsWith("'"))
  ) {
    k = k.slice(1, -1).trim();
  }
  // User left the template placeholder
  if (
    !k ||
    k === "$NVIDIA_API_KEY" ||
    k === "$XAI_API_KEY" ||
    k === "$NEBIUS_API_KEY" ||
    k === "$ANTHROPIC_API_KEY" ||
    k === "$OPUS5_API_KEY" ||
    k.startsWith("$")
  ) {
    return undefined;
  }
  return k;
}
