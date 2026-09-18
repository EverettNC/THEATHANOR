/**
 * Load env into process.env for server fns.
 * Vite does not put NVIDIA_API_KEY on process.env by default.
 * Everett seats NVIDIA as NVIDIA_NEMO_* in ~/.env — alias those names.
 * Never import this from client code. Never log values.
 */

import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { resolve } from "node:path";

let loaded = false;
let nvidiaSource: string | null = null;
const shellSeated = new Set<string>();

function alreadySeated(key: string): boolean {
  return Boolean(sanitizeApiKey(process.env[key]));
}

function applyFile(file: string) {
  if (!existsSync(file)) return;
  try {
    const text = readFileSync(file, "utf8");
    for (const raw of text.split("\n")) {
      const line = raw.trim();
      if (!line || line.startsWith("#")) continue;
      const eq = line.indexOf("=");
      if (eq < 0) continue;
      const key = line.slice(0, eq).trim();
      if (!key || shellSeated.has(key)) continue;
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

function fill(target: string, value: string | undefined, source: string) {
  if (!value) return;
  if (alreadySeated(target)) return;
  process.env[target] = value;
  if (target === "NVIDIA_API_KEY") nvidiaSource = source;
}

function nimBaseUrl(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  return raw.replace(/\/+$/, "").replace(/\/chat\/completions$/i, "");
}

/** Map Everett's seated NVIDIA_NEMO_* names onto the Conductor slots. */
function applyNvidiaAliases(): void {
  const nemo = sanitizeApiKey(process.env.NVIDIA_NEMO_API_KEY);
  const kimi = sanitizeApiKey(process.env.NVIDIA_KIMI_API_KEY);
  const gemma = sanitizeApiKey(process.env.NVIDIA_GEMMA_API_KEY);

  fill("NVIDIA_API_KEY", nemo, "NVIDIA_NEMO_API_KEY");
  fill("NVIDIA_API_KEY", kimi, "NVIDIA_KIMI_API_KEY");
  fill("NVIDIA_API_KEY", gemma, "NVIDIA_GEMMA_API_KEY");
  if (alreadySeated("NVIDIA_API_KEY") && !nvidiaSource) {
    nvidiaSource = "NVIDIA_API_KEY";
  }

  fill("NVIDIA_BASE_URL", nimBaseUrl(process.env.NVIDIA_NEMO_BASE_URL), "NVIDIA_NEMO_BASE_URL");
  fill("NVIDIA_BASE_URL", nimBaseUrl(process.env.NVIDIA_CHAT_URL), "NVIDIA_CHAT_URL");
  fill("NVIDIA_MODEL", process.env.NVIDIA_NEMO_MODEL?.trim(), "NVIDIA_NEMO_MODEL");
  fill("NVIDIA_MAX_TOKENS", process.env.NVIDIA_NEMO_MAX_TOKENS?.trim(), "NVIDIA_NEMO_MAX_TOKENS");

  if (!process.env.NVIDIA_THINKING) {
    const extra = process.env.NVIDIA_NEMO_EXTRA_BODY ?? "";
    if (/enable_thinking["']?\s*:\s*true/i.test(extra)) {
      process.env.NVIDIA_THINKING = "on";
    }
  }
}

export function ensureServerEnv(): void {
  if (!loaded) {
    loaded = true;
    for (const [k, v] of Object.entries(process.env)) {
      if (sanitizeApiKey(v)) shellSeated.add(k);
    }
    // Home first (Everett's seated keys). Project files overwrite. Shell already-set wins.
    applyFile(resolve(homedir(), ".env"));
    applyFile(resolve(process.cwd(), ".env"));
    applyFile(resolve(process.cwd(), ".env.local"));
  }
  applyNvidiaAliases();
}

export function nvidiaKeySource(): string | null {
  ensureServerEnv();
  return nvidiaSource;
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
  k = k.replace(/^Bearer\s+/i, "").trim();
  k = k.replace(/[\r\n\t\u200b\u200c\u200d]/g, "");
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
