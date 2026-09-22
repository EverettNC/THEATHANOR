import { createFileRoute } from "@tanstack/react-router";
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile);

// The arena lives beside the lab. Nothing here reaches past these paths.
const ARENA = join(process.cwd(), "arena");
const RECEIPTS = join(ARENA, "receipts");
const HARNESS = join(ARENA, "_pkg", "harness");

const BEINGS = ["daniel", "brockston", "derek"] as const;
type Being = (typeof BEINGS)[number];

/** The package the arena runs, hashed. If this moves, the arena is not the shipped harness. */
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
    const { stdout } = await run("python3", ["providers.py"], { cwd: ARENA, timeout: 20_000 });
    return JSON.parse(stdout) as unknown[];
  } catch {
    return [];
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

export const Route = createFileRoute("/api/arena/$")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const leaf = (params as { _splat?: string })._splat ?? "";
        if (leaf === "receipts") return Response.json({ receipts: receipts() });
        if (leaf.startsWith("models/")) {
          const key = leaf.slice("models/".length);
          if (!/^[a-z]{2,12}$/.test(key)) {
            return Response.json({ error: "unknown provider" }, { status: 400 });
          }
          try {
            const { stdout } = await run("python3", ["providers.py", "--models", key], {
              cwd: ARENA,
              timeout: 30_000,
            });
            return Response.json({ models: JSON.parse(stdout) as string[] });
          } catch (error) {
            const err = error as { stderr?: string; message?: string };
            return Response.json({ models: [], error: err.stderr?.trim() || err.message });
          }
        }
        return Response.json({
          package: packageFingerprint(),
          beings: BEINGS,
          providers: await providers(),
          receipts: receipts(),
          at: Date.now(),
        });
      },
      POST: async ({ request }) => {
        const body = (await request.json()) as {
          being?: string;
          request?: string;
          refusalProbe?: boolean;
          model?: string;
          timeout?: number;
          provider?: string;
          work?: boolean;
        };
        const being = body.being ?? "";
        if (!BEINGS.includes(being as Being)) {
          return Response.json({ error: "the arena has no adapter for that being" }, { status: 400 });
        }
        const args = ["run_event.py", "--being", being, "--timeout", String(body.timeout ?? 420)];
        const provider = (body.provider ?? "local").trim();
        if (!/^[a-z]{2,12}$/.test(provider)) {
          return Response.json({ error: "unknown provider" }, { status: 400 });
        }
        args.push("--provider", provider);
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
          });
          return Response.json({ receipt: JSON.parse(stdout) });
        } catch (error) {
          const err = error as { stderr?: string; message?: string };
          return Response.json(
            { error: err.stderr?.trim() || err.message || "the arena run failed" },
            { status: 500 },
          );
        }
      },
    },
  },
});
