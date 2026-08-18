/**
 * Live search for the regiment. Hits only. Do not invent measurements.
 */

import { createServerFn } from "@tanstack/react-start";
import { searchKnowledge } from "@/lib/research/knowledge";
import { QEJC_SKU } from "./qejc";

export type SearchHit = {
  title: string;
  url: string;
  snippet: string;
};

export type SearchInput = {
  sku: string;
  name: string;
  description: string;
  openIssues?: string[];
};

const QEJC_QUERIES = [
  "miniature diaphragm compressor robotics",
  "McKibben pneumatic artificial muscle",
  "fail closed pneumatic valve",
];

const EMPTY_NOTE = "Search came back empty. Still working from the desk.";
const UA = "THEATHANOR-WithoutRegret/1.0 (https://github.com/EverettNC/THEATHANOR)";

function stripHtml(raw: string): string {
  return raw
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function isQejcLike(sku: string, name: string, description: string): boolean {
  const blob = `${sku} ${name} ${description}`;
  return sku === QEJC_SKU || /QEJC|diaphragm|pair coupon/i.test(blob);
}

function queriesFor(input: SearchInput): string[] {
  if (isQejcLike(input.sku, input.name, input.description)) return [...QEJC_QUERIES];
  const q = `${input.name} ${input.sku}`.trim();
  return q ? [q] : [input.sku || input.name];
}

type DdgTopic = {
  Text?: string;
  FirstURL?: string;
  Result?: string;
  Name?: string;
  Topics?: DdgTopic[];
};

function walkDdg(topics: DdgTopic[] | undefined, out: SearchHit[]) {
  if (!topics) return;
  for (const t of topics) {
    if (t.Topics) walkDdg(t.Topics, out);
    const title = stripHtml(t.Text ?? t.Result ?? "");
    const url = (t.FirstURL ?? "").trim();
    if (!title || !url) continue;
    out.push({ title: title.slice(0, 160), url, snippet: title.slice(0, 280) });
  }
}

async function fetchJson(url: string): Promise<unknown | null> {
  try {
    const res = await fetch(url, {
      headers: { Accept: "application/json", "User-Agent": UA },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

async function duckDuckGo(q: string): Promise<SearchHit[]> {
  const url = `https://api.duckduckgo.com/?q=${encodeURIComponent(q)}&format=json&no_html=1&skip_disambig=1`;
  const raw = (await fetchJson(url)) as {
    Heading?: string;
    AbstractText?: string;
    AbstractURL?: string;
    Abstract?: string;
    RelatedTopics?: DdgTopic[];
    Results?: DdgTopic[];
  } | null;
  if (!raw) return [];
  const hits: SearchHit[] = [];
  const abstract = stripHtml(raw.AbstractText || raw.Abstract || "");
  const absUrl = (raw.AbstractURL ?? "").trim();
  if (abstract && absUrl) {
    hits.push({
      title: stripHtml(raw.Heading || q).slice(0, 160) || q,
      url: absUrl,
      snippet: abstract.slice(0, 280),
    });
  }
  walkDdg(raw.Results, hits);
  walkDdg(raw.RelatedTopics, hits);
  return hits;
}

async function wikipedia(q: string): Promise<SearchHit[]> {
  const url =
    `https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(q)}` +
    `&limit=3&namespace=0&format=json&origin=*`;
  const raw = (await fetchJson(url)) as unknown;
  if (!Array.isArray(raw) || raw.length < 4) return [];
  const titles = raw[1];
  const descs = raw[2];
  const urls = raw[3];
  if (!Array.isArray(titles) || !Array.isArray(urls)) return [];
  const hits: SearchHit[] = [];
  for (let i = 0; i < titles.length; i += 1) {
    const title = stripHtml(String(titles[i] ?? ""));
    const href = String(urls[i] ?? "").trim();
    const snippet = stripHtml(String(Array.isArray(descs) ? (descs[i] ?? "") : ""));
    if (!title || !href) continue;
    hits.push({ title: title.slice(0, 160), url: href, snippet: snippet.slice(0, 280) });
  }
  return hits;
}

function knowledgeHits(queries: string[]): SearchHit[] {
  const seen = new Set<string>();
  const hits: SearchHit[] = [];
  for (const q of queries) {
    for (const entry of searchKnowledge(q, 4)) {
      if (seen.has(entry.id)) continue;
      seen.add(entry.id);
      hits.push({
        title: stripHtml(entry.title).slice(0, 160),
        url: `lab-knowledge:${entry.id}`,
        snippet: stripHtml(entry.summary || entry.detail).slice(0, 280),
      });
    }
  }
  return hits;
}

function capUnique(hits: SearchHit[], limit: number): SearchHit[] {
  const seen = new Set<string>();
  const out: SearchHit[] = [];
  for (const h of hits) {
    const key = h.url || h.title;
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push({
      title: stripHtml(h.title).slice(0, 160),
      url: h.url,
      snippet: stripHtml(h.snippet).slice(0, 280),
    });
    if (out.length >= limit) break;
  }
  return out;
}

export async function collectViableHits(
  data: SearchInput,
): Promise<{ hits: SearchHit[]; note: string }> {
  const queries = queriesFor(data);
  const web = await Promise.all(queries.flatMap((q) => [duckDuckGo(q), wikipedia(q)]));
  const hits = capUnique([...web.flat(), ...knowledgeHits(queries)], 12);
  return {
    hits,
    note:
      hits.length === 0
        ? EMPTY_NOTE
        : `Search filed ${hits.length} hit${hits.length === 1 ? "" : "s"}. No invented numbers.`,
  };
}

export const searchViableOptions = createServerFn({ method: "POST" })
  .validator((input: SearchInput) => {
    if (!input || typeof input.sku !== "string" || typeof input.name !== "string") {
      throw new Error("Product required.");
    }
    return {
      sku: input.sku.trim().slice(0, 120),
      name: input.name.trim().slice(0, 240),
      description:
        typeof input.description === "string" ? input.description.trim().slice(0, 1200) : "",
      openIssues: Array.isArray(input.openIssues)
        ? input.openIssues.filter((s) => typeof s === "string").slice(0, 8)
        : [],
    };
  })
  .handler(async ({ data }): Promise<{ hits: SearchHit[]; note: string }> => {
    return collectViableHits(data);
  });
