/**
 * Regiment wave: one search pack, then all five testers at once.
 * Promise.all of five callModel. Not sequential. Not runOfficeTeam.
 * Dark line is honest. Do not substitute canned trios.
 */

import { createServerFn } from "@tanstack/react-start";
import { callModel } from "@/lib/research/call-model.server";
import { collectViableHits } from "./office-search.server";
import {
  OFFICE_TEAM,
  getOfficeMember,
  type OfficeMember,
  type OfficeMemberId,
} from "./office-team";

export type OfficeResearchTurn = {
  memberId: OfficeMemberId;
  memberName: string;
  content: string;
  live: boolean;
  options: string[];
};

export type RegimentWave = {
  turns: OfficeResearchTurn[];
  searchNote: string;
  liveCount: number;
};

const MEMBER_IDS = new Set(OFFICE_TEAM.map((m) => m.id));

function offlineLine(m: OfficeMember, query: string) {
  return `${m.name} (${m.callsign}) — live line is dark. Standing post: ${m.job}\n\nHeard: “${query.slice(0, 240)}”\nI cannot file three options until the line is up. I am still on this desk. Do not mark me working until I write for real.`;
}

function parseOptions(text: string): string[] {
  const found: string[] = [];
  for (const line of text.split(/\n/)) {
    const t = line.trim();
    if (/^OPTION\s*[123]\b/i.test(t)) found.push(t);
  }
  return found.slice(0, 3);
}

function productQuery(data: {
  sku: string;
  name: string;
  description: string;
  fit: number;
  openIssues: string[];
  hitLines: string;
}): string {
  const issues = data.openIssues.length ? data.openIssues.join(" · ") : "none filed";
  return [
    "REGIMENT. Desk open. All five testers on duty. You each file three viable options.",
    `Product: ${data.sku} · ${data.name}`,
    `Last test Fit: ${data.fit}%`,
    `Description: ${data.description}`,
    `Open issues: ${issues}`,
    "Search pack (do not invent measurements from these):",
    data.hitLines,
    "Lock law: Coupon is not K. Click is not K. Bench is not the number. Empirical 0. K empty.",
    "Do not invent Hz, bar, L/min, Nm, cycle life, MPNs, or serial numbers.",
    "Return exactly three options labeled OPTION 1, OPTION 2, OPTION 3.",
    "Do not sit.",
  ]
    .join("\n")
    .slice(0, 4000);
}

function systemFor(member: OfficeMember): string {
  return [
    member.standingOrders,
    "Desk: Without Regret. Owner: Everett. Private team. No public product voice.",
    `Job on the door: ${member.job}`,
    "All five testers are on this wave. Stay in your lane. Do not speak for the others.",
    "Answer in your own voice. Short. No markdown theater. No emoji.",
    "File exactly three viable options labeled OPTION 1, OPTION 2, OPTION 3.",
    "Lock law: Coupon is not K. Click is not K. Bench is not the number. Empirical 0. K empty.",
    "Do not invent Hz, bar, L/min, Nm, cycle life, MPNs, or serial numbers.",
  ].join("\n");
}

async function researchMember(
  member: OfficeMember,
  query: string,
): Promise<OfficeResearchTurn> {
  const live = await callModel(systemFor(member), query);
  const text = live?.content?.trim();
  if (text) {
    return {
      memberId: member.id,
      memberName: member.name,
      content: text,
      live: true,
      options: parseOptions(text),
    };
  }
  return {
    memberId: member.id,
    memberName: member.name,
    content: offlineLine(member, query),
    live: false,
    options: [],
  };
}

function normalizeProduct(input: {
  sku: string;
  name: string;
  description: string;
  fit: number;
  openIssues?: string[];
}) {
  if (!input || typeof input.sku !== "string" || typeof input.name !== "string") {
    throw new Error("Product required.");
  }
  const fit = Number(input.fit);
  return {
    sku: input.sku.trim().slice(0, 120),
    name: input.name.trim().slice(0, 240),
    description:
      typeof input.description === "string" ? input.description.trim().slice(0, 1200) : "",
    fit: Number.isFinite(fit) ? fit : 0,
    openIssues: Array.isArray(input.openIssues)
      ? input.openIssues.filter((s) => typeof s === "string").slice(0, 8)
      : [],
  };
}

export const runOfficeResearch = createServerFn({ method: "POST" })
  .validator((input: {
    memberId: string;
    sku: string;
    name: string;
    description: string;
    fit: number;
    openIssues?: string[];
  }) => {
    if (!input || !MEMBER_IDS.has(input.memberId as OfficeMemberId)) {
      throw new Error("Name the tester.");
    }
    return { memberId: input.memberId as OfficeMemberId, ...normalizeProduct(input) };
  })
  .handler(async ({ data }): Promise<OfficeResearchTurn> => {
    const member = getOfficeMember(data.memberId);
    if (!member) throw new Error("Tester not on this desk.");
    const pack = await collectViableHits({
      sku: data.sku,
      name: data.name,
      description: data.description,
      openIssues: data.openIssues,
    });
    const hitLines = pack.hits.length
      ? pack.hits.map((h) => `- ${h.title} | ${h.url} | ${h.snippet}`).join("\n")
      : pack.note;
    const query = productQuery({ ...data, hitLines });
    return researchMember(member, query);
  });

export const runOfficeRegimentWave = createServerFn({ method: "POST" })
  .validator((input: {
    sku: string;
    name: string;
    description: string;
    fit: number;
    openIssues?: string[];
  }) => normalizeProduct(input))
  .handler(async ({ data }): Promise<RegimentWave> => {
    const pack = await collectViableHits({
      sku: data.sku,
      name: data.name,
      description: data.description,
      openIssues: data.openIssues,
    });
    const hitLines = pack.hits.length
      ? pack.hits.map((h) => `- ${h.title} | ${h.url} | ${h.snippet}`).join("\n")
      : pack.note;
    const query = productQuery({ ...data, hitLines });
    const turns = await Promise.all(OFFICE_TEAM.map((m) => researchMember(m, query)));
    return {
      turns,
      searchNote: pack.note,
      liveCount: turns.filter((t) => t.live).length,
    };
  });
