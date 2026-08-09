import { useMemo, useState } from "react";
import {
  SHEATH_CLAIM_BLOCKS,
  SHEATH_MARKET_NOTE,
  SHEATH_DIMENSION_LOCK,
  SHEATH_ENGINEERING_LOCK,
  SHEATH_MATERIALS,
  SHEATH_META,
  SHEATH_MODEL_A1,
  SHEATH_PHASES,
  SHEATH_PHYSICAL_SPECS,
  SHEATH_PATENT_PLATES,
  SHEATH_PRODUCT_MEDIA,
  sheathClaimsScript,
  sheathPitchScript,
  sheathSpecScript,
  type SheathPhaseId,
  type SheathTone,
} from "@/lib/sheath/architecture";
import { SheathCanvas } from "./sheath-canvas";
import { toast } from "sonner";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Layers,
  Mic2,
  Play,
  Ruler,
  Shield,
  Sparkles,
} from "lucide-react";
import {
  Badge,
  GhostButton,
  Label,
  Panel,
  Pill,
  PrimaryButton,
  SectionTitle,
} from "./ui-bits";
import { cn } from "@/lib/utils";

const ACCENT_RING: Record<string, string> = {
  teal: "border-teal/50 shadow-[0_0_0_1px_rgba(31,200,184,0.25)]",
  blue: "border-blue/50 shadow-[0_0_0_1px_rgba(77,163,255,0.25)]",
  amber: "border-amber/50 shadow-[0_0_0_1px_rgba(232,168,56,0.25)]",
  violet: "border-violet/50 shadow-[0_0_0_1px_rgba(201,160,255,0.25)]",
};

const ACCENT_TEXT: Record<string, string> = {
  teal: "text-teal",
  blue: "text-blue",
  amber: "text-amber",
  violet: "text-violet",
};

const GROUP_LABEL: Record<string, string> = {
  geometry: "Geometry",
  material: "Material",
  anchor: "Anchor",
  matrix: "Matrix",
};

/**
 * The Connective Sheath — exclusive product / patent / engineering deck.
 * Market + vision libraries both live here. No studio bleed.
 */
