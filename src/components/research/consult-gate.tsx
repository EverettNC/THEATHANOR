import { useEffect, useMemo, useRef, useState } from "react";
import { ImagePlus, Loader2, Skull, ThumbsUp } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { EXPERTS, getExpert, LAB_NARRATOR_VOICE, type ExpertId } from "@/lib/research/experts";
import {
  useConsultGate,
  type ConsultArtifact,
  type ConsultPresentation,
  type FloorCritique,
  type GateVote,
} from "@/lib/research/consult-gate";
import { ReadButton } from "@/components/research/read-aloud";
import { TalkMic } from "@/components/research/talk-mic";
import { TalkMic } from "@/components/research/talk-mic";
import {
  bytesLabel,
  isReadableSource,
  kindFromFile,
  vaultGet,
  vaultPut,
} from "@/lib/research/consult-vault";
import { blobToCritiqueJpeg } from "@/lib/research/read-photo";
import { runFloorReply, runOneFloorCritique } from "@/lib/research/floor-critique";
import { defaultChamber } from "@/lib/research/streams";
import { useConductorStore } from "@/lib/conductor/store";
import {
  allPresenters,
  houseStartup,
  useSponsoredStartups,
} from "@/lib/inception/startups";
import { cn } from "@/lib/utils";

const ACCEPT = [
  "image/*",
  "video/*",
  "audio/*",
  "text/html",
  ".html",
  ".htm",
].join(",");

