import { useMemo, useState } from "react";
import { useStudio } from "@/lib/studio/store";
import { IMAGE_STYLES, type ImageStyle } from "@/lib/studio/types";
import { produceImage } from "@/lib/studio/produce";
import { produceVoiceAudio } from "@/lib/studio/produce";
import { toast } from "sonner";
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Film,
  Heart,
  LayoutGrid,
  Plus,
  Scissors,
  SkipForward,
  Sparkles,
  Trash2,
  Upload,
  Zap,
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
  TextArea,
  TextInput,
} from "./ui-bits";

/**
 * Storyboard — the production spine.
 * Build the board. Generate each card. Keep what you like. Move it. Split it. Assemble.
 */
export function BayStoryboard() {
  const project = useStudio((s) => s.project);
  const ensureProject = useStudio((s) => s.ensureProject);
  const renameProject = useStudio((s) => s.renameProject);
  const activeBeing = useStudio((s) => s.activeBeing);
  const voiceDims = useStudio((s) => s.voiceDims);
  const addAsset = useStudio((s) => s.addAsset);
  const setBay = useStudio((s) => s.setBay);
  const selectedShotId = useStudio((s) => s.selectedShotId);
  const selectShot = useStudio((s) => s.selectShot);
  const addShot = useStudio((s) => s.addShot);
  const updateShot = useStudio((s) => s.updateShot);
  const removeShot = useStudio((s) => s.removeShot);
  const moveShot = useStudio((s) => s.moveShot);
  const duplicateShot = useStudio((s) => s.duplicateShot);
  const splitShot = useStudio((s) => s.splitShot);
  const toggleLikeShot = useStudio((s) => s.toggleLikeShot);
  const loadStoryboard = useStudio((s) => s.loadStoryboard);
  const pushActivity = useStudio((s) => s.pushActivity);

  const [buildingId, setBuildingId] = useState<string | null>(null);
  const [buildAllPct, setBuildAllPct] = useState(0);
  const [buildingAll, setBuildingAll] = useState(false);
  const [quickPrompt, setQuickPrompt] = useState("");

  const board = useMemo(() => {
    const p = project ?? ensureProject();
    return p.storyboard ?? [];
  }, [project, ensureProject]);

  const selected =
    board.find((s) => s.id === selectedShotId) ?? board[0] ?? null;

  const stats = useMemo(() => {
    const ready = board.filter((s) => s.status === "ready").length;
    const liked = board.filter((s) => s.liked).length;
    const empty = board.filter((s) => s.status === "empty").length;
    const dur = board.reduce((a, s) => a + s.duration, 0);
    return { ready, liked, empty, dur, total: board.length };
  }, [board]);

  const pitchText = selected?.notes?.startsWith("PITCH:")
    ? selected.notes.replace(/^PITCH:\s*/, "")
    : selected?.notes ?? "";

  const buildShot = async (id: string) => {
    const shot = board.find((s) => s.id === id);
    if (!shot) return;
    if (!shot.prompt.trim()) {
      toast.error("Write what you want on this card first");
      return;
    }
    ensureProject();
    setBuildingId(id);
    updateShot(id, { status: "building" });
    try {
      const img = await produceImage({
        prompt: shot.prompt,
        style: shot.style,
        being: activeBeing,
        platform: "instagram",
        seed: -1,
      });
      updateShot(id, {
        imageUrl: img.previewUrl,
        status: "ready",
        title: shot.title || shot.prompt.slice(0, 32),
      });
      addAsset({
        kind: "image",
        title: `Board · ${shot.title || shot.prompt.slice(0, 28)}`,
        engine: "image",
        being: activeBeing,
        meta: {
          storyboard: true,
          shotId: id,
          style: shot.style,
          renderer: "Storyboard · Studio Engine",
        },
        previewUrl: img.previewUrl,
        source: "studio_preview",
        logs: [],
      });
      pushActivity({ k: "done", s: `Shot ready · ${shot.title}` });
      toast.success("Shot on the board");
    } catch (e) {
      updateShot(id, { status: "empty" });
      toast.error(e instanceof Error ? e.message : "Build failed");
    } finally {
      setBuildingId(null);
    }
  };

  const buildAllEmpty = async () => {
    const pending = board.filter((s) => s.status !== "ready" && s.prompt.trim());
    if (!pending.length) {
      toast.message("Nothing to build — every card is ready or empty of prompts");
      return;
    }
    setBuildingAll(true);
    setBuildAllPct(0);
    for (let i = 0; i < pending.length; i++) {
      await buildShot(pending[i]!.id);
      setBuildAllPct(((i + 1) / pending.length) * 100);
    }
    setBuildingAll(false);
    toast.success(`Built ${pending.length} shot${pending.length > 1 ? "s" : ""}`);
  };

  const voiceForShot = (id: string) => {
    const shot = board.find((s) => s.id === id);
    const text =
      shot?.notes?.replace(/^PITCH:\s*/, "") ||
      shot?.prompt ||
      "";
    if (!text.trim()) return;
    const audio = produceVoiceAudio({
      text,
      being: activeBeing,
      dims: voiceDims,
    });
    updateShot(id, { audioUrl: audio });
    addAsset({
      kind: "voice",
      title: `Board VO · ${shot?.title ?? "shot"}`,
      engine: "voice",
      being: activeBeing,
      meta: { storyboard: true, shotId: id, pitch: true },
      audioUrl: audio,
      source: "studio_preview",
      logs: [],
    });
    toast.success("Pitch VO on shot");
  };

  const assembleToEditor = () => {
    const keep = board.filter(
      (s) => s.liked || s.status === "ready" || s.imageUrl,
    );
    if (!keep.length) {
      toast.error("Build or like some shots first");
      return;
    }
    try {
      sessionStorage.setItem(
        "christman-storyboard-assemble",
        JSON.stringify(
          keep.map((s, i) => ({
            title: s.title,
            prompt: s.prompt,
            imageUrl: s.imageUrl,
            audioUrl: s.audioUrl,
            duration: s.duration,
            order: i,
            caption:
              s.notes?.replace(/^PITCH:\s*/, "").slice(0, 120) || s.title,
          })),
        ),
      );
    } catch {
      /* ignore */
    }
    pushActivity({
      k: "ok",
      s: `Assemble · ${keep.length} shots → Cut Editor`,
    });
    setBay("editor");
    toast.success(`${keep.length} shots staged for Cut Editor`);
  };

  const addFromQuick = () => {
    if (!quickPrompt.trim()) {
      toast.error("Type what you want");
      return;
    }
    const shot = addShot({
      title: `Shot ${board.length + 1}`,
      prompt: quickPrompt.trim(),
      status: "empty",
    });
    setQuickPrompt("");
    selectShot(shot.id);
    toast.message("Card on the board — Build when ready");
  };

  const importPack = async (url: string, label: string) => {
    ensureProject();
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`${label} pack not found`);
      const pack = (await res.json()) as {
        name: string;
        videoUrl?: string;
        shots: {
          title: string;
          prompt: string;
          imageUrl: string;
          duration: number;
          style: ImageStyle;
          status: "ready";
          liked: boolean;
          notes: string;
        }[];
      };
      renameProject(pack.name);
      loadStoryboard(pack.shots, { replace: true, projectName: pack.name });
      if (pack.videoUrl) {
        addAsset({
          kind: "video",
          title: pack.name,
          engine: "video",
          meta: {
            storyboard: true,
            renderer: "Architecture pack",
          },
          previewUrl: pack.shots.find((s) => s.imageUrl)?.imageUrl,
          audioUrl: pack.videoUrl,
          source: "studio_preview",
          logs: [],
        });
      }
      for (const s of pack.shots) {
        addAsset({
          kind: "image",
          title: s.title,
          engine: "image",
          meta: { storyboard: true, architecture: true },
          previewUrl: s.imageUrl,
          source: "studio_preview",
          logs: [],
        });
      }
      toast.success(`${pack.name} · ${pack.shots.length} cards loaded`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Import failed");
    }
  };

  const importImageFiles = (files: FileList | null) => {
    if (!files?.length) return;
    ensureProject();
    Array.from(files).forEach((file, i) => {
      const reader = new FileReader();
      reader.onload = () => {
        const url = String(reader.result || "");
        addShot({
          title: file.name.replace(/\.[^.]+$/, "") || `Import ${i + 1}`,
          prompt: file.name,
          imageUrl: url,
          status: "ready",
          duration: 2,
          notes: "Uploaded plate",
        });
        addAsset({
          kind: "image",
          title: file.name,
          engine: "image",
          meta: { upload: true, storyboard: true },
          previewUrl: url,
          source: "studio_preview",
          logs: [],
        });
      };
      reader.readAsDataURL(file);
    });
    toast.success(`Importing ${files.length} plate${files.length > 1 ? "s" : ""}`);
  };

  return (
    <div>
      <SectionTitle
        eyebrow="Production spine · storyboard"
        title="Build the board"
        subtitle="Architecture phases. Pitch on every card. Keep. Split. Move. Assemble the jury cut."
        right={
          <div className="flex flex-wrap gap-2">
            <Badge tone="teal">
              <LayoutGrid className="size-3" />
              {stats.total} shots
            </Badge>
            <Badge tone={stats.ready ? "green" : "amber"}>
              {stats.ready} ready · {stats.liked} kept
            </Badge>
          </div>
        }
      />

      <Panel className="mb-5" accent="teal">
        <Label>I want this — drop a new card</Label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <TextArea
            value={quickPrompt}
            onChange={(e) => setQuickPrompt(e.target.value)}
            placeholder="Describe the shot… e.g. Clear platinum silicone air-gap at neck/spine junction"
            className="min-h-[72px] sm:min-h-[56px] sm:flex-1"
          />
          <div className="flex shrink-0 flex-col gap-2">
            <PrimaryButton onClick={addFromQuick}>
              <Plus className="size-4" /> Add card
            </PrimaryButton>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <GhostButton onClick={() => addShot({ title: `Shot ${board.length + 1}` })}>
            <Plus className="size-4" /> Blank card
          </GhostButton>
          <GhostButton disabled={buildingAll} onClick={() => void buildAllEmpty()}>
            <Zap className="size-4" />
            {buildingAll ? "Building board…" : "Build all empty"}
          </GhostButton>
          <PrimaryButton
            className="!w-auto"
            onClick={() =>
              void importPack(
                "/media/sheath/architecture-board.json",
                "The Sheath",
              )
            }
          >
            <Film className="size-4" /> Load The Sheath (4 phases)
          </PrimaryButton>
          <GhostButton
            onClick={() =>
              void importPack("/media/formation-board.json", "FULL12")
            }
          >
            Load FULL12 formation
          </GhostButton>
          <label className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-xl border border-line bg-panel-2/70 px-4 text-sm font-semibold text-fg-2">
            <Upload className="size-4" />
            Import plates
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => importImageFiles(e.target.files)}
            />
          </label>
          <GhostButton onClick={assembleToEditor}>
            <Film className="size-4" /> Assemble → Cut Editor
          </GhostButton>
        </div>
        {buildingAll ? (
          <div className="mt-3">
            <ProgressBar value={buildAllPct} />
          </div>
        ) : null}
        <p className="mt-2 font-mono text-[10px] text-muted">
          ~{stats.dur.toFixed(1)}s board · Progressive Compounding Architecture pack ready
        </p>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div>
          <div className="mb-3 flex items-center justify-between">
            <Label className="mb-0">Board</Label>
            <span className="font-mono text-[10px] text-muted">
              ← → move · heart keep · VO = pitch
            </span>
          </div>
          <div className="flex gap-3 overflow-x-auto pb-3">
            {board.map((shot, index) => {
              const active = selected?.id === shot.id;
              return (
                <div
                  key={shot.id}
                  className={`group relative w-[200px] shrink-0 rounded-2xl border transition ${
                    active
                      ? "border-teal/50 bg-teal-dim/20 shadow-[0_0_0_1px_rgba(31,200,184,0.25)]"
                      : "border-line bg-panel/80 hover:border-teal/30"
                  }`}
                >
                  <button
                    type="button"
                    className="block w-full text-left"
                    onClick={() => selectShot(shot.id)}
                  >
                    <div className="relative aspect-video overflow-hidden rounded-t-2xl bg-void">
                      {shot.imageUrl ? (
                        <img
                          src={shot.imageUrl}
                          alt=""
                          className="size-full object-cover"
                        />
                      ) : (
                        <div className="flex size-full flex-col items-center justify-center gap-1 px-3 text-center">
                          <LayoutGrid className="size-6 text-fg-3 opacity-40" />
                          <span className="text-[10px] text-muted">empty</span>
                        </div>
                      )}
                      <div className="absolute left-2 top-2 rounded-md bg-void/80 px-1.5 py-0.5 font-mono text-[10px] font-bold text-teal">
                        {String(index + 1).padStart(2, "0")}
                      </div>
                      {shot.liked ? (
                        <div className="absolute right-2 top-2 text-amber">
                          <Heart className="size-4 fill-current" />
                        </div>
                      ) : null}
                      {shot.status === "building" || buildingId === shot.id ? (
                        <div className="absolute inset-0 flex items-center justify-center bg-void/60">
                          <span className="font-mono text-[10px] text-teal">building…</span>
                        </div>
                      ) : null}
                    </div>
                    <div className="p-2.5">
                      <div className="truncate text-xs font-semibold text-fg">
                        {shot.title || "Untitled"}
                      </div>
                      <div className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-fg-3">
                        {shot.prompt || "No prompt yet"}
                      </div>
                      <div className="mt-1.5 font-mono text-[9px] uppercase tracking-wider text-muted">
                        {shot.duration}s · {shot.status}
                      </div>
                    </div>
                  </button>
                  <div className="flex border-t border-line">
                    <button
                      type="button"
                      className="flex-1 py-1.5 text-fg-3 hover:bg-void/40 hover:text-teal"
                      onClick={() => moveShot(shot.id, -1)}
                    >
                      <ChevronLeft className="mx-auto size-3.5" />
                    </button>
                    <button
                      type="button"
                      className="flex-1 py-1.5 text-fg-3 hover:bg-void/40 hover:text-amber"
                      onClick={() => toggleLikeShot(shot.id)}
                    >
                      <Heart
                        className={`mx-auto size-3.5 ${shot.liked ? "fill-amber text-amber" : ""}`}
                      />
                    </button>
                    <button
                      type="button"
                      className="flex-1 py-1.5 text-fg-3 hover:bg-void/40 hover:text-teal"
                      onClick={() => moveShot(shot.id, 1)}
                    >
                      <ChevronRight className="mx-auto size-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
            <button
              type="button"
              onClick={() => addShot({ title: `Shot ${board.length + 1}` })}
              className="flex w-[120px] shrink-0 flex-col items-center justify-center rounded-2xl border border-dashed border-line text-fg-3 transition hover:border-teal/40 hover:text-teal"
            >
              <Plus className="mb-1 size-6" />
              <span className="text-xs font-semibold">Add</span>
            </button>
          </div>

          {selected ? (
            <Panel className="mt-2">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="font-display text-lg font-bold text-fg">
                  Card detail ·{" "}
                  <span className="text-teal">
                    #{board.findIndex((s) => s.id === selected.id) + 1}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <GhostButton
                    disabled={buildingId === selected.id}
                    onClick={() => void buildShot(selected.id)}
                  >
                    <Zap className="size-4" />
                    {buildingId === selected.id ? "Building…" : "Build this"}
                  </GhostButton>
                  <GhostButton onClick={() => voiceForShot(selected.id)}>
                    Pitch VO
                  </GhostButton>
                  <GhostButton onClick={() => splitShot(selected.id)}>
                    <Scissors className="size-4" /> Split
                  </GhostButton>
                  <GhostButton onClick={() => duplicateShot(selected.id)}>
                    <Copy className="size-4" /> Dup
                  </GhostButton>
                  <GhostButton onClick={() => toggleLikeShot(selected.id)}>
                    <Heart
                      className={`size-4 ${selected.liked ? "fill-amber text-amber" : ""}`}
                    />
                  </GhostButton>
                  <GhostButton
                    onClick={() => {
                      removeShot(selected.id);
                      toast.message("Card removed");
                    }}
                  >
                    <Trash2 className="size-4" />
                  </GhostButton>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-[1fr_1.1fr]">
                <div>
                  {selected.imageUrl ? (
                    <img
                      src={selected.imageUrl}
                      alt=""
                      className="w-full rounded-xl border border-line"
                    />
                  ) : (
                    <div className="flex aspect-video items-center justify-center rounded-xl border border-dashed border-line bg-void/40 text-sm text-fg-3">
                      Build this card to fill the frame
                    </div>
                  )}
                  {selected.audioUrl ? (
                    <audio controls src={selected.audioUrl} className="mt-2 w-full" />
                  ) : null}
                </div>
                <div className="space-y-3">
                  <div>
                    <Label>Title</Label>
                    <TextInput
                      value={selected.title}
                      onChange={(e) => updateShot(selected.id, { title: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>Visual (what the frame shows)</Label>
                    <TextArea
                      value={selected.prompt}
                      onChange={(e) => updateShot(selected.id, { prompt: e.target.value })}
                      placeholder="Physical picture of this phase"
                    />
                  </div>
                  <div>
                    <Label>Pitch (spoken / caption copy)</Label>
                    <TextArea
                      value={pitchText}
                      onChange={(e) =>
                        updateShot(selected.id, {
                          notes: e.target.value ? `PITCH: ${e.target.value}` : "",
                        })
                      }
                      placeholder="Jury pitch for this phase"
                      className="min-h-[100px]"
                    />
                  </div>
                  <div>
                    <Label>Style</Label>
                    <div className="flex flex-wrap gap-1.5">
                      {IMAGE_STYLES.map((st) => (
                        <Pill
                          key={st}
                          active={selected.style === st}
                          onClick={() =>
                            updateShot(selected.id, { style: st as ImageStyle })
                          }
                        >
                          {st}
                        </Pill>
                      ))}
                    </div>
                  </div>
                  <Slider
                    label="Duration (s)"
                    min={0.5}
                    max={12}
                    step={0.1}
                    value={selected.duration}
                    display={`${selected.duration.toFixed(1)}s`}
                    onChange={(v) => updateShot(selected.id, { duration: v })}
                  />
                  <div className="flex flex-wrap gap-2">
                    <GhostButton
                      onClick={() => updateShot(selected.id, { status: "skipped" })}
                    >
                      <SkipForward className="size-4" /> Skip card
                    </GhostButton>
                    <PrimaryButton
                      disabled={buildingId === selected.id}
                      onClick={() => void buildShot(selected.id)}
                    >
                      <Sparkles className="size-4" />
                      Build visual
                    </PrimaryButton>
                  </div>
                </div>
              </div>
            </Panel>
          ) : null}
        </div>

        <div className="space-y-4">
          <Panel tight accent="amber">
            <Label>The Sheath · architecture</Label>
            <p className="text-xs leading-relaxed text-fg-2">
              Progressive Compounding Architecture — four phases from blank air-gap to
              Stardust actuation. Each card holds visual + pitch.
            </p>
            <ol className="mt-3 space-y-2 text-[11px] leading-snug text-fg-3">
              <li>
                <span className="font-mono text-teal">P1</span> Raw Barrier — silicone air-gap,
                no copper
              </li>
              <li>
                <span className="font-mono text-teal">P2</span> Sensory Highways — light + sound
                only
              </li>
              <li>
                <span className="font-mono text-teal">P3</span> Parasitic Power — magnetic
                scavenge, 21yr LTO
              </li>
              <li>
                <span className="font-mono text-teal">P4</span> Stardust Matrix — decentralized
                soft-touch
              </li>
            </ol>
            <PrimaryButton
              className="mt-3 w-full"
              onClick={() =>
                void importPack(
                  "/media/sheath/architecture-board.json",
                  "The Sheath",
                )
              }
            >
              Load architecture pack
            </PrimaryButton>
          </Panel>

          <Panel tight>
            <Label>Formation master (FULL12)</Label>
            <video
              controls
              src="/media/FULL12.mp4"
              className="mt-1 w-full rounded-lg border border-line bg-void"
              poster="/media/board-frames/shot_05.jpg"
            />
            <GhostButton
              className="mt-2 w-full"
              onClick={() =>
                void importPack("/media/formation-board.json", "FULL12")
              }
            >
              Plate FULL12 onto board
            </GhostButton>
          </Panel>

          <Panel tight>
            <Label>Board summary</Label>
            <div className="grid grid-cols-2 gap-2 text-center">
              {[
                ["Shots", stats.total],
                ["Ready", stats.ready],
                ["Kept", stats.liked],
                ["Empty", stats.empty],
              ].map(([k, v]) => (
                <div key={k as string} className="rounded-xl border border-line bg-void/40 p-2">
                  <div className="font-display text-lg font-bold text-fg">{v}</div>
                  <div className="font-mono text-[9px] uppercase tracking-wider text-muted">
                    {k}
                  </div>
                </div>
              ))}
            </div>
            <PrimaryButton className="mt-3 w-full" onClick={assembleToEditor}>
              <Film className="size-4" /> Assemble jury cut
            </PrimaryButton>
          </Panel>
        </div>
      </div>
    </div>
  );
}
