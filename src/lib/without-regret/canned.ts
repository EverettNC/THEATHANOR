/**
 * The old office gate (office-test.ts, removed 2026-11-28) wrote one fixed template for
 * every product: "Same five. Empirical 0. Under 95.", findings that said all five members
 * had filed three options when none had run, and the QEJC option text pasted onto gripper
 * pads and gear sets. The regiment loop filed it every few minutes. It was never a test.
 * These predicates find it so the vault drops it on load. Pure: no store, no browser.
 */

export const CANNED_GATE_KIND = "office-gate";
export const REGIMENT_SUFFIX = " · regiment";
const CANNED_NOTE_TAIL = "Bench is not the number.";

export function isCannedGate(t: { kind?: string }): boolean {
  return t.kind === CANNED_GATE_KIND;
}

export function isRegimentBrief(s: { title?: string }): boolean {
  return (s.title ?? "").endsWith(REGIMENT_SUFFIX);
}

/** The five private-office notes the regiment filed with every gate. */
export function isCannedNote(n: { body?: string }): boolean {
  const body = (n.body ?? "").trimEnd();
  return body.includes("OPTION 1:") && body.endsWith(CANNED_NOTE_TAIL);
}

export function dropCanned<
  V extends {
    tests: { kind?: string }[];
    sessions: { title?: string }[];
    notebook: { body?: string }[];
  },
>(v: V): V {
  return {
    ...v,
    tests: v.tests.filter((t) => !isCannedGate(t)),
    sessions: v.sessions.filter((s) => !isRegimentBrief(s)),
    notebook: v.notebook.filter((n) => !isCannedNote(n)),
  };
}
