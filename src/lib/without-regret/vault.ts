import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { ExpertId } from "@/lib/research/experts";
import type { ResearchResult } from "@/lib/research/synthesize";
import seed from "../../../docs/without-regret/lab-vault.json";
import { dropCanned } from "./canned";
import { QEJC_PRODUCT_ID, QEJC_SKU, QEJC_SPEC } from "./qejc";
import type {
  OfficeBrief,
  OfficeNote,
  OfficeProduct,
  OfficeTest,
  OfficeVault,
} from "./types";

function uid() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

const FILED_AT = Date.parse("2026-08-18T17:00:00.000Z") || 1787011200000;

const QEJC_PRODUCT: OfficeProduct = {
  id: QEJC_PRODUCT_ID,
  ...QEJC_SPEC,
  createdAt: FILED_AT,
  updatedAt: FILED_AT,
};

const QEJC_NOTE: OfficeNote = {
  id: "wr-note-qejc-2026-08-18",
  title: "QEJC-01 on the desk",
  body: "Public locker is EverettNC/QEJC. Pair coupon is first article. K empty. Empirical 0. Public share locked. Not Aether. Not The Floor.",
  tags: ["qejc", "desk", "internal"],
  createdAt: FILED_AT,
  updatedAt: FILED_AT,
};

function asVault(raw: unknown): OfficeVault {
  const v = (raw ?? {}) as Partial<OfficeVault>;
  return {
    version: typeof v.version === "number" ? v.version : 1,
    updatedAt: typeof v.updatedAt === "number" ? v.updatedAt : 0,
    products: Array.isArray(v.products) ? (v.products as OfficeProduct[]) : [],
    tests: Array.isArray(v.tests) ? (v.tests as OfficeTest[]) : [],
    sessions: Array.isArray(v.sessions) ? (v.sessions as OfficeBrief[]) : [],
    notebook: Array.isArray(v.notebook) ? (v.notebook as OfficeNote[]) : [],
    activeSessionId: v.activeSessionId ?? null,
  };
}

function byId<T extends { id: string }>(a: T[], b: T[]): T[] {
  const map = new Map<string, T>();
  for (const item of a) map.set(item.id, item);
  for (const item of b) {
    const prev = map.get(item.id);
    const prevT =
      "updatedAt" in (prev ?? {})
        ? Number((prev as { updatedAt?: number }).updatedAt ?? 0)
        : 0;
    const nextT =
      "updatedAt" in item ? Number((item as { updatedAt?: number }).updatedAt ?? 0) : 0;
    if (!prev || nextT >= prevT) map.set(item.id, item);
  }
  return [...map.values()];
}

// The QEJC card on the desk is Everett's canon (qejc.ts), never an older copy a
// browser or the vault file kept. Its canon fields are rewritten from QEJC_SPEC on
// every load; only its id and filing date are kept.
function ensureQejc(v: OfficeVault): OfficeVault {
  const isQejc = (p: OfficeProduct) => p.id === QEJC_PRODUCT_ID || p.sku === QEJC_SKU;
  const products = v.products.some(isQejc)
    ? v.products.map((p) => (isQejc(p) ? { ...p, ...QEJC_SPEC, id: QEJC_PRODUCT_ID } : p))
    : [QEJC_PRODUCT, ...v.products];
  const notebook = v.notebook.some((n) => n.id === QEJC_NOTE.id)
    ? v.notebook
    : [QEJC_NOTE, ...v.notebook];
  return {
    ...v,
    products,
    notebook,
    updatedAt: Math.max(v.updatedAt, QEJC_PRODUCT.updatedAt),
  };
}

const seeded = ensureQejc(dropCanned(asVault(seed)));

interface OfficeState extends OfficeVault {
  dropNote: (title: string, body: string) => string;
  fileProductTest: (test: OfficeTest) => void;
  fileOfficeTurns: (query: string, turns: { memberId: string; memberName: string; content: string }[]) => string;
  fileOfficeTurn: (
    query: string,
    turn: { memberId: string; memberName: string; content: string; live?: boolean },
  ) => string;
  fileBrief: (opts: {
    title: string;
    query: string;
    mode: "solo" | "team" | "full";
    expertId?: ExpertId;
    result?: ResearchResult;
  }) => string;
  snapshot: () => OfficeVault;
}

