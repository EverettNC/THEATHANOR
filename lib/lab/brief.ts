/** Shareable QEJC brief. Internal. No invented numbers. */

import {
  QEJC_BLUEPRINT,
  QEJC_COUNSEL,
  QEJC_ONE_BREATH,
  QEJC_STEPS,
} from "./blueprint";
import {
  BUILD_ONE_LINE,
  BUY_LIST,
  K_ACCEPTANCE,
  K_METRIC,
  MAKE_LIST,
  STATIONS,
} from "./first-article";

export const BRIEF_MARK = "INTERNAL · not a datasheet · K is empty";

export const BRIEF_TITLE = "QEJC — how it works, how it fires";

export const BRIEF_ONE_BREATH = QEJC_ONE_BREATH;

export const BRIEF_WHY =
  "A chest pump and a hose is a spine. This is one cut, one valve, two sides. If one side leads, it is not this product.";

export const FIRE_BEATS = [
  {
    id: "will",
    n: "1",
    title: "Will arrives",
    say: "A command leaves the mind. It is not in the chassis. It does not touch the muscle.",
  },
  {
    id: "ack",
    n: "2",
    title: "The pair hears it",
    say: "Field says the will got there. Light is the spare. No ack — nothing moves. HOLD.",
  },
  {
    id: "click",
    n: "3",
    title: "Sound opens the valve",
    say: "Sound is the effector. One click. One fail-closed valve. Both sides sit on that click. That is topology, not matching.",
  },
  {
    id: "air",
    n: "4",
    title: "The pair moves air",
    say: "Two seats in one pocket. Same pour. Local air only. No trunk. No hose from the chest.",
  },
  {
    id: "twitch",
    n: "5",
    title: "The joint twitches — or both hold",
    say: "Left and right peak together. If one rises and the other does not, HOLD both. Heat goes down the hollow. Peak-match is K. K is not written yet.",
  },
] as const;

export const HOLD_LAW = [
  {
    case: "All channels up · both seats live",
    result: "Twitch. Pair peaks together.",
  },
  {
    case: "Field dark, light spare",
    result: "Still a twitch. Spare ack is enough.",
  },
  {
    case: "Field and light both dark",
    result: "HOLD. Fail-closed. Dead.",
  },
  {
    case: "Sound dark",
    result: "Will is heard. Valve stays shut. Muscle does not move.",
  },
  {
    case: "Comms die mid-move",
    result: "HOLD. No drift.",
  },
  {
    case: "Left rises, right does not — or the reverse",
    result:
      "HOLD both. Single-side actuation is a fault. Sense both seats. A limp is not this product.",
  },
] as const;

export const DO_NOT_SAY = [
  "Do not quote a pressure, a cycle life, a frequency, or a time-to-peak. K is named. K is empty until the acceptance rule is met.",
  "Do not call the first coupon's number K. That is the failure the empty-K rule exists to stop.",
  "Do not call this a catalog part. Nobody sells it. We make the pair.",
  "Do not publish this as proven hardware. Lived demo is not two coupons that overlap.",
] as const;

export const READER_NOTES = [
  {
    id: "split",
    mine: "The fail-closed table was missing the pair-asymmetry row. In a device whose premise is that left and right peak together, a single-side actuation is the failure that matters most.",
    closed:
      "Row is in. Left moves, right does not → HOLD both. Topology stops a split command. Sense stops a torn seat.",
  },
  {
    id: "k",
    mine: "K was named but the acceptance rule was not. Without that written before the first measurement, whatever comes off the first coupon becomes the number by default.",
    closed:
      "Rule is written before the first click. 30 clicks, drop 3, median and IQR. First coupon is a candidate. K is written only when a second coupon's median sits inside the first's IQR and the reverse.",
  },
  {
    id: "topology",
    mine: "The strongest idea was underplayed. One cut. One valve. Both sides sit on it. The pair matches by topology, not by selection. That is a manufacturing claim. Redundant ack with a fail-closed default is the second.",
    closed: "Those two sentences now lead the brief. They are the counsel lines.",
  },
] as const;

export function briefMarkdown(): string {
  return [
    `# ${BRIEF_TITLE}`,
    "",
    BRIEF_MARK,
    "",
    "## For counsel",
    "",
    ...QEJC_COUNSEL.flatMap((c) => [`**${c.title}.** ${c.line}`, ""]),
    "## In one breath",
    "",
    BRIEF_ONE_BREATH,
    "",
    BRIEF_WHY,
    "",
    "## What it is",
    "",
    ...QEJC_BLUEPRINT.flatMap((b) => [`### ${b.title}`, "", b.lock, ""]),
    "## How it fires",
    "",
    ...FIRE_BEATS.flatMap((b) => [`${b.n}. **${b.title}.** ${b.say}`, ""]),
    "The five steps, short:",
    "",
    ...QEJC_STEPS.map((s, i) => `${i + 1}. ${s}`),
    "",
    "## Fail-closed",
    "",
    ...HOLD_LAW.map((h) => `- **${h.case}** — ${h.result}`),
    "",
    "## K — acceptance, written before the first click",
    "",
    `- Metric: ${K_ACCEPTANCE.metric}`,
    `- Protocol: ${K_ACCEPTANCE.clicksPerCoupon} clicks per coupon. Discard the first ${K_ACCEPTANCE.discardFirst}.`,
    `- ${K_ACCEPTANCE.statistic}`,
    `- First coupon: ${K_ACCEPTANCE.firstCoupon}`,
    `- Second coupon: ${K_ACCEPTANCE.secondCoupon}`,
    `- Write K when: ${K_ACCEPTANCE.writeWhen}`,
    `- After: ${K_ACCEPTANCE.third}`,
    `- Forbidden: ${K_ACCEPTANCE.forbidden}`,
    "",
    `Value of ${K_METRIC.symbol}: empty.`,
    "",
    "## First article",
    "",
    BUILD_ONE_LINE,
    "",
    "### Stations",
    "",
    ...STATIONS.map((s) => `${s.n}. ${s.title} — ${s.do}`),
    "",
    "### Buy",
    "",
    ...BUY_LIST.map((b) => `- ${b.item} — ${b.note}`),
    "",
    "### We make",
    "",
    ...MAKE_LIST.map((b) => `- ${b.item} — ${b.note}`),
    "",
    "## What we will not say",
    "",
    ...DO_NOT_SAY.map((d) => `- ${d}`),
    "",
    "## Reader notes — Everett",
    "",
    ...READER_NOTES.flatMap((n) => [
      `### ${n.id}`,
      "",
      `Raised: ${n.mine}`,
      "",
      `Closed: ${n.closed}`,
      "",
    ]),
  ].join("\n");
}

export const BRIEF_SPEAK = [
  QEJC_COUNSEL[0].line,
  QEJC_COUNSEL[1].line,
  "How it fires.",
  ...FIRE_BEATS.map((b) => `${b.title}. ${b.say}`),
  "Fail-closed. No ack, it holds. Sound dark, it is heard and silent. Comms die mid-move, it holds. One side fires and the other does not, both hold.",
  `K is ${K_METRIC.name}. First coupon is a candidate. Two coupons must overlap before K is written.`,
].join(" ");
