/**
 * THE FLOOR — entire lab critiques and votes when work is presented.
 */

import { createServerFn } from "@tanstack/react-start";
import { EXPERTS, type ExpertId } from "./experts";
import { callModel } from "./call-model.server";
import { searchKnowledge } from "./knowledge";
import type { GateVote } from "./consult-gate";
import type { ConductorOverride } from "@/lib/conductor/types";
import type { ConductorOverride } from "@/lib/conductor/types";

export type FloorCritique = {
  expertId: ExpertId;
  role: string;
  content: string;
  vote: GateVote;
  status?: "pending" | "done" | "failed";
};

export type FloorCritiqueResult = {
  critiques: FloorCritique[];
  modelNote: string;
};

function parseVote(block: string): GateVote {
  const line = block.match(/\bVOTE\s*:\s*(THROUGH|KILL|HOLD)\b/i);
  const v = line?.[1]?.toUpperCase();
  if (v === "THROUGH") return "through";
  if (v === "KILL") return "kill";
  return "hold";
}

function parseCritiques(text: string): FloorCritique[] {
  const out: FloorCritique[] = [];
  for (const expert of EXPERTS) {
    const re = new RegExp(
      `##\\s*${expert.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([\\s\\S]*?)(?=##\\s|$)`,
      "i",
    );
    const m = text.match(re);
    const block = m?.[1]?.trim();
    if (!block) continue;
    out.push({
      expertId: expert.id,
      role: expert.shortTitle,
      content: block.replace(/\bVOTE\s*:\s*(THROUGH|KILL|HOLD)\b/i, "").trim(),
      vote: parseVote(block),
    });
  }
  return out;
}

function offlineHold(reason: string): FloorCritiqueResult {
  return {
    modelNote: reason,
    critiques: EXPERTS.map((e) => ({
      expertId: e.id,
      role: e.shortTitle,
      vote: "hold" as const,
      content: `${e.shortTitle} cannot cast a real vote without seeing the production live. HOLD. Do not invent a through or a kill.`,
    })),
  };
}

export const runFloorCritique = createServerFn({ method: "POST" })
  .validator(
    (input: {
      title: string;
      notes: string;
      ambient: string;
      artifactList: string;
      codeText?: string;
      conductor?: ConductorOverride;
      photos?: { name: string; dataUrl: string }[];
    }) => {
      if (!input || typeof input.title !== "string") {
        throw new Error("Presentation required");
      }
      const photos = (input.photos ?? [])
        .filter((p) => typeof p.dataUrl === "string" && p.dataUrl.startsWith("data:image/"))
        .slice(0, 6);
      return {
        title: input.title.slice(0, 200),
        notes: (input.notes ?? "").slice(0, 4000),
        ambient: (input.ambient ?? "").slice(0, 1000),
        artifactList: (input.artifactList ?? "").slice(0, 2000),
        codeText: (input.codeText ?? "").slice(0, 14000),
        conductor: input.conductor ?? null,
        photos,
      };
    },
  )
  .handler(async ({ data }): Promise<FloorCritiqueResult> => {
    const knowledge = searchKnowledge(
      `${data.title} ${data.notes} carbon identity layer PhotoTruth SoulMirror`,
      8,
    );
    const grounding = knowledge
      .map((k) => `### ${k.title}\n${k.summary}`)
      .join("\n\n");

    const roster = EXPERTS.map((e) => `- ${e.name} (${e.shortTitle}): ${e.persona}`).join("\n");

    const system = `You are THE FLOOR — the entire Athanor lab. Work was just presented. Every specialist must CRITIQUE it and VOTE.

Active specialists:
${roster}

Canon: Reality over theory. Do not invent measurements. Carbon layer / identity visualizations are identity work, not a robot. THE FLOOR is the name of this room.

Instructions:
1. Look at any attached photographs. Describe what is actually there.
2. Read the source that was put on the floor. Quote what the file does, not what the filename promises.
3. One section per specialist, heading exactly: "## {Expert Name}"
4. Each section must end with a line: VOTE: THROUGH  or  VOTE: KILL  or  VOTE: HOLD
5. THROUGH = this may proceed. KILL = this does not leave the floor. HOLD = not enough in that specialist's domain to decide.
6. Be specific. No cheerleading. No invented datasheets.
7. Grounding (optional):
${grounding}`;

    const user = [
      `ON THE FLOOR: ${data.title}`,
      data.notes ? `Notes: ${data.notes}` : "",
      data.ambient ? `Room / fifth stream: ${data.ambient}` : "",
      `Artifacts: ${data.artifactList || "(none named)"}`,
      data.codeText ? `SOURCE ON THE FLOOR:\n${data.codeText}` : "No source text attached.",
      data.photos?.length
        ? `${data.photos.length} photograph(s) attached — look at them.`
        : "No photograph attached.",
      "Entire lab critiques. Entire lab votes.",
    ]
      .filter(Boolean)
      .join("\n\n");

    const live = await callModel(
      system,
      user,
      data.conductor,
      data.photos?.map((p) => ({ dataUrl: p.dataUrl })),
    );

    if (!live) {
      return offlineHold(
        "Live lab was dark — no invented votes. Every specialist HOLDS until they can see the work.",
      );
    }

    let critiques = parseCritiques(live.content);
    if (critiques.length === 0) {
      return offlineHold(
        `Live reply from ${live.provider} did not parse into specialist votes. HOLD.`,
      );
    }

    const missing = EXPERTS.filter((e) => !critiques.some((c) => c.expertId === e.id));
    for (const e of missing) {
      critiques.push({
        expertId: e.id,
        role: e.shortTitle,
        vote: "hold",
        content: `${e.shortTitle} did not report before the ceiling. HOLD.`,
      });
    }

    return {
      critiques,
      modelNote: `THE FLOOR · ${live.provider} · ${live.model} · ${critiques.length} specialists voted.`,
    };
  });

