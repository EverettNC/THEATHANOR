import { createServerFn } from "@tanstack/react-start";
import { callLive, type SlotPayload } from "@/lib/live/line";
import type { GrokBot } from "./bots";

export interface GrokTurn {
  botId: string;
  botName: string;
  content: string;
  live: boolean;
}

async function speak(
  system: string,
  history: { role: "user" | "assistant"; content: string }[],
  slots?: SlotPayload[],
): Promise<{ text: string; via: string } | null> {
  return callLive(system, history, 1200, slots);
}

function offlineLine(bot: GrokBot, query: string) {
  return `${bot.name} (${bot.callsign}) — live Grok is dark. Standing post: ${bot.job}\n\nHeard: “${query.slice(0, 240)}”\nI cannot file a live brief until the line is up. I am still on this desk. Do not mark me working until I write for real.`;
}

function systemFor(bot: GrokBot, floor: boolean) {
  return `${bot.standingOrders}

Desk: Without Regret. Owner: Everett. Private team. No public product voice.
Job on the door: ${bot.job}
${floor ? "You are speaking with the rest of the private office. Stay in your lane. Do not speak for the others." : "You are in a private 1:1 with Everett."}
Answer in your own voice. Short. No markdown theater. No emoji.`;
}

export const runGrokTeam = createServerFn({ method: "POST" })
  .validator(
    (input: {
      query: string;
      mode: "one" | "floor";
      bots: GrokBot[];
      history?: { role: "user" | "assistant"; content: string }[];
      slots?: SlotPayload[];
    }) => {
      if (!input || typeof input.query !== "string" || !input.query.trim()) {
        throw new Error("Say what you need");
      }
      return {
        query: input.query.trim().slice(0, 4000),
        mode: input.mode === "one" ? ("one" as const) : ("floor" as const),
        bots: Array.isArray(input.bots) ? input.bots.slice(0, 12) : [],
        history: Array.isArray(input.history) ? input.history.slice(-10) : [],
        slots: Array.isArray(input.slots) ? input.slots.slice(0, 6) : [],
      };
    },
  )
  .handler(async ({ data }): Promise<{ turns: GrokTurn[] }> => {
    if (!data.bots.length) throw new Error("No Grok in the office");
    const userLine = { role: "user" as const, content: data.query };
    const turns: GrokTurn[] = [];

    const runOne = async (bot: GrokBot) => {
      const live = await speak(systemFor(bot, data.mode === "floor"), [
        ...data.history,
        userLine,
      ], data.slots);
      return {
        botId: bot.id,
        botName: bot.name,
        content: live?.text ?? offlineLine(bot, data.query),
        live: Boolean(live),
      } satisfies GrokTurn;
    };

    if (data.mode === "one") {
      turns.push(await runOne(data.bots[0]!));
    } else {
      const batch = await Promise.all(data.bots.map((b) => runOne(b)));
      turns.push(...batch);
    }
    return { turns };
  });
