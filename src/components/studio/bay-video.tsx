import { useEffect, useState } from "react";
import { useStudio } from "@/lib/studio/store";
import {
  BEINGS,
  CAPTION_STYLES,
  VIDEO_THEMES,
  type BeingId,
  type CaptionStyle,
  type VideoTheme,
} from "@/lib/studio/types";
import { useStudioJob } from "@/lib/studio/use-job";
import { produceCut } from "@/lib/studio/produce";
import { toast } from "sonner";
import { Clapperboard, Download, Play } from "lucide-react";
import {
  Badge,
  GhostButton,
  Label,
  LogStream,
  Panel,
  Pill,
  PrimaryButton,
  ProgressBar,
  SectionTitle,
  TextInput,
} from "./ui-bits";

export function BayVideo() {
  const activeBeing = useStudio((s) => s.activeBeing);
  const setBeing = useStudio((s) => s.setBeing);
  const assets = useStudio((s) => s.assets);
  const addAsset = useStudio((s) => s.addAsset);
  const ensureProject = useStudio((s) => s.ensureProject);
  const { busy, progress, logs, mode, run, setLogs } = useStudioJob();
  const [finishing, setFinishing] = useState(false);

  const [title, setTitle] = useState("Morning Circle — Colors");
  const [theme, setTheme] = useState<VideoTheme>("steampunk");
  const [captionStyle, setCaptionStyle] = useState<CaptionStyle>("kids_large");
  const [frames, setFrames] = useState<string[]>([]);
  const [frameIdx, setFrameIdx] = useState(0);
  const [musicUrl, setMusicUrl] = useState<string | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [broll, setBroll] = useState(true);

  const imageAssets = assets.filter((a) => a.kind === "image" && a.previewUrl);
  const soundAssets = assets.filter((a) => a.kind === "sound" && (a.audioUrl || a.previewUrl));

  useEffect(() => {
    if (!playing || frames.length === 0) return;
    const id = window.setInterval(() => {
      setFrameIdx((i) => (i + 1) % frames.length);
    }, 480);
    return () => window.clearInterval(id);
  }, [playing, frames.length]);

  const assemble = async () => {
    ensureProject();
    setPlaying(false);
    setFrames([]);
    setVideoUrl(null);
    try {
      const job = await run("video", {
        title,
        prompt: title,
        theme,
        captionStyle,
        being: activeBeing,
        generate_broll: broll,
        broll_image: imageAssets[0]?.previewUrl,
      });

      setFinishing(true);
      setLogs((prev) => [
        ...prev,
        { t: Date.now(), k: "sys", s: "Studio Engine · plate sequence + WebM encode" },
      ]);

      const audio =
        soundAssets[0]?.previewUrl ||
        soundAssets[0]?.audioUrl ||
        (job.result?.audioUrl ? String(job.result.audioUrl) : undefined);

      const cut = await produceCut({
        title,
        being: activeBeing,
        theme,
        captionStyle,
        imageUrl: broll ? imageAssets[0]?.previewUrl : undefined,
        audioUrl: audio,
      });

      setFrames(cut.frames);
      setMusicUrl(cut.audioUrl ?? null);
      setVideoUrl(cut.videoUrl ?? null);
      setFrameIdx(0);
      setLogs((prev) => [
        ...prev,
        {
          t: Date.now(),
          k: "done",
          s: cut.videoUrl
            ? "WebM cut ready · download from vault"
            : "Plate pack ready (WebM unavailable in this browser)",
        },
      ]);
      setFinishing(false);

      addAsset({
        kind: "video",
        title: title || "Christman Cut",
        engine: "video",
        being: activeBeing,
        meta: {
          theme,
          captionStyle,
          frames: cut.frames.length,
          generate_broll: broll,
          mode: job.mode,
          jobId: job.id,
          webm: Boolean(cut.videoUrl),
          renderer: "Christman Studio Engine",
        },
        previewUrl: cut.posterUrl,
        audioUrl: cut.audioUrl,
        source: "studio_preview",
        logs: [],
      });
      // store video blob url on meta via a second asset if webm
      if (cut.videoUrl) {
        addAsset({
          kind: "video",
          title: `${title} · WebM`,
          engine: "video",
          being: activeBeing,
          meta: { container: "webm", parent: title },
          previewUrl: cut.posterUrl,
          audioUrl: cut.videoUrl,
          source: "studio_preview",
          logs: [],
        });
      }
      toast.success(cut.videoUrl ? "Cut + WebM in vault" : "Cut plates in vault");
    } catch (e) {
      setFinishing(false);
      toast.error(e instanceof Error ? e.message : "Video job failed");
    }
  };

  return (
    <div>
      <SectionTitle
        eyebrow="ChristmanVideoEngine · production"
        title="Assemble the Cut"
        subtitle="Timeline plates and real WebM when the browser encoder is available."
        right={
          mode ? (
            <Badge tone="teal">Studio Engine</Badge>
          ) : null
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <div className="space-y-5">
          <Panel>
            <Label>Title</Label>
            <TextInput
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Lesson title…"
            />
          </Panel>

          <Panel>
            <Label>Theme</Label>
            <div className="flex flex-wrap gap-2">
              {VIDEO_THEMES.map((t) => (
                <Pill key={t} active={theme === t} onClick={() => setTheme(t)}>
                  {t}
                </Pill>
              ))}
            </div>
            <div className="mt-4">
              <Label>Caption style</Label>
              <div className="flex flex-wrap gap-2">
                {CAPTION_STYLES.map((c) => (
                  <Pill
                    key={c}
                    active={captionStyle === c}
                    onClick={() => setCaptionStyle(c)}
                  >
                    {c}
                  </Pill>
                ))}
              </div>
            </div>
            <div className="mt-4">
              <Label>Voice being</Label>
              <div className="flex flex-wrap gap-2">
                {BEINGS.map((b) => (
                  <Pill
                    key={b.id}
                    active={activeBeing === b.id}
                    accent={b.accent}
                    onClick={() => setBeing(b.id as BeingId)}
                  >
                    {b.label}
                  </Pill>
                ))}
              </div>
            </div>
            <div className="mt-4">
              <Label>B-roll</Label>
              <div className="flex flex-wrap gap-2">
                <Pill active={broll} onClick={() => setBroll(true)}>
                  Use vault image
                </Pill>
                <Pill active={!broll} onClick={() => setBroll(false)}>
                  Theme only
                </Pill>
              </div>
              <p className="mt-2 text-xs text-fg-3">
                Images: {imageAssets.length}
                {imageAssets[0] ? ` · “${imageAssets[0].title.slice(0, 32)}”` : ""}
                {" · "}
                Sound packs: {soundAssets.length}
              </p>
            </div>
          </Panel>

          <PrimaryButton disabled={busy || finishing} onClick={() => void assemble()}>
            <Clapperboard className="size-4" />
            {busy || finishing ? "Assembling…" : "Assemble cut"}
          </PrimaryButton>
        </div>

        <div className="space-y-5">
          <Panel tight>
            <div className="mb-3 font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-fg-3">
              CVE log
            </div>
            <LogStream lines={logs} />
            <div className="mt-4">
              <ProgressBar value={finishing ? 92 : progress} />
            </div>
          </Panel>

          {frames.length > 0 ? (
            <Panel>
              <Label>Timeline</Label>
              <img
                src={frames[frameIdx]}
                alt={`Frame ${frameIdx + 1}`}
                className="mt-2 w-full rounded-lg border border-line"
              />
              <div className="mt-3 flex flex-wrap gap-2">
                <GhostButton onClick={() => setPlaying((p) => !p)}>
                  <Play className="size-4" />
                  {playing ? "Pause" : "Play plates"}
                </GhostButton>
                {musicUrl ? <audio controls src={musicUrl} className="min-w-0 flex-1" /> : null}
              </div>
              {videoUrl ? (
                <div className="mt-4">
                  <Label>WebM cut</Label>
                  <video controls src={videoUrl} className="mt-2 w-full rounded-lg border border-line" />
                  <GhostButton
                    className="mt-2 w-full"
                    onClick={() => {
                      const a = document.createElement("a");
                      a.href = videoUrl;
                      a.download = `${title.replace(/\s+/g, "-").toLowerCase()}.webm`;
                      a.click();
                    }}
                  >
                    <Download className="size-4" /> Download WebM
                  </GhostButton>
                </div>
              ) : null}
              <p className="mt-2 font-mono text-[10px] text-fg-3">
                plate {frameIdx + 1}/{frames.length}
              </p>
            </Panel>
          ) : null}
        </div>
      </div>
    </div>
  );
}