export function ConsultGate() {
  const presentations = useConsultGate((s) => s.presentations);
  const activeId = useConsultGate((s) => s.activeId);
  const present = useConsultGate((s) => s.present);
  const setActive = useConsultGate((s) => s.setActive);
  const setLabStatus = useConsultGate((s) => s.setLabStatus);
  const applyOne = useConsultGate((s) => s.applyOne);
  const seedDesks = useConsultGate((s) => s.seedDesks);
  const replyOnDesk = useConsultGate((s) => s.replyOnDesk);
  const castVote = useConsultGate((s) => s.castVote);
  const decide = useConsultGate((s) => s.decide);

  const recorded = useSponsoredStartups((s) => s.startups);
  const addStartup = useSponsoredStartups((s) => s.addStartup);
  const presenters = allPresenters(recorded);
  const [startupId, setStartupId] = useState(houseStartup().id);
  const [newName, setNewName] = useState("");
  const [newLine, setNewLine] = useState("");
  const recorded = useSponsoredStartups((s) => s.startups);
  const addStartup = useSponsoredStartups((s) => s.addStartup);
  const presenters = allPresenters(recorded);
  const [startupId, setStartupId] = useState(houseStartup().id);
  const [newName, setNewName] = useState("");
  const [newLine, setNewLine] = useState("");
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [ambient, setAmbient] = useState("");
  const [staged, setStaged] = useState<ConsultArtifact[]>([]);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const active = presentations.find((p) => p.id === activeId) ?? presentations[0] ?? null;

  const ingest = async (files: FileList | File[] | null) => {
    if (!files || files.length === 0) return;
    setBusy(true);
    try {
      const next: ConsultArtifact[] = [];
      for (const file of Array.from(files)) {
        const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
        await vaultPut(id, file);
        const art: ConsultArtifact = {
          id,
          kind: kindFromFile(file),
          name: file.name,
          mime: file.type || "application/octet-stream",
          bytes: file.size,
        };
        if (file.type.startsWith("image/")) {
          const bmp = await createImageBitmap(file);
          art.width = bmp.width;
          art.height = bmp.height;
          bmp.close();
        }
        next.push(art);
      }
      setStaged((s) => [...s, ...next]);
      toast.success(
        `${next.length} full-quality piece${next.length === 1 ? "" : "s"} on the desk`,
      );
    } catch {
      toast.error("Could not vault that file");
    } finally {
      setBusy(false);
    }
  };

  const packDesk = async (arts: ConsultArtifact[]) => {
    const photos: { name: string; dataUrl: string }[] = [];
    for (const a of arts.filter((x) => x.kind === "image").slice(0, 6)) {
      const blob = await vaultGet(a.id);
      if (!blob) continue;
      photos.push(await blobToCritiqueJpeg(blob, a.name));
    }
    const codeChunks: string[] = [];
    for (const a of arts.filter((x) => isReadableSource(x.name, x.mime, x.kind))) {
      const blob = await vaultGet(a.id);
      if (!blob) continue;
      const text = await blob.text();
      codeChunks.push(`----- ${a.name} -----\n${text.slice(0, 1800)}`);
      if (codeChunks.join("\n").length > 12000) break;
    }
    return {
      photos,
      codeText: codeChunks.join("\n\n"),
      artifactList: arts
        .map((a) =>
          `${a.kind} ${a.name}${a.width && a.height ? ` ${a.width}×${a.height}` : ""} ${bytesLabel(a.bytes)}`,
        )
        .join("; "),
    };
  };

  const runOneDesk = async (
    id: string,
    expertId: ExpertId,
    arts: ConsultArtifact[],
    meta: { title: string; notes: string; ambient: string },
    packed?: Awaited<ReturnType<typeof packDesk>>,
  ) => {
    const pack = packed ?? (await packDesk(arts));
    const existing = useConsultGate
      .getState()
      .presentations.find((p) => p.id === id)
      ?.critiques.find((c) => c.expertId === expertId);
    applyOne(id, {
      expertId,
      role: existing?.role ?? getExpert(expertId)?.shortTitle ?? expertId,
      content: existing?.content ?? "",
      vote: existing?.vote ?? "hold",
      status: "pending",
    });
    try {
      const one = await runOneFloorCritique({
        data: {
          title: meta.title,
          notes: meta.notes,
          ambient: meta.ambient,
          artifactList: pack.artifactList,
          codeText: pack.codeText,
          conductor: useConductorStore.getState().toOverride(),
          photos: pack.photos,
          expertId,
        },
      });
      applyOne(id, one, `${getExpert(expertId)?.name ?? expertId} reported.`);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Desk failed";
      applyOne(
        id,
        {
          expertId,
          role: getExpert(expertId)?.shortTitle ?? expertId,
          content: msg,
          vote: "hold",
          status: "failed",
        },
        msg,
      );
    }
  };

  const runLab = async (id: string, arts: ConsultArtifact[], meta: { title: string; notes: string; ambient: string }) => {
    setLabStatus(id, "running", "Each specialist is on their own desk.");
    seedDesks(id);
    try {
      const pack = await packDesk(arts);
      for (const expert of EXPERTS) {
        await runOneDesk(id, expert.id, arts, meta, pack);
      }
      toast.success("Every desk reported.");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Lab failed";
      setLabStatus(id, "failed", msg);
      toast.error(msg);
    }
  };

  const answerDesk = async (
    id: string,
    expertId: ExpertId,
    text: string,
    prior: string,
    arts: ConsultArtifact[],
    meta: { title: string; notes: string; ambient: string },
  ) => {
    const said = text.trim();
    if (!said) {
      toast.message("Say something to that desk first.");
      return;
    }
    replyOnDesk(id, expertId, {
      id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      expertId,
      who: "everett",
      content: said,
      at: Date.now(),
    });
    try {
      const pack = await packDesk(arts);
      const answer = await runFloorReply({
        data: {
          title: meta.title,
          notes: meta.notes,
          ambient: meta.ambient,
          artifactList: pack.artifactList,
          conductor: useConductorStore.getState().toOverride(),
          expertId,
          prior,
          everettSaid: said,
        },
      });
      replyOnDesk(id, expertId, {
        id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        expertId,
        who: expertId,
        content: answer.content,
        at: Date.now(),
      });
      const current = useConsultGate.getState().presentations.find((p) => p.id === id);
      const desk = current?.critiques.find((c) => c.expertId === expertId);
      applyOne(id, {
        expertId,
        role: desk?.role ?? getExpert(expertId)?.shortTitle ?? expertId,
        content: desk?.content ?? prior,
        vote: answer.vote,
        status: "done",
      });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Desk did not answer");
    }
  };

  const autoRan = useRef<string | null>(null);
  useEffect(() => {
    if (!active) return;
    const idle = (active.labStatus ?? "idle") === "idle" && autoRan.current !== active.id;
    if (!idle) return;
    autoRan.current = active.id;
    void runLab(active.id, active.artifacts ?? [], {
      title: active.title,
      notes: active.notes,
      ambient: active.ambient,
    });
  }, [active?.id, active?.labStatus]);

  const submitPresent = () => {
    if (staged.length === 0 && !title.trim() && !notes.trim()) {
      toast.message("Put something on the desk first.");
      return;
    }
    const who = presenters.find((s) => s.id === startupId) ?? houseStartup();
    const payload = {
      title: title.trim() || staged[0]?.name || "Untitled presentation",
      notes: notes.trim(),
      chamber: defaultChamber(),
      ambient: ambient.trim(),
      startupId: who.id,
      startupName: who.name,
      artifacts: staged,
    };
    const id = present(payload);
    setTitle("");
    setNotes("");
    setStaged([]);
    toast.message("On THE FLOOR. Lab is criticizing and voting.");
    void runLab(id, payload.artifacts, payload);
  };

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <div className="flex flex-wrap gap-2">
          <Badge variant="accent">THE FLOOR</Badge>
        </div>
        <h1 className="font-display text-3xl font-bold text-fg md:text-4xl">
          THE FLOOR
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-fg-muted">
          Put it on THE FLOOR. Each specialist reviews alone. Read them back.
          Answer that desk. Then you let it through or kill it.
        </p>
      </header>

      <section
        className="space-y-3 rounded-2xl border border-dashed border-line bg-panel p-4"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          void ingest(e.dataTransfer.files);
        }}
      >
        <p className="text-xs font-medium uppercase tracking-wider text-fg-subtle">
          Present
        </p>
        <div className="flex flex-wrap gap-1.5">
          {presenters.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setStartupId(s.id)}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-medium",
                startupId === s.id
                  ? "border-teal/50 bg-teal/15 text-fg"
                  : "border-line bg-panel-2 text-fg-3",
              )}
            >
              {s.name}
            </button>
          ))}
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="When the lane opens — their real name"
          />
          <Input
            value={newLine}
            onChange={(e) => setNewLine(e.target.value)}
            placeholder="One line they actually do"
          />
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              const r = addStartup(newName, newLine);
              if ("error" in r) {
                toast.message(r.error);
                return;
              }
              setStartupId(r.id);
              setNewName("");
              setNewLine("");
              toast.success(`${r.name} on the inception roster`);
            }}
          >
            Record them
          </Button>
        </div>
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Title of the production"
        />
        <Textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
          placeholder="What this is. What you want the vote to decide."
        />
        <Textarea
          value={ambient}
          onChange={(e) => setAmbient(e.target.value)}
          rows={2}
          placeholder="Fifth stream — the room. Storm in the basement. Fan. Researchers. The building."
        />
        {staged.length > 0 ? (
          <ul className="grid gap-2 sm:grid-cols-2">
            {staged.map((a) => (
              <li
                key={a.id}
                className="rounded-lg border border-line bg-panel-2 px-3 py-2 text-xs text-fg-2"
              >
                <span className="font-semibold text-fg">{a.kind}</span> · {a.name}
                {a.width && a.height ? ` · ${a.width}×${a.height}` : ""} ·{" "}
                {bytesLabel(a.bytes)}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-fg-subtle">
            Drop 8K stills, video, audio, or HTML. No compress. No one-door lane.
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <input
            ref={fileRef}
            type="file"
            accept={ACCEPT}
            multiple
            className="sr-only"
            onChange={(e) => {
              void ingest(e.target.files);
              e.target.value = "";
            }}
          />
          <Button
            type="button"
            variant="secondary"
            disabled={busy}
            onClick={() => fileRef.current?.click()}
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
            Add production
          </Button>
          <Button type="button" variant="accent" onClick={submitPresent}>
            Put it on the floor
          </Button>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[16rem_minmax(0,1fr)]">
        <aside className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-fg-subtle">
            On the floor
          </p>
          {presentations.length === 0 ? (
            <p className="text-xs text-fg-subtle">Nothing presented yet.</p>
          ) : (
            presentations.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setActive(p.id)}
                className={cn(
                  "w-full rounded-lg border px-3 py-2 text-left",
                  active?.id === p.id
                    ? "border-teal/40 bg-teal/10"
                    : "border-line bg-panel",
                )}
              >
                <p className="truncate text-sm font-medium text-fg">{p.title}</p>
                <p className="text-[11px] uppercase text-fg-subtle">
                  {p.startupName ?? "House"} · {p.verdict} · {p.artifacts.length}
                </p>
              </button>
            ))
          )}
        </aside>

        {active ? (
          <PresentationView
            row={active}
            onVote={(who, vote, note) =>
              castVote(active.id, { who, vote, note, at: Date.now() })
            }
            onDecide={(v) => {
              decide(active.id, v);
              toast.message(v === "through" ? "Let through." : "Killed.");
            }}
            onRunLab={() =>
              void runLab(active.id, active.artifacts ?? [], {
                title: active.title,
                notes: active.notes,
                ambient: active.ambient,
              })
            }
            onRunDesk={(expertId) =>
              void runOneDesk(active.id, expertId, active.artifacts ?? [], {
                title: active.title,
                notes: active.notes,
                ambient: active.ambient,
              })
            }
            onAnswer={(expertId, text, prior) =>
              answerDesk(
                active.id,
                expertId,
                text,
                prior,
                active.artifacts ?? [],
                {
                  title: active.title,
                  notes: active.notes,
                  ambient: active.ambient,
                },
              )
            }
          />
        ) : (
          <p className="text-sm text-fg-muted">Present something to open the gate.</p>
        )}
      </div>
    </div>
  );
}

