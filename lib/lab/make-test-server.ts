import { createServerFn } from "@tanstack/react-start";
import { callLive, type SlotPayload } from "@/lib/live/line";
import { MAKE_SYSTEM, parseFiled, presetById } from "./make-test";

export const makeLiveTest = createServerFn({ method: "POST" })
  .validator((input: { presetId: string; observed: string; simLine?: string; slots?: SlotPayload[] }) => {
    if (!input || typeof input.presetId !== "string") throw new Error("Pick a test.");
    return {
      presetId: input.presetId.slice(0, 40),
      observed: String(input.observed ?? "").trim().slice(0, 4000),
      simLine: String(input.simLine ?? "").trim().slice(0, 2000),
      slots: Array.isArray(input.slots) ? input.slots.slice(0, 6) : [],
    };
  })
  .handler(async ({ data }) => {
    const preset = presetById(data.presetId);
    const user = [
      `Test: ${preset.title}`,
      `Lead: ${preset.leadName}`,
      `Hint: ${preset.hint}`,
      data.simLine ? `Sim result: ${data.simLine}` : "",
      data.observed ? `What Everett saw / did:\n${data.observed}` : "No metal note. If you only have sim, mark it sim.",
    ]
      .filter(Boolean)
      .join("\n");

    const live = await callLive(MAKE_SYSTEM, [{ role: "user", content: user }], 1200, data.slots);
    const source = live?.text ?? offlineFallback(preset.title, data.observed, data.simLine);
    const filed = parseFiled(source);
    return {
      ...filed,
      live: Boolean(live),
      via: live?.via ?? "offline",
      title: preset.title,
      kind: preset.kind,
      leadId: preset.leadId,
      leadName: preset.leadName,
    };
  });

function offlineFallback(title: string, observed: string, sim?: string) {
  return [
    "STATUS: conditional",
    `SUMMARY: ${title} filed without a live lane. ${observed ? "Owner note is on the record." : "No metal note."} K is empty.`,
    `METHOD: ${sim ? `Sim: ${sim}` : "Desk file. Live lane was dark."}`,
    "FINDINGS:",
    observed ? `- ${observed.slice(0, 280)}` : "- Nothing measured on metal.",
    "- K is not written. First coupon is never K.",
    "RECS:",
    "- Light a NVIDIA lane and run this again, or cut stock.",
    "ISSUES:",
    "- Live lane did not answer.",
  ].join("\n");
}