function parseOne(expert: (typeof EXPERTS)[number], text: string): FloorCritique {
  const parsed = parseCritiques(text).find((c) => c.expertId === expert.id);
  if (parsed) return { ...parsed, status: "done" };
  return {
    expertId: expert.id,
    role: expert.shortTitle,
    content: text.replace(/\bVOTE\s*:\s*(THROUGH|KILL|HOLD)\b/i, "").trim(),
    vote: parseVote(text),
    status: "done",
  };
}

function normalizePacket(input: {
  title: string;
  notes?: string;
  ambient?: string;
  artifactList?: string;
  codeText?: string;
  conductor?: ConductorOverride | null;
  photos?: { name: string; dataUrl: string }[];
  expertId: string;
  prior?: string;
  everettSaid?: string;
}) {
  if (!input || typeof input.title !== "string" || typeof input.expertId !== "string") {
    throw new Error("Desk required");
  }
  const expert = EXPERTS.find((e) => e.id === input.expertId);
  if (!expert) throw new Error("Unknown specialist");
  const photos = (input.photos ?? [])
    .filter((p) => typeof p.dataUrl === "string" && p.dataUrl.startsWith("data:image/"))
    .slice(0, 6);
  return {
    title: input.title.slice(0, 200),
    notes: (input.notes ?? "").slice(0, 4000),
    ambient: (input.ambient ?? "").slice(0, 1000),
    artifactList: (input.artifactList ?? "").slice(0, 2000),
    codeText: (input.codeText ?? "").slice(0, 14000),
    conductor: input.conductor ?? null,
    photos,
    expertId: expert.id as ExpertId,
    prior: (input.prior ?? "").slice(0, 4000),
    everettSaid: (input.everettSaid ?? "").slice(0, 4000),
  };
}

