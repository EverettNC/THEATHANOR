import { useStudio } from "@/lib/studio/store";
import type { StudioBay } from "@/lib/studio/types";
import { speak } from "@/lib/studio/tts";
import { ArrowRight, Volume2 } from "lucide-react";
import { GhostButton } from "./ui-bits";

/** Peer-level production brief — never dumbed down, never condescending. */
const BRIEFS: Record<
  StudioBay,
  { title: string; body: string; next?: StudioBay; nextLabel?: string }
> = {
  sheath: {
    title: "The Sheath",
    body: "Progressive Compounding Architecture — four phases from raw air-gap to Stardust actuation. Present, pitch, export.",
    next: "storyboard",
    nextLabel: "Board",
  },
  command: {
    title: "Command",
    body: "Your LIFE2 mesh, projects, and export. Open a production or jump straight to Pipeline for a full cut.",
    next: "pipeline",
    nextLabel: "Full cut",
  },
  voice: {
    title: "Voice",
    body: "Being · script · eight dimensions · validate · approve. Express cache for the lines that matter under pressure.",
    next: "sound",
    nextLabel: "Score",
  },
  sound: {
    title: "Sound",
    body: "ToneScore, SPEAK layer, music plate. Feeds the timeline. Run it before you assemble.",
    next: "image",
    nextLabel: "Frames",
  },
  image: {
    title: "Image",
    body: "Prompt · style · platform · render. Assets hit the vault and can ride into CVE as b-roll.",
    next: "video",
    nextLabel: "Assemble",
  },
  video: {
    title: "Video",
    body: "Theme, captions, being, b-roll. Assemble the cut. Download WebM when the encoder finishes.",
    next: "storyboard",
    nextLabel: "Board",
  },
  storyboard: {
    title: "Storyboard",
    body: "The spine. Cards for every beat — build, keep, split, reorder. Then assemble into the Cut Editor.",
    next: "editor",
    nextLabel: "Timeline",
  },
  editor: {
    title: "Cut Editor",
    body: "CapCut-class multi-track. Drop vault media, split, transitions, FX, captions, export WebM.",
    next: "library",
    nextLabel: "Vault",
  },
  pipeline: {
    title: "Pipeline",
    body: "One brief. Voice → Sound → Image → Video. Production output lands in the vault. No hand-holding — just run it.",
    next: "library",
    nextLabel: "Vault",
  },
  library: {
    title: "Vault",
    body: "Every take. Download media, export the pack, clear only when you mean it.",
    next: "command",
    nextLabel: "Command",
  },
};

export function BayCoach() {
  const bay = useStudio((s) => s.bay);
  const setBay = useStudio((s) => s.setBay);
  const ensureProject = useStudio((s) => s.ensureProject);
  const step = BRIEFS[bay];

  return (
    <div
      className="mb-5 rounded-2xl border border-line bg-panel/70 p-4 sm:p-5"
      data-read-region
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-teal">
            Production brief
          </div>
          <div className="mt-1 font-display text-lg font-bold text-fg">{step.title}</div>
          <p className="mt-1 max-w-2xl text-[15px] leading-relaxed text-fg-2">{step.body}</p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2" data-read-skip>
          <GhostButton
            onClick={() => speak(`${step.title}. ${step.body}`)}
            className="min-h-12"
          >
            <Volume2 className="size-4" />
            Read
          </GhostButton>
          {step.next ? (
            <button
              type="button"
              onClick={() => {
                ensureProject();
                setBay(step.next!);
              }}
              className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-teal px-4 text-sm font-bold text-void shadow-[0_0_24px_rgba(31,200,184,0.3)] transition hover:brightness-110"
            >
              {step.nextLabel}
              <ArrowRight className="size-4" />
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
