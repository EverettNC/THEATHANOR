/**
 * Five streams. Not one door.
 * Four are sensory. The fifth is the building — the room that holds the other four.
 * Canon: The Fifth Element — The Building Is the Fifth Stream (2026-08-06).
 */

export const STREAMS = [
  { id: "word", label: "Word", short: "What you're asking" },
  { id: "sight", label: "Sight", short: "Photo" },
  { id: "sound", label: "Sound", short: "Voice / room tone" },
  { id: "motion", label: "Motion", short: "Short clip" },
  { id: "room", label: "The building", short: "Fifth stream · the container" },
] as const;

export type StreamId = (typeof STREAMS)[number]["id"];

export type RoomStamp = {
  /** Which chamber of the compound they are standing in */
  chamber: string;
  /** Wall-clock when the consult was sent */
  at: number;
  /** What the room is doing — fan, storm, basement, researchers */
  ambient: string;
};

export function defaultChamber(): string {
  return "THE FLOOR · THE ATHANOR";
}

export function formatRoomForModel(room: RoomStamp): string {
  const when = new Date(room.at).toLocaleString();
  return [
    "FIFTH STREAM — the building, not a channel.",
    `Chamber: ${room.chamber}`,
    `When: ${when}`,
    room.ambient.trim()
      ? `Ambient (the fan, the storm, the room): ${room.ambient.trim()}`
      : "Ambient: not named this turn — the room is still the container.",
    "Do not treat the question as a filing cabinet. The other streams were recorded inside this room.",
  ].join("\n");
}
