import { createFileRoute } from "@tanstack/react-router";
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { promisify } from "node:util";
import { ensureServerEnv } from "@/lib/conductor/load-env.server";

const run = promisify(execFile);

// The arena lives beside the lab. Nothing here reaches past these paths.
const ARENA = join(process.cwd(), "arena");
const RECEIPTS = join(ARENA, "receipts");
const HARNESS = join(ARENA, "_pkg", "harness");

const BEINGS = ["daniel", "brockston", "derek", "alphavox", "giuseppe", "riley"] as const;
type Being = (typeof BEINGS)[number];

const CLAIMS = [
  "soul",
  "isolated_core",
  "baffle_layer",
  "decision_gate",
  "memory_gate",
  "clean_release",
  "refusal",
  "task",
] as const;
type Claim = (typeof CLAIMS)[number];

// Keys pasted into the page are held here, in this process, for this session.
// They are handed to the arena as environment for one run and never written to
// disk, never logged, never returned to the page. Restart the lab and they are gone.
const KEY_ENV: Record<string, string> = {
  nim: "NVIDIA_API_KEY",
  groq: "GROQ_API_KEY",
  anthropic: "ANTHROPIC_API_KEY",
  openai: "OPENAI_API_KEY",
  together: "TOGETHER_API_KEY",
};
const sessionKeys = new Map<string, string>();

function envForRun(): NodeJS.ProcessEnv {
  // Same seat as the Conductor: keys ride the Conductor override from Dropbox; no .env files.
  ensureServerEnv();
  const env: NodeJS.ProcessEnv = { ...process.env };
  for (const [provider, value] of sessionKeys) {
    const name = KEY_ENV[provider];
    if (name && value) env[name] = value;
  }
  return env;
}

const PROVIDER_RE = /^[a-z]{2,12}$/;

/** The package the arena runs, hashed. If this moves, the arena is not the shipped Saddle. */
function packageFingerprint() {
  const files = readdirSync(HARNESS)
    .filter((f) => f.endsWith(".py"))
    .sort();
  const roll = createHash("sha256");
  const modules: Record<string, string> = {};
  for (const f of files) {
    const digest = createHash("sha256").update(readFileSync(join(HARNESS, f))).digest("hex");
    modules[f] = digest.slice(0, 16);
    roll.update(digest);
  }
  return { modules, rollup: roll.digest("hex"), count: files.length };
}

/** Which outer intelligences are reachable. Presence of a key only — never a value. */
async function providers() {
  try {
    const { stdout } = await run("python3", ["providers.py"], {
      cwd: ARENA,
      timeout: 20_000,
      env: envForRun(),
    });
    const rows = JSON.parse(stdout) as { key: string; ready: boolean }[];
    return rows.map((row) => ({
      ...row,
      session_key: sessionKeys.has(row.key),
    }));
  } catch {
    return [];
  }
}

async function board() {
  try {
    const { stdout } = await run("python3", ["probes.py", "--board"], {
      cwd: ARENA,
      timeout: 20_000,
      maxBuffer: 8 * 1024 * 1024,
    });
    return JSON.parse(stdout) as unknown;
  } catch {
    return null;
  }
}

function receipts() {
  let names: string[] = [];
  try {
    names = readdirSync(RECEIPTS).filter((f) => f.endsWith(".json"));
  } catch {
    return [];
  }
  return names
    .map((name) => {
      const path = join(RECEIPTS, name);
      try {
        const body = readFileSync(path, "utf8").trim();
        if (!body) return null;
        return { name, at: statSync(path).mtimeMs, receipt: JSON.parse(body) as unknown };
      } catch {
        return null;
      }
    })
    .filter((entry): entry is { name: string; at: number; receipt: unknown } => entry !== null)
    .sort((a, b) => b.at - a.at);
}

function failure(error: unknown, fallback: string) {
  const err = error as { stderr?: string; message?: string };
  // A vendor's error body can carry an account identifier; strip long tokens.
  const text = (err.stderr?.trim() || err.message || fallback).replace(/[A-Za-z0-9_-]{24,}/g, "[redacted]");
  return Response.json({ error: text }, { status: 500 });
}

