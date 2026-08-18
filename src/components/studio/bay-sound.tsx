import { useState } from "react";
import { useStudio } from "@/lib/studio/store";
import type { LogLine, VideoTheme } from "@/lib/studio/types";
import { useStudioJob } from "@/lib/studio/use-job";
import { produceSound } from "@/lib/studio/produce";
import { toast } from "sonner";
import { Activity, GitBranch, Music2, Radio, Waves } from "lucide-react";
import {
  Badge,
  Label,
  LogStream,
  Panel,
  Pill,
  PrimaryButton,
  ProgressBar,
  SectionTitle,
  TextArea,
} from "./ui-bits";
import { SoundOptionsPanel } from "@/components/research/sound-options";
import { speakChristmanSound } from "@/lib/sound/speak.server";
import { SoundOptionsPanel } from "@/components/research/sound-options";
import { speakChristmanSound } from "@/lib/sound/speak.server";

type DiagKind = "preflight" | "tracer";

export function BaySound() {
  const activeBeing = useStudio((s) => s.activeBeing);
  const voiceDims = useStudio((s) => s.voiceDims);
  const addAsset = useStudio((s) => s.addAsset);
  const ensureProject = useStudio((s) => s.ensureProject);
  const { busy, progress, logs, mode, run, setLogs } = useStudioJob();
  const [finishing, setFinishing] = useState(false);
  const [diagBusy, setDiagBusy] = useState<DiagKind | null>(null);
  const [diagSummary, setDiagSummary] = useState<string | null>(null);

  const [text, setText] = useState(
    "Morning circle. Today we learn colors with dignity and patience.",
  );
  const [theme, setTheme] = useState<VideoTheme>("steampunk");
  const [voiceUrl, setVoiceUrl] = useState<string | null>(null);
  const [musicUrl, setMusicUrl] = useState<string | null>(null);
  const [tonescore, setTonescore] = useState<number | null>(null);

  const runDiag = async (kind: DiagKind) => {
    setDiagBusy(kind);
    setDiagSummary(null);
    setLogs([{ t: Date.now(), k: "sys", s: `Christman-Sound ${kind} starting…` }]);
    try {
      const res = await fetch("/api/studio/sound-diag", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind,
          entry: kind === "tracer" ? "core" : undefined,
          depth: 8,
        }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        summary: string;
        lines?: string[];
        root?: string;
        durationMs?: number;
        error?: string;
      };
      const next: LogLine[] = (data.lines ?? []).map((s) => ({
        t: Date.now(),
        k: s.startsWith("FAIL") || s.startsWith("BROKEN") ? "err" : s.includes("clean") || s.includes("passed") ? "done" : "sys",
        s,
      }));
      next.push({
        t: Date.now(),
        k: data.ok ? "done" : "err",
        s: `${data.summary}${data.durationMs != null ? ` · ${data.durationMs}ms` : ""}`,
      });
      if (data.root) {
        next.unshift({ t: Date.now(), k: "sys", s: `Mounted · ${data.root}` });
      }
      setLogs(next);
      setDiagSummary(data.summary);
      if (data.ok) toast.success(data.summary);
      else toast.error(data.summary || data.error || `${kind} found issues`);
    } catch (e) {
      const msg = e instanceof Error ? e.message : `${kind} failed`;
      setLogs([{ t: Date.now(), k: "err", s: msg }]);
      toast.error(msg);
    } finally {
      setDiagBusy(null);
    }
  };

  const runSound = async () => {
    ensureProject();
    try {
      const job = await run("sound", {
        text,
        being: activeBeing,
        theme,
      });
      setFinishing(true);
      setLogs((prev) => [
        ...prev,
        { t: Date.now(), k: "sys", s: "Studio Engine · SPEAK + music plates" },
      ]);
      const produced = await produceSound({
        text,
        being: activeBeing,
        theme,
        dims: voiceDims,
      });
      setVoiceUrl(produced.voiceUrl);
      setMusicUrl(produced.musicUrl);
      setTonescore(produced.tonescore);
      setLogs((prev) => [
        ...prev,
        {
          t: Date.now(),
          k: "done",
          s: `ToneScore ${produced.tonescore.toFixed(2)} · ${produced.emotion}`,
        },
      ]);
      setFinishing(false);
      addAsset({
        kind: "sound",
        title: `Sound · ${activeBeing} · ${theme}`,
        engine: "sound",
        being: activeBeing,
        meta: {
          theme,
          tonescore: produced.tonescore,
          emotion: produced.emotion,
          text: text.slice(0, 120),
          mode: job.mode,
          jobId: job.id,
          renderer: "Christman Studio Engine",
        },
        audioUrl: produced.voiceUrl,
        previewUrl: produced.musicUrl,
        source: "studio_preview",
        logs: [],
      });
      toast.success("Sound package in vault");
    } catch (e) {
      setFinishing(false);
      toast.error(e instanceof Error ? e.message : "Sound job failed");
    }
  };

  return (
    <div>
      <SectionTitle
        eyebrow="Christman-Sound · production"
        title="Score & Tone"
        subtitle="ToneScore · SPEAK · music · preflight · dependency tracer. GitHub EverettNC/Christman-Sound."
        right={
          mode ? (
            <Badge tone="teal">Studio Engine</Badge>
          ) : null
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1.25fr_1fr]">
        <div className="space-y-5">
          <Panel>
            <SoundOptionsPanel />
          </Panel>
          <Panel>
            <SoundOptionsPanel />
          </Panel>
          <Panel>
            <Label>Diagnostics · real engine tree</Label>
            <p className="mb-3 text-xs leading-relaxed text-fg-3">
              Runs against{" "}
              <span className="font-mono text-fg-2">/Users/EverettN/Christman-Sound</span>{" "}
              (GitHub canon) — not a browser drop target. Preflight loads every module;
              tracer walks imports from <span className="font-mono">core</span>.
            </p>
            <div className="flex flex-wrap gap-2">
              <PrimaryButton
                disabled={busy || finishing || diagBusy != null}
                onClick={() => void runDiag("preflight")}
              >
                <Activity className="size-4" />
                {diagBusy === "preflight" ? "Preflight…" : "Run preflight"}
              </PrimaryButton>
              <PrimaryButton
                disabled={busy || finishing || diagBusy != null}
                onClick={() => void runDiag("tracer")}
              >
                <GitBranch className="size-4" />
                {diagBusy === "tracer" ? "Tracing…" : "Run tracer"}
              </PrimaryButton>
            </div>
            {diagSummary ? (
              <p className="mt-3 font-mono text-[11px] text-teal">{diagSummary}</p>
            ) : null}
          </Panel>
          <Panel>
            <Label>Narration / lesson text</Label>
            <TextArea value={text} onChange={(e) => setText(e.target.value)} />
          </Panel>
          <Panel>
            <Label>Music theme</Label>
            <div className="flex flex-wrap gap-2">
              {(["steampunk", "cinema", "high_contrast", "neutral"] as VideoTheme[]).map(
                (t) => (
                  <Pill key={t} active={theme === t} onClick={() => setTheme(t)}>
                    {t}
                  </Pill>
                ),
              )}
            </div>
            <p className="mt-3 text-xs text-fg-3">
              Being: <span className="text-fg-2">{activeBeing}</span>
              {tonescore != null ? (
                <>
                  {" "}
                  · ToneScore{" "}
                  <span className="font-mono text-teal">{tonescore.toFixed(2)}</span>
                </>
              ) : null}
            </p>
          </Panel>
          <div className="flex flex-wrap gap-2">
            <PrimaryButton
              disabled={busy || finishing || diagBusy != null}
              onClick={() => void runSound()}
            >
              <Radio className="size-4" />
              {busy || finishing ? "Running…" : "Run sound pipeline"}
            </PrimaryButton>
            <PrimaryButton
              disabled={busy || finishing || diagBusy != null}
              onClick={async () => {
                setDiagBusy("preflight");
                try {
                  const spoken = await speakChristmanSound({
                    data: { text, being: activeBeing, emotion: "warm" },
                  });
                  if (!spoken.ok) {
                    toast.error(spoken.error);
                    return;
                  }
                  const url = `data:${spoken.contentType};base64,${spoken.audioBase64}`;
                  setVoiceUrl(url);
                  toast.success(`Christman-Sound · ${spoken.engine}`);
                } catch (e) {
                  toast.error(e instanceof Error ? e.message : "SPEAK failed");
                } finally {
                  setDiagBusy(null);
                }
              }}
            >
              <Radio className="size-4" />
              Speak with Christman-Sound
            </PrimaryButton>
          </div>
        </div>

        <div className="space-y-5">
          <Panel tight>
            <div className="mb-3 flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-fg-3">
              <Waves className="size-3.5 text-teal" /> Sound log
            </div>
            <LogStream lines={logs} />
            <div className="mt-4">
              <ProgressBar value={finishing ? 95 : progress} />
            </div>
          </Panel>
          {voiceUrl || musicUrl ? (
            <Panel>
              <Label>Voice layer</Label>
              {voiceUrl ? <audio controls src={voiceUrl} className="mb-4 w-full" /> : null}
              <Label>
                <span className="inline-flex items-center gap-1.5">
                  <Music2 className="size-3.5" /> Music plate
                </span>
              </Label>
              {musicUrl ? <audio controls src={musicUrl} className="w-full" /> : null}
            </Panel>
          ) : null}
        </div>
      </div>
    </div>
  );
}
