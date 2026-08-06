/**
 * Server-side Christman-Sound preflight + dependency tracer.
 * Spawns HARPO bridge scripts; never pretends success without tool output.
 */
import { spawn } from "node:child_process";
import path from "node:path";

export type SoundDiagKind = "preflight" | "tracer";

export interface SoundDiagResult {
  ok: boolean;
  kind: SoundDiagKind;
  root?: string;
  summary: string;
  raw: Record<string, unknown>;
  lines: string[];
  durationMs: number;
  error?: string;
}

function workspaceRoot(): string {
  // Vite / TanStack start from project root
  return process.cwd();
}

function scriptPath(kind: SoundDiagKind): string {
  const name =
    kind === "preflight"
      ? "christman-sound-preflight.py"
      : "christman-sound-tracer.py";
  return path.join(workspaceRoot(), "scripts", name);
}

function runPython(
  script: string,
  args: string[],
  timeoutMs: number,
): Promise<{ code: number | null; stdout: string; stderr: string }> {
  return new Promise((resolve) => {
    const child = spawn("python3", [script, ...args], {
      cwd: workspaceRoot(),
      env: {
        ...process.env,
        CHRISTMAN_SOUND_ROOT:
          process.env.CHRISTMAN_SOUND_ROOT ||
          path.join(process.env.HOME || "", "Christman-Sound"),
      },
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
      resolve({ code, stdout, stderr });
    });
    child.on("error", (err) => {
      clearTimeout(timer);
      resolve({ code: 1, stdout, stderr: String(err) });
    });
  });
}

function parseJsonPayload(stdout: string): Record<string, unknown> | null {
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

function linesFromPreflight(data: Record<string, unknown>): string[] {
  const lines: string[] = [];
  const total = data.total ?? "?";
  const passed = data.passed ?? "?";
  const failed = data.failed ?? "?";
  const pct = data.pass_rate_pct ?? "?";
  lines.push(`Preflight · ${passed}/${total} passed (${pct}%)`);
  if (data.root) lines.push(`Root · ${String(data.root)}`);
  const dsp = data.dsp as { c?: boolean; so?: boolean } | undefined;
  if (dsp) {
    lines.push(
      `DSP · christman_dsp.c ${dsp.c ? "yes" : "no"} · .so ${dsp.so ? "yes" : "no"}`,
    );
  }
  const modules = (data.modules as Array<Record<string, unknown>>) || [];
  const fails = modules.filter((m) => !m.passed).slice(0, 24);
  for (const m of fails) {
    const name = String(m.name ?? "?");
    const err = String(m.error ?? m.failure_type ?? "fail").slice(0, 120);
    const fix = m.what_to_do ? ` → ${String(m.what_to_do).slice(0, 80)}` : "";
    lines.push(`FAIL ${name}: ${err}${fix}`);
  }
  if (fails.length === 0 && Number(failed) === 0) {
    lines.push("All scanned modules loaded clean.");
  }
  return lines;
}

function linesFromTracer(data: Record<string, unknown>): string[] {
  const lines: string[] = [];
  lines.push(
    `Tracer · entry ${String(data.entry ?? "core")} · clean ${data.clean_count ?? 0} · broken ${data.broken_count ?? 0} (${data.pass_rate_pct ?? "?"}%)`,
  );
  if (data.root) lines.push(`Root · ${String(data.root)}`);
  lines.push(
    `Visited ${data.modules_visited ?? "?"} · ${data.total_ms ?? "?"}ms`,
  );
  const dsp = data.dsp as { c?: boolean; so?: boolean } | undefined;
  if (dsp) {
    lines.push(
      `DSP · christman_dsp.c ${dsp.c ? "yes" : "no"} · .so ${dsp.so ? "yes" : "no"}`,
    );
  }
  const broken = (data.broken_nodes as Array<Record<string, unknown>>) || [];
  for (const b of broken.slice(0, 24)) {
    const name = String(b.name ?? "?");
    const err = String(b.error ?? "").slice(0, 100);
    const fix = b.fix ? ` → ${String(b.fix).slice(0, 80)}` : "";
    lines.push(`BROKEN ${name}: ${err}${fix}`);
  }
  if (broken.length === 0 && Number(data.broken_count) === 0) {
    lines.push("Dependency tree clean — Carbon-Silicon bond holds.");
  }
  return lines;
}

export async function runSoundDiag(
  kind: SoundDiagKind,
  opts?: { entry?: string; depth?: number },
): Promise<SoundDiagResult> {
  const started = Date.now();
  const script = scriptPath(kind);
  const args: string[] =
    kind === "tracer"
      ? [
          "--entry",
          opts?.entry || "core",
          "--depth",
          String(opts?.depth ?? 8),
        ]
      : [];

  const { code, stdout, stderr } = await runPython(
    script,
    args,
    kind === "preflight" ? 180_000 : 120_000,
  );
  const durationMs = Date.now() - started;
  const data = parseJsonPayload(stdout);

  if (!data) {
    return {
      ok: false,
      kind,
      summary: `${kind} produced no JSON`,
      raw: { stdout: stdout.slice(-1200), stderr: stderr.slice(-800), code },
      lines: [
        `${kind} failed to emit JSON`,
        stderr.trim().slice(0, 400) || stdout.trim().slice(0, 400) || "no output",
      ],
      durationMs,
      error: stderr.trim() || "empty output",
    };
  }

  const ok = Boolean(data.ok);
  const lines =
    kind === "preflight" ? linesFromPreflight(data) : linesFromTracer(data);
  const summary =
    kind === "preflight"
      ? `Preflight ${data.passed ?? "?"}/${data.total ?? "?"} · ${data.pass_rate_pct ?? "?"}%`
      : `Tracer ${data.entry ?? "core"} · clean ${data.clean_count ?? 0} · broken ${data.broken_count ?? 0}`;

  return {
    ok,
    kind,
    root: typeof data.root === "string" ? data.root : undefined,
    summary,
    raw: data,
    lines,
    durationMs,
    error: ok ? undefined : String(data.error ?? summary),
  };
}
