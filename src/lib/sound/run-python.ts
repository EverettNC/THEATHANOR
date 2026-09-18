/**
 * Spawn a Christman-Sound HARPO bridge script.
 * Mill interpreter is python3.11 — system python3.13 has no mill.
 */
import { existsSync, readFileSync } from "node:fs";
import { spawn } from "node:child_process";
import os from "node:os";
import path from "node:path";

export function workspaceRoot(): string {
  return process.cwd();
}

function millPython(): string {
  const env = (process.env.CHRISTMAN_PYTHON || process.env.PYTHON_MILL || "").trim();
  if (env && existsSync(env)) return env;
  const family = path.join(os.homedir(), ".christman_ai", "family_paths.json");
  if (existsSync(family)) {
    try {
      const data = JSON.parse(readFileSync(family, "utf8")) as { python_mill?: string };
      const mill = (data.python_mill || "").trim();
      if (mill && existsSync(mill)) return mill;
    } catch {
      /* ignore */
    }
  }
  if (existsSync("/usr/local/bin/python3.11")) return "/usr/local/bin/python3.11";
  return "python3";
}

export function soundRootEnv(): NodeJS.ProcessEnv {
  return {
    ...process.env,
    CHRISTMAN_SOUND_ROOT:
      process.env.CHRISTMAN_SOUND_ROOT ||
      path.join(process.env.HOME || "", "Christman-Sound"),
    CHRISTMAN_VOICE_CENTER:
      process.env.CHRISTMAN_VOICE_CENTER ||
      path.join(workspaceRoot(), "engines", "Voice_Creation_Center"),
  };
}

export function runPythonJson(
  scriptName: string,
  args: string[],
  timeoutMs: number,
): Promise<{ code: number | null; stdout: string; stderr: string; data: Record<string, unknown> | null }> {
  const script = path.join(workspaceRoot(), "scripts", scriptName);
  return new Promise((resolve) => {
    const child = spawn(millPython(), [script, ...args], {
      cwd: workspaceRoot(),
      env: soundRootEnv(),
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    const timer = setTimeout(() => {
      child.kill("SIGTERM");
      resolve({
        code: null,
        stdout,
        stderr: stderr + "\n[timeout]",
        data: parseJson(stdout),
      });
    }, timeoutMs);
    child.stdout.on("data", (d) => {
      stdout += String(d);
    });
    child.stderr.on("data", (d) => {
      stderr += String(d);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({ code, stdout, stderr, data: parseJson(stdout) });
    });
    child.on("error", (err) => {
      clearTimeout(timer);
      resolve({ code: 1, stdout, stderr: String(err), data: parseJson(stdout) });
    });
  });
}

function parseJson(stdout: string): Record<string, unknown> | null {
  const raw = stdout.trim();
  if (!raw) return null;
  try {
    if (raw.startsWith("{")) return JSON.parse(raw) as Record<string, unknown>;
  } catch {
    /* fall through */
  }
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start >= 0 && end > start) {
    try {
      return JSON.parse(raw.slice(start, end + 1)) as Record<string, unknown>;
    } catch {
      return null;
    }
  }
  return null;
}