export const useOfficeVault = create<OfficeState>()(
  persist(
    (set, get) => ({
      ...seeded,

      fileOfficeTurn: (query, turn) => {
        const now = Date.now();
        const sid = uid();
        const live = turn.live !== false;
        const note: OfficeNote = {
          id: uid(),
          title: live ? `${turn.memberName} — private office` : `${turn.memberName} — line dark`,
          body: turn.content,
          tags: live
            ? ["office-team", "filed", "regiment", turn.memberId]
            : ["office-team", "dark", "regiment"],
          expertId: live ? turn.memberId : undefined,
          createdAt: now,
          updatedAt: now,
        };
        const brief: OfficeBrief = {
          id: sid,
          title: query.trim().slice(0, 96),
          mode: "solo",
          expertId: live ? turn.memberId : undefined,
          updatedAt: now,
          messages: [
            { id: `${sid}-q`, role: "user", content: query, createdAt: now },
            {
              id: `${sid}-a`,
              role: "assistant",
              content: `${turn.memberName}: ${turn.content.slice(0, 240)}`,
              createdAt: now + 1,
            },
          ],
        };
        set((s) => ({
          sessions: [brief, ...s.sessions].slice(0, 40),
          notebook: [note, ...s.notebook].slice(0, 80),
          activeSessionId: sid,
          updatedAt: now,
        }));
        return sid;
      },

      fileOfficeTurns: (query, turns) => {
        const now = Date.now();
        const sid = uid();
        const notes: OfficeNote[] = turns.map((t) => ({
          id: uid(),
          title: `${t.memberName} — private office`,
          body: t.content,
          tags: ["office-team", "filed", t.memberId],
          expertId: t.memberId,
          createdAt: now,
          updatedAt: now,
        }));
        const brief: OfficeBrief = {
          id: sid,
          title: query.trim().slice(0, 96),
          mode: "full",
          updatedAt: now,
          messages: [
            { id: `${sid}-q`, role: "user", content: query, createdAt: now },
            {
              id: `${sid}-a`,
              role: "assistant",
              content: turns.map((t) => `${t.memberName}: ${t.content.slice(0, 240)}`).join("\n\n"),
              createdAt: now + 1,
            },
          ],
        };
        set((s) => ({
          sessions: [brief, ...s.sessions].slice(0, 40),
          notebook: [...notes, ...s.notebook].slice(0, 80),
          activeSessionId: sid,
          updatedAt: now,
        }));
        return sid;
      },

      fileProductTest: (test) => {
        set((s) => ({
          tests: [test, ...s.tests].slice(0, 80),
          updatedAt: test.createdAt,
        }));
      },

      dropNote: (title, body) => {
        const id = uid();
        const now = Date.now();
        const note: OfficeNote = {
          id,
          title: title.trim() || "Owner drop",
          body: body.trim(),
          tags: ["drop", "owner"],
          createdAt: now,
          updatedAt: now,
        };
        set((s) => ({
          notebook: [note, ...s.notebook].slice(0, 80),
          updatedAt: now,
        }));
        return id;
      },

      fileBrief: ({ title, query, mode, expertId, result }) => {
        const now = Date.now();
        const sid = uid();
        const brief: OfficeBrief = {
          id: sid,
          title: title.trim().slice(0, 96) || query.slice(0, 96),
          mode,
          expertId,
          updatedAt: now,
          messages: [
            {
              id: `${sid}-q`,
              role: "user",
              content: query,
              createdAt: now,
            },
            ...(result
              ? [
                  {
                    id: `${sid}-a`,
                    role: "assistant" as const,
                    content: result.summary,
                    createdAt: now + 1,
                    result,
                  },
                ]
              : []),
          ],
        };
        const notes: OfficeNote[] = (result?.sections ?? []).map((sec) => ({
          id: uid(),
          title: `${sec.expertName} — ${sec.shortTitle}`,
          body: sec.content,
          tags: ["brief", "filed"],
          expertId: sec.expertId,
          createdAt: now + 1,
          updatedAt: now + 1,
        }));
        set((s) => ({
          sessions: [brief, ...s.sessions].slice(0, 40),
          notebook: [...notes, ...s.notebook].slice(0, 80),
          activeSessionId: sid,
          updatedAt: now + 1,
        }));
        return sid;
      },

      snapshot: () => {
        const s = get();
        return {
          version: s.version,
          updatedAt: s.updatedAt,
          products: s.products,
          tests: s.tests,
          sessions: s.sessions,
          notebook: s.notebook,
          activeSessionId: s.activeSessionId,
        };
      },
    }),
    {
      name: "without-regret-office-v1",
      merge: (persisted, current) => {
        const p = asVault(persisted);
        const merged = ensureQejc(dropCanned({
          version: Math.max(p.version, current.version),
          updatedAt: Math.max(p.updatedAt, current.updatedAt),
          products: byId(current.products, p.products),
          tests: byId(current.tests, p.tests),
          sessions: byId(current.sessions, p.sessions),
          notebook: byId(current.notebook, p.notebook),
          activeSessionId: p.activeSessionId ?? current.activeSessionId,
        }));
        return { ...current, ...merged };
      },
    },
  ),
);