function PresentationView({
  row,
  onVote,
  onDecide,
  onRunLab,
  onRunDesk,
  onAnswer,
}: {
  row: ConsultPresentation;
  onVote: (who: "everett" | ExpertId, vote: GateVote, note: string) => void;
  onDecide: (v: "through" | "killed") => void;
  onRunLab: () => void;
  onRunDesk: (expertId: ExpertId) => void;
  onAnswer: (expertId: ExpertId, text: string, prior: string) => Promise<void>;
}) {
  const [note, setNote] = useState("");
  const votes = row.votes ?? [];
  const critiques = row.critiques ?? [];
  const labStatus = row.labStatus ?? "idle";
  const throughN = votes.filter((v) => v.vote === "through").length;
  const killN = votes.filter((v) => v.vote === "kill").length;
  const holdN = votes.filter((v) => v.vote === "hold").length;
  const holdN = votes.filter((v) => v.vote === "hold").length;
  const desks = EXPERTS.map((e) => critiques.find((c) => c.expertId === e.id) ?? null);
  const floorSpeech = desks
    .filter((c): c is FloorCritique => Boolean(c?.content))
    .map((c) => {
      const expert = getExpert(c.expertId);
      return `${expert?.name ?? c.role}, ${c.role}. Vote ${c.vote}. ${c.content}`;
    })
    .join("\n\n");

  return (
    <article className="space-y-4">
      <div>
        <p className="font-mono text-[10px] uppercase text-fg-subtle">{row.verdict}</p>
        <p className="text-xs text-teal">{row.startupName ?? "Christman house"}</p>
        <p className="text-xs text-teal">{row.startupName ?? "Christman house"}</p>
        <h2 className="font-display text-xl font-semibold text-fg">{row.title}</h2>
        {row.notes ? <p className="mt-1 text-sm text-fg-muted">{row.notes}</p> : null}
        <p className="mt-2 text-xs text-fg-subtle">
          {row.chamber} · {new Date(row.createdAt).toLocaleString()}
          {row.ambient ? ` · ${row.ambient}` : ""}
        </p>
      </div>

      <div className="space-y-4">
        {row.artifacts.map((a) => (
          <ArtifactView key={a.id} art={a} />
        ))}
      </div>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-fg-subtle">
            Eight desks · {labStatus}
            {throughN || killN || holdN
              ? ` · ${throughN} through · ${killN} kill · ${holdN} hold`
              : ""}
          </p>
          <div className="flex flex-wrap gap-2">
            {floorSpeech ? (
              <ReadButton
                text={floorSpeech}
                label={`Read back ${row.title}`}
                voiceId={LAB_NARRATOR_VOICE}
                actionLabel="Read back"
              />
            ) : null}
            <Button
              size="sm"
              variant="accent"
              disabled={labStatus === "running"}
              onClick={onRunLab}
            >
              {labStatus === "running" ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Desks reporting…
                </>
              ) : critiques.some((c) => c.content) ? (
                "Run every desk again"
              ) : (
                "Open the eight desks"
              )}
            </Button>
          </div>
        </div>
        {row.labNote ? (
          <p className="text-xs text-fg-subtle">{row.labNote}</p>
        ) : null}
        <p className="text-sm text-fg-muted">
          Each specialist reviews alone. Read them back. Answer that desk.
        </p>
        <div className="grid gap-4">
          {EXPERTS.map((expert, i) => (
            <SpecialistDesk
              key={expert.id}
              expertId={expert.id}
              critique={desks[i]}
              onRerun={() => onRunDesk(expert.id)}
              onAnswer={(text, prior) => onAnswer(expert.id, text, prior)}
            />
          ))}
        </div>
      </section>

      <section className="space-y-2 rounded-xl border border-line bg-panel p-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-fg-subtle">
          Everett decides
        </p>
        <div className="flex flex-wrap gap-1.5">
          {(["everett", ...EXPERTS.map((e) => e.id)] as const).map((who) => {
            const cast = votes.find((v) => v.who === who);
            const label = who === "everett" ? "Everett" : EXPERTS.find((e) => e.id === who)?.initials;
            return (
              <span
                key={who}
                className={cn(
                  "rounded-full border px-2 py-0.5 text-[11px]",
                  cast?.vote === "through" && "border-green/40 text-green",
                  cast?.vote === "kill" && "border-red/40 text-red",
                  cast?.vote === "hold" && "border-amber/40 text-amber",
                  !cast && "border-line text-fg-subtle",
                )}
              >
                {label}
                {cast ? ` · ${cast.vote}` : ""}
              </span>
            );
          })}
        </div>
        <Textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={2}
          placeholder="Vote note (optional)"
          disabled={row.verdict !== "open"}
        />
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="secondary"
            disabled={row.verdict !== "open"}
            onClick={() => onVote("everett", "through", note)}
          >
            <ThumbsUp className="h-3.5 w-3.5" />
            Everett · through
          </Button>
          <Button
            size="sm"
            variant="secondary"
            disabled={row.verdict !== "open"}
            onClick={() => onVote("everett", "kill", note)}
          >
            <Skull className="h-3.5 w-3.5" />
            Everett · kill
          </Button>
          <Button
            size="sm"
            variant="accent"
            disabled={row.verdict !== "open"}
            onClick={() => onDecide("through")}
          >
            Let through
          </Button>
          <Button
            size="sm"
            variant="secondary"
            disabled={row.verdict !== "open"}
            onClick={() => onDecide("killed")}
          >
            Kill it
          </Button>
        </div>
      </section>
    </article>
  );
}

