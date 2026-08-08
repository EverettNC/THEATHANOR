import { useState } from "react";
import type { ReactNode } from "react";
import { useStudio } from "@/lib/studio/store";
import { LIFE2_ENGINE_PATHS } from "@/lib/studio/connection";
import type { BeingId, StudioBay } from "@/lib/studio/types";
import { BEINGS } from "@/lib/studio/types";
import {
  Clapperboard,
  Download,
  Film,
  LayoutGrid,
  Shield,
  FolderPlus,
  HardDrive,
  Image as ImageIcon,
  Mic2,
  Radio,
  RefreshCw,
  Server,
  Sparkles,
  Workflow,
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
  SectionTitle,
  StatusDot,
  TextArea,
  TextInput,
} from "./ui-bits";
import { toast } from "sonner";

/** Project work screen — same energy as Image Lab: left controls, right canvas. */
export function BayCommand() {
  const engines = useStudio((s) => s.engines);
  const project = useStudio((s) => s.project);
  const projects = useStudio((s) => s.projects);
  const ensureProject = useStudio((s) => s.ensureProject);
  const createProject = useStudio((s) => s.createProject);
  const switchProject = useStudio((s) => s.switchProject);
  const renameProject = useStudio((s) => s.renameProject);
  const setBay = useStudio((s) => s.setBay);
  const assets = useStudio((s) => s.assets);
  const activity = useStudio((s) => s.activity);
  const pushActivity = useStudio((s) => s.pushActivity);
  const refreshHealth = useStudio((s) => s.refreshHealth);
  const meshOnline = useStudio((s) => s.meshOnline);
  const studioPro = useStudio((s) => s.studioPro);
  const exportPackage = useStudio((s) => s.exportPackage);
  const connection = useStudio((s) => s.connection);
  const setConnection = useStudio((s) => s.setConnection);
  const activeBeing = useStudio((s) => s.activeBeing);
  const setBeing = useStudio((s) => s.setBeing);

  const openStudioPro = () => {
    const url = (connection.studioProUrl || "http://127.0.0.1:8090").replace(
      /\/$/,
      "",
    );
    window.open(`${url}/`, "_blank", "noopener,noreferrer");
    pushActivity({ k: "sys", s: `Opened Studio Pro · ${url}` });
    toast.success("Studio Pro — full production deck");
  };

  const [brief, setBrief] = useState(
    "What are we making? One line is enough — then open a bay and work.",
  );
  const [showMesh, setShowMesh] = useState(false);
  const [workOpen, setWorkOpen] = useState(Boolean(project));

  const latestVisual = [...assets]
    .reverse()
    .find((a) => a.previewUrl && (a.kind === "image" || a.kind === "video"));
  const latestAudio = [...assets]
    .reverse()
    .find((a) => a.audioUrl && (a.kind === "voice" || a.kind === "sound" || a.kind === "video"));

  const openWork = (name?: string, go?: StudioBay) => {
    const p = ensureProject(name || "LIFE2 Production");
    setWorkOpen(true);
    pushActivity({
      k: "sys",
      s: `Work screen open · ${p.name}`,
    });
    void refreshHealth();
    if (go) setBay(go);
    else toast.success("Work screen ready");
  };

  const doExport = () => {
    ensureProject();
    const json = exportPackage();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(project?.name || "christman-pack").replace(/\s+/g, "-").toLowerCase()}-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Production package exported");
    pushActivity({ k: "done", s: "Export package downloaded" });
  };

  const workBays: {
    id: StudioBay;
    title: string;
    desc: string;
    icon: ReactNode;
    primary?: boolean;
  }[] = [
    {
      id: "sheath",
      title: "THE SHEATH CANVAS",
      desc: "← TAP THIS · work canvas · Model A1 · product plates",
      icon: <Shield className="size-5" />,
      primary: true,
    },
    {
      id: "storyboard",
      title: "Storyboard",
      desc: "Board every beat · build · keep · assemble",
      icon: <LayoutGrid className="size-5" />,
    },
    {
      id: "image",
      title: "Image Lab",
      desc: "Create · Screen blend · upper/lower type",
      icon: <ImageIcon className="size-5" />,
    },
    {
      id: "voice",
      title: "Voice Center",
      desc: "Cast · validate · WAV",
      icon: <Mic2 className="size-5" />,
    },
    {
      id: "sound",
      title: "Sound",
      desc: "ToneScore · music plates",
      icon: <Radio className="size-5" />,
    },
    {
      id: "video",
      title: "Video Engine",
      desc: "Assemble plates · WebM",
      icon: <Clapperboard className="size-5" />,
    },
    {
      id: "editor",
      title: "Cut Editor",
      desc: "CapCut-class timeline",
      icon: <Film className="size-5" />,
    },
    {
      id: "pipeline",
      title: "Full Pipeline",
      desc: "Voice → Sound → Image → Video",
      icon: <Workflow className="size-5" />,
    },
  ];

  // ─── START SCREEN ───
  if (!workOpen || !project) {
    return (
      <div>
        <SectionTitle
          eyebrow="The Christman AI Project · Luma Cognify AI"
          title="The Sheath is ready"
          subtitle="Your neck sheath is on the right. Tap it — or Open The Sheath canvas. That is the work surface."
          right={
            <Badge tone={meshOnline > 0 ? "green" : "teal"}>
              <StatusDot status={meshOnline > 0 ? "online" : "preview"} />
              {meshOnline > 0 ? `${meshOnline} live` : "Studio Engine"}
            </Badge>
          }
        />

        <div className="grid gap-6 lg:grid-cols-[1.25fr_1fr]">
          <div className="space-y-5">
            <Panel className="overflow-hidden !p-0" accent="teal">
              <div className="relative p-6 sm:p-8">
                <div className="pointer-events-none absolute -right-8 -top-12 size-40 rounded-full bg-teal/12 blur-3xl" />
                <div className="relative">
                  <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-teal/25 bg-teal-dim/40 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-teal">
                    <Sparkles className="size-3" />
                    New project
                  </div>
                  <Label>Project name</Label>
                  <TextInput
                    value={project?.name ?? ""}
                    placeholder="e.g. Nebius Awards cut · Morning Circle"
                    onChange={(e) => {
                      ensureProject(e.target.value || "Untitled Production");
                      renameProject(e.target.value);
                    }}
                    onFocus={() => ensureProject()}
                  />
                  <div className="mt-4">
                    <Label>What are we making?</Label>
                    <TextArea
                      value={brief}
                      onChange={(e) => setBrief(e.target.value)}
                      placeholder="One sentence. Clear and real."
                    />
                  </div>
                  <div className="mt-5 flex flex-wrap gap-2">
                    <PrimaryButton onClick={openStudioPro} className="min-w-[10rem]">
                      <Clapperboard className="size-4" />
                      Open Studio Pro
                    </PrimaryButton>
                    <GhostButton onClick={() => openWork(undefined, "image")}>
                      <ImageIcon className="size-4" />
                      Work here (preview)
                    </GhostButton>
                    <GhostButton
                      onClick={() => {
                        createProject(`Production ${projects.length + 1}`);
                        setWorkOpen(true);
                        toast.success("New project");
                      }}
                    >
                      <FolderPlus className="size-4" /> New blank
                    </GhostButton>
                  </div>
                  <p className="mt-3 text-xs text-fg-3">
                    Full image/video production lives in{" "}
                    <strong className="text-fg-2">CHRISTMAN_STUDIO_PRO</strong> (:8090).
                    Foundry is the Athanor door + engine mesh. Product deck stays on{" "}
                    <strong className="text-fg-2">/sheath</strong>.
                  </p>
                </div>
              </div>
            </Panel>

            <Panel accent="teal">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-teal">
                    Tied production house
                  </div>
                  <h2 className="mt-1 font-display text-lg font-bold text-fg">
                    CHRISTMAN_STUDIO_PRO
                  </h2>
                  <p className="mt-1 text-sm text-fg-2">
                    {studioPro?.detail ??
                      "Probe mesh to check Studio Pro · default http://127.0.0.1:8090"}
                  </p>
                </div>
                <Badge tone={studioPro?.online ? "green" : "amber"}>
                  <StatusDot status={studioPro?.online ? "online" : "preview"} />
                  {studioPro?.online ? "Studio Pro live" : "Studio Pro check"}
                </Badge>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <PrimaryButton onClick={openStudioPro} className="!w-auto">
                  <Clapperboard className="size-4" /> Launch Studio Pro
                </PrimaryButton>
                <GhostButton
                  onClick={() => {
                    void refreshHealth().then(() => toast.message("Mesh + Studio Pro probed"));
                  }}
                >
                  <RefreshCw className="size-4" /> Probe
                </GhostButton>
              </div>
            </Panel>

            {projects.length > 0 ? (
              <Panel>
                <Label>Resume from vault</Label>
                <div className="flex max-h-40 flex-col gap-1.5 overflow-y-auto">
                  {projects.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        switchProject(p.id);
                        setWorkOpen(true);
                        setBay("sheath");
                        pushActivity({ k: "sys", s: `Resumed · ${p.name}` });
                      }}
                      className="rounded-xl border border-line bg-void/40 px-3 py-3 text-left text-sm transition hover:border-teal/40"
                    >
                      <div className="font-semibold text-fg">{p.name}</div>
                      <div className="font-mono text-[10px] text-muted">
                        {new Date(p.updatedAt).toLocaleString()}
                      </div>
                    </button>
                  ))}
                </div>
              </Panel>
            ) : null}
          </div>

          <div className="space-y-5">
            <Panel tight className="!p-0 overflow-hidden" accent="teal">
              <button
                type="button"
                onClick={() => openWork("The Sheath · Model A1", "sheath")}
                className="group relative block w-full text-left"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-void">
                  <img
                    src="/media/sheath/product/install.jpg"
                    alt=""
                    className="size-full object-cover transition duration-300 group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-void via-void/40 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-5">
                    <div className="mb-1 inline-flex items-center gap-1.5 rounded-full border border-teal/40 bg-void/70 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-teal">
                      <Shield className="size-3" />
                      Right here · open this
                    </div>
                    <div className="font-display text-2xl font-bold text-fg">
                      The Sheath canvas
                    </div>
                    <p className="mt-1 text-sm text-fg-2">
                      Model A1 · work canvas · install plate · dimensions
                    </p>
                    <div className="mt-3 inline-flex items-center gap-2 rounded-xl border border-teal/40 bg-teal-dim/50 px-4 py-2.5 text-sm font-semibold text-teal">
                      Open The Sheath
                      <Zap className="size-4" />
                    </div>
                  </div>
                </div>
              </button>
            </Panel>
            <Panel tight>
              <div className="mb-2 font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-fg-3">
                Engine mesh
              </div>
              <div className="flex flex-wrap gap-2">
                {engines.map((e) => (
                  <span
                    key={e.id}
                    className="inline-flex items-center gap-1.5 rounded-full border border-line bg-void/50 px-2.5 py-1 font-mono text-[10px] text-fg-2"
                  >
                    <StatusDot status={e.status} />
                    {e.short}
                  </span>
                ))}
              </div>
            </Panel>
          </div>
        </div>
      </div>
    );
  }

  // ─── WORK SCREEN ───
  return (
    <div>
      <SectionTitle
        eyebrow="Foundry · tied to Studio Pro"
        title={project.name}
        subtitle="Full production deck → Studio Pro :8090 · Product plates → /sheath · Engines CIE/CVE when live."
        right={
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={studioPro?.online ? "green" : meshOnline > 0 ? "green" : "teal"}>
              <StatusDot
                status={
                  studioPro?.online ? "online" : meshOnline > 0 ? "online" : "preview"
                }
              />
              {studioPro?.online
                ? "Studio Pro live"
                : meshOnline > 0
                  ? `${meshOnline} engines`
                  : "Preview"}
            </Badge>
            <GhostButton onClick={openStudioPro}>
              <Clapperboard className="size-4" /> Studio Pro
            </GhostButton>
            <GhostButton onClick={() => setWorkOpen(false)}>Projects</GhostButton>
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <div className="space-y-5">
          <Panel>
            <Label>Project name</Label>
            <TextInput value={project.name} onChange={(e) => renameProject(e.target.value)} />
            <div className="mt-4">
              <Label>Brief — what are we making?</Label>
              <TextArea value={brief} onChange={(e) => setBrief(e.target.value)} />
            </div>
          </Panel>

          <Panel>
            <Label>Being on this production</Label>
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
          </Panel>

          <Panel>
            <Label>Open a work bay</Label>
            <div className="grid gap-2 sm:grid-cols-2">
              {workBays.map((card) => (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => {
                    pushActivity({ k: "sys", s: `Enter · ${card.title}` });
                    setBay(card.id);
                  }}
                  className={`group rounded-2xl border p-4 text-left transition duration-200 hover:-translate-y-0.5 ${
                    card.primary
                      ? "border-teal/40 bg-teal-dim/25 hover:border-teal/60 hover:shadow-[0_12px_40px_-16px_rgba(31,200,184,0.4)]"
                      : "border-line bg-panel-2/50 hover:border-teal/35 hover:bg-panel-3/80"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex size-10 items-center justify-center rounded-xl border ${
                        card.primary
                          ? "border-teal/35 bg-void/50 text-teal"
                          : "border-line bg-void/60 text-teal"
                      }`}
                    >
                      {card.icon}
                    </span>
                    <span className="font-semibold text-fg">{card.title}</span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-fg-3">{card.desc}</p>
                </button>
              ))}
            </div>
          </Panel>

          <div className="flex flex-wrap gap-2">
            <PrimaryButton onClick={() => setBay("image")}>
              <ImageIcon className="size-4" />
              Image Lab
            </PrimaryButton>
            <GhostButton onClick={() => setBay("editor")}>
              <Film className="size-4" /> Cut Editor
            </GhostButton>
            <GhostButton onClick={() => setBay("pipeline")}>
              <Workflow className="size-4" /> Pipeline
            </GhostButton>
            <GhostButton onClick={doExport}>
              <Download className="size-4" /> Export
            </GhostButton>
            <GhostButton
              onClick={() => {
                createProject(`Production ${projects.length + 1}`);
                toast.success("New project");
              }}
            >
              <FolderPlus className="size-4" /> New
            </GhostButton>
          </div>

          <Panel>
            <button
              type="button"
              className="flex w-full items-center justify-between text-left text-xs font-semibold uppercase tracking-wider text-teal"
              onClick={() => setShowMesh((v) => !v)}
            >
              <span className="inline-flex items-center gap-2">
                <Server className="size-3.5" />
                LIFE2 · connection
              </span>
              <span>{showMesh ? "▾" : "▸"}</span>
            </button>
            {showMesh ? (
              <div className="mt-4 space-y-3">
                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                  <div>
                    <Label>Studio Pro</Label>
                    <TextInput
                      value={connection.studioProUrl ?? "http://127.0.0.1:8090"}
                      onChange={(e) => setConnection({ studioProUrl: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>LIFE2 path</Label>
                    <TextInput
                      value={connection.life2Path}
                      onChange={(e) => setConnection({ life2Path: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>CIE API</Label>
                    <TextInput
                      value={connection.cieUrl}
                      onChange={(e) => setConnection({ cieUrl: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>CVE API</Label>
                    <TextInput
                      value={connection.cveUrl}
                      onChange={(e) => setConnection({ cveUrl: e.target.value })}
                    />
                  </div>
                </div>
                <p className="font-mono text-[10px] text-fg-3">
                  Studio Pro :8090 · VCC {LIFE2_ENGINE_PATHS.voice} · CIE :8619 · CVE :8618
                </p>
                {studioPro ? (
                  <p className="text-xs text-fg-2">
                    <StatusDot status={studioPro.online ? "online" : "offline"} />{" "}
                    {studioPro.detail}
                  </p>
                ) : null}
                <GhostButton onClick={openStudioPro}>
                  <Clapperboard className="size-4" /> Open Studio Pro
                </GhostButton>
                <GhostButton
                  onClick={() => {
                    void refreshHealth().then(() => toast.message("Mesh probed"));
                  }}
                >
                  <RefreshCw className="size-4" /> Probe mesh
                </GhostButton>
                <div className="grid gap-2 sm:grid-cols-2">
                  {engines.map((e) => (
                    <div
                      key={e.id}
                      className="rounded-xl border border-line bg-void/40 px-3 py-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[10px] font-bold text-teal">
                          {e.short}
                        </span>
                        <StatusDot status={e.status} />
                      </div>
                      <div className="mt-0.5 text-xs text-fg-2">{e.name}</div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="mt-2 flex flex-wrap gap-2">
                {engines.map((e) => (
                  <span
                    key={e.id}
                    className="inline-flex items-center gap-1.5 rounded-full border border-line px-2 py-0.5 font-mono text-[10px] text-fg-3"
                  >
                    <StatusDot status={e.status} />
                    {e.short}
                  </span>
                ))}
                <span className="inline-flex items-center gap-1 font-mono text-[10px] text-muted">
                  <HardDrive className="size-3" />
                  {connection.life2Path}
                </span>
              </div>
            )}
          </Panel>
        </div>

        <div className="space-y-5">
          <Panel tight className="!p-2">
            <div className="mb-2 px-1 font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-fg-3">
              Work canvas
            </div>
            {latestVisual?.previewUrl ? (
              <div className="overflow-hidden rounded-xl border border-line bg-void">
                <img
                  src={latestVisual.previewUrl}
                  alt={latestVisual.title}
                  className="aspect-video w-full object-cover"
                />
                <div className="border-t border-line px-3 py-2">
                  <div className="truncate text-sm font-semibold text-fg">
                    {latestVisual.title}
                  </div>
                  <div className="font-mono text-[10px] text-muted">{latestVisual.kind}</div>
                </div>
              </div>
            ) : (
              <div className="flex min-h-[240px] flex-col items-center justify-center rounded-xl border border-dashed border-line bg-void/50 px-6 text-center">
                <ImageIcon className="mb-3 size-10 text-fg-3 opacity-40" />
                <p className="text-sm text-fg-2">No frame yet</p>
                <p className="mt-1 max-w-[220px] text-xs text-fg-3">
                  Open Image Lab — create, blend, type — and it lands here.
                </p>
                <PrimaryButton className="mt-4" onClick={() => setBay("image")}>
                  <ImageIcon className="size-4" /> Open Image Lab
                </PrimaryButton>
              </div>
            )}
            {latestAudio?.audioUrl ? (
              <div className="mt-3 px-1">
                <Label>Latest audio</Label>
                <audio controls src={latestAudio.audioUrl} className="w-full" />
              </div>
            ) : null}
          </Panel>

          <Panel tight>
            <div className="mb-3 flex items-center justify-between">
              <span className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-fg-3">
                Activity
              </span>
              <span className="font-mono text-[10px] text-muted">{assets.length} assets</span>
            </div>
            <LogStream lines={activity} empty="Start in a bay — activity streams here." />
          </Panel>

          {assets.length > 0 ? (
            <Panel tight>
              <Label>Recent vault</Label>
              <div className="grid grid-cols-3 gap-2">
                {[...assets]
                  .reverse()
                  .slice(0, 6)
                  .map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() =>
                        setBay(
                          a.kind === "video"
                            ? "editor"
                            : a.engine === "image"
                              ? "image"
                              : "library",
                        )
                      }
                      className="aspect-square overflow-hidden rounded-lg border border-line bg-void"
                    >
                      {a.previewUrl ? (
                        <img src={a.previewUrl} alt="" className="size-full object-cover" />
                      ) : (
                        <div className="flex size-full items-center justify-center font-mono text-[9px] text-muted">
                          {a.kind}
                        </div>
                      )}
                    </button>
                  ))}
              </div>
            </Panel>
          ) : null}
        </div>
      </div>
    </div>
  );
}
