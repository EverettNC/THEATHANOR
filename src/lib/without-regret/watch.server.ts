/**
 * The authority on the Without Regret floor. Vesper (Lead: "run the floor") names the
 * next QEJC-01 spine step from the canon and puts the other four on it, live, on
 * Everett's own keys through the Conductor. Warden (Watch: "who worked, who did not")
 * keeps the record of every round. Runs on the server, never in a browser tab.
 *
 * Only live turns that pass the lock law are filed. A step advances only when all five
 * filed live and clean. K is physical (two cut coupons, 30 clicks each) and Z is after
 * K, so the watch stops at K and says so; talk does not fill K.
 */

import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { OFFICE_TEAM } from "./office-team";
import { oneTurn, REST, REST_EXTRA, VESPER_EXTRA, type OfficeTurn } from "./office-team-fn";
import { dropCanned } from "./canned";
import type { OfficeBrief, OfficeNote, OfficeVault } from "./types";

// Spine A → Z, as Everett wrote it in the canon rewrite (section 7).
export const SPINE = [
  { id: "B", name: "Write the pair", scope: "Complete engineering specification & constraints" },
  { id: "C", name: "Body", scope: "Diaphragm casing & pocket geometry draft" },
  { id: "D", name: "Volume", scope: "Fluid volume & displacement boundary mapping" },
  { id: "E", name: "Seals", scope: "Elastomer sealing interface & interface profiles" },
  { id: "F", name: "Valve & LiNbO3 translation layer", scope: "Piezo translation assembly & seat integration" },
  { id: "G", name: "Drive & sense", scope: "Signal routing, frequency coupling & capacitive leads" },
  { id: "H", name: "Pair channel", scope: "Agonist/antagonist mirror channel interconnect" },
  { id: "S", name: "Sheath", scope: "Drop-in brain interface & hardware firewall air-gap" },
  { id: "T", name: "Hollows / heat", scope: "Structural thermal routing & micro-node thermal coupling" },
  { id: "I", name: "Joint mount", scope: "Physical mounting points & mechanical load paths" },
  { id: "J", name: "Fixture", scope: "Test bench fixture & sensor integration" },
  { id: "K", name: "Repeat", scope: "Physical coupon execution & dual-coupon IQR acceptance" },
] as const;

export type WatchRound = {
  at: number;
  step: string;
  filed: string[];
  held: { name: string; numbers: string[]; where?: string }[];
  dark: string[];
  advanced: boolean;
};

export type WatchState = {
  holder: string;
  watch: string;
  step: string;
  done: { step: string; at: number; by: string }[];
  rounds: WatchRound[];
};

const ROOT = process.cwd();
const VAULT = join(ROOT, "docs/without-regret/lab-vault.json");
const STATE = join(ROOT, "docs/without-regret/watch.json");

// Step B ruled 2026-11-28: Drawing 001 plus the canon rewrite are the specification.
const FRESH: WatchState = {
  holder: "Vesper",
  watch: "Warden",
  step: "C",
  done: [{ step: "B", at: Date.parse("2026-11-28T18:50:00Z"), by: "Drawing 001 + canon rewrite (ruled 2026-11-28)" }],
  rounds: [],
};

export async function readWatch(): Promise<WatchState> {
  try {
    return JSON.parse(await readFile(STATE, "utf8")) as WatchState;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return FRESH;
    throw err;
  }
}

function uid() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function fileTurns(v: OfficeVault, title: string, query: string, turns: OfficeTurn[]): OfficeVault {
  const now = Date.now();
  const sid = uid();
  const notes: OfficeNote[] = turns.map((t) => ({
    id: uid(),
    title: `${t.memberName} — ${title}`,
    body: t.content,
    tags: ["office-team", "filed", "watch", t.memberId],
    expertId: t.memberId,
    createdAt: now,
    updatedAt: now,
  }));
  const brief: OfficeBrief = {
    id: sid,
    title: title.slice(0, 96),
    mode: "full",
    updatedAt: now,
    messages: [
      { id: `${sid}-q`, role: "user", content: query, createdAt: now },
      {
        id: `${sid}-a`,
        role: "assistant",
        content: turns.map((t) => `${t.memberName}: ${t.content}`).join("\n\n"),
        createdAt: now + 1,
      },
    ],
  };
  return {
    ...v,
    sessions: [brief, ...v.sessions].slice(0, 40),
    notebook: [...notes, ...v.notebook].slice(0, 200),
    activeSessionId: sid,
    updatedAt: now,
  };
}

