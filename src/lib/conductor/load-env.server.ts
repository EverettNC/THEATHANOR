/**
 * Server-side key seating for server fns.
 * No .env files. Ever. Keys come from Everett's Dropbox into the Conductor and ride
 * each call as the Conductor override (see resolve.server.ts). Nothing is read from disk here.
 * This only maps NVIDIA_NEMO_* names already in process memory (shell-seated) onto the slots.
 * Never import this from client code. Never log values.
 */

let nvidiaSource: string | null = null;

function alreadySeated(key: string): boolean {
  return Boolean(sanitizeApiKey(process.env[key]));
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
    k === "$NEBIUS_API_KEY" ||
    k === "$ANTHROPIC_API_KEY" ||
    k === "$OPUS5_API_KEY" ||
    k.startsWith("$")
  ) {
    return undefined;
  }
  return k;
}