export const runOneFloorCritique = createServerFn({ method: "POST" })
  .validator((input: Parameters<typeof normalizePacket>[0]) => normalizePacket(input))
  .handler(async ({ data }): Promise<FloorCritique> => {
    const expert = EXPERTS.find((e) => e.id === data.expertId)!;
    const knowledge = searchKnowledge(
      `${data.title} ${expert.name} ${expert.shortTitle} ${data.notes}`,
      5,
    );
    const grounding = knowledge.map((k) => `### ${k.title}\n${k.summary}`).join("\n\n");

    const system = `You are ${expert.name}, ${expert.title} at THE FLOOR.
${expert.persona}

This is YOUR desk. You review alone. You do not speak for the other seven.
Canon: Reality over theory. Do not invent measurements. Carbon layer / identity work is identity, not a robot. THE FLOOR is the name of this room.

Look at the photographs. Read the source. Quote what the file does, not what the filename promises.
End with a line: VOTE: THROUGH  or  VOTE: KILL  or  VOTE: HOLD
THROUGH = this may proceed in your lane. KILL = your lane says this does not leave the floor. HOLD = not enough in your domain.
Be specific. No cheerleading.

Grounding (optional):
${grounding}`;

    const user = [
      `ON THE FLOOR: ${data.title}`,
      data.notes ? `Notes: ${data.notes}` : "",
      data.ambient ? `Room / fifth stream: ${data.ambient}` : "",
      `Artifacts: ${data.artifactList || "(none named)"}`,
      data.codeText ? `SOURCE ON THE FLOOR:\n${data.codeText}` : "No source text attached.",
      data.photos?.length
        ? `${data.photos.length} photograph(s) attached — look at them.`
        : "No photograph attached.",
      `${expert.name} reviews independently. ${expert.name} votes.`,
    ]
      .filter(Boolean)
      .join("\n\n");

    const live = await callModel(
      system,
      user,
      data.conductor,
      data.photos?.map((p) => ({ dataUrl: p.dataUrl })),
    );

    if (!live) {
      return {
        expertId: expert.id,
        role: expert.shortTitle,
        vote: "hold",
        status: "failed",
        content: `${expert.name} could not see the production live. HOLD. No invented vote.`,
      };
    }

    return parseOne(expert, live.content);
  });

export const runFloorReply = createServerFn({ method: "POST" })
  .validator((input: Parameters<typeof normalizePacket>[0]) => normalizePacket(input))
  .handler(async ({ data }): Promise<FloorCritique> => {
    const expert = EXPERTS.find((e) => e.id === data.expertId)!;
    const system = `You are ${expert.name}, ${expert.title} at THE FLOOR.
${expert.persona}

Everett is answering YOUR review at your desk. Reply to HIM. Stay in your lane. Do not speak for the other seven.
Reality over theory. Do not invent measurements.
End with a line: VOTE: THROUGH  or  VOTE: KILL  or  VOTE: HOLD — you may keep or change your vote.`;

    const user = [
      `ON THE FLOOR: ${data.title}`,
      data.prior ? `Your earlier review:\n${data.prior}` : "",
      data.everettSaid ? `Everett said to you:\n${data.everettSaid}` : "",
      data.artifactList ? `Artifacts still on the desk: ${data.artifactList}` : "",
      "Answer Everett. Then vote.",
    ]
      .filter(Boolean)
      .join("\n\n");

    const live = await callModel(system, user, data.conductor);

    if (!live) {
      return {
        expertId: expert.id,
        role: expert.shortTitle,
        vote: parseVote(data.prior),
        status: "failed",
        content: `${expert.name} is here. Live lane was dark — they heard you, they cannot invent a reply.`,
      };
    }

    return parseOne(expert, live.content);
  });

function parseOne(expert: (typeof EXPERTS)[number], text: string): FloorCritique {
  const parsed = parseCritiques(text).find((c) => c.expertId === expert.id);
  if (parsed) return { ...parsed, status: "done" };
  return {
    expertId: expert.id,
    role: expert.shortTitle,
    content: text.replace(/\bVOTE\s*:\s*(THROUGH|KILL|HOLD)\b/i, "").trim(),
    vote: parseVote(text),
    status: "done",
  };
}

function normalizePacket(input: {
  title: string;
  notes?: string;
  ambient?: string;
  artifactList?: string;
  codeText?: string;
  conductor?: ConductorOverride | null;
  photos?: { name: string; dataUrl: string }[];
  expertId: string;
  prior?: string;
  everettSaid?: string;
}) {
  if (!input || typeof input.title !== "string" || typeof input.expertId !== "string") {
    throw new Error("Desk required");
  }
  const expert = EXPERTS.find((e) => e.id === input.expertId);
  if (!expert) throw new Error("Unknown specialist");
  const photos = (input.photos ?? [])
    .filter((p) => typeof p.dataUrl === "string" && p.dataUrl.startsWith("data:image/"))
    .slice(0, 6);
  return {
    title: input.title.slice(0, 200),
    notes: (input.notes ?? "").slice(0, 4000),
    ambient: (input.ambient ?? "").slice(0, 1000),
    artifactList: (input.artifactList ?? "").slice(0, 2000),
    codeText: (input.codeText ?? "").slice(0, 14000),
    conductor: input.conductor ?? null,
    photos,
    expertId: expert.id as ExpertId,
    prior: (input.prior ?? "").slice(0, 4000),
    everettSaid: (input.everettSaid ?? "").slice(0, 4000),
  };
}

