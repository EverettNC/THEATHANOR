import { Hammer } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { STARDUST_FIRST_ARTICLE } from "@/lib/stardust/architecture";
import type { FirstArticleRecord } from "@/lib/lab/first-article";
import type { LabEvaluation } from "@/lib/lab/types";
import { ReadButton } from "@/components/research/read-aloud";
import {
  evaluationToSpeechText,
  firstArticleSpeechText,
} from "@/lib/lab/speak";
import { ReadButton } from "@/components/research/read-aloud";
import {
  evaluationToSpeechText,
  firstArticleSpeechText,
} from "@/lib/lab/speak";

export function FirstArticleSheet({
  lock,
  result,
}: {
  lock: FirstArticleRecord | null;
  result?: LabEvaluation | null;
}) {
  const fa = STARDUST_FIRST_ARTICLE;
  const fit = result?.overallPercent ?? lock?.fit;
  const verdict = result?.verdict ?? lock?.verdict;
  const run = result?.trailRunNumber ?? lock?.trailRunNumber;

  return (
    <Card className="border-amber/30 bg-panel">
      <CardContent className="space-y-4 p-5 md:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Hammer className="h-4 w-4 text-amber" />
              <h2 className="font-display text-lg font-semibold text-fg">
                {fa.name}
              </h2>
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge variant="warn">One article</Badge>
              <Badge variant="default">{fa.partNumber}</Badge>
              {lock ? <Badge variant="accent">Forks locked</Badge> : null}
              {run != null ? <Badge variant="accent">Trail #{run}</Badge> : null}
              {fit != null && verdict ? (
                <Badge variant="default">
                  {fit}% · {verdict.toUpperCase()}
                </Badge>
              ) : null}
            </div>
            <ReadButton
              text={result ? evaluationToSpeechText(result) : firstArticleSpeechText()}
              label={fa.name}
              actionLabel="Read"
            />
          </div>
        </div>

        <p className="text-sm leading-relaxed text-fg-muted">
          {fa.role} {fa.honesty}
        </p>

        <div>
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-fg-subtle">
            Locked forks
          </p>
          <ul className="space-y-2">
            {fa.locked.map((row) => (
              <li
                key={row.slot}
                className="rounded-lg border border-line bg-panel-2 px-3 py-2 text-xs leading-relaxed"
              >
                <span className="font-semibold text-fg">{row.slot}.</span>{" "}
                <span className="text-fg-2">{row.use}</span>
                <span className="mt-0.5 block text-fg-subtle">Alt · {row.alt}</span>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-fg-subtle">
            Survey · no MPN
          </p>
          <ul className="space-y-1 text-xs text-fg-3">
            {fa.survey.map((line) => (
              <li key={line}>→ {line}</li>
            ))}
          </ul>
        </div>

        <div>
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-amber">
            Still open
          </p>
          <ul className="space-y-1 text-xs text-fg-3">
            {fa.stillOpen.map((line) => (
              <li key={line}>→ {line}</li>
            ))}
          </ul>
        </div>

        <p className="text-[11px] leading-relaxed text-fg-subtle">
          Score stays honest. Empirical stays 0 until a coupon exists.{" "}
          <Link to="/trail" className="text-teal underline-offset-2 hover:underline">
            Trail
          </Link>{" "}
          keeps the stamp.
        </p>
      </CardContent>
    </Card>
  );
}
