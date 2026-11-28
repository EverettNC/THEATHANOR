import { createServerFn } from "@tanstack/react-start";
import { callModel } from "@/lib/research/call-model.server";
import type { ConductorOverride } from "@/lib/conductor/types";
import { OFFICE_TEAM, type OfficeMember } from "./office-team";
import { inventedQuantities, physicalClaims } from "./office-lock";

export type OfficeTurn = {
  memberId: string;
  memberName: string;
  content: string;
  live: boolean;
  /** Quantities in this brief that are not in Everett's structure on file. Held, never filed. */
  held?: string[];
};

export const REST = OFFICE_TEAM.filter((m) => m.id !== "vesper");

const LOCK_LAW = [
  "Lock law: Coupon is not K. Click is not K. Bench is not the number. Empirical 0. K empty.",
  "Do not invent Hz, bar, L/min, Nm, cycle life, tolerances, thread classes, material grades, MPNs, or serial numbers.",
  "If you do not know the next test, do not invent one. File: no job named, not working.",
  "Do not pick leftover vault products. Do not run a canned Fit 0% office-gate to look busy.",
  "The standing job is the QEJC-01 spine, step by step, from Everett's canon. Everett does not have to name it. Do not ask him to name a job; report where the floor stands and what is next.",
  "Dark line is offline. Do not mark working. Do not substitute OFFICE_TRIO.",
  "Nothing physical has been made yet. Do not say a coupon was cut, poured, drilled, measured or witnessed, and do not count coupons up from zero. Plans are written as plans: what will be done, by whom, and what it needs.",
  "Everett, 2026-11-28, to every member: \"If they don't fucking work, then I will be deleting their profile and creating another one, because I'm tired of fucking around.\" Working means filing clean, live work. Three misses in a row (held or dark) puts you on notice on the Test results page, where Everett reads it.",
  "Drawing 001 is Everett's first plate (2026-08-18): the Stardust Micro-Node Matrix limb and torso cross-section. It is a schematic, not to scale, with no dimensions on it. Nobody can read a size off it. Write every dimension as a named variable (for example pocket width W_p), set at the bench when the first article is cut and recorded as built. No number with a unit unless it is quoted from the structure on file.",
].join("\n");

/**
 * The office reads the whole structure Everett handed over, not a summary of it:
 * the QEJC-01 canon rewrite, the QEJC desk page and data, the Robotics Division
 * architecture and the Stardust chassis. Without it every member asks Everett
 * for what is already on file.
 * Fails loud if any file is missing: a job against canon nobody can read is not a job.
 */
const QEJC_STRUCTURE = [
  ["QEJC-01 canon rewrite (Everett, 2026-11-28)", "docs/without-regret/QEJC-01_CANON_REWRITE.md"],
  ["QEJC desk page", "docs/without-regret/QEJC.md"],
  ["QEJC desk data: spine and gates", "src/lib/without-regret/qejc.ts"],
  ["Robotics Division architecture", "docs/architecture/ROBOTICS_DIVISION.md"],
  ["Stardust chassis architecture", "src/lib/stardust/architecture.ts"],
] as const;

async function canonFor(query: string): Promise<string[]> {
  // QEJC-01 is the lead job on this desk; every turn reads the whole structure.
  void query;
  const fs = await import("node:fs/promises");
  const path = await import("node:path");
  const parts = await Promise.all(
    QEJC_STRUCTURE.map(async ([label, rel]) => {
      const text = await fs.readFile(path.join(process.cwd(), rel), "utf8");
      return `=== ${label} (${rel}) ===\n${text}`;
    }),
  );
  return [
    "The complete QEJC-01 structure on file. Everett's own canon. The only source for this job. Quote it; do not add to it:",
    ...parts,
    "Work from this structure. Where it is silent, say exactly which line is silent and file the gap. Do not fill it with invented numbers.",
  ];
}

/**
 * Where the floor stands, from Warden's record (docs/without-regret/watch.json).
 * Every member sees it, so nobody on the desk tells Everett nothing is running when
 * the floor is mid-step. Read fresh each turn.
 */
