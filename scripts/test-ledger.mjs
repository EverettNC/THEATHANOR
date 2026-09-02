#!/usr/bin/env node
// The Athanor — test ledger.
// Runs the suite, appends one immutable JSON line per run to .testledger/runs.jsonl.
// Append only. Nothing here edits or removes a prior line.
// Feeds the study sheets. The Christman AI Project — Luma Cognify AI.

import { execSync, spawnSync } from "node:child_process";
import { appendFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DIR = join(ROOT, ".testledger");
const LEDGER = join(DIR, "runs.jsonl");

function sh(cmd) {
  try { return execSync(cmd, { cwd: ROOT, encoding: "utf8" }).trim(); }
  catch { return null; }
}

const started = new Date().toISOString();
const t0 = Date.now();
const run = spawnSync("npm", ["test"], { cwd: ROOT, encoding: "utf8", shell: false });
const out = `${run.stdout || ""}${run.stderr || ""}`;
const wall = Date.now() - t0;

const num = (label) => {
  const m = out.match(new RegExp(`^\\s*\\S?\\s*${label}\\s+(\\d+)\\s*$`, "m"));
  return m ? Number(m[1]) : null;
};

// Individual test names, in order, with their verdict.
const cases = [];
for (const line of out.split("\n")) {
  const m = line.match(/^\s*([✔✖×])\s+(.+?)\s+\(([\d.]+)ms\)\s*$/);
  if (m) cases.push({ ok: m[1] === "✔", name: m[2].trim(), ms: Number(m[3]) });
}

const record = {
  at: started,
  wall_ms: wall,
  exit: run.status,
  git: {
    head: sh("git rev-parse --short HEAD"),
    branch: sh("git rev-parse --abbrev-ref HEAD"),
    dirty: (sh("git status --porcelain") || "").length > 0,
  },
  totals: {
    tests: num("tests"),
    suites: num("suites"),
    pass: num("pass"),
    fail: num("fail"),
    skipped: num("skipped"),
    todo: num("todo"),
  },
  cases,
  // Rule 13: if the runner itself failed to produce a summary, say so.
  // Never let a missing number read as a zero-failure run.
  summary_parsed: num("tests") !== null,
};

if (!existsSync(DIR)) mkdirSync(DIR, { recursive: true });
appendFileSync(LEDGER, JSON.stringify(record) + "\n", "utf8");

const t = record.totals;
const state = !record.summary_parsed ? "NO SUMMARY — runner did not report"
  : t.fail > 0 ? `FAIL ${t.fail}/${t.tests}`
  : `pass ${t.pass}/${t.tests}`;
console.log(`[${started}] ${state}  head=${record.git.head}${record.git.dirty ? "+dirty" : ""}  ${wall}ms`);
process.exit(0);
