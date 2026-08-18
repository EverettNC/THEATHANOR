import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useStudio } from "@/lib/studio/store";
import {
  FX_LIST,
  TRACK_COLORS,
  TRANSITIONS,
  type EditorClip,
  type EditorProject,
  type FxId,
  type TransitionId,
  projectDuration,
  uid,
} from "@/lib/studio/editor-types";
import { exportEditorWebm, renderEditorFrame } from "@/lib/studio/editor-export";
import { toast } from "sonner";
import {
  Download,
  Film,
  Pause,
  Play,
  Scissors,
  SkipBack,
  Trash2,
  Type,
  Volume2,
} from "lucide-react";
import {
  Badge,
  GhostButton,
  Label,
  Panel,
  Pill,
  PrimaryButton,
  ProgressBar,
  SectionTitle,
  Slider,
  TextInput,
} from "./ui-bits";

function blankProject(name: string): EditorProject {
  return {
    id: uid("edit"),
    name,
    fps: 24,
    width: 1280,
    height: 720,
    playhead: 0,
    clips: [],
    selectedClipId: null,
    updatedAt: Date.now(),
  };
}

export function BayEditor() {
  const assets = useStudio((s) => s.assets);
  const addAsset = useStudio((s) => s.addAsset);
  const ensureProject = useStudio((s) => s.ensureProject);
  const projectName = useStudio((s) => s.project?.name);
  const storyboard = useStudio((s) => s.project?.storyboard);

  const [ed, setEd] = useState<EditorProject>(() =>
    blankProject(projectName ?? "Christman Cut"),
  );
  const [playing, setPlaying] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportPct, setExportPct] = useState(0);
  const [pxPerSec, setPxPerSec] = useState(48);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cacheRef = useRef(new Map<string, HTMLImageElement>());
  const rafRef = useRef(0);
  const lastTs = useRef(0);
  const importedBoard = useRef(false);

  const duration = useMemo(() => projectDuration(ed.clips), [ed.clips]);
  const selected = ed.clips.find((c) => c.id === ed.selectedClipId) ?? null;

  const mediaBin = useMemo(
    () =>
      assets.filter(
        (a) =>
          (a.kind === "image" || a.kind === "video" || a.kind === "sound" || a.kind === "voice") &&
          (a.previewUrl || a.audioUrl),
      ),
    [assets],
  );

  // Import storyboard assemble payload once
  useEffect(() => {
    if (importedBoard.current) return;
    try {
      const raw = sessionStorage.getItem("christman-storyboard-assemble");
      if (!raw) return;
      sessionStorage.removeItem("christman-storyboard-assemble");
      const shots = JSON.parse(raw) as {
        title: string;
        prompt: string;
        imageUrl?: string;
        audioUrl?: string;
        duration: number;
        order: number;
      }[];
      if (!Array.isArray(shots) || !shots.length) return;
      importedBoard.current = true;
      let t = 0;
      const clips: EditorClip[] = [];
      for (const s of shots) {
        if (s.imageUrl) {
          clips.push({
            id: uid("clip"),
            track: "video",
            src: s.imageUrl,
            label: s.title || s.prompt.slice(0, 28),
            start: t,
            duration: s.duration || 3,
            inPoint: 0,
            speed: 1,
            volume: 1,
            opacity: 1,
            transitionIn: "fade",
            transitionOut: "fade",
            fx: "none",
            media: "image",
            color: TRACK_COLORS.video,
          });
        }
        if (s.audioUrl) {
          clips.push({
            id: uid("clip"),
            track: "audio",
            src: s.audioUrl,
            label: `VO · ${s.title}`,
            start: t,
            duration: s.duration || 3,
            inPoint: 0,
            speed: 1,
            volume: 1,
            opacity: 1,
            transitionIn: "none",
            transitionOut: "none",
            fx: "none",
            media: "audio",
            color: TRACK_COLORS.audio,
          });
        }
        // caption from prompt short
        if (s.title || s.prompt) {
          clips.push({
            id: uid("cap"),
            track: "text",
            src: "",
            label: (s.title || s.prompt).slice(0, 24),
            start: t,
            duration: s.duration || 3,
            inPoint: 0,
            speed: 1,
            volume: 1,
            opacity: 1,
            transitionIn: "fade",
            transitionOut: "fade",
            fx: "none",
            text: s.title || s.prompt.slice(0, 64),
            captionStyle: "kids_large",
            media: "text",
            color: TRACK_COLORS.text,
          });
        }
        t += s.duration || 3;
      }
      setEd((prev) => ({
        ...prev,
        name: projectName ? `${projectName} · board cut` : prev.name,
        clips,
        selectedClipId: clips[0]?.id ?? null,
        playhead: 0,
        updatedAt: Date.now(),
      }));
      toast.success(`Storyboard loaded · ${shots.length} shots on timeline`);
    } catch {
      /* ignore */
    }
  }, [projectName]);

  // Also offer pull from live storyboard if empty
  const pullFromBoard = () => {
    const board = (storyboard ?? []).filter((s) => s.imageUrl || s.liked);
    if (!board.length) {
      toast.error("No ready shots on the storyboard");
      return;
    }
    let t = 0;
    const clips: EditorClip[] = [];
    for (const s of board) {
      if (s.imageUrl) {
        clips.push({
          id: uid("clip"),
          track: "video",
          src: s.imageUrl,
          label: s.title,
          start: t,
          duration: s.duration,
          inPoint: 0,
          speed: 1,
          volume: 1,
          opacity: 1,
          transitionIn: "fade",
          transitionOut: "fade",
          fx: "none",
          media: "image",
          color: TRACK_COLORS.video,
        });
      }
      t += s.duration;
    }
    setEd((prev) => ({
      ...prev,
      clips: [...prev.clips, ...clips],
      selectedClipId: clips[0]?.id ?? prev.selectedClipId,
    }));
    toast.success(`Pulled ${board.length} board shots`);
  };

  const paint = useCallback(
    async (t: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      await renderEditorFrame({ ...ed, playhead: t }, t, canvas, cacheRef.current);
    },
    [ed],
  );

  useEffect(() => {
    void paint(ed.playhead);
  }, [ed.playhead, ed.clips, paint]);

  useEffect(() => {
    if (!playing) {
      cancelAnimationFrame(rafRef.current);
      return;
    }
    lastTs.current = performance.now();
    const tick = (now: number) => {
      const dt = (now - lastTs.current) / 1000;
      lastTs.current = now;
      setEd((prev) => {
        let next = prev.playhead + dt;
        if (next >= projectDuration(prev.clips)) {
          setPlaying(false);
          next = 0;
        }
        return { ...prev, playhead: next };
      });
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [playing]);

  const addFromAsset = (assetId: string) => {
    const a = assets.find((x) => x.id === assetId);
    if (!a) return;
    const isAudio = a.kind === "sound" || a.kind === "voice";
    const src = isAudio ? a.audioUrl || a.previewUrl! : a.previewUrl || a.audioUrl!;
    if (!src) {
      toast.error("No media on that asset");
      return;
    }
    const track = isAudio ? "audio" : "video";
    const start = ed.clips
      .filter((c) => c.track === track)
      .reduce((m, c) => Math.max(m, c.start + c.duration / c.speed), 0);
    const clip: EditorClip = {
      id: uid("clip"),
      track,
      src,
      label: a.title.slice(0, 40),
      start,
      duration: isAudio ? 4 : 3,
      inPoint: 0,
      speed: 1,
      volume: 1,
      opacity: 1,
      transitionIn: "fade",
      transitionOut: "fade",
      fx: "none",
      assetId: a.id,
      media: isAudio ? "audio" : a.kind === "video" && a.audioUrl?.includes("webm") ? "video" : "image",
      color: TRACK_COLORS[track],
    };
    setEd((p) => ({
      ...p,
      clips: [...p.clips, clip],
      selectedClipId: clip.id,
      updatedAt: Date.now(),
    }));
    toast.success(`Added to ${track} track`);
  };

  const addCaption = () => {
    const start = ed.playhead;
    const clip: EditorClip = {
      id: uid("cap"),
      track: "text",
      src: "",
      label: "Caption",
      start,
      duration: 3,
      inPoint: 0,
      speed: 1,
      volume: 1,
      opacity: 1,
      transitionIn: "fade",
      transitionOut: "fade",
      fx: "none",
      text: "You are safe. We are learning together.",
      captionStyle: "kids_large",
      media: "text",
      color: TRACK_COLORS.text,
    };
    setEd((p) => ({
      ...p,
      clips: [...p.clips, clip],
      selectedClipId: clip.id,
    }));
  };

  const updateSelected = (partial: Partial<EditorClip>) => {
    if (!selected) return;
    setEd((p) => ({
      ...p,
      clips: p.clips.map((c) => (c.id === selected.id ? { ...c, ...partial } : c)),
    }));
  };

  const splitAtPlayhead = () => {
    if (!selected) return;
    const t = ed.playhead;
    if (t <= selected.start + 0.15 || t >= selected.start + selected.duration / selected.speed - 0.15) {
      toast.message("Move playhead inside the clip to split");
      return;
    }
    const local = t - selected.start;
    const leftDur = local * selected.speed;
    const rightDur = selected.duration - leftDur;
    const left = { ...selected, duration: leftDur, transitionOut: "none" as TransitionId };
    const right: EditorClip = {
      ...selected,
      id: uid("clip"),
      start: t,
      duration: rightDur,
      inPoint: selected.inPoint + leftDur,
      transitionIn: "none",
    };
    setEd((p) => ({
      ...p,
      clips: p.clips.flatMap((c) => (c.id === selected.id ? [left, right] : [c])),
      selectedClipId: right.id,
    }));
    toast.success("Split");
  };

  const deleteSelected = () => {
    if (!selected) return;
    setEd((p) => ({
      ...p,
      clips: p.clips.filter((c) => c.id !== selected.id),
      selectedClipId: null,
    }));
  };

  const exportCut = async () => {
    if (!ed.clips.length) {
      toast.error("Add media to the timeline first");
      return;
    }
    ensureProject();
    setExporting(true);
    setExportPct(0);
    try {
      const url = await exportEditorWebm(ed, (p) => setExportPct(p * 100));
      addAsset({
        kind: "video",
        title: `${ed.name} · Editor export`,
        engine: "video",
        meta: {
          editor: true,
          fps: ed.fps,
          clips: ed.clips.length,
          duration: projectDuration(ed.clips),
          renderer: "Christman Cut Editor",
        },
        previewUrl: canvasRef.current?.toDataURL("image/jpeg", 0.85),
        audioUrl: url,
        source: "studio_preview",
        logs: [],
      });
      toast.success("WebM in vault");
      const a = document.createElement("a");
      a.href = url;
      a.download = `${ed.name.replace(/\s+/g, "-").toLowerCase()}.webm`;
      a.click();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Export failed");
    } finally {
      setExporting(false);
    }
  };

  const tracks: { kind: EditorClip["track"]; label: string }[] = [
    { kind: "video", label: "V1 · Visual" },
    { kind: "audio", label: "A1 · Audio" },
    { kind: "text", label: "T1 · Captions" },
  ];

  return (
    <div>
      <SectionTitle
        eyebrow="Christman Cut · timeline editor"
        title="Edit like CapCut — sharper"
        subtitle="Multi-track · transitions · FX · captions · storyboard import · WebM export."
        right={<Badge tone="teal">Editor</Badge>}
      />

      <div className="mb-3 flex flex-wrap gap-2">
        <GhostButton onClick={pullFromBoard}>
          <Film className="size-4" /> Pull storyboard
        </GhostButton>
      </div>

      <div className="grid gap-4 xl:grid-cols-[220px_1fr_280px]">
        <Panel tight className="max-h-[70vh] overflow-y-auto">
          <Label>Media bin · vault</Label>
          <p className="mb-3 text-[11px] text-fg-3">
            Tap to drop on the next free slot of the matching track.
          </p>
          <div className="space-y-2">
            {mediaBin.length === 0 ? (
              <p className="text-xs text-muted">
                Vault is empty. Build storyboard shots or generate media first.
              </p>
            ) : (
              mediaBin.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => addFromAsset(a.id)}
                  className="flex w-full items-center gap-2 rounded-xl border border-line bg-void/50 p-2 text-left transition hover:border-teal/40"
                >
                  <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-md border border-line bg-panel">
                    {a.previewUrl && a.kind !== "sound" && a.kind !== "voice" ? (
                      <img src={a.previewUrl} alt="" className="size-full object-cover" />
                    ) : (
                      <Volume2 className="size-4 text-amber" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-fg">{a.title}</div>
                    <div className="font-mono text-[10px] text-fg-3">{a.kind}</div>
                  </div>
                </button>
              ))
            )}
          </div>
          <GhostButton className="mt-3 w-full" onClick={addCaption}>
            <Type className="size-4" /> Add caption
          </GhostButton>
        </Panel>

        <div className="space-y-3">
          <Panel tight className="!p-2">
            <div className="relative aspect-video overflow-hidden rounded-lg border border-line bg-void">
              <canvas ref={canvasRef} className="h-full w-full object-contain" />
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <GhostButton
                onClick={() => {
                  setEd((p) => ({ ...p, playhead: 0 }));
                  setPlaying(false);
                }}
              >
                <SkipBack className="size-4" />
              </GhostButton>
              <PrimaryButton
                className="!w-auto min-w-[7rem]"
                onClick={() => setPlaying((p) => !p)}
              >
                {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
                {playing ? "Pause" : "Play"}
              </PrimaryButton>
              <span className="font-mono text-xs text-fg-3">
                {ed.playhead.toFixed(2)}s / {duration.toFixed(1)}s
              </span>
              <div className="ml-auto flex gap-2">
                <GhostButton onClick={splitAtPlayhead} disabled={!selected}>
                  <Scissors className="size-4" /> Split
                </GhostButton>
                <GhostButton onClick={deleteSelected} disabled={!selected}>
                  <Trash2 className="size-4" />
                </GhostButton>
                <PrimaryButton
                  className="!w-auto"
                  disabled={exporting || !ed.clips.length}
                  onClick={() => void exportCut()}
                >
                  <Download className="size-4" />
                  {exporting ? "Exporting…" : "Export WebM"}
                </PrimaryButton>
              </div>
            </div>
            {exporting ? (
              <div className="mt-2">
                <ProgressBar value={exportPct} />
              </div>
            ) : null}
          </Panel>

          <Panel tight className="overflow-x-auto">
            <div className="mb-2 flex items-center justify-between">
              <Label className="mb-0">Timeline</Label>
              <div className="flex items-center gap-2">
                <span className="font-mono text-[10px] text-muted">zoom</span>
                <input
                  type="range"
                  min={24}
                  max={96}
                  value={pxPerSec}
                  onChange={(e) => setPxPerSec(Number(e.target.value))}
                  className="w-24 accent-[var(--color-teal)]"
                />
              </div>
            </div>
            <div
              className="relative min-w-full"
              style={{ width: Math.max(640, duration * pxPerSec + 120) }}
            >
              <div className="relative mb-1 h-5 border-b border-line">
                {Array.from({ length: Math.ceil(duration) + 1 }, (_, i) => (
                  <span
                    key={i}
                    className="absolute top-0 font-mono text-[9px] text-muted"
                    style={{ left: i * pxPerSec }}
                  >
                    {i}s
                  </span>
                ))}
              </div>

              {tracks.map((tr) => (
                <div key={tr.kind} className="relative mb-1 flex h-14 items-stretch">
                  <div className="sticky left-0 z-10 flex w-24 shrink-0 items-center border-r border-line bg-panel pr-2 font-mono text-[10px] text-fg-3">
                    {tr.label}
                  </div>
                  <div
                    className="relative flex-1 rounded-md bg-void/40"
                    onClick={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      const x = e.clientX - rect.left;
                      setEd((p) => ({ ...p, playhead: Math.max(0, x / pxPerSec) }));
                    }}
                  >
                    {ed.clips
                      .filter((c) => c.track === tr.kind)
                      .map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEd((p) => ({ ...p, selectedClipId: c.id }));
                          }}
                          className="absolute top-1 bottom-1 overflow-hidden rounded-md border px-1.5 text-left text-[10px] font-semibold text-void"
                          style={{
                            left: c.start * pxPerSec,
                            width: Math.max(24, (c.duration / c.speed) * pxPerSec),
                            background: c.color,
                            borderColor:
                              ed.selectedClipId === c.id ? "#F4F6FA" : "transparent",
                            boxShadow:
                              ed.selectedClipId === c.id
                                ? "0 0 0 2px rgba(244,246,250,0.5)"
                                : undefined,
                          }}
                          title={c.label}
                        >
                          <span className="line-clamp-2">{c.label}</span>
                        </button>
                      ))}
                  </div>
                </div>
              ))}

              <div
                className="pointer-events-none absolute top-0 bottom-0 z-20 w-0.5 bg-amber"
                style={{ left: 96 + ed.playhead * pxPerSec }}
              />
            </div>
          </Panel>
        </div>

        <Panel tight className="max-h-[70vh] overflow-y-auto">
          <Label>Inspector</Label>
          {!selected ? (
            <p className="text-xs text-fg-3">Select a clip on the timeline.</p>
          ) : (
            <div className="space-y-3">
              <div className="font-semibold text-fg">{selected.label}</div>
              <div className="font-mono text-[10px] text-fg-3">
                {selected.track} · {selected.media}
              </div>
              {selected.media === "text" ? (
                <div>
                  <Label>Caption text</Label>
                  <TextInput
                    value={selected.text ?? ""}
                    onChange={(e) =>
                      updateSelected({
                        text: e.target.value,
                        label: e.target.value.slice(0, 24),
                      })
                    }
                  />
                </div>
              ) : null}
              <Slider
                label="Start (s)"
                min={0}
                max={Math.max(duration, 30)}
                step={0.05}
                value={selected.start}
                display={selected.start.toFixed(2)}
                onChange={(v) => updateSelected({ start: v })}
              />
              <Slider
                label="Duration (s)"
                min={0.3}
                max={20}
                step={0.05}
                value={selected.duration}
                display={selected.duration.toFixed(2)}
                onChange={(v) => updateSelected({ duration: v })}
              />
              <Slider
                label="Speed"
                min={0.25}
                max={3}
                step={0.05}
                value={selected.speed}
                display={`${selected.speed.toFixed(2)}×`}
                onChange={(v) => updateSelected({ speed: v })}
              />
              {selected.track === "audio" ? (
                <Slider
                  label="Volume"
                  min={0}
                  max={1}
                  step={0.01}
                  value={selected.volume}
                  display={selected.volume.toFixed(2)}
                  onChange={(v) => updateSelected({ volume: v })}
                />
              ) : (
                <Slider
                  label="Opacity"
                  min={0}
                  max={1}
                  step={0.01}
                  value={selected.opacity}
                  display={selected.opacity.toFixed(2)}
                  onChange={(v) => updateSelected({ opacity: v })}
                />
              )}
              <div>
                <Label>Transition in</Label>
                <div className="flex flex-wrap gap-1.5">
                  {TRANSITIONS.map((tr) => (
                    <Pill
                      key={tr.id}
                      active={selected.transitionIn === tr.id}
                      onClick={() => updateSelected({ transitionIn: tr.id })}
                    >
                      {tr.label}
                    </Pill>
                  ))}
                </div>
              </div>
              <div>
                <Label>Transition out</Label>
                <div className="flex flex-wrap gap-1.5">
                  {TRANSITIONS.map((tr) => (
                    <Pill
                      key={tr.id}
                      active={selected.transitionOut === tr.id}
                      onClick={() => updateSelected({ transitionOut: tr.id })}
                    >
                      {tr.label}
                    </Pill>
                  ))}
                </div>
              </div>
              {selected.track === "video" ? (
                <div>
                  <Label>FX</Label>
                  <div className="flex flex-wrap gap-1.5">
                    {FX_LIST.map((fx) => (
                      <Pill
                        key={fx.id}
                        active={selected.fx === fx.id}
                        onClick={() => updateSelected({ fx: fx.id as FxId })}
                      >
                        {fx.label}
                      </Pill>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          )}

          <div className="mt-6 border-t border-line pt-4">
            <Label>Project</Label>
            <TextInput
              value={ed.name}
              onChange={(e) => setEd((p) => ({ ...p, name: e.target.value }))}
            />
            <div className="mt-3 flex items-center gap-2 text-[11px] text-teal">
              <Film className="size-3.5" />
              {ed.clips.length} clips · {ed.fps} fps · {ed.width}×{ed.height}
            </div>
          </div>
        </Panel>
      </div>
    </div>
  );
}