function SpecialistDesk({
  expertId,
  critique,
  onRerun,
  onAnswer,
}: {
  expertId: ExpertId;
  critique: FloorCritique | null;
  onRerun: () => void;
  onAnswer: (text: string, prior: string) => Promise<void>;
}) {
  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);
  const expert = getExpert(expertId);
  const status = critique?.status ?? (critique?.content ? "done" : "idle");
  const vote = critique?.vote;
  const speech = critique?.content
    ? `${expert?.name ?? expertId}, ${critique.role}. Vote ${critique.vote}. ${critique.content}`
    : "";
  const thread = critique?.replies ?? [];

  return (
    <article className="space-y-3 rounded-xl border border-line bg-panel p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-md border border-line bg-panel-2 text-xs font-semibold text-fg">
            {expert?.initials ?? "?"}
          </div>
          <div>
            <p className="text-sm font-semibold text-fg">{expert?.name ?? expertId}</p>
            <p className="text-[11px] uppercase tracking-wider text-fg-subtle">
              {expert?.shortTitle}
              {vote ? ` · ${vote}` : ""}
              {status === "pending" ? " · looking" : ""}
              {status === "failed" ? " · dark" : ""}
              {expert ? ` · ${expert.voiceId}` : ""}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {speech ? (
            <ReadButton
              text={speech}
              label={`Read back ${expert?.name ?? expertId}`}
              expertId={expertId}
              actionLabel="Read back"
            />
          ) : null}
          <Button
            size="sm"
            variant="secondary"
            disabled={status === "pending"}
            onClick={onRerun}
          >
            {status === "pending" ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Reviewing…
              </>
            ) : critique?.content ? (
              "Review again"
            ) : (
              "Review this desk"
            )}
          </Button>
        </div>
      </div>

      {status === "pending" && !critique?.content ? (
        <p className="text-sm text-fg-muted">
          {expert?.name} is looking at the production alone.
        </p>
      ) : critique?.content ? (
        <p className="whitespace-pre-wrap text-sm leading-relaxed text-fg-2">
          {critique.content}
        </p>
      ) : (
        <p className="text-sm text-fg-muted">This desk has not spoken yet.</p>
      )}

      {thread.length > 0 ? (
        <ol className="space-y-2 border-t border-line pt-3">
          {thread.map((r) => {
            const mine = r.who === "everett";
            const who = mine ? "Everett" : (getExpert(r.expertId)?.name ?? r.expertId);
            return (
              <li key={r.id} className="space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-fg-subtle">
                    {who}
                  </p>
                  <ReadButton
                    text={`${who}. ${r.content}`}
                    label={`Read back ${who} to ${expert?.name ?? expertId}`}
                    expertId={mine ? undefined : expertId}
                    actionLabel="Read back"
                  />
                </div>
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-fg-2">
                  {r.content}
                </p>
              </li>
            );
          })}
        </ol>
      ) : null}

      <div className="space-y-2 border-t border-line pt-3">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-fg-subtle">
          Answer {expert?.name ?? "this desk"}
        </p>
        <Textarea
          value={reply}
          onChange={(e) => setReply(e.target.value)}
          rows={3}
          placeholder={`Talk to ${expert?.name ?? "them"} about their review.`}
        />
        <TalkMic
          size="sm"
          onHeard={(text) => setReply((r) => (r.trim() ? `${r.trim()} ${text}` : text))}
        />
        <Button
          size="sm"
          variant="accent"
          disabled={sending || !reply.trim() || !critique?.content}
          onClick={() => {
            const text = reply.trim();
            setReply("");
            setSending(true);
            void onAnswer(text, critique?.content ?? "").finally(() => setSending(false));
          }}
        >
          {sending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
          Send to this desk
        </Button>
      </div>
    </article>
  );
}

