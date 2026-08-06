import { useState } from "react";
import { useStudio } from "@/lib/studio/store";
import type { LogLine } from "@/lib/studio/types";
import { startJob, waitForJob, remoteLogsToLines } from "@/lib/studio/bridge";
import { produceCut, produceImage, produceSound, produceVoiceAudio } from "@/lib/studio/produce";
import { toast } from "sonner";
import { CheckCircle2, Circle, Loader2, Workflow } from "lucide-react";
import {
  Label,
  LogStream,
  Panel,
  PrimaryButton,
  ProgressBar,
  SectionTitle,
  TextArea,
  TextInput,
} from "./ui-bits";

export function BayPipeline() {
  const project = useStudio((s) => s.project);
  const ensureProject = useStudio((s) => s.ensureProject);
  const renameProject = useStudio((s) => s.renameProject);
  const activeBeing = useStudio((s) => s.activeBeing);
  const voiceDims = useStudio((s) => s.voiceDims);
  const addAsset = useStudio((s) => s.addAsset);
  const connection = useStudio((s) => s.connection);

  const [brief, setBrief] = useState(
    "A calm morning lesson about colors for nonverbal learners — warm, dignified, steampunk classroom light.",
  );
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [logs, setLogs] = useState<LogLine[]>([]);
  const [stepStatus, setStepStatus] = useState<
    Record<string, "idle" | "running" | "done" | "error">
  >({});

  const append = (lines: LogLine[]) => setLogs((prev) => [...prev, ...lines].slice(-200));

  const runPipeline = async () => {
    const p = ensureProject();
    setBusy(true);
    setLogs([]);
    setProgress(0);
    setStepStatus({});
    append([
      {
        t: Date.now(),
        k: "sys",
        s: `Full production · ${p.name} · VCC → Sound → CIE → CVE`,
      },
    ]);

    try {
      // VOICE
      setStepStatus((s) => ({ ...s, voice: "running" }));
      const vStart = await startJob(
        "voice",
        {
          text: brief.slice(0, 180),
          being: activeBeing,
          approve: true,
          ...voiceDims,
        },
        connection,
      );
      await waitForJob(vStart.jobId, (j) => {
        setProgress(j.progress * 0.15);
      });
      const voiceUrl = produceVoiceAudio({
        text: brief.slice(0, 180),
        being: activeBeing,
        dims: voiceDims,
      });
      addAsset({
        kind: "voice",
        title: `Pipeline voice · ${activeBeing}`,
        engine: "voice",
        being: activeBeing,
        meta: { pipeline: true, renderer: "Christman Studio Engine" },
        audioUrl: voiceUrl,
        source: "studio_preview",
        logs: [],
      });
      setStepStatus((s) => ({ ...s, voice: "done" }));
      setProgress(20);
      append([{ t: Date.now(), k: "ok", s: "Voice WAV locked" }]);

      // SOUND
      setStepStatus((s) => ({ ...s, sound: "running" }));
      const sStart = await startJob(
        "sound",
        { text: brief, being: activeBeing, theme: "steampunk" },
        connection,
      );
      await waitForJob(sStart.jobId, (j) => setProgress(20 + j.progress * 0.15));
      const snd = await produceSound({
        text: brief,
        being: activeBeing,
        theme: "steampunk",
        dims: voiceDims,
      });
      addAsset({
        kind: "sound",
        title: `Pipeline score · ${activeBeing}`,
        engine: "sound",
        being: activeBeing,
        meta: {
          pipeline: true,
          tonescore: snd.tonescore,
          emotion: snd.emotion,
          renderer: "Christman Studio Engine",
        },
        audioUrl: snd.voiceUrl,
        previewUrl: snd.musicUrl,
        source: "studio_preview",
        logs: [],
      });
      setStepStatus((s) => ({ ...s, sound: "done" }));
      setProgress(40);
      append([
        {
          t: Date.now(),
          k: "ok",
          s: `Sound · ToneScore ${snd.tonescore.toFixed(2)}`,
        },
      ]);

      // IMAGE
      setStepStatus((s) => ({ ...s, image: "running" }));
      const iStart = await startJob(
        "image",
        {
          prompt: brief,
          style: "steampunk",
          being: activeBeing,
          platform: "instagram",
          steps: 24,
          cfg: 7.5,
          seed: -1,
          export_to_cve: true,
        },
        connection,
      );
      await waitForJob(iStart.jobId, (j) => setProgress(40 + j.progress * 0.2));
      const img = await produceImage({
        prompt: brief,
        style: "steampunk",
        being: activeBeing,
        platform: "instagram",
        seed: -1,
      });
      addAsset({
        kind: "image",
        title: `Pipeline frame · ${brief.slice(0, 36)}`,
        engine: "image",
        being: activeBeing,
        meta: { pipeline: true, renderer: "Christman Studio Engine", export_to_cve: true },
        previewUrl: img.previewUrl,
        source: "studio_preview",
        logs: [],
      });
      setStepStatus((s) => ({ ...s, image: "done" }));
      setProgress(65);
      append([{ t: Date.now(), k: "ok", s: "PNG frame locked" }]);

      // VIDEO
      setStepStatus((s) => ({ ...s, video: "running" }));
      const vidStart = await startJob(
        "video",
        {
          title: p.name,
          prompt: brief,
          theme: "steampunk",
          captionStyle: "kids_large",
          being: activeBeing,
          generate_broll: true,
          broll_image: img.previewUrl,
        },
        connection,
      );
      await waitForJob(vidStart.jobId, (j) => setProgress(65 + j.progress * 0.2));
      append([{ t: Date.now(), k: "sys", s: "Encoding WebM cut…" }]);
      const cut = await produceCut({
        title: p.name,
        being: activeBeing,
        theme: "steampunk",
        captionStyle: "kids_large",
        imageUrl: img.previewUrl,
        audioUrl: snd.musicUrl,
      });
      addAsset({
        kind: "video",
        title: `Pipeline cut · ${p.name}`,
        engine: "video",
        being: activeBeing,
        meta: {
          pipeline: true,
          frames: cut.frames.length,
          webm: Boolean(cut.videoUrl),
          renderer: "Christman Studio Engine",
        },
        previewUrl: cut.posterUrl,
        audioUrl: cut.videoUrl || cut.audioUrl,
        source: "studio_preview",
        logs: [],
      });
      setStepStatus((s) => ({ ...s, video: "done" }));
      setProgress(100);
      append([
        {
          t: Date.now(),
          k: "done",
          s: cut.videoUrl
            ? "Full production complete · WebM in vault"
            : "Full production complete · plates in vault",
        },
      ]);
      toast.success("Production complete");
    } catch (err) {
      append([
        {
          t: Date.now(),
          k: "err",
          s: err instanceof Error ? err.message : "Pipeline failed",
        },
      ]);
      toast.error("Pipeline error");
    } finally {
      setBusy(false);
    }
  };

  const stepsUi = [
    { key: "voice", label: "Voice_Creation_Center" },
    { key: "sound", label: "Christman-Sound" },
    { key: "image", label: "ChristmanImageEngine" },
    { key: "video", label: "ChristmanVideoEngine" },
  ];

  return (
    <div>
      <SectionTitle
        eyebrow="Production pipeline"
        title="Run the Full Stack"
        subtitle="One brief. Four engines. Real media in the vault — WAV, PNG, WebM."
      />

      <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr]">
        <div className="space-y-5">
          <Panel>
            <Label>Project name</Label>
            <TextInput
              value={project?.name ?? ""}
              placeholder="Production name…"
              onChange={(e) => {
                ensureProject();
                renameProject(e.target.value);
              }}
              onFocus={() => ensureProject()}
            />
            <div className="mt-4">
              <Label>Production brief</Label>
              <TextArea value={brief} onChange={(e) => setBrief(e.target.value)} />
            </div>
          </Panel>

          <div className="grid gap-2 sm:grid-cols-2">
            {stepsUi.map((st) => {
              const status = stepStatus[st.key] ?? "idle";
              return (
                <Panel key={st.key} className="!p-3">
                  <div className="flex items-center gap-2">
                    {status === "done" ? (
                      <CheckCircle2 className="size-4 text-green" />
                    ) : status === "running" ? (
                      <Loader2 className="size-4 animate-spin text-teal" />
                    ) : (
                      <Circle className="size-4 text-fg-3" />
                    )}
                    <span className="text-sm font-semibold text-fg">{st.label}</span>
                  </div>
                  <div className="mt-1 font-mono text-[10px] uppercase tracking-wider text-fg-3">
                    {status}
                  </div>
                </Panel>
              );
            })}
          </div>

          <PrimaryButton disabled={busy} onClick={() => void runPipeline()}>
            <Workflow className="size-4" />
            {busy ? "Running production…" : "Run full production"}
          </PrimaryButton>
        </div>

        <div className="space-y-5">
          <Panel tight>
            <div className="mb-3 font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-fg-3">
              Pipeline log
            </div>
            <LogStream lines={logs} />
            <div className="mt-4">
              <ProgressBar value={progress} />
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}
