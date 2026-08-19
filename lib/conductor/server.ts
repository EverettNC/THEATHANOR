import { createServerFn } from "@tanstack/react-start";
import { lineStatus, pingSlot, type SlotPayload } from "@/lib/live/line";

function asSlot(input: unknown): SlotPayload | null {
  if (!input || typeof input !== "object") return null;
  const s = input as Record<string, unknown>;
  const apiKey = String(s.apiKey ?? "").trim();
  const baseUrl = String(s.baseUrl ?? "").trim();
  const model = String(s.model ?? "").trim();
  if (!apiKey || !baseUrl || !model) return null;
  return {
    id: String(s.id ?? "slot").slice(0, 40),
    name: String(s.name ?? "lane").slice(0, 40),
    baseUrl,
    model,
    apiKey,
    maxTokens: Math.min(8000, Math.max(16, Number(s.maxTokens) || 256)),
    noThink: Boolean(s.noThink),
  };
}

export const getConductorEnv = createServerFn({ method: "GET" }).handler(async () => {
  return lineStatus();
});

export const testConductorSlot = createServerFn({ method: "POST" })
  .validator((input: { slot: SlotPayload }) => {
    const slot = asSlot(input?.slot);
    if (!slot) throw new Error("Need a key, a URL, and a model.");
    return { slot };
  })
  .handler(async ({ data }) => {
    return pingSlot(data.slot);
  });