function SpecialistDesk({
  expertId,
  critique,
  onRerun,
  onAnswer,
}: {
  expertId: ExpertId;
  critique: FloorCritique | null;
  onRerun: () => void;
  onAnswer: (text: string, prior: string) => Promise<void>;
}) {
  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);
  const expert = getExpert(expertId);
  const status = critique?.status ?? (critique?.content ? "done" : "idle");
  const vote = critique?.vote;
  const speech = critique?.content
    ? `${expert?.name ?? expertId}, ${critique.role}. Vote ${critique.vote}. ${critique.content}`
    : "";
  const thread = critique?.replies ?? [];

  return (
    <article className="space-y-3 rounded-xl border border-line bg-panel p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-md border border-line bg-panel-2 text-xs font-semibold text-fg">
            {expert?.initials ?? "?"}
          </div>
          <div>
            <p className="text-sm font-semibold text-fg">{expert?.name ?? expertId}</p>
            <p className="text-[11px] uppercase tracking-wider text-fg-subtle">
              {expert?.shortTitle}
              {vote ? ` · ${vote}` : ""}
              {status === "pending" ? " · looking" : ""}
              {status === "failed" ? " · dark" : ""}
              {expert ? ` · ${expert.voiceId}` : ""}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {speech ? (
            <ReadButton
              text={speech}
              label={`Read back ${expert?.name ?? expertId}`}
              expertId={expertId}
              actionLabel="Read back"
            />
          ) : null}
          <Button
            size="sm"
            variant="secondary"
            disabled={status === "pending"}
            onClick={onRerun}
          >
            {status === "pending" ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Reviewing…
              </>
            ) : critique?.content ? (
              "Review again"
            ) : (
              "Review this desk"
            )}
          </Button>
        </div>
      </div>

      {status === "pending" && !critique?.content ? (
        <p className="text-sm text-fg-muted">
          {expert?.name} is looking at the production alone.
        </p>
      ) : critique?.content ? (
        <p className="whitespace-pre-wrap text-sm leading-relaxed text-fg-2">
          {critique.content}
        </p>
      ) : (
        <p className="text-sm text-fg-muted">This desk has not spoken yet.</p>
      )}

      {thread.length > 0 ? (
        <ol className="space-y-2 border-t border-line pt-3">
          {thread.map((r) => {
            const mine = r.who === "everett";
            const who = mine ? "Everett" : (getExpert(r.expertId)?.name ?? r.expertId);
            return (
              <li key={r.id} className="space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-fg-subtle">
                    {who}
                  </p>
                  <ReadButton
                    text={`${who}. ${r.content}`}
                    label={`Read back ${who} to ${expert?.name ?? expertId}`}
                    expertId={mine ? undefined : expertId}
                    actionLabel="Read back"
                  />
                </div>
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-fg-2">
                  {r.content}
                </p>
              </li>
            );
          })}
        </ol>
      ) : null}

      <div className="space-y-2 border-t border-line pt-3">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-fg-subtle">
          Answer {expert?.name ?? "this desk"}
        </p>
        <Textarea
          value={reply}
          onChange={(e) => setReply(e.target.value)}
          rows={3}
          placeholder={`Talk to ${expert?.name ?? "them"} about their review.`}
        />
        <Button
          size="sm"
          variant="accent"
          disabled={sending || !reply.trim() || !critique?.content}
          onClick={() => {
            const text = reply.trim();
            setReply("");
            setSending(true);
            void onAnswer(text, critique?.content ?? "").finally(() => setSending(false));
          }}
        >
          {sending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
          Send to this desk
        </Button>
      </div>
    </article>
  );
}

