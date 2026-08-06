import { BookmarkPlus, Download, FlaskConical, HelpCircle, Library } from "lucide-react";
import type { ResearchResult } from "@/lib/research/synthesize";
import { getExpert, LAB_NARRATOR_VOICE } from "@/lib/research/experts";
import { useLabStore } from "@/lib/research/store";
import {
  downloadTextFile,
  researchToMarkdown,
  researchToSpeechText,
} from "@/lib/speech";
import { ReadButton } from "@/components/research/read-aloud";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";

function renderMarkdownLite(text: string) {
  const blocks = text.split(/\n\n+/);
  return blocks.map((block, i) => {
    const lines = block.split("\n");
    if (lines[0]?.startsWith("### ")) {
      return (
        <div key={i} className="space-y-1.5">
          <h4 className="text-sm font-semibold text-fg">{lines[0].replace(/^###\s+/, "")}</h4>
          {lines.slice(1).map((line, j) => renderLine(line, `${i}-${j}`))}
        </div>
      );
    }
    if (lines[0]?.startsWith("**") && lines[0]?.endsWith("**")) {
      return (
        <div key={i} className="space-y-1">
          <p className="text-sm font-semibold text-fg">{lines[0].replace(/\*\*/g, "")}</p>
          {lines.slice(1).map((line, j) => renderLine(line, `${i}-${j}`))}
        </div>
      );
    }
    return (
      <div key={i} className="space-y-1">
        {lines.map((line, j) => renderLine(line, `${i}-${j}`))}
      </div>
    );
  });
}

function renderLine(line: string, key: string) {
  const trimmed = line.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
    return (
      <p key={key} className="pl-3 text-sm leading-relaxed text-fg-muted before:mr-2 before:content-['•']">
        {formatInline(trimmed.slice(2))}
      </p>
    );
  }
  if (/^\d+\.\s/.test(trimmed)) {
    return (
      <p key={key} className="pl-3 text-sm leading-relaxed text-fg-muted">
        {formatInline(trimmed)}
      </p>
    );
  }
  return (
    <p key={key} className="text-sm leading-relaxed text-fg-muted">
      {formatInline(trimmed)}
    </p>
  );
}

function formatInline(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={i} className="font-medium text-fg">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

export function ResearchResultView({ result }: { result: ResearchResult }) {
  const addNotebook = useLabStore((s) => s.addNotebook);
  const fullSpeech = researchToSpeechText(result);
  const briefLabel = `Brief: ${result.title.slice(0, 48)}`;

  const saveToNotebook = () => {
    const body = researchToMarkdown(result);
    addNotebook({
      title: result.title,
      body,
      tags: ["research", ...result.sections.map((s) => s.shortTitle.toLowerCase())],
      expertId: result.sections[0]?.expertId,
    });
    toast.success("Saved to lab notebook");
  };

  const downloadBrief = () => {
    const md = researchToMarkdown(result);
    const name = `${result.title.slice(0, 60)}.md`;
    const ok = downloadTextFile(name, md);
    if (ok) {
      toast.success("Download started — check your downloads folder");
    } else {
      void navigator.clipboard?.writeText(md).then(
        () => toast.success("Download blocked — brief copied to clipboard instead"),
        () => toast.error("Could not download or copy. Use Save to notebook."),
      );
    }
  };

  return (
    <div className="space-y-4" aria-label={`Research result: ${result.title}`}>
      <Card>
        <CardHeader className="space-y-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle className="text-base">{result.title}</CardTitle>
                {result.usedLiveModel ? (
                  <Badge variant="accent">Live model</Badge>
                ) : (
                  <Badge variant="default">Lab knowledge</Badge>
                )}
              </div>
              <p className="text-sm leading-relaxed text-fg-muted">{result.summary}</p>
              {result.modelNote && (
                <p className="text-xs text-fg-subtle">{result.modelNote}</p>
              )}
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <ReadButton
                text={fullSpeech}
                label={briefLabel}
                voiceId={LAB_NARRATOR_VOICE}
                actionLabel="Speak"
                prominent
              />
              <Button
                variant="secondary"
                size="default"
                onClick={downloadBrief}
                className="min-h-11"
              >
                <Download className="h-3.5 w-3.5" aria-hidden />
                Download
              </Button>
              <Button variant="secondary" size="default" onClick={saveToNotebook} className="min-h-11">
                <BookmarkPlus className="h-3.5 w-3.5" aria-hidden />
                Save
              </Button>
            </div>
          </div>
          <p className="text-xs text-fg-subtle">
            <strong className="font-medium text-fg-muted">Speak</strong> reads the full brief.{" "}
            <strong className="font-medium text-fg-muted">Download</strong> saves a markdown file.{" "}
            Each specialist section uses that person's voice.
          </p>
        </CardHeader>
      </Card>

      {result.sections.map((section) => {
        const expert = getExpert(section.expertId);
        const sectionSpeech = `${section.expertName}, ${section.shortTitle}. ${section.content}`;
        const sectionLabel = section.expertName;
        return (
          <Card key={section.expertId + section.expertName}>
            <CardHeader className="pb-2">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <div
                    className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-sm)] border border-border bg-bg-elevated text-xs font-semibold"
                    aria-hidden
                  >
                    {expert?.initials ?? "??"}
                  </div>
                  <div>
                    <CardTitle className="text-sm">{section.expertName}</CardTitle>
                    <p className="text-xs text-fg-subtle">
                      {section.shortTitle}
                      {expert ? ` · Voice: ${expert.voiceId}` : ""}
                    </p>
                  </div>
                </div>
                <ReadButton
                  text={sectionSpeech}
                  label={sectionLabel}
                  expertId={section.expertId}
                  actionLabel="Speak"
                />
              </div>
            </CardHeader>
            <CardContent className="space-y-3">{renderMarkdownLite(section.content)}</CardContent>
          </Card>
        );
      })}

      {(result.openQuestions.length > 0 || result.experiments.length > 0) && (
        <div className="grid gap-4 md:grid-cols-2">
          {result.openQuestions.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <HelpCircle className="h-4 w-4 text-accent" aria-hidden />
                    <CardTitle className="text-sm">Open questions</CardTitle>
                  </div>
                  <ReadButton
                    text={`Open questions. ${result.openQuestions.join(". ")}`}
                    label="Open questions"
                    actionLabel="Speak"
                  />
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                {result.openQuestions.map((q, i) => (
                  <p key={i} className="text-sm leading-relaxed text-fg-muted before:mr-2 before:content-['•']">
                    {q}
                  </p>
                ))}
              </CardContent>
            </Card>
          )}
          {result.experiments.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <FlaskConical className="h-4 w-4 text-accent" aria-hidden />
                    <CardTitle className="text-sm">Experiments</CardTitle>
                  </div>
                  <ReadButton
                    text={`Recommended experiments. ${result.experiments.join(". ")}`}
                    label="Experiments"
                    actionLabel="Speak"
                  />
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                {result.experiments.map((e, i) => (
                  <p key={i} className="text-sm leading-relaxed text-fg-muted before:mr-2 before:content-['•']">
                    {e}
                  </p>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {result.sources.length > 0 && (
        <>
          <Separator />
          <div className="flex flex-wrap items-center gap-2 text-xs text-fg-subtle">
            <Library className="h-3.5 w-3.5" aria-hidden />
            <span>Grounded in:</span>
            {result.sources.map((s) => (
              <Badge key={s.id} variant="default">
                {s.title}
              </Badge>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
