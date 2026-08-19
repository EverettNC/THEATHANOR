import { createServerFn } from "@tanstack/react-start";
import { callLive, type SlotPayload } from "@/lib/live/line";
import { parseFiled } from "./make-test";
import { PROBE_SYSTEM, nextJob } from "./probe";

export const probeTick = createServerFn({ method: "POST" })
  .validator((input: { index: number; simLine?: string; slots?: SlotPayload[] }) => ({
    index: Math.max(0, Number(input?.index) || 0),
    simLine: String(input?.simLine ?? "").trim().slice(0, 2000),
    slots: Array.isArray(input?.slots) ? input.slots.slice(0, 6) : [],
  }))
  .handler(async ({ data }) => {
    const job = nextJob(data.index);
    const user = [
      `Job: ${job.title}`,
      `Ask: ${job.ask}`,
      data.simLine ? `Sim: ${data.simLine}` : "No sim line this tick.",
      "There is no metal coupon on this desk unless Everett filed one. Do not pretend there is.",
    ].join("\n");

    const live = await callLive(PROBE_SYSTEM, [{ role: "user", content: user }], 900, data.slots);
    const source =
      live?.text ??
      [
        "STATUS: conditional",
        `SUMMARY: Probe ran ${job.title}. Live lane was dark. ${data.simLine || "No metal."} K empty.`,
        `METHOD: ${data.simLine ? "Sim on the desk." : "Desk check."} Offline filing.`,
        "FINDINGS:",
        `- ${job.ask}`,
        "- First article is not pass.",
        "RECS:",
        "- Keep Probe on. Cut stock or light a NVIDIA lane.",
        "ISSUES:",
        "- Live lane dark or coupon still 0.",
      ].join("\n");

    const filed = parseFiled(source);
    return {
      ...filed,
      jobId: job.id,
      title: job.title,
      kind: job.kind,
      leadId: job.leadId,
      leadName: job.leadName,
      live: Boolean(live),
      via: live?.via ?? "probe-offline",
    };
  });