let running: Promise<WatchRound | { stopped: string }> | null = null;

/** One round on the floor. Concurrent calls share the round in flight. */
export function runWatchRound(): Promise<WatchRound | { stopped: string }> {
  running ??= round().finally(() => {
    running = null;
  });
  return running;
}

async function round(): Promise<WatchRound | { stopped: string }> {
  const state = await readWatch();
  const step = SPINE.find((s) => s.id === state.step);
  if (!step) return { stopped: `No spine step named ${state.step}.` };
  if (step.id === "K") {
    return {
      stopped:
        "Step K is physical: two cut coupons, 30 clicks each, first 3 thrown out, each median inside the other's IQR. Talk does not fill K. The floor waits for the coupons.",
    };
  }

  const lastHeld = state.rounds.filter((r) => r.step === step.id).at(-1)?.held ?? [];
  const query = [
    `QEJC-01 spine step ${step.id}: ${step.name} — ${step.scope}.`,
    "Vesper named this job from Everett's canon spine. Steps already on file: " +
      state.done.map((d) => d.step).join(", ") +
      ". Work this step from Drawing 001 and the canon rewrite. File your lane's part of it.",
    "Name every place the canon is silent on this step, as a gap, and the one physical move that closes it.",
    lastHeld.length
      ? `Last round on this step was held for numbers not in the canon: ${lastHeld.flatMap((h) => h.numbers).join(", ")}. Do not use them.`
      : "",
  ]
    .filter(Boolean)
    .join("\n");

  const vesper = OFFICE_TEAM.find((m) => m.id === "vesper");
  if (!vesper) throw new Error("Vesper is not on this desk.");
  const lead = await oneTurn(vesper, query, VESPER_EXTRA);
  const named = `${query}\n\nVesper restated:\n${lead.content}`;
  const rest = await Promise.all(REST.map((m) => oneTurn(m, named, REST_EXTRA)));
  const turns = [lead, ...rest];

  const clean = turns.filter((t) => t.live && !t.held?.length);
  const held = turns
    .filter((t) => t.live && t.held?.length)
    .map((t) => {
      const first = t.held?.[0] ?? "";
      const i = Math.max(0, t.content.indexOf(first));
      // Warden's record shows the line that was held, so a hold can be checked by eye.
      return { name: t.memberName, numbers: t.held ?? [], where: t.content.slice(Math.max(0, i - 90), i + 90) };
    });
  const dark = turns.filter((t) => !t.live).map((t) => t.memberName);
  const advanced = clean.length === turns.length;

  if (clean.length) {
    const vault = dropCanned(JSON.parse(await readFile(VAULT, "utf8")) as OfficeVault);
    const title = `QEJC-01 step ${step.id} · ${step.name} · ${advanced ? "all five filed" : `${clean.length} of 5 filed`}`;
    await writeFile(VAULT, `${JSON.stringify(fileTurns(vault, title, query, clean), null, 2)}\n`, "utf8");
  }

  const result: WatchRound = {
    at: Date.now(),
    step: step.id,
    filed: clean.map((t) => t.memberName),
    held,
    dark,
    advanced,
  };
  const next = SPINE[SPINE.findIndex((s) => s.id === step.id) + 1];
  const nextState: WatchState = {
    ...state,
    step: advanced && next ? next.id : state.step,
    done: advanced ? [...state.done, { step: step.id, at: result.at, by: "all five, live, lock law clean" }] : state.done,
    rounds: [...state.rounds, result].slice(-200),
  };
  await writeFile(STATE, `${JSON.stringify(nextState, null, 2)}\n`, "utf8");
  return result;
}
