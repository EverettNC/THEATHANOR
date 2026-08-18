import { createServerFn } from "@tanstack/react-start";
import { callModel } from "@/lib/research/call-model.server";
import { OFFICE_TEAM, type OfficeMember } from "./office-team";

export type OfficeTurn = {
  memberId: string;
  memberName: string;
  content: string;
  live: boolean;
};

function offlineLine(m: OfficeMember, query: string) {
  return `${m.name} (${m.callsign}) — live line is dark. Standing post: ${m.job}\n\nHeard: “${query.slice(0, 240)}”\nI cannot file a live brief until the line is up. I am still on this desk. Do not mark me working until I write for real.`;
}

export const runOfficeTeam = createServerFn({ method: "POST" })
  .validator((input: { query: string }) => {
    if (!input || typeof input.query !== "string" || !input.query.trim()) {
      throw new Error("Say what you need.");
    }
    return { query: input.query.trim().slice(0, 4000) };
  })
  .handler(async ({ data }): Promise<{ turns: OfficeTurn[] }> => {
    const turns: OfficeTurn[] = [];
    for (const member of OFFICE_TEAM) {
      const system = [
        member.standingOrders,
        "Desk: Without Regret. Owner: Everett. Private team. No public product voice.",
        `Job on the door: ${member.job}`,
        "You are speaking with the rest of the private office. Stay in your lane. Do not speak for the others.",
        "Answer in your own voice. Short. No markdown theater. No emoji.",
        "Do not invent Hz, bar, L/min, Nm, cycle life, MPNs, or serial numbers. K is empty. Empirical 0.",
      ].join("\n");
      const live = await callModel(system, data.query);
      const text = live?.content?.trim();
      turns.push({
        memberId: member.id,
        memberName: member.name,
        content: text || offlineLine(member, data.query),
        live: Boolean(text),
      });
    }
    return { turns };
  });
