import { createFileRoute } from "@tanstack/react-router";
import { execFile, spawn } from "node:child_process";
import { join } from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile);
const ARENA = join(process.cwd(), "arena");

async function pulse(args: string[]) {
  const { stdout } = await run("python3", ["pulse.py", ...args], { cwd: ARENA, timeout: 60_000 });
  return JSON.parse(stdout) as unknown;
}

/** The message goes in on stdin, never on a command line another process could read. */
function trace(message: string) {
  return new Promise<unknown>((resolve, reject) => {
    const child = spawn("python3", ["pulse.py", "trace"], { cwd: ARENA });
    let out = "";
    let err = "";
    const timer = setTimeout(() => child.kill("SIGKILL"), 60_000);
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (err += d));
    child.on("close", (code) => {
      clearTimeout(timer);
      if (code === 0) {
        try {
          resolve(JSON.parse(out));
        } catch (e) {
          reject(e);
        }
      } else reject(new Error(err.trim() || `pulse exited ${code}`));
    });
    child.stdin.end(message);
  });
}

export const Route = createFileRoute("/api/pulse/$")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const leaf = (params as { _splat?: string })._splat ?? "";
        try {
          if (leaf.startsWith("verify/")) {
            const name = leaf.slice("verify/".length);
            if (!/^[0-9TZ]+-[a-z0-9-]+$/.test(name)) {
              return Response.json({ error: "not a receipt name" }, { status: 400 });
            }
            return Response.json({ verify: await pulse(["verify", join("receipts", `${name}.json`)]) });
          }
          const [status, seals] = await Promise.all([pulse(["status"]), pulse(["seals"])]);
          return Response.json({ status, seals, at: Date.now() });
        } catch (error) {
          const err = error as { stderr?: string; message?: string };
          return Response.json({ error: err.stderr?.trim() || err.message }, { status: 500 });
        }
      },
      POST: async ({ request }) => {
        const body = (await request.json()) as { message?: string };
        const message = (body.message ?? "").trim();
        if (!message) return Response.json({ error: "give the pulse a message" }, { status: 400 });
        if (message.length > 2000) return Response.json({ error: "keep it under 2000 characters" }, { status: 400 });
        try {
          return Response.json({ trace: await trace(message) });
        } catch (error) {
          return Response.json({ error: (error as Error).message }, { status: 500 });
        }
      },
    },
  },
});
