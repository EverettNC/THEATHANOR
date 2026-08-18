import { useState } from "react";
import { useStudio } from "@/lib/studio/store";
import {
  BEINGS,
  IMAGE_STYLES,
  PLATFORMS,
  type BeingId,
  type ImageStyle,
  type PlatformId,
} from "@/lib/studio/types";
import { useStudioJob } from "@/lib/studio/use-job";
import { produceImage } from "@/lib/studio/produce";
import {
  BLEND_MODES,
  DEFAULT_ADJUST,
  composeImage,
  reframeAspect,
  type AspectPreset,
  type BlendMode,
  type ImageAdjust,
} from "@/lib/studio/image-edit";
import { downloadDataUrl } from "@/lib/utils";
import { toast } from "sonner";
import {
  Crop,
  Download,
  Image as ImageIcon,
  Layers,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  Type,
  Upload,
  Zap,
} from "lucide-react";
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
  Slider,
  TextArea,
  TextInput,
} from "./ui-bits";

export function BayImage() {
  const activeBeing = useStudio((s) => s.activeBeing);
  const setBeing = useStudio((s) => s.setBeing);
  const addAsset = useStudio((s) => s.addAsset);
  const ensureProject = useStudio((s) => s.ensureProject);
  const assets = useStudio((s) => s.assets);
  const { busy, progress, logs, mode, run, setLogs } = useStudioJob();
  const [finishing, setFinishing] = useState(false);

  const [prompt, setPrompt] = useState(
    "Soft lime-to-white gradient card, premium app UI glow, clean minimal product shot",
  );
  const [style, setStyle] = useState<ImageStyle>("hope");
  const [platform, setPlatform] = useState<PlatformId>("instagram");
  const [steps, setSteps] = useState(30);
  const [cfg, setCfg] = useState(7.5);
  const [seed, setSeed] = useState(-1);
  const [adv, setAdv] = useState(false);
  const [out, setOut] = useState<string | null>(null);
  const [baseOut, setBaseOut] = useState<string | null>(null);
  const [overlayUrl, setOverlayUrl] = useState<string | null>(null);
  const [blend, setBlend] = useState<BlendMode>("screen");
  const [overlayOpacity, setOverlayOpacity] = useState(1);
  const [adj, setAdj] = useState<ImageAdjust>({ ...DEFAULT_ADJUST });
  const [upperText, setUpperText] = useState("");
  const [lowerText, setLowerText] = useState("");
  const [aspect, setAspect] = useState<AspectPreset>("original");
  const [tab, setTab] = useState<"create" | "manipulate">("create");

  const working = busy || finishing;
  const vaultImages = assets.filter((a) => a.kind === "image" && a.previewUrl);

  const generate = async (randomSeed = false) => {
    if (!prompt.trim()) {
      toast.error("Describe the image — clear and real");
      return;
    }
    ensureProject();
    setOut(null);
    setBaseOut(null);
    const useSeed = randomSeed ? -1 : seed;
    try {
      const job = await run("image", {
        prompt,
        style,
        being: activeBeing,
        platform,
        steps,
        cfg,
        seed: useSeed,
        export_to_cve: true,
      });

      let previewUrl = String(job.result?.previewUrl || job.result?.outputUrl || "");
      let source: "local_engine" | "studio_preview" =
        job.mode === "online" && job.result?.outputUrl ? "local_engine" : "studio_preview";

      if (
        !previewUrl ||
        job.mode !== "online" ||
        !String(job.result?.outputUrl || "").startsWith("http")
      ) {
        setFinishing(true);
        setLogs((prev) => [
          ...prev,
          { t: Date.now(), k: "sys", s: "Studio Engine · high-res plate" },
        ]);
        const produced = await produceImage({
          prompt,
          style,
          being: activeBeing,
          platform,
          seed: useSeed,
        });
        previewUrl = produced.previewUrl;
        source = "studio_preview";
        setFinishing(false);
      }

      setBaseOut(previewUrl);
      setOut(previewUrl);
      setAdj({ ...DEFAULT_ADJUST });
      setTab("manipulate");
      addAsset({
        kind: "image",
        title: prompt.slice(0, 48) || "CIE frame",
        engine: "image",
        being: activeBeing,
        meta: {
          style,
          platform,
          steps,
          cfg,
          seed: useSeed,
          mode: job.mode,
          jobId: job.id,
          renderer: source === "local_engine" ? "LIFE2 CIE" : "Christman Studio Engine",
        },
        previewUrl,
        source,
        logs: [],
      });
      toast.success("Base plate ready — Manipulate: overlay · Screen · upper/lower type");
    } catch (e) {
      setFinishing(false);
      toast.error(e instanceof Error ? e.message : "Image job failed");
    }
  };

  const applyEdits = async () => {
    if (!baseOut) {
      toast.error("Create or load a base frame first");
      return;
    }
    setFinishing(true);
    try {
      let url = baseOut;
      if (aspect !== "original") {
        url = await reframeAspect(url, aspect);
      }
      const texts = [
        upperText.trim()
          ? {
              text: upperText.trim(),
              zone: "upper" as const,
              color: "#0B0E14",
              size: 0.038,
              bold: true,
              bar: false,
            }
          : null,
        lowerText.trim()
          ? {
              text: lowerText.trim(),
              zone: "lower" as const,
              color: "#F4F6FA",
              size: 0.042,
              bold: true,
              bar: true,
            }
          : null,
      ].filter(Boolean) as {
        text: string;
        zone: "upper" | "lower";
        color: string;
        size: number;
        bold: boolean;
        bar: boolean;
      }[];

      url = await composeImage({
        baseUrl: url,
        overlayUrl,
        blend,
        overlayOpacity,
        adj,
        texts,
      });
      setOut(url);
      addAsset({
        kind: "image",
        title: `Comp · ${blend} · ${(prompt || "frame").slice(0, 28)}`,
        engine: "image",
        being: activeBeing,
        meta: {
          edited: true,
          blend,
          aspect,
          upper: upperText.slice(0, 40),
          lower: lowerText.slice(0, 40),
          hasOverlay: Boolean(overlayUrl),
          renderer: "Christman Image Lab · CapCut moves",
        },
        previewUrl: url,
        source: "studio_preview",
        logs: [],
      });
      toast.success(`Composited · blend ${blend}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Edit failed");
    } finally {
      setFinishing(false);
    }
  };

  const loadVault = (url: string, title: string, as: "base" | "overlay") => {
    if (as === "base") {
      setBaseOut(url);
      setOut(url);
      setPrompt(title);
      setAdj({ ...DEFAULT_ADJUST });
      setTab("manipulate");
      toast.message("Base plate loaded");
    } else {
      setOverlayUrl(url);
      setTab("manipulate");
      toast.message("Overlay layer set — try Screen blend");
    }
  };

  const onUpload = (file: File | null, as: "base" | "overlay") => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const url = String(reader.result || "");
      if (as === "base") {
        setBaseOut(url);
        setOut(url);
        ensureProject();
        addAsset({
          kind: "image",
          title: file.name,
          engine: "image",
          meta: { upload: true },
          previewUrl: url,
          source: "studio_preview",
          logs: [],
        });
        toast.success("Base upload ready");
      } else {
        setOverlayUrl(url);
        toast.success("Overlay ready — Screen blend is default");
      }
      setTab("manipulate");
    };
    reader.readAsDataURL(file);
  };

  return (
    <div>
      <SectionTitle
        eyebrow="ChristmanImageEngine · Image Lab"
        title="Create & manipulate"
        subtitle="Plain-language ask → plate. CapCut moves: overlay + Screen blend + upper/lower type. Same craft you just used on Nebius."
        right={
          mode ? (
            <Badge tone={mode === "online" ? "green" : "teal"}>
              {mode === "online" ? "LIFE2 CIE" : "Studio Engine"}
            </Badge>
          ) : null
        }
      />

      <div className="mb-4 flex flex-wrap gap-2" data-read-skip>
        <Pill active={tab === "create"} onClick={() => setTab("create")}>
          <Sparkles className="size-3.5" /> Create
        </Pill>
        <Pill active={tab === "manipulate"} onClick={() => setTab("manipulate")}>
          <Layers className="size-3.5" /> Manipulate · blend
        </Pill>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <div className="space-y-5">
          {tab === "create" ? (
            <>
              <Panel>
                <Label>Just ask — describe the image</Label>
                <TextArea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="What do you want to see? Clear and real."
                />
              </Panel>
              <Panel>
                <Label>Style</Label>
                <div className="flex flex-wrap gap-2">
                  {IMAGE_STYLES.map((s) => (
                    <Pill key={s} active={style === s} onClick={() => setStyle(s)}>
                      {s}
                    </Pill>
                  ))}
                </div>
                <div className="mt-4">
                  <Label>Being</Label>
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
                  <Label>Platform frame</Label>
                  <div className="flex flex-wrap gap-2">
                    {(Object.keys(PLATFORMS) as PlatformId[]).map((p) => (
                      <Pill key={p} active={platform === p} onClick={() => setPlatform(p)}>
                        {p}
                      </Pill>
                    ))}
                  </div>
                </div>
              </Panel>
              <Panel>
                <button
                  type="button"
                  className="mb-2 text-xs font-semibold uppercase tracking-wider text-teal"
                  onClick={() => setAdv((v) => !v)}
                >
                  Advanced · steps / cfg / seed {adv ? "▾" : "▸"}
                </button>
                {adv ? (
                  <div className="space-y-2">
                    <Slider
                      label="Steps"
                      min={10}
                      max={60}
                      step={1}
                      value={steps}
                      display={String(steps)}
                      onChange={setSteps}
                    />
                    <Slider
                      label="CFG"
                      min={1}
                      max={20}
                      step={0.1}
                      value={cfg}
                      display={cfg.toFixed(1)}
                      onChange={setCfg}
                    />
                    <div>
                      <Label>Seed (−1 = random)</Label>
                      <TextInput
                        type="number"
                        value={String(seed)}
                        onChange={(e) => setSeed(Number(e.target.value) || -1)}
                      />
                    </div>
                  </div>
                ) : null}
              </Panel>
              <div className="flex flex-wrap gap-2">
                <PrimaryButton disabled={working} onClick={() => void generate(false)}>
                  <Zap className="size-4" />
                  {working ? "Creating…" : "Create image"}
                </PrimaryButton>
                <GhostButton disabled={working} onClick={() => void generate(true)}>
                  <RefreshCw className="size-4" /> Random seed
                </GhostButton>
                <label className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-xl border border-line bg-panel-2/70 px-4 text-sm font-semibold text-fg-2">
                  <Upload className="size-4" />
                  Upload base
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => onUpload(e.target.files?.[0] ?? null, "base")}
                  />
                </label>
              </div>
            </>
          ) : (
            <>
              <Panel>
                <Label>Base plate</Label>
                <div className="flex flex-wrap gap-2">
                  {vaultImages.slice(0, 10).map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => loadVault(a.previewUrl!, a.title, "base")}
                      className={`size-14 overflow-hidden rounded-lg border ${
                        baseOut === a.previewUrl ? "border-teal" : "border-line"
                      } hover:border-teal/50`}
                    >
                      <img src={a.previewUrl} alt="" className="size-full object-cover" />
                    </button>
                  ))}
                </div>
              </Panel>

              <Panel>
                <Label>
                  <span className="inline-flex items-center gap-1.5">
                    <Layers className="size-3.5" /> Overlay layer
                  </span>
                </Label>
                <p className="mb-2 text-[11px] text-fg-3">
                  Same CapCut move: drop a second image, set blend to Screen.
                </p>
                <div className="flex flex-wrap gap-2">
                  {vaultImages.slice(0, 10).map((a) => (
                    <button
                      key={`ov-${a.id}`}
                      type="button"
                      onClick={() => loadVault(a.previewUrl!, a.title, "overlay")}
                      className={`size-14 overflow-hidden rounded-lg border ${
                        overlayUrl === a.previewUrl ? "border-amber" : "border-line"
                      } hover:border-amber/50`}
                    >
                      <img src={a.previewUrl} alt="" className="size-full object-cover" />
                    </button>
                  ))}
                  <label className="inline-flex size-14 cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-line text-[10px] text-fg-3 hover:border-teal">
                    <Upload className="mb-0.5 size-4" />
                    Up
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => onUpload(e.target.files?.[0] ?? null, "overlay")}
                    />
                  </label>
                  {overlayUrl ? (
                    <GhostButton onClick={() => setOverlayUrl(null)}>Clear overlay</GhostButton>
                  ) : null}
                </div>
                <div className="mt-4">
                  <Label>Blend mode</Label>
                  <div className="flex flex-wrap gap-1.5">
                    {BLEND_MODES.map((m) => (
                      <Pill
                        key={m.id}
                        active={blend === m.id}
                        onClick={() => setBlend(m.id)}
                      >
                        {m.label}
                      </Pill>
                    ))}
                  </div>
                  <p className="mt-1.5 font-mono text-[10px] text-muted">
                    {BLEND_MODES.find((m) => m.id === blend)?.hint}
                  </p>
                </div>
                <Slider
                  label="Overlay opacity"
                  min={0}
                  max={1}
                  step={0.01}
                  value={overlayOpacity}
                  display={overlayOpacity.toFixed(2)}
                  onChange={setOverlayOpacity}
                />
              </Panel>

              <Panel>
                <Label>
                  <span className="inline-flex items-center gap-1.5">
                    <Type className="size-3.5" /> Upper + lower type
                  </span>
                </Label>
                <p className="mb-2 text-[11px] text-fg-3">
                  Your Nebius move — headline up top, body/CTA down low.
                </p>
                <Label>Upper work</Label>
                <TextInput
                  value={upperText}
                  onChange={(e) => setUpperText(e.target.value)}
                  placeholder="e.g. Nebius Physical AI Awards"
                />
                <div className="mt-3">
                  <Label>Lower work</Label>
                  <TextArea
                    value={lowerText}
                    onChange={(e) => setLowerText(e.target.value)}
                    placeholder="e.g. Apply for the 2026 program…"
                    className="min-h-[88px]"
                  />
                </div>
              </Panel>

              <Panel>
                <Label>
                  <span className="inline-flex items-center gap-1.5">
                    <SlidersHorizontal className="size-3.5" /> Grade
                  </span>
                </Label>
                {(
                  [
                    ["brightness", "Brightness"],
                    ["contrast", "Contrast"],
                    ["saturate", "Saturate"],
                    ["warmth", "Warmth"],
                    ["vignette", "Vignette"],
                    ["grain", "Grain"],
                    ["blur", "Blur"],
                  ] as const
                ).map(([key, label]) => (
                  <Slider
                    key={key}
                    label={label}
                    min={key === "blur" ? 0 : key === "vignette" || key === "grain" ? 0 : -100}
                    max={key === "blur" ? 12 : 100}
                    step={1}
                    value={adj[key]}
                    display={String(adj[key])}
                    onChange={(v) => setAdj((a) => ({ ...a, [key]: v }))}
                  />
                ))}
              </Panel>

              <Panel>
                <Label>
                  <span className="inline-flex items-center gap-1.5">
                    <Crop className="size-3.5" /> Aspect
                  </span>
                </Label>
                <div className="flex flex-wrap gap-2">
                  {(
                    ["original", "1:1", "4:5", "9:16", "16:9", "1.91:1"] as AspectPreset[]
                  ).map((a) => (
                    <Pill key={a} active={aspect === a} onClick={() => setAspect(a)}>
                      {a}
                    </Pill>
                  ))}
                </div>
              </Panel>

              <PrimaryButton disabled={finishing || !baseOut} onClick={() => void applyEdits()}>
                <Sparkles className="size-4" />
                {finishing ? "Compositing…" : "Composite · save to vault"}
              </PrimaryButton>
            </>
          )}
        </div>

        <div className="space-y-5">
          <Panel tight>
            <div className="mb-3 font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-fg-3">
              Job log
            </div>
            <LogStream lines={logs} />
            <div className="mt-4">
              <ProgressBar value={finishing ? 96 : progress} />
            </div>
          </Panel>
          {out ? (
            <Panel>
              <Label>Canvas</Label>
              <img
                src={out}
                alt="Frame"
                className="mt-2 w-full rounded-lg border border-line"
              />
              <div className="mt-3 flex flex-wrap gap-2">
                <GhostButton
                  className="flex-1"
                  onClick={() => downloadDataUrl(out, "christman-comp.png")}
                >
                  <Download className="size-4" /> PNG
                </GhostButton>
                <GhostButton onClick={() => setTab("manipulate")}>
                  <Layers className="size-4" /> Blend
                </GhostButton>
              </div>
              {overlayUrl ? (
                <p className="mt-2 font-mono text-[10px] text-amber">
                  overlay on · {blend} · opacity {overlayOpacity.toFixed(2)}
                </p>
              ) : null}
            </Panel>
          ) : (
            <Panel className="flex min-h-[220px] items-center justify-center text-center text-fg-3">
              <div>
                <ImageIcon className="mx-auto mb-2 size-8 opacity-40" />
                <p className="text-sm">Base → overlay → Screen → type</p>
              </div>
            </Panel>
          )}
        </div>
      </div>
    </div>
  );
}
