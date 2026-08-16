import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  paintSheathCanvas,
  sheathCanvasToDataUrl,
  type SheathCanvasMode,
  type SheathCanvasState,
} from "@/lib/sheath/canvas";
import { SHEATH_PHASES, SHEATH_PATENT_PLATES, type SheathPhaseId } from "@/lib/sheath/architecture";
import { runTestFromSheathCanvas } from "@/lib/lab/from-sheath-canvas";
import { useProductLabStore } from "@/lib/lab/store";
import { buildTestNotebookEntries } from "@/lib/lab/write-test-notes";
import { useLabStore } from "@/lib/research/store";
import type { LabEvaluation } from "@/lib/lab/types";
import { toast } from "sonner";
import { PrescriptionBlock } from "@/components/athanor/prescription-block";
import {
  Download,
  Eye,
  EyeOff,
  FlaskConical,
  Ruler,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  GhostButton,
  Label,
  Panel,
  Pill,
  PrimaryButton,
  Slider,
  TextInput,
} from "./ui-bits";
import { cn } from "@/lib/utils";

/**
 * Work canvas for The Sheath — Image-Lab style surface.
 * Product plate + Model A1 dimensions + exportable frame.
 */
export function SheathCanvas({
  phaseId,
  onPhaseChange,
}: {
  phaseId: SheathPhaseId;
  onPhaseChange: (id: SheathPhaseId) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [mode, setMode] = useState<SheathCanvasMode>("product");
  const [plateScale, setPlateScale] = useState(1.05);
  const [showSpecs, setShowSpecs] = useState(true);
  const [showDimensions, setShowDimensions] = useState(true);
  const [upperText, setUpperText] = useState("THE SHEATH");
  const [lowerText, setLowerText] = useState("Model A1 · Air-gap gateway");
  const [painting, setPainting] = useState(false);
  const [plateOverride, setPlateOverride] = useState<string | null>(null);
  const [lastTest, setLastTest] = useState<LabEvaluation | null>(null);
  const [testing, setTesting] = useState(false);
  const addEvaluation = useProductLabStore((s) => s.addEvaluation);
  const addNotebook = useLabStore((s) => s.addNotebook);

  const state: SheathCanvasState = {
    phaseId,
    mode,
    plateScale,
    showSpecs,
    showDimensions,
    upperText,
    lowerText,
    plateOverride,
  };

  const paint = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setPainting(true);
    try {
      await paintSheathCanvas(canvas, state);
    } catch (e) {
      console.error(e);
    } finally {
      setPainting(false);
    }
  }, [state.phaseId, state.mode, state.plateScale, state.showSpecs, state.showDimensions, state.upperText, state.lowerText, state.plateOverride]);

  useEffect(() => {
    void paint();
  }, [paint]);

  useEffect(() => {
    const onPlate = (e: Event) => {
      const d = (e as CustomEvent<{ src: string; title?: string }>).detail;
      if (d?.src) {
        setPlateOverride(d.src);
        if (d.title) {
          setUpperText("THE SHEATH · MODEL A1");
          setLowerText(d.title);
        }
      }
    };
    window.addEventListener("sheath:set-plate", onPlate);
    return () => window.removeEventListener("sheath:set-plate", onPlate);
  }, []);

  const exportPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = sheathCanvasToDataUrl(canvas);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sheath-a1-p${phaseId}-${Date.now()}.png`;
    a.click();
    toast.success("Canvas PNG downloaded");
  };

  /** One button: pull phase / A1 / plate / type from canvas → Product Lab → Notebook */
  const runCanvasTest = () => {
    setTesting(true);
    try {
      const { evaluation } = runTestFromSheathCanvas({
        phaseId,
        mode,
        upperText,
        lowerText,
        plateOverride,
        showDimensions,
        showSpecs,
      });
      const stamped = addEvaluation(evaluation);
      const notes = buildTestNotebookEntries(stamped);
      for (const n of notes) {
        addNotebook(n);
      }
      setLastTest(stamped);
      const run =
        stamped.trailRunNumber != null ? `run #${stamped.trailRunNumber}` : "run";
      toast.success(
        `Sheath ${run} · ${stamped.overallPercent}% ${stamped.verdict} · trail + notes`,
      );
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Test failed";
      toast.error(msg);
    } finally {
      setTesting(false);
    }
  };

  return (
    <Panel className="overflow-hidden" accent="teal">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <Label className="mb-0">Work canvas</Label>
          <p className="text-[11px] text-fg-3">
            Product plate · A1 dims · Run test = architecture gate (instant). Live NVIDIA =
            Research for deep consult.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <GhostButton
            onClick={() => setShowDimensions((v) => !v)}
            className={cn(showDimensions && "border-amber/40 text-amber")}
          >
            <Ruler className="size-4" />
            {showDimensions ? "Dims on" : "Dims off"}
          </GhostButton>
          <GhostButton
            onClick={() => setShowSpecs((v) => !v)}
            className={cn(showSpecs && "border-teal/40 text-teal")}
          >
            {showSpecs ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
            Specs
          </GhostButton>
          <PrimaryButton onClick={runCanvasTest} disabled={testing}>
            <FlaskConical className="size-4" />
            {testing ? "Testing…" : "Run test"}
          </PrimaryButton>
          <GhostButton onClick={exportPng}>
            <Download className="size-4" /> Export PNG
          </GhostButton>
        </div>
      </div>

      {lastTest ? (
        <div className="mb-3 space-y-2 rounded-xl border border-teal/30 bg-teal-dim/30 px-3 py-2.5 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-fg-2">
              <span className="font-semibold text-fg">Last canvas test:</span>{" "}
              <span className="font-mono text-teal">{lastTest.overallPercent}%</span> ·{" "}
              <span className="uppercase tracking-wide text-amber">{lastTest.verdict}</span>
              <span className="text-fg-3">
                {" "}
                · sourcing {lastTest.sourcingPercent ?? lastTest.evidencePercent}% · empirical{" "}
                {lastTest.empiricalPercent ?? 0}% · {lastTest.specialistScores.length} rubrics
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                to="/notebook"
                className="rounded-lg border border-line bg-panel px-2.5 py-1 text-xs font-medium text-teal hover:border-teal/50"
              >
                Open notes
              </Link>
              <Link
                to="/research"
                className="rounded-lg border border-line bg-panel px-2.5 py-1 text-xs font-medium text-fg-2 hover:border-line-2"
              >
                Live Research
              </Link>
            </div>
          </div>
          <p className="text-[11px] leading-relaxed text-amber">
            Instant = architecture gate (local rules). Not a live NVIDIA call. Conductor Live powers{" "}
            <strong className="text-fg-2">Research</strong>, not this button.
          </p>
          <PrescriptionBlock result={lastTest} compact />
        </div>
      ) : null}

      <div className="relative overflow-hidden rounded-xl border border-line bg-void">
        <canvas
          ref={canvasRef}
          className="block h-auto w-full"
          style={{ aspectRatio: "16 / 9" }}
        />
        {painting ? (
          <div className="pointer-events-none absolute right-3 top-3 rounded-md bg-void/80 px-2 py-1 font-mono text-[10px] text-teal">
            painting…
          </div>
        ) : null}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_1fr_1fr]">
        <div>
          <Label>Phase on canvas</Label>
          <div className="flex flex-wrap gap-1.5">
            {SHEATH_PHASES.map((p) => (
              <Pill
                key={p.id}
                active={phaseId === p.id}
                onClick={() => onPhaseChange(p.id)}
              >
                {p.code}
              </Pill>
            ))}
          </div>
        </div>
        <div>
          <Label>Mode</Label>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ["product", "Product"],
                ["blueprint", "Blueprint"],
                ["pitch", "Pitch"],
              ] as const
            ).map(([id, label]) => (
              <Pill
                key={id}
                active={mode === id}
                onClick={() => setMode(id)}
              >
                {label}
              </Pill>
            ))}
          </div>
        </div>
        <div>
          <Slider
            label="Plate zoom"
            min={0.85}
            max={1.35}
            step={0.01}
            value={plateScale}
            display={plateScale.toFixed(2)}
            onChange={setPlateScale}
          />
          <div className="mt-1 flex gap-2">
            <GhostButton
              onClick={() => setPlateScale((z) => Math.max(0.85, z - 0.05))}
            >
              <ZoomOut className="size-4" />
            </GhostButton>
            <GhostButton
              onClick={() => setPlateScale((z) => Math.min(1.35, z + 0.05))}
            >
              <ZoomIn className="size-4" />
            </GhostButton>
          </div>
        </div>
      </div>

      <div className="mt-3">
        <Label>Patent / breastplate plates</Label>
        <div className="flex flex-wrap gap-1.5">
          <Pill active={!plateOverride} onClick={() => setPlateOverride(null)}>
            Phase plate
          </Pill>
          {SHEATH_PATENT_PLATES.map((pl) => (
            <Pill
              key={pl.id}
              active={plateOverride === pl.src}
              onClick={() => {
                setPlateOverride(pl.src);
                setUpperText("THE SHEATH · MODEL A1");
                setLowerText(pl.title);
              }}
            >
              {pl.fig}
            </Pill>
          ))}
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div>
          <Label>Upper type</Label>
          <TextInput
            value={upperText}
            onChange={(e) => setUpperText(e.target.value)}
            placeholder="Title on frame"
          />
        </div>
        <div>
          <Label>Lower type</Label>
          <TextInput
            value={lowerText}
            onChange={(e) => setLowerText(e.target.value)}
            placeholder="Claim on frame"
          />
        </div>
      </div>
    </Panel>
  );
}
