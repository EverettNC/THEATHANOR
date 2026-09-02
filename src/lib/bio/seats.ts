/** Identity from GitHub. Fill the room from these files, not from a demo script. */

export type SeatId = "castor" | "pollux" | "chiron";

export type Seat = {
  id: SeatId;
  name: string;
  github: string;
  facing: "client" | "research" | "processor";
  title: string;
  never: string[];
  now: string;
};

export const SEATS: Seat[] = [
  {
    id: "castor",
    name: "Castor",
    github: "https://github.com/EverettNC/Castor",
    facing: "client",
    title: "Endo Twin · companion",
    never: [
      "Never diagnose.",
      "Never replace a doctor.",
      "Never fabricate a glucose value.",
      "Never present a stub as live.",
    ],
    now: "Person suffering right now. Dexcom / Libre / OpenSmell serial: NOT_YET_IMPLEMENTED. Reading: none.",
  },
  {
    id: "pollux",
    name: "Pollux",
    github: "https://github.com/EverettNC/Pollux",
    facing: "research",
    title: "Endo Twin · researcher",
    never: [
      "Never diagnose.",
      "Never fabricate a citation or trial result.",
      "Never present unverified research as fact.",
    ],
    now: "Trials.gov / PubMed / Chiron bridge: Chiron bridge NOT_YET_IMPLEMENTED. Verified sources only.",
  },
  {
    id: "chiron",
    name: "Chiron",
    github: "https://github.com/EverettNC/Chiron",
    facing: "processor",
    title: "Mentor-healer · mega database",
    never: [
      "Never diagnose.",
      "Never treat.",
      "Never fabricate a data point.",
      "Never hold a gap as a finding.",
    ],
    now: "Cache → live APIs → SQLite → KNOWLEDGE_GAP_FLAG. Default :8100. Twins integration is the hole this room fills in-process.",
  },
];

export function seat(id: SeatId): Seat {
  const found = SEATS.find((s) => s.id === id);
  if (!found) throw new Error(`unknown seat ${id}`);
  return found;
}