export function BaySheath() {
  const [phaseId, setPhaseId] = useState<SheathPhaseId>(1);
  const [present, setPresent] = useState(false);
  const [tone, setTone] = useState<SheathTone>("market");
  const [galleryId, setGalleryId] = useState(SHEATH_PATENT_PLATES[0]!.id);

  const phase = useMemo(
    () => SHEATH_PHASES.find((p) => p.id === phaseId)!,
    [phaseId],
  );

  const phasePlate =
    tone === "vision" && phase.visionPlate ? phase.visionPlate : phase.plate;

  const galleryMedia = useMemo(() => {
    if (tone === "market") {
      return SHEATH_PATENT_PLATES.map((p) => ({
        id: p.id,
        title: p.title,
        kind: "image" as const,
        src: p.src,
        note: p.note,
        fig: p.fig,
      }));
    }
    return SHEATH_PRODUCT_MEDIA.map((m) => ({
      id: m.id,
      title: m.title,
      kind: m.kind,
      src: m.src,
      poster: m.poster,
      note: m.note,
      fig: "VISION",
    }));
  }, [tone]);

  const gallery =
    galleryMedia.find((m) => m.id === galleryId) ?? galleryMedia[0]!;

  const go = (dir: -1 | 1) => {
    setPhaseId((id) => {
      const n = id + dir;
      if (n < 1) return 1;
      if (n > 4) return 4;
      return n as SheathPhaseId;
    });
  };

  const cast = (scope: "phase" | "full" | "specs" | "claims") => {
    const text =
      scope === "full"
        ? sheathPitchScript(true)
        : scope === "specs"
          ? sheathSpecScript()
          : scope === "claims"
            ? sheathClaimsScript()
            : `Phase ${phase.id}. ${phase.title}. ${phase.subtitle}. ${phase.pitch}`;
    // Product deck only — browser speech, no studio / music engine
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = 0.95;
      window.speechSynthesis.speak(utter);
    }
    toast.success(`Reading · ${scope}`);
  };

  const downloadHoldingPack = (kind: "full" | "media" | "json") => {
    const href =
      kind === "full"
        ? "/downloads/connective-sheath-holding-point.zip"
        : kind === "media"
          ? "/downloads/connective-sheath-media-and-docs.zip"
          : "/downloads/connective-sheath-model-a1-holding-point.json";
    const a = document.createElement("a");
    a.href = href;
    a.download =
      kind === "full"
        ? "connective-sheath-holding-point.zip"
        : kind === "media"
          ? "connective-sheath-media-and-docs.zip"
          : "connective-sheath-model-a1-holding-point.json";
    a.click();
    toast.success(
      kind === "full"
        ? "Full holding-point pack downloading"
        : kind === "media"
          ? "Media + docs pack downloading"
          : "Engineering JSON downloading",
    );
  };

  const exportPack = () => {
    const pack = {
      name: SHEATH_META.name,
      model: SHEATH_MODEL_A1,
      architecture: SHEATH_META.architecture,
      tagline: SHEATH_META.tagline,
      close: SHEATH_META.close,
      marketNote: SHEATH_MARKET_NOTE,
      physicalSpecs: SHEATH_PHYSICAL_SPECS,
      materials: SHEATH_MATERIALS,
      claims: SHEATH_CLAIM_BLOCKS,
      phases: SHEATH_PHASES,
      patentPlates: SHEATH_PATENT_PLATES,
      visionMedia: SHEATH_PRODUCT_MEDIA,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(pack, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `connective-sheath-model-a1-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Engineering package downloaded");
  };

  if (present) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col bg-void">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-teal">
            {SHEATH_META.name} · Model A1 · present
          </div>
          <div className="flex gap-2">
            <GhostButton onClick={() => go(-1)} disabled={phaseId === 1}>
              <ChevronLeft className="size-4" />
            </GhostButton>
            <GhostButton onClick={() => go(1)} disabled={phaseId === 4}>
              <ChevronRight className="size-4" />
            </GhostButton>
            <PrimaryButton className="!w-auto" onClick={() => setPresent(false)}>
              Exit present
            </PrimaryButton>
          </div>
        </div>
        <div className="grid min-h-0 flex-1 lg:grid-cols-2">
          <div className="relative flex items-center justify-center border-b border-line bg-night p-4 lg:border-b-0 lg:border-r">
            <img
              src={phasePlate}
              alt=""
              className="max-h-[78vh] w-full max-w-3xl rounded-2xl border border-line object-contain shadow-elevated"
            />
          </div>
          <div className="flex flex-col justify-center gap-6 overflow-y-auto p-8 lg:p-12">
            <div className={cn("font-mono text-sm tracking-widest", ACCENT_TEXT[phase.accent])}>
              {phase.code} · PHASE {phase.id} OF 4 · MODEL A1
            </div>
            <h1 className="font-display text-4xl font-bold leading-tight text-fg md:text-5xl">
              {phase.title}
            </h1>
            <p className={cn("text-xl", ACCENT_TEXT[phase.accent])}>{phase.subtitle}</p>
            <p className="max-w-xl text-lg leading-relaxed text-fg-2">{phase.pitch}</p>
            <p className="font-mono text-sm text-fg-3">{phase.claim}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <SectionTitle
        eyebrow="Exclusive product deck · patent & engineering"
        title={SHEATH_META.name}
        subtitle={`${SHEATH_META.architecture}. ${SHEATH_META.tagline}.`}
        right={
          <div className="flex flex-wrap gap-2">
            <Badge tone="teal">
              <Shield className="size-3" /> Isolated core
            </Badge>
            <Badge tone="amber">
              <Ruler className="size-3" /> Model A1
            </Badge>
            <Badge tone="amber">HOLDING POINT</Badge>
          </div>
        }
      />

      <Panel className="mb-4" accent="teal" data-read-region>
        <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-teal">
          Holding point · resume here
        </div>
        <p className="mt-2 text-sm font-semibold leading-relaxed text-fg">
          Model A1 locked: pliable platinum-cure silicone · 13–15 in · 0.65 in matrix ·
          4.5 in flare · +~3 in front breastplate drop · shoulders bare · market + vision
          libraries both live · gloves out of scope · exclusive deck (no project bleed).
        </p>
        <p className="mt-2 text-[12px] leading-relaxed text-fg-3">
          When we come back: open The Sheath, read this banner, check dimension lock.
          Full checkpoint also ships inside the download packs.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <PrimaryButton onClick={() => downloadHoldingPack("full")}>
            <Download className="size-4" /> Download full pack (zip)
          </PrimaryButton>
          <GhostButton onClick={() => downloadHoldingPack("media")}>
            <Download className="size-4" /> Media + docs only
          </GhostButton>
          <GhostButton onClick={() => downloadHoldingPack("json")}>
            <Download className="size-4" /> Engineering JSON
          </GhostButton>
        </div>
      </Panel>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="font-mono text-[10px] uppercase tracking-wider text-muted">
          Phase rail tone
        </span>
        <Pill
          active={tone === "market"}
          onClick={() => {
            setTone("market");
            setGalleryId(SHEATH_PATENT_PLATES[0]!.id);
          }}
        >
          Market / patent
        </Pill>
        <Pill
          active={tone === "vision"}
          onClick={() => {
            setTone("vision");
            setGalleryId(SHEATH_PRODUCT_MEDIA[0]!.id);
          }}
        >
          Vision / progressive
        </Pill>
        <span className="text-[11px] text-fg-3">
          Both libraries stay on this deck — nothing gets deleted.
        </span>
      </div>

      <Panel className="mb-4" accent="amber">
        <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-amber">
          {SHEATH_DIMENSION_LOCK.title}
        </div>
        <p className="mt-2 text-sm font-semibold leading-relaxed text-fg">
          {SHEATH_DIMENSION_LOCK.rule}
        </p>
        <p className="mt-2 text-sm leading-relaxed text-fg-2">
          {SHEATH_DIMENSION_LOCK.why}
        </p>
        <p className="mt-2 font-mono text-[11px] text-teal">
          {SHEATH_DIMENSION_LOCK.envelope}
        </p>
        <p className="mt-1 text-[11px] text-fg-3">{SHEATH_DIMENSION_LOCK.lock}</p>
      </Panel>

      <Panel className="mb-4" accent="teal">
        <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-teal">
          Engineering lock · {SHEATH_ENGINEERING_LOCK.status}
        </div>
        <p className="mt-2 text-[12px] leading-relaxed text-fg-3">
          {SHEATH_ENGINEERING_LOCK.honesty}
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-lg border border-line bg-void/40 p-3">
            <div className="font-mono text-[10px] uppercase text-fg-3">Shore / elastomer</div>
            <p className="mt-1 text-xs leading-relaxed text-fg-2">
              Matrix {SHEATH_ENGINEERING_LOCK.elastomer.shoreA_matrix}. Flare{" "}
              {SHEATH_ENGINEERING_LOCK.elastomer.shoreA_flareSeat}. COTS:{" "}
              {SHEATH_ENGINEERING_LOCK.elastomer.primaryCots}.
            </p>
          </div>
          <div className="rounded-lg border border-line bg-void/40 p-3">
            <div className="font-mono text-[10px] uppercase text-fg-3">Isolation I/O</div>
            <p className="mt-1 text-xs leading-relaxed text-fg-2">
              Electrical non-path earned (no copper bus). Optical/acoustic still carry data — harden
              parsers. FM command needs auth (external coil risk).
            </p>
          </div>
          <div className="rounded-lg border border-line bg-void/40 p-3">
            <div className="font-mono text-[10px] uppercase text-fg-3">COTS trio + LTO</div>
            <p className="mt-1 text-xs leading-relaxed text-fg-2">
              Smooth-On · TE PVDF · New England Wire Litz · Toshiba SCiB LTO-class (~2000 cycle
              anchor). Assembly temp = cell-limited, not silicone 150 °C.
            </p>
          </div>
          <div className="rounded-lg border border-line bg-void/40 p-3 sm:col-span-2 lg:col-span-3">
            <div className="font-mono text-[10px] uppercase text-fg-3">Trauma yield (collar only)</div>
            <p className="mt-1 text-xs leading-relaxed text-fg-2">
              {SHEATH_ENGINEERING_LOCK.traumaYieldTest.name}: crush, drop, cyclic flex — pass =
              flex without shatter or new conductive path.
            </p>
          </div>
        </div>
      </Panel>

      <div className="mb-6">
        <SheathCanvas phaseId={phaseId} onPhaseChange={setPhaseId} />
      </div>

      <Panel className="mb-6" accent="amber">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-amber">
              {SHEATH_MODEL_A1.class}
            </div>
            <h2 className="mt-1 font-display text-2xl font-bold text-fg">
              {SHEATH_MODEL_A1.name}
            </h2>
            <p className="mt-1 max-w-3xl text-sm leading-relaxed text-fg-2">
              {SHEATH_MODEL_A1.summary}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <GhostButton onClick={() => cast("specs")}>
              <Mic2 className="size-4" /> Read A1 + materials
            </GhostButton>
            <GhostButton onClick={() => setPresent(true)}>
              <Play className="size-4" /> Present
            </GhostButton>
          </div>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {SHEATH_PHYSICAL_SPECS.map((s) => (
            <div
              key={s.id}
              className="rounded-2xl border border-line bg-void/50 p-3"
            >
              <div className="font-mono text-[9px] uppercase tracking-wider text-muted">
                {GROUP_LABEL[s.group]}
              </div>
              <div className="mt-1 text-xs font-semibold text-fg-3">{s.label}</div>
              <div className="mt-1 font-display text-lg font-bold leading-snug text-teal">
                {s.value}
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-fg-3">{s.detail}</p>
            </div>
          ))}
        </div>
      </Panel>

      <Panel className="mb-6">
        <Label>Cast materials · the polymer stack</Label>
        <p className="mb-4 text-sm text-fg-2">
          Not hard plastic. Pliable platinum-cure elastomer with PMMA, PVDF, and
          Litz sealed inside — a living hardware firewall that flexes like a neck.
        </p>
        <div className="grid gap-3 md:grid-cols-2">
          {SHEATH_MATERIALS.map((m) => (
            <div
              key={m.id}
              className="rounded-2xl border border-line bg-void/40 p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="font-display text-lg font-bold text-fg">{m.name}</div>
                <span className="font-mono text-[10px] uppercase text-teal">
                  {m.short}
                </span>
              </div>
              <p className="mt-1 text-sm font-medium text-fg-2">{m.role}</p>
              <p className="mt-2 text-[13px] leading-relaxed text-fg-3">{m.why}</p>
              <p className="mt-2 font-mono text-[11px] text-muted">{m.form}</p>
            </div>
          ))}
        </div>
      </Panel>

      <Panel className="mb-6" accent="teal">
        <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-teal">
          Patent / market · pliable product form
        </div>
        <h2 className="mt-1 font-display text-2xl font-bold text-fg">
          Flare · highways · parasitic grid · stardust field
        </h2>
        <p className="mt-1 max-w-3xl text-sm leading-relaxed text-fg-2">
          {SHEATH_MARKET_NOTE}
        </p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {SHEATH_PATENT_PLATES.map((pl) => (
            <button
              key={pl.id}
              type="button"
              onClick={() => {
                window.dispatchEvent(
                  new CustomEvent("sheath:set-plate", {
                    detail: { src: pl.src, title: pl.title },
                  }),
                );
                setGalleryId(pl.id);
                setTone("market");
              }}
              className="overflow-hidden rounded-2xl border border-line bg-void/40 text-left transition hover:border-teal/40"
            >
              <div className="aspect-[4/3] bg-void">
                <img src={pl.src} alt="" className="size-full object-cover" />
              </div>
              <div className="p-3">
                <div className="font-mono text-[10px] text-teal">{pl.fig}</div>
                <div className="mt-0.5 text-sm font-semibold text-fg">{pl.title}</div>
                <p className="mt-1 text-[11px] leading-relaxed text-fg-3">{pl.note}</p>
              </div>
            </button>
          ))}
        </div>
      </Panel>

      <Panel className="mb-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-violet">
              Vision library · keep the progressive ones
            </div>
            <h2 className="mt-1 font-display text-2xl font-bold text-fg">
              The plates that hit
            </h2>
            <p className="mt-1 max-w-3xl text-sm leading-relaxed text-fg-2">
              Your diagrams stay. Market plates for counsel. Vision for the
              architecture that about makes you cry. Both live here.
            </p>
          </div>
          <GhostButton
            onClick={() => {
              setTone("vision");
              setGalleryId(SHEATH_PRODUCT_MEDIA[0]!.id);
            }}
          >
            Open vision set
          </GhostButton>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {SHEATH_PRODUCT_MEDIA.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                setTone("vision");
                setGalleryId(m.id);
                window.dispatchEvent(
                  new CustomEvent("sheath:set-plate", {
                    detail: {
                      src: m.kind === "image" ? m.src : m.poster ?? m.src,
                      title: m.title,
                    },
                  }),
                );
                if (m.phase) setPhaseId(m.phase);
              }}
              className="overflow-hidden rounded-2xl border border-line bg-void/40 text-left transition hover:border-violet/40"
            >
              <div className="aspect-[4/3] bg-void">
                <img
                  src={m.kind === "image" ? m.src : m.poster}
                  alt=""
                  className="size-full object-cover"
                />
              </div>
              <div className="p-3">
                <div className="font-mono text-[10px] text-violet">VISION</div>
                <div className="mt-0.5 text-sm font-semibold text-fg">{m.title}</div>
                <p className="mt-1 text-[11px] leading-relaxed text-fg-3">{m.note}</p>
              </div>
            </button>
          ))}
        </div>
      </Panel>

      <div className="mb-6 grid grid-cols-2 gap-2 md:grid-cols-4">
        {SHEATH_PHASES.map((p) => {
          const active = p.id === phaseId;
          const pl =
            tone === "vision" && p.visionPlate ? p.visionPlate : p.plate;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => setPhaseId(p.id)}
              className={cn(
                "rounded-2xl border p-3 text-left transition",
                active
                  ? ACCENT_RING[p.accent]
                  : "border-line bg-panel/60 hover:border-line-2",
              )}
            >
              <div className="relative mb-2 aspect-video overflow-hidden rounded-lg border border-line bg-void">
                <img src={pl} alt="" className="size-full object-cover" />
              </div>
              <div
                className={cn(
                  "font-mono text-[10px] uppercase tracking-wider",
                  ACCENT_TEXT[p.accent],
                )}
              >
                {p.code}
              </div>
              <div className="mt-1 text-sm font-semibold text-fg">{p.title}</div>
              <div className="mt-0.5 text-[11px] text-fg-3">{p.subtitle}</div>
            </button>
          );
        })}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <div className="space-y-4">
          <Panel className={cn("overflow-hidden", ACCENT_RING[phase.accent])}>
            <div className="relative aspect-video overflow-hidden rounded-xl border border-line bg-void">
              <img src={phasePlate} alt="" className="size-full object-cover" />
              <div className="absolute left-3 top-3 rounded-md bg-void/80 px-2 py-1 font-mono text-[10px] text-teal">
                {phase.code} · {tone === "market" ? "MARKET" : "VISION"}
              </div>
            </div>
            <div className="mt-5 flex flex-wrap items-start justify-between gap-3">
              <div>
                <div
                  className={cn(
                    "font-mono text-[11px] uppercase tracking-[0.18em]",
                    ACCENT_TEXT[phase.accent],
                  )}
                >
                  Phase {phase.id} of 4
                </div>
                <h2 className="mt-1 font-display text-3xl font-bold text-fg">
                  {phase.title}
                </h2>
                <p className={cn("mt-1 text-lg", ACCENT_TEXT[phase.accent])}>
                  {phase.subtitle}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <GhostButton onClick={() => go(-1)} disabled={phaseId === 1}>
                  <ChevronLeft className="size-4" /> Prev
                </GhostButton>
                <GhostButton onClick={() => go(1)} disabled={phaseId === 4}>
                  Next <ChevronRight className="size-4" />
                </GhostButton>
              </div>
            </div>
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              <div>
                <Label>Claim</Label>
                <p className="text-sm font-medium leading-relaxed text-fg">
                  {phase.claim}
                </p>
              </div>
              <div>
                <Label>Visual</Label>
                <p className="text-sm leading-relaxed text-fg-2">{phase.visual}</p>
              </div>
            </div>
            <div className="mt-4">
              <Label>Pitch</Label>
              <p className="text-base leading-relaxed text-fg-2">{phase.pitch}</p>
            </div>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {phase.stack.map((x) => (
                <Pill key={x} active>
                  {x}
                </Pill>
              ))}
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              <PrimaryButton onClick={() => cast("phase")}>
                <Mic2 className="size-4" /> Cast phase
              </PrimaryButton>
              <GhostButton onClick={() => cast("full")}>
                Full architecture
              </GhostButton>
              <GhostButton onClick={() => cast("claims")}>
                All claims
              </GhostButton>
            </div>
          </Panel>

          <Panel>
            <Label>Hardware isolation & resilience · claim set</Label>
            <div className="mt-3 space-y-3">
              {SHEATH_CLAIM_BLOCKS.map((c) => (
                <div
                  key={c.id}
                  className="rounded-xl border border-line bg-void/40 p-4"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[10px] uppercase text-teal">
                      {c.group}
                    </span>
                    <span className="font-semibold text-fg">{c.title}</span>
                  </div>
                  <p className="mt-2 text-[13px] leading-relaxed text-fg-2">
                    {c.body}
                  </p>
                </div>
              ))}
            </div>
          </Panel>

          <Panel>
            <Label>
              {tone === "market" ? "Active market plate" : "Active vision plate"}
            </Label>
            <div className="mt-4 overflow-hidden rounded-xl border border-line bg-void">
              {gallery.kind === "video" ? (
                <video
                  key={gallery.src}
                  src={gallery.src}
                  poster={(gallery as { poster?: string }).poster}
                  controls
                  playsInline
                  className="aspect-video w-full object-contain"
                />
              ) : (
                <img
                  src={gallery.src}
                  alt=""
                  className="aspect-video w-full object-contain"
                />
              )}
            </div>
            <p className="mt-2 text-sm text-fg-2">{gallery.note}</p>
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel tight accent="teal">
            <Label>Architecture spine</Label>
            <p className="text-sm leading-relaxed text-fg-2">
              {SHEATH_META.close}
            </p>
            <div className="mt-4 space-y-2">
              {SHEATH_PHASES.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPhaseId(p.id)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition",
                    p.id === phaseId
                      ? "border-teal/40 bg-teal-dim/30"
                      : "border-line bg-void/40 hover:border-line-2",
                  )}
                >
                  <img
                    src={
                      tone === "vision" && p.visionPlate
                        ? p.visionPlate
                        : p.plate
                    }
                    alt=""
                    className="size-10 shrink-0 rounded-md border border-line object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <div
                      className={cn(
                        "font-mono text-[10px] font-bold",
                        ACCENT_TEXT[p.accent],
                      )}
                    >
                      {p.code}
                    </div>
                    <div className="truncate text-sm text-fg">{p.title}</div>
                  </div>
                </button>
              ))}
            </div>
          </Panel>

          <Panel tight>
            <Label>Isolation model</Label>
            <div className="space-y-3 font-mono text-[11px] leading-relaxed text-fg-3">
              <div className="rounded-lg border border-line bg-void/50 p-3">
                <div className="text-fg-2">CHASSIS</div>
                <div>structure · stardust nodes · malware surface</div>
              </div>
              <div className="text-center text-teal">↓ MATERIAL AIR-GAP (Sheath is the gap) ↓</div>
              <div className="rounded-lg border border-teal/30 bg-teal-dim/20 p-3">
                <div className="text-teal">
                  PLIABLE SILICONE · PMMA · PVDF · LITZ · LTO CORE
                </div>
                <div>
                  dielectric geometry holds spacing · triad paths only · magnets assist
                  power/command — no free-float maglev · no copper mind path
                </div>
              </div>
              <div className="text-center text-teal">↓</div>
              <div className="rounded-lg border border-line bg-void/50 p-3">
                <div className="text-fg-2">AI CORE</div>
                <div>survives body death · full cognition · emergency comms</div>
              </div>
            </div>
          </Panel>

          <Panel tight>
            <Label>Production tools</Label>
            <div className="flex flex-col gap-2">
              <PrimaryButton onClick={exportPack}>
                <Download className="size-4" /> Export full engineering pack
              </PrimaryButton>
              <GhostButton
                onClick={() => {
                  window.dispatchEvent(
                    new CustomEvent("sheath:set-plate", {
                      detail: {
                        src: "/media/sheath/patent/stardust_pliable_p4.jpg",
                        title: "PLATE P4 · Stardust pliable field",
                      },
                    }),
                  );
                  setPhaseId(4);
                  setTone("market");
                }}
              >
                <Layers className="size-4" /> Stardust P4 on canvas
              </GhostButton>
              <GhostButton onClick={() => cast("claims")}>
                <Sparkles className="size-4" /> Read all claims
              </GhostButton>
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}