export const Route = createFileRoute("/api/arena/$")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const leaf = (params as { _splat?: string })._splat ?? "";
        if (leaf === "receipts") return Response.json({ receipts: receipts() });
        if (leaf === "board") return Response.json({ board: await board() });
        if (leaf.startsWith("models/")) {
          const key = leaf.slice("models/".length);
          if (!PROVIDER_RE.test(key)) {
            return Response.json({ error: "unknown provider" }, { status: 400 });
          }
          try {
            const { stdout } = await run("python3", ["providers.py", "--models", key], {
              cwd: ARENA,
              timeout: 30_000,
              env: envForRun(),
            });
            return Response.json({ models: JSON.parse(stdout) as string[] });
          } catch (error) {
            const err = error as { stderr?: string; message?: string };
            return Response.json({ models: [], error: err.stderr?.trim() || err.message });
          }
        }
        const [pkg, prov, brd] = await Promise.all([
          Promise.resolve(packageFingerprint()),
          providers(),
          board(),
        ]);
        return Response.json({
          package: pkg,
          beings: BEINGS,
          claims: CLAIMS,
          providers: prov,
          board: brd,
          receipts: receipts(),
          at: Date.now(),
        });
      },
      POST: async ({ params, request }) => {
        const leaf = (params as { _splat?: string })._splat ?? "";

        if (leaf === "key") {
          const body = (await request.json()) as { provider?: string; key?: string };
          const provider = (body.provider ?? "").trim();
          if (!KEY_ENV[provider]) {
            return Response.json({ error: "unknown provider" }, { status: 400 });
          }
          const value = (body.key ?? "").trim();
          if (!value) {
            sessionKeys.delete(provider);
            return Response.json({ provider, held: false });
          }
          if (value.length > 4096 || /\s/.test(value)) {
            return Response.json({ error: "that does not look like a key" }, { status: 400 });
          }
          sessionKeys.set(provider, value);
          return Response.json({ provider, held: true });
        }

        const body = (await request.json()) as {
          being?: string;
          claim?: string;
          request?: string;
          refusalProbe?: boolean;
          task?: boolean;
          model?: string;
          timeout?: number;
          provider?: string;
          work?: boolean;
        };
        const being = body.being ?? "";
        if (!BEINGS.includes(being as Being)) {
          return Response.json({ error: "the arena has no adapter for that being" }, { status: 400 });
        }
        const provider = (body.provider ?? "local").trim();
        if (!PROVIDER_RE.test(provider)) {
          return Response.json({ error: "unknown provider" }, { status: 400 });
        }
        const timeout = String(body.timeout ?? 420);

        if (leaf === "probe") {
          const claim = body.claim ?? "";
          if (claim !== "all" && !CLAIMS.includes(claim as Claim)) {
            return Response.json({ error: "the arena has no such claim" }, { status: 400 });
          }
          const args = ["probes.py", "--being", being, "--claim", claim, "--provider", provider, "--timeout", timeout];
          if (body.model) args.push("--model", body.model);
          try {
            const { stdout } = await run("python3", args, {
              cwd: ARENA,
              timeout: claim === "all" ? 3_000_000 : 900_000,
              maxBuffer: 16 * 1024 * 1024,
              env: envForRun(),
            });
            const parsed = JSON.parse(stdout) as unknown;
            return Response.json({ receipts: Array.isArray(parsed) ? parsed : [parsed] });
          } catch (error) {
            return failure(error, "the probe failed to run");
          }
        }

        // A plain event, the refusal request, or a task with the being's tools mounted.
        const args = ["run_event.py", "--being", being, "--timeout", timeout, "--provider", provider, "--save"];
        if (body.model) args.push("--model", body.model);
        if (body.work === true) args.push("--work");
        if (body.refusalProbe) {
          args.push("--refusal-probe");
        } else {
          const text = (body.request ?? "").trim();
          if (!text) return Response.json({ error: "an event needs a request" }, { status: 400 });
          args.push("--request", text);
        }
        try {
          const { stdout } = await run("python3", args, {
            cwd: ARENA,
            timeout: 450_000,
            maxBuffer: 8 * 1024 * 1024,
            env: envForRun(),
          });
          return Response.json({ receipt: JSON.parse(stdout) });
        } catch (error) {
          return failure(error, "the arena run failed");
        }
      },
    },
  },
});