function ArtifactView({ art }: { art: ConsultArtifact }) {
  const [url, setUrl] = useState<string | null>(null);
  const [html, setHtml] = useState<string | null>(null);

  useEffect(() => {
    let revoke: string | null = null;
    let dead = false;
    void vaultGet(art.id).then(async (blob) => {
      if (!blob || dead) return;
      if (art.kind === "html" || art.kind === "code" || isReadableSource(art.name, art.mime, art.kind)) {
        setHtml(await blob.text());
        return;
      }
      const u = URL.createObjectURL(blob);
      revoke = u;
      setUrl(u);
    });
    return () => {
      dead = true;
      if (revoke) URL.revokeObjectURL(revoke);
    };
  }, [art.id, art.kind]);

  const meta = useMemo(() => {
    const dim = art.width && art.height ? `${art.width}×${art.height}` : art.mime;
    return `${art.name} · ${dim} · ${bytesLabel(art.bytes)} · full quality`;
  }, [art]);

  if (art.kind === "image" && url) {
    return (
      <figure className="space-y-1">
        <img src={url} alt={art.name} className="max-w-full border border-line" />
        <figcaption className="font-mono text-[11px] text-fg-subtle">{meta}</figcaption>
      </figure>
    );
  }
  if (art.kind === "video" && url) {
    return (
      <figure className="space-y-1">
        <video src={url} controls className="max-h-[70vh] w-full bg-void" />
        <figcaption className="font-mono text-[11px] text-fg-subtle">{meta}</figcaption>
      </figure>
    );
  }
  if (art.kind === "audio" && url) {
    return (
      <figure className="space-y-1">
        <audio src={url} controls className="w-full" />
        <figcaption className="font-mono text-[11px] text-fg-subtle">{meta}</figcaption>
      </figure>
    );
  }
  if (art.kind === "html" && html != null) {
    return (
      <figure className="space-y-1">
        <iframe
          title={art.name}
          sandbox="allow-scripts"
          srcDoc={html}
          className="h-[70vh] w-full border border-line bg-void"
        />
        <figcaption className="font-mono text-[11px] text-fg-subtle">{meta}</figcaption>
      </figure>
    );
  }
  if ((art.kind === "code" || isReadableSource(art.name, art.mime, art.kind)) && html != null) {
    return (
      <figure className="space-y-1">
        <pre className="max-h-[28rem] overflow-auto border border-line bg-void p-3 font-mono text-[11px] leading-relaxed text-fg-2">
          {html}
        </pre>
        <figcaption className="font-mono text-[11px] text-fg-subtle">{meta}</figcaption>
      </figure>
    );
  }
  if ((art.kind === "code" || isReadableSource(art.name, art.mime, art.kind)) && html != null) {
    return (
      <figure className="space-y-1">
        <pre className="max-h-[28rem] overflow-auto border border-line bg-void p-3 font-mono text-[11px] leading-relaxed text-fg-2">
          {html}
        </pre>
        <figcaption className="font-mono text-[11px] text-fg-subtle">{meta}</figcaption>
      </figure>
    );
  }

  return (
    <p className="rounded-lg border border-line bg-panel-2 px-3 py-2 text-xs text-fg-muted">
      {meta}
      {!url && art.kind !== "html" ? " · loading full file…" : ""}
    </p>
  );
}
