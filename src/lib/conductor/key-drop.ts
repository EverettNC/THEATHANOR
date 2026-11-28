/**
 * The Conductor drop box.
 *
 * A key dropped here is absorbed into this running Athanor server and nowhere else:
 * no browser storage, no .env, no file, no log, and it is never shown back.
 * When the server stops, the key is gone; drop it again.
 *
 * Why it lives on the server: a key held in one browser ties every desk to that
 * browser. Held here, every tab, every browser and the office runner use the same
 * key, because every model call already goes through this server.
 *
 * Server-only. Never import from client code.
 */

import { sanitizeApiKey } from "./load-env.server.ts";
import { PROVIDER_SLOT_IDS } from "./types.ts";

export type DropSlotId = (typeof PROVIDER_SLOT_IDS)[number];

// Held on the process, not the module: a code reload in the running Athanor must not
// drop Everett's key. Still memory only; when the process stops, it is gone.
const HOLD = Symbol.for("athanor.conductor.key-drop");
const g = globalThis as typeof globalThis & { [HOLD]?: Map<DropSlotId, string> };
const held: Map<DropSlotId, string> = g[HOLD] ?? (g[HOLD] = new Map<DropSlotId, string>());

export function isDropSlot(id: unknown): id is DropSlotId {
  return typeof id === "string" && (PROVIDER_SLOT_IDS as readonly string[]).includes(id);
}

/** Absorb a key into server memory. Throws loud on a bad slot or a non-key. */
export function absorbKey(id: unknown, raw: unknown): DropSlotId {
  if (!isDropSlot(id)) {
    throw new Error(`No Conductor slot named "${String(id)}".`);
  }
  const key = sanitizeApiKey(typeof raw === "string" ? raw : "");
  if (!key) {
    throw new Error("That is not a key. Nothing was absorbed.");
  }
  held.set(id, key);
  return id;
}

/** The absorbed key for a slot, for the server's own outbound call. Never return this to a client. */
export function heldKey(id: DropSlotId): string | undefined {
  return held.get(id);
}

/** Which slots hold a key. Names only, never values. */
export function heldSlots(): DropSlotId[] {
  return PROVIDER_SLOT_IDS.filter((id) => held.has(id));
}

/** Let go of one slot's key. Returns whether one was held. */
export function releaseKey(id: unknown): boolean {
  if (!isDropSlot(id)) {
    throw new Error(`No Conductor slot named "${String(id)}".`);
  }
  return held.delete(id);
}
