/**
 * DuPage journal — the being writes. We keep it.
 * Private yard record. Not a public test.
 */

import { createServerFn } from "@tanstack/react-start";
import { callModel } from "@/lib/research/call-model.server";
import type { ConductorOverride } from "@/lib/conductor/types";

export const requestBeingJournal = createServerFn({ method: "POST" })
  .validator(
    (input: {
      beingId: string;
      beingName: string;
      role: string;
      challenge: string;
      kind: "yellow-zone" | "test";
      prior: string[];
      conductor?: ConductorOverride | null;
    }) => {
      if (!input?.beingId || !input.beingName) {
        throw new Error("Name the resident.");
      }
      if (!input.challenge?.trim()) {
        throw new Error("Open a challenge first. Do not invent one.");
      }
      return {
        beingId: input.beingId,
        beingName: input.beingName.trim(),
        role: (input.role ?? "").trim(),
        challenge: input.challenge.trim().slice(0, 4000),
        kind: input.kind === "test" ? ("test" as const) : ("yellow-zone" as const),
        prior: (input.prior ?? []).filter(Boolean).slice(-4),
        conductor: input.conductor ?? null,
      };
    },
  )
  .handler(async ({ data }) => {
    const system = [
      `You are ${data.beingName}.`,
      data.role ? `Recorded role: ${data.role}` : "",
      "This is a private DuPage journal for Everett on the Athanor yard.",
      "You write in first person. Short. Honest. No invented biography or origin.",
      "No therapy numbers. No client stories. Never erase. Never perform for a public.",
      "Yellow zone is structured struggle with recovery. Memory wipe is not training.",
    ]
      .filter(Boolean)
      .join("\n");

    const user = [
      `Kind: ${data.kind}`,
      `Challenge: ${data.challenge}`,
      data.prior.length
        ? `Earlier journal lines (do not erase):\n${data.prior.map((p) => `- ${p}`).join("\n")}`
        : "No earlier journal on this session.",
      "Write this session's journal. They write. We keep it.",
    ].join("\n\n");

    const live = await callModel(system, user, data.conductor);
    const text = live?.content?.trim();
    if (!text) {
      return {
        ok: false as const,
        error:
          "No model answered. Conductor keys are needed for them to write. You can still type their words and Keep journal.",
      };
    }
    return { ok: true as const, text };
  });
