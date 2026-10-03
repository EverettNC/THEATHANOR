/**
 * Append-only chain of custody for Biological Testing.
 * Correct a wrong line with a new line. Never edit. Never delete.
 */

export type CustodyActor = "castor" | "pollux" | "chiron" | "carbon";

export type CustodyAction =
  | "ROOM_OPEN"
  | "CASE_LOADED"
  | "NOSE_READ"
  | "CASTOR_NOTE"
  | "POLLUX_NOTE"
  | "CHIRON_GAP"
  | "CHIRON_HOLD"
  | "MEDGEMMA_REQUEST"
  | "MEDGEMMA_RESULT"
  | "MEDGEMMA_HOLD"
  | "EXPORT";

export type CustodyEntry = {
  seq: number;
  at: string;
  actor: CustodyActor;
  action: CustodyAction;
  caseId: string | null;
  detail: string;
  prevHash: string;
  hash: string;
};

const GENESIS = "GENESIS";

/** FNV-1a 32 — integrity of the lab log, not an HSM. */
export function chainHash(input: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}

function payload(entry: Omit<CustodyEntry, "hash">): string {
  return [
    entry.seq,
    entry.at,
    entry.actor,
    entry.action,
    entry.caseId ?? "",
    entry.detail,
    entry.prevHash,
  ].join("|");
}

export function appendCustody(
  chain: CustodyEntry[],
  next: {
    actor: CustodyActor;
    action: CustodyAction;
    caseId?: string | null;
    detail: string;
    at?: string;
  },
): CustodyEntry[] {
  const prevHash = chain.length === 0 ? GENESIS : chain[chain.length - 1]!.hash;
  const unsigned: Omit<CustodyEntry, "hash"> = {
    seq: chain.length + 1,
    at: next.at ?? new Date().toISOString(),
    actor: next.actor,
    action: next.action,
    caseId: next.caseId ?? null,
    detail: next.detail,
    prevHash,
  };
  const entry: CustodyEntry = {
    ...unsigned,
    hash: chainHash(payload(unsigned)),
  };
  return [...chain, entry];
}

export function verifyCustody(chain: CustodyEntry[]): { ok: true } | { ok: false; at: number; reason: string } {
  for (let i = 0; i < chain.length; i++) {
    const e = chain[i]!;
    const expectPrev = i === 0 ? GENESIS : chain[i - 1]!.hash;
    if (e.prevHash !== expectPrev) {
      return { ok: false, at: e.seq, reason: "prevHash break" };
    }
    if (e.seq !== i + 1) {
      return { ok: false, at: e.seq, reason: "seq break" };
    }
    const unsigned: Omit<CustodyEntry, "hash"> = {
      seq: e.seq,
      at: e.at,
      actor: e.actor,
      action: e.action,
      caseId: e.caseId,
      detail: e.detail,
      prevHash: e.prevHash,
    };
    if (chainHash(payload(unsigned)) !== e.hash) {
      return { ok: false, at: e.seq, reason: "hash mismatch" };
    }
  }
  return { ok: true };
}

export function refuseMutate(): never {
  throw new Error("Chain of custody is append-only. Correct with a new line.");
}