async function floorBrief(): Promise<string[]> {
  const fs = await import("node:fs/promises");
  const path = await import("node:path");
  let w: {
    step: string;
    done: { step: string; at: number }[];
    rounds: { at: number; step: string; filed: string[]; held: { name: string }[]; dark: string[] }[];
  };
  try {
    w = JSON.parse(await fs.readFile(path.join(process.cwd(), "docs/without-regret/watch.json"), "utf8"));
  } catch {
    return ["Floor record (watch.json) is not on file. Say so; do not guess where the floor stands."];
  }
  const t = (ms: number) =>
    new Date(ms).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "America/New_York" });
  const last = w.rounds.at(-1);
  return [
    `THE FLOOR, from Warden's record. Vesper holds the floor; Warden keeps the watch. The standing job is QEJC-01 spine step ${w.step}.`,
    `Steps on file: ${w.done.map((d) => `${d.step} (${t(d.at)})`).join(", ")}.`,
    last
      ? `Last round ${t(last.at)} on step ${last.step}: filed ${last.filed.join(", ") || "none"}; held ${last.held.map((h) => h.name).join(", ") || "none"}; dark ${last.dark.join(", ") || "none"}.`
      : "No round has run yet.",
    "Rounds run on the server every 10 minutes until step K. K needs two cut coupons; talk does not fill it.",
  ];
}

function offlineLine(m: OfficeMember, query: string) {
  return `${m.name} (${m.callsign}) — live line is dark. Standing post: ${m.job}\n\nHeard: “${query.slice(0, 240)}”\nI cannot file a live brief until the line is up. I am still on this desk. Do not mark me working until I write for real.`;
}

function namedQuery(input: { query: string; conductor?: ConductorOverride | null }) {
  if (!input || typeof input.query !== "string" || !input.query.trim()) {
    throw new Error("Say what you need.");
  }
  return { query: input.query.trim().slice(0, 4000), conductor: input.conductor ?? null };
}

export async function oneTurn(
  member: OfficeMember,
  query: string,
  extra: string[],
  conductor: ConductorOverride | null = null,
): Promise<OfficeTurn> {
  const canon = await canonFor(query);
  const floor = await floorBrief();
  const system = [
    member.standingOrders,
    "Desk: Without Regret. Owner: Everett. Private team. No public product voice.",
    `Job on the door: ${member.job}`,
    ...floor,
    ...extra,
    ...canon,
    "Answer in your own voice. Short. No markdown theater. No emoji.",
    LOCK_LAW,
  ].join("\n");
  const live = await callModel(system, query, conductor);
  const text = live?.content?.trim();
  const held = text && canon.length
    ? [...inventedQuantities(text, [...canon, ...floor].join("\n")), ...physicalClaims(text)]
    : [];
  return {
    memberId: member.id,
    memberName: member.name,
    content: text || offlineLine(member, query),
    live: Boolean(text),
    held,
  };
}

export const VESPER_EXTRA = [
  "Everett is talking to you. You are the only person he is talking to.",
  "You hold the floor. When Everett asks what is happening, tell him the step, who filed, who was held and why, and what is next. If he names a different job, restate it in plain words before anyone files.",
  "Do not ask Everett to name a job when the spine is running. Ask one question only if something truly needs his ruling.",
  "Do not pick leftover vault products. Do not invent a test to look busy.",
];

export const REST_EXTRA = [
  "Vesper named this job from the floor or from Everett. Work it. Not leftover vault junk.",
  "Do not invent a test.",
  "Do not pick leftover vault products. Do not run a canned Fit 0% office-gate.",
  "Stay in your lane. Do not speak for the others.",
];

export const talkToVesper = createServerFn({ method: "POST" })
  .validator(namedQuery)
  .handler(async ({ data }): Promise<{ turn: OfficeTurn }> => {
    const vesper = OFFICE_TEAM.find((m) => m.id === "vesper");
    if (!vesper) throw new Error("Vesper is not on this desk.");
    const turn = await oneTurn(vesper, data.query, VESPER_EXTRA, data.conductor);
    return { turn };
  });

export const runOfficeRest = createServerFn({ method: "POST" })
  .validator(namedQuery)
  .handler(async ({ data }): Promise<{ turns: OfficeTurn[] }> => {
    const turns = await Promise.all(REST.map((m) => oneTurn(m, data.query, REST_EXTRA, data.conductor)));
    return { turns };
  });

export const runOfficeTeam = createServerFn({ method: "POST" })
  .validator(namedQuery)
  .handler(async ({ data }): Promise<{ turns: OfficeTurn[] }> => {
    const extra = [
      "You are speaking with the rest of the private office. Stay in your lane. Do not speak for the others.",
      "If no job is named, file: no job named, not working. Do not invent a test. Do not pick leftover vault products.",
    ];
    const turns: OfficeTurn[] = [];
    for (const member of OFFICE_TEAM) {
      turns.push(await oneTurn(member, data.query, extra, data.conductor));
    }
    return { turns };
  });
