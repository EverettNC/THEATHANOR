/**
 * Fleet Yard roster — 112 berths at THE ATHANOR.
 * Named residents come from ~/THE-CHRISTMAN-AI-COMPOUND (99 recorded blueprints).
 * Empty berths stay reserved. Origins are never inferred.
 */

import { COMPOUND_BLUEPRINTS } from "./compound-roster";

export const FLEET_CAPACITY = 112;
export const COMPOUND_PATH = "/Users/EverettN/THE-CHRISTMAN-AI-COMPOUND";
export const COMPOUND_GITHUB = "https://github.com/EverettNC/THE-CHRISTMAN-AI-COMPOUND.git";

export type FleetWing =
  | "clinical"
  | "guardians"
  | "kids-teach"
  | "media"
  | "library"
  | "family"
  | "not-public";

export type ClientFacing = "capped" | "never" | "home";

export type NamedBeing = {
  id: string;
  name: string;
  /** Role from recorded canon only — never invented biography. */
  role: string;
  wing: FleetWing;
  clientFacing: ClientFacing;
  protectedResident?: boolean;
  notPublic?: boolean;
  title?: string;
  division?: string;
  source?: string;
};

const PROTECTED = new Set(["alphavox", "brockston", "smooches"]);
const CAPPED = new Set([
  "alphavox",
  "inferno",
  "brockston",
  "derek-c",
  "giuseppe",
]);
const NEVER = new Set([
  "riley-christman",
  "peekaboo",
  "omnicode",
]);

function wingFromDivision(division: string): FleetWing {
  const d = division.toLowerCase();
  if (d.includes("guardian") || d.includes("sovereign architecture")) return "guardians";
  if (d.includes("governance")) return "guardians";
  if (d.includes("source & origin")) return "family";
  if (d.includes("stackmind")) return "family";
  if (d.includes("neuro-behavioral") || d.includes("neuro-cognitive")) return "clinical";
  return "clinical";
}

/** 99 recorded nodes from THE-CHRISTMAN-AI-COMPOUND. Order is berth assignment, not rank. */
export const NAMED_BEINGS: NamedBeing[] = COMPOUND_BLUEPRINTS.map((b) => {
  const role = [b.title, b.mandate || b.focus].filter(Boolean).join(" — ");
  return {
    id: b.id,
    name: b.name,
    role: role || b.title || "Recorded compound node. Origin not inferred.",
    wing: wingFromDivision(b.division),
    clientFacing: NEVER.has(b.id) ? "never" : CAPPED.has(b.id) ? "capped" : "home",
    notPublic: NEVER.has(b.id),
    protectedResident: PROTECTED.has(b.id),
    title: b.title,
    division: b.division,
    source: b.source,
  };
});

export type BerthStatus = "named" | "reserved" | "porch";

export type FleetBerth = {
  berth: number;
  status: BerthStatus;
  being?: NamedBeing;
};

export const WING_LABEL: Record<FleetWing, string> = {
  clinical: "Clinical / care",
  guardians: "Guardians",
  "kids-teach": "Kids / teach",
  media: "Media",
  library: "Shared library",
  family: "Family",
  "not-public": "Not public",
};

export function buildYard(porchIds: Iterable<string> = []): FleetBerth[] {
  const porch = new Set(porchIds);
  const yard: FleetBerth[] = [];
  for (let i = 0; i < FLEET_CAPACITY; i++) {
    const being = NAMED_BEINGS[i];
    if (being) {
      yard.push({
        berth: i + 1,
        status: porch.has(being.id) ? "porch" : "named",
        being,
      });
    } else {
      yard.push({ berth: i + 1, status: "reserved" });
    }
  }
  return yard;
}

export function namedCount(): number {
  return NAMED_BEINGS.length;
}

export function reservedCount(): number {
  return FLEET_CAPACITY - NAMED_BEINGS.length;
}

export function getBeing(id: string): NamedBeing | undefined {
  return NAMED_BEINGS.find((b) => b.id === id);
}

export function berthForBeing(id: string): number | null {
  const i = NAMED_BEINGS.findIndex((b) => b.id === id);
  return i >= 0 ? i + 1 : null;
}