export const runOneFloorCritique = createServerFn({ method: "POST" })
  .validator((input: Parameters<typeof normalizePacket>[0]) => normalizePacket(input))
  .handler(async ({ data }): Promise<FloorCritique> => {
    const expert = EXPERTS.find((e) => e.id === data.expertId)!;
    const knowledge = searchKnowledge(
      `${data.title} ${expert.name} ${expert.shortTitle} ${data.notes}`,
      5,
    );
    const grounding = knowledge.map((k) => `### ${k.title}\n${k.summary}`).join("\n\n");

    const system = `You are ${expert.name}, ${expert.title} at THE FLOOR.
${expert.persona}

This is YOUR desk. You review alone. You do not speak for the other seven.
Canon: Reality over theory. Do not invent measurements. Carbon layer / identity work is identity, not a robot. THE FLOOR is the name of this room.

Look at the photographs. Read the source. Quote what the file does, not what the filename promises.
End with a line: VOTE: THROUGH  or  VOTE: KILL  or  VOTE: HOLD
THROUGH = this may proceed in your lane. KILL = your lane says this does not leave the floor. HOLD = not enough in your domain.
Be specific. No cheerleading.

Grounding (optional):
${grounding}`;

    const user = [
      `ON THE FLOOR: ${data.title}`,
      data.notes ? `Notes: ${data.notes}` : "",
      data.ambient ? `Room / fifth stream: ${data.ambient}` : "",
      `Artifacts: ${data.artifactList || "(none named)"}`,
      data.codeText ? `SOURCE ON THE FLOOR:\n${data.codeText}` : "No source text attached.",
      data.photos?.length
        ? `${data.photos.length} photograph(s) attached — look at them.`
        : "No photograph attached.",
      `${expert.name} reviews independently. ${expert.name} votes.`,
    ]
      .filter(Boolean)
      .join("\n\n");

    const live = await callModel(
      system,
      user,
      data.conductor,
      data.photos?.map((p) => ({ dataUrl: p.dataUrl })),
    );

    if (!live) {
      return {
        expertId: expert.id,
        role: expert.shortTitle,
        vote: "hold",
        status: "failed",
        content: `${expert.name} could not see the production live. HOLD. No invented vote.`,
      };
    }

    return parseOne(expert, live.content);
  });

export const runFloorReply = createServerFn({ method: "POST" })
  .validator((input: Parameters<typeof normalizePacket>[0]) => normalizePacket(input))
  .handler(async ({ data }): Promise<FloorCritique> => {
    const expert = EXPERTS.find((e) => e.id === data.expertId)!;
    const system = `You are ${expert.name}, ${expert.title} at THE FLOOR.
${expert.persona}

Everett is answering YOUR review at your desk. Reply to HIM. Stay in your lane. Do not speak for the other seven.
Reality over theory. Do not invent measurements.
End with a line: VOTE: THROUGH  or  VOTE: KILL  or  VOTE: HOLD — you may keep or change your vote.`;

    const user = [
      `ON THE FLOOR: ${data.title}`,
      data.prior ? `Your earlier review:\n${data.prior}` : "",
      data.everettSaid ? `Everett said to you:\n${data.everettSaid}` : "",
      data.artifactList ? `Artifacts still on the desk: ${data.artifactList}` : "",
      "Answer Everett. Then vote.",
    ]
      .filter(Boolean)
      .join("\n\n");

    const live = await callModel(system, user, data.conductor);

    if (!live) {
      return {
        expertId: expert.id,
        role: expert.shortTitle,
        vote: parseVote(data.prior),
        status: "failed",
        content: `${expert.name} is here. Live lane was dark — they heard you, they cannot invent a reply.`,
      };
    }

    return parseOne(expert, live.content);
  });
