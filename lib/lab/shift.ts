import { synthesizeOffline } from "@/lib/research/synthesize";
import { runResearch } from "@/lib/research/server";
import { useLabStore } from "@/lib/research/store";
import type { ResearchResult } from "@/lib/research/synthesize";

export const OWNER_DROP = `Owner drop — file this as live work now.

1) Niveus paperwork was signed last night with AWS. NVIDIA Jensen wants to meet the owner about what he saw in the pitch deck. He already knows the owner from the Niveus Awards.
2) Jennifer Wortham joined Niveus as founding member of the Doc Go-To-Market team.
3) Without Regret is the owner's private board. If you are not filing work, you are not working.

Each specialist: what you will do in the next 48 hours for the Jensen meeting and GTM, what is not ready, and what you need from the owner. Concrete. No fluff.`;

const SHIFT_FLAG = "without-regret-last-shift";

export function lastShiftAt(): number | null {
  if (typeof window === "undefined") return null;
  const n = Number(window.localStorage.getItem(SHIFT_FLAG) ?? "");
  return Number.isFinite(n) && n > 0 ? n : null;
}

function markShift(at: number) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(SHIFT_FLAG, String(at));
}

function fileResult(query: string, result: ResearchResult) {
  const store = useLabStore.getState();
  const sid = store.createSession({
    mode: "full",
    title: result.title.slice(0, 80) || "Shift brief",
  });
  store.appendMessage(sid, {
    id: `${sid}-q`,
    role: "user",
    content: query,
    createdAt: Date.now(),
  });
  store.appendMessage(sid, {
    id: `${sid}-a`,
    role: "assistant",
    content: result.summary,
    createdAt: Date.now(),
    result,
  });
  for (const section of result.sections) {
    store.addNotebook({
      title: `${section.expertName} — ${section.shortTitle}`,
      body: section.content,
      tags: ["shift", "live"],
      expertId: section.expertId,
    });
  }
  markShift(Date.now());
  return sid;
}

export async function putCrewOnJob(query: string): Promise<{ sessionId: string; live: boolean }> {
  const q = query.trim();
  if (!q) throw new Error("Nothing to work");

  const offline = synthesizeOffline({ query: q, mode: "full" });
  const sessionId = fileResult(q, offline);

  try {
    const live = await runResearch({ data: { query: q, mode: "full" } });
    if (live.usedLiveModel) {
      useLabStore.getState().appendMessage(sessionId, {
        id: `${sessionId}-live`,
        role: "assistant",
        content: live.summary,
        createdAt: Date.now(),
        result: live,
      });
      for (const section of live.sections) {
        useLabStore.getState().addNotebook({
          title: `${section.expertName} — live`,
          body: section.content,
          tags: ["shift", "live"],
          expertId: section.expertId,
        });
      }
      markShift(Date.now());
      return { sessionId, live: true };
    }
  } catch {
    /* offline already filed */
  }
  return { sessionId, live: false };
}

export function shouldAutoShift(now = Date.now()) {
  const last = lastShiftAt();
  if (!last) return true;
  return now - last > 2 * 60 * 60 * 1000;
}
