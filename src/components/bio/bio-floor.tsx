import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BIO_CASES, type BioCase } from "@/lib/bio/cases";
import {
  CHANNELS,
  CLAIM_WALL,
  DEGENERATE_PAIR,
  LIVE_PROFILE_COUNT,
  LIVE_PROFILES,
  readGlucose,
} from "@/lib/bio/claim-lock";
import { appendCustody, type CustodyEntry, verifyCustody } from "@/lib/bio/custody";
import { SEATS, type Seat } from "@/lib/bio/seats";
import { runSyntheticBioCase } from "@/lib/medgemma/bio-case.functions";
import type { MedGemmaResult } from "@/lib/medgemma/contract";
import { cn } from "@/lib/utils";

function SeatCard({
  seat,
  body,
}: {
  seat: Seat;
  body: string;
}) {
  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={seat.facing === "client" ? "accent" : seat.facing === "research" ? "info" : "warn"}>
            {seat.facing}
          </Badge>
          <a
            href={seat.github}
            className="text-[10px] uppercase tracking-wider text-fg-subtle hover:text-fg"
            target="_blank"
            rel="noreferrer"
          >
            GitHub
          </a>
        </div>
        <CardTitle className="font-display text-xl">{seat.name}</CardTitle>
        <p className="text-xs text-fg-muted">{seat.title}</p>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm leading-relaxed text-fg">{body}</p>
        <p className="text-xs leading-relaxed text-fg-muted">{seat.now}</p>
        <ul className="space-y-1 text-xs text-fg-subtle">
          {seat.never.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

export function BioFloor() {
  const [activeId, setActiveId] = useState<string>("air-empty");
  const [medGemmaBeing, setMedGemmaBeing] = useState<"chiron" | "pollux_endo">("chiron");
  const [medGemmaBusy, setMedGemmaBusy] = useState(false);
  const [medGemmaResult, setMedGemmaResult] = useState<MedGemmaResult | null>(null);
  const [chain, setChain] = useState<CustodyEntry[]>(() =>
    appendCustody([], {
      actor: "carbon",
      action: "ROOM_OPEN",
      detail: "Biological Testing opened. Synthetic only.",
    }),
  );

  const active = BIO_CASES.find((c) => c.id === activeId) ?? BIO_CASES[0]!;
  const custody = verifyCustody(chain);
  const glucose = readGlucose();
  const profile = LIVE_PROFILES.find((p) => p.key === active.profileKey);

  const load = (c: BioCase) => {
    if (medGemmaBusy) return;
    setActiveId(c.id);
    setMedGemmaResult(null);
    setChain((prev) =>
      appendCustody(prev, {
        actor: "carbon",
        action: "CASE_LOADED",
        caseId: c.id,
        detail: c.title,
      }),
    );
    toast.message(`${c.title} · SYNTHETIC`);
  };

  const runMedGemma = async () => {
    const caseId = active.id;
    const actor = medGemmaBeing === "chiron" ? "chiron" : "pollux";
    setMedGemmaBusy(true);
    setMedGemmaResult(null);
    setChain((prev) => appendCustody(prev, {
      actor, action: "MEDGEMMA_REQUEST", caseId,
      detail: `Synthetic pilot request · ${medGemmaBeing}`,
    }));
    try {
      const result = await runSyntheticBioCase({ data: { caseId, beingId: medGemmaBeing } });
      setMedGemmaResult(result);
      setChain((prev) => appendCustody(prev, {
        actor,
        action: result.status === "answered" ? "MEDGEMMA_RESULT" : "MEDGEMMA_HOLD",
        caseId,
        detail: result.status === "answered"
          ? `${result.beingId} · ${result.model} · review required · model output is not clinical evidence`
          : `${medGemmaBeing} · ${result.reason}`,
      }));
      if (result.status === "held") toast.message(`MedGemma held: ${result.reason}`);
    } catch {
      setMedGemmaResult({ status: "held", caseId, reason: "model-unavailable" });
      setChain((prev) => appendCustody(prev, {
        actor, action: "MEDGEMMA_HOLD", caseId,
        detail: `${medGemmaBeing} · model-unavailable`,
      }));
      toast.error("MedGemma request failed.");
    } finally {
      setMedGemmaBusy(false);
    }
  };

  const exportLog = () => {
    const next = appendCustody(chain, {
      actor: "carbon",
      action: "EXPORT",
      caseId: active.id,
      detail: "synthetic audit JSON",
    });
    setChain(next);
    const blob = new Blob([JSON.stringify({ synthetic: true, hipaa: "aligned-not-certified", chain: next, medGemmaResult }, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bio-custody-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const lit = useMemo(() => new Set(active.channels), [active]);
  const castor = SEATS[0]!;
  const pollux = SEATS[1]!;
  const chiron = SEATS[2]!;

  return (
    <div className="space-y-6">
      <header className="space-y-3">
        <div className="flex flex-wrap gap-2">
          <Badge variant="warn">SYNTHETIC</Badge>
          <Badge variant="accent">Not a diagnostic</Badge>
          <Badge variant="default">HIPAA-aligned · not certified</Badge>
          <Badge variant={custody.ok ? "success" : "warn"}>
            {custody.ok ? `custody ${chain.length}` : "custody broken"}
          </Badge>
        </div>
        <h1 className="font-display text-3xl font-bold text-fg md:text-4xl">Biological Testing</h1>
        <p className="max-w-3xl text-sm leading-relaxed text-fg-muted md:text-base">
          Castor on the person. Pollux on the research. Chiron processes. OpenSmell in the middle.
          Twenty channels. Twenty-one live profiles. Simulation is simulation. PHI does not enter
          this room. The sheath is a different door.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button asChild size="sm" variant="secondary">
            <Link to="/papers" search={{ p: "opensmell" }}>
              OpenSmell claim lock
            </Link>
          </Button>
          <Button asChild size="sm" variant="ghost">
            <Link to="/sheath">Sheath (not this room)</Link>
          </Button>
          <Button size="sm" variant="outline" onClick={exportLog}>
            Export custody
          </Button>
        </div>
      </header>

      <Card className="border-amber/30">
        <CardHeader>
          <p className="text-[10px] uppercase tracking-[0.18em] text-fg-subtle">Chiron · processor</p>
          <CardTitle className="font-display">{chiron.name}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <p className="text-sm leading-relaxed text-fg">{active.chiron}</p>
          <p className="text-xs text-fg-muted">{chiron.now}</p>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <SeatCard seat={castor} body={active.castor} />
        <SeatCard seat={pollux} body={active.pollux} />
      </div>

      <Card className="border-teal/30">
        <CardHeader>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="warn">SYNTHETIC ONLY</Badge>
            <Badge variant="default">Model output · review required</Badge>
          </div>
          <CardTitle className="font-display">MedGemma case bench</CardTitle>
          <p className="text-sm text-fg-muted">
            Chiron extracts supplied facts; Pollux drafts research questions. The server loads this checked-in case. No patient text or device reading is accepted.
          </p>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant={medGemmaBeing === "chiron" ? "default" : "secondary"} disabled={medGemmaBusy} onClick={() => setMedGemmaBeing("chiron")}>Chiron</Button>
            <Button size="sm" variant={medGemmaBeing === "pollux_endo" ? "default" : "secondary"} disabled={medGemmaBusy} onClick={() => setMedGemmaBeing("pollux_endo")}>Pollux (Endo)</Button>
            <Button size="sm" variant="outline" disabled={medGemmaBusy || !custody.ok} onClick={() => void runMedGemma()}>
              {medGemmaBusy ? "Running…" : "Run synthetic case"}
            </Button>
          </div>
          {medGemmaResult?.caseId === active.id ? (
            medGemmaResult.status === "answered" ? (
              <div className="space-y-2 rounded-xl border border-amber/30 p-3">
                <p className="text-xs font-semibold text-amber">{medGemmaResult.beingId} · {medGemmaResult.model} · independent review required</p>
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-fg">{medGemmaResult.output}</p>
                <p className="text-xs text-fg-muted">This is model output from a synthetic case. It is not a clinical finding or a validated test result.</p>
              </div>
            ) : (
              <p className="text-sm text-amber">Held: {medGemmaResult.reason}. Check the local pilot configuration or the case boundary.</p>
            )
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="warn">SIM</Badge>
            <span className="text-[10px] uppercase tracking-[0.18em] text-fg-subtle">
              OpenSmell · {CHANNELS.length} channels · {LIVE_PROFILE_COUNT} live
            </span>
          </div>
          <CardTitle className="font-display">The nose</CardTitle>
          <p className="text-sm text-fg-muted">{DEGENERATE_PAIR.say}</p>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="font-mono text-xs text-fg-subtle">
            Glucose tap: {glucose === null ? "none · NOT_YET_IMPLEMENTED" : String(glucose)}
          </p>
          <p className="text-sm text-fg">
            {profile ? `${profile.condition} · ${profile.category}` : "No profile. Empty air."}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {CHANNELS.map((ch) => (
              <span
                key={ch}
                className={cn(
                  "rounded-full border px-2 py-0.5 font-mono text-[10px]",
                  lit.has(ch)
                    ? "border-teal/40 bg-teal/15 text-fg"
                    : "border-line text-fg-subtle",
                )}
              >
                {ch.replaceAll("_", " ")}
              </span>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            {BIO_CASES.map((c) => (
              <Button
                key={c.id}
                size="sm"
                disabled={medGemmaBusy}
                variant={c.id === active.id ? "default" : "secondary"}
                onClick={() => load(c)}
              >
                {c.title}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Claim wall</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm leading-relaxed text-fg-muted">
              {CLAIM_WALL.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Chain of custody</CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="max-h-64 space-y-2 overflow-auto font-mono text-[10px] text-fg-subtle">
              {[...chain].reverse().map((e) => (
                <li key={e.hash}>
                  {e.seq} · {e.action} · {e.actor}
                  <div className="text-fg-muted">{e.detail}</div>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
