import { createFileRoute, Link } from "@tanstack/react-router";
import { pageHead } from "@/lib/athanor/page-title";
import { BookOpen, FlaskConical, GraduationCap } from "lucide-react";
import { z } from "zod";
import { AthanorShell } from "@/components/athanor/shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getPaper, LAB_PAPERS, type LabPaperId } from "@/lib/lab/papers";
import { OPEN_SOURCE } from "@/lib/lab/opensource";
import { cn } from "@/lib/utils";

const searchSchema = z.object({
  p: z.string().optional(),
});

export const Route = createFileRoute("/papers")({
  ...pageHead("Papers"),
  validateSearch: searchSchema,
  component: PapersPage,
});

function PapersPage() {
  const { p } = Route.useSearch();
  const paper = getPaper(p) ?? LAB_PAPERS[0];

  return (
    <AthanorShell>
      <div className="space-y-6">
        <header className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Badge variant="accent">Lab shelf</Badge>
            <Badge variant="default">Everett’s papers</Badge>
          </div>
          <h1 className="font-display text-3xl font-bold text-fg md:text-4xl">
            Papers in the lab
          </h1>
          <p className="max-w-3xl text-base leading-relaxed text-fg-muted">
            These are the papers he wrote, plus the open-source roster. OpenSmell
            and HNDL sit here with DuPage and AlphaWolf LTP. Yellow zone is
            pedagogy. LTP is biology. Smell is claim-locked. Crypto is HNDL armor.
            None of that is torture.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button asChild size="sm" variant="secondary">
              <Link to="/lab">
                <FlaskConical className="h-3.5 w-3.5" />
                Product Lab
              </Link>
            </Button>
            <Button asChild size="sm" variant="secondary">
              <Link to="/train">
                <GraduationCap className="h-3.5 w-3.5" />
                Training floor
              </Link>
            </Button>
            <Button asChild size="sm" variant="ghost">
              <Link to="/library">Knowledge library</Link>
            </Button>
          </div>
        </header>

        <div className="grid gap-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
          <nav className="space-y-2" aria-label="Paper shelf">
            {LAB_PAPERS.map((item) => (
              <Link
                key={item.id}
                to="/papers"
                search={{ p: item.id as LabPaperId }}
                className={cn(
                  "block rounded-xl border px-3 py-3 transition-colors",
                  paper.id === item.id
                    ? "border-teal/40 bg-teal/10"
                    : "border-line bg-panel hover:border-line-2",
                )}
              >
                <p className="text-[10px] font-medium uppercase tracking-wider text-fg-subtle">
                  {item.shelf}
                </p>
                <p className="font-display text-sm font-semibold text-fg">{item.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-fg-muted">{item.subtitle}</p>
              </Link>
            ))}
          </nav>

          <article className="rounded-2xl border border-line bg-panel p-5 md:p-7">
            <div className="mb-4 flex items-start gap-2">
              <BookOpen className="mt-1 h-4 w-4 shrink-0 text-amber" />
              <div>
                <h2 className="font-display text-2xl font-semibold text-fg">{paper.title}</h2>
                <p className="mt-1 text-sm text-fg-muted">{paper.author}</p>
                <p className="mt-1 font-mono text-[11px] text-fg-subtle">{paper.source}</p>
              </div>
            </div>
            <p className="mb-4 rounded-lg border border-amber/25 bg-amber-dim/30 px-3 py-2 text-sm leading-relaxed text-fg-2">
              {paper.law}
            </p>
            {paper.pdf && (
              <p className="mb-6">
                <a
                  href={paper.pdf}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-teal/40 px-3 py-2 text-sm font-medium text-teal transition-colors hover:bg-teal/10"
                >
                  <BookOpen className="h-3.5 w-3.5" aria-hidden />
                  Read it as it was typeset
                </a>
              </p>
            )}
            <div className="max-w-none space-y-3 font-sans text-sm leading-relaxed text-fg-2">
              {paper.body.split("\n").map((line, i) => {
                if (line.startsWith("# ")) {
                  return (
                    <h3 key={i} className="font-display text-xl font-semibold text-fg">
                      {line.replace(/^#\s+/, "")}
                    </h3>
                  );
                }
                if (line.startsWith("## ")) {
                  return (
                    <h4 key={i} className="pt-2 font-display text-lg font-semibold text-fg">
                      {line.replace(/^##\s+/, "")}
                    </h4>
                  );
                }
                if (line.startsWith("### ")) {
                  return (
                    <h5 key={i} className="pt-1 font-semibold text-fg">
                      {line.replace(/^###\s+/, "")}
                    </h5>
                  );
                }
                if (line.startsWith("> ")) {
                  return (
                    <blockquote
                      key={i}
                      className="border-l-2 border-teal/50 pl-3 text-fg-muted italic"
                    >
                      {line.replace(/^>\s+/, "")}
                    </blockquote>
                  );
                }
                if (line.startsWith("- ") || line.startsWith("* ")) {
                  return (
                    <p key={i} className="pl-3 text-fg-2">
                      · {line.replace(/^[-*]\s+/, "")}
                    </p>
                  );
                }
                if (!line.trim()) return <div key={i} className="h-2" />;
                return (
                  <p key={i} className="text-fg-2">
                    {line}
                  </p>
                );
              })}
            </div>
          </article>
        </div>

        <section className="space-y-3">
          <h2 className="font-display text-lg font-semibold text-fg">
            Open source on this compound
          </h2>
          <p className="max-w-3xl text-sm text-fg-muted">
            The family repos Everett already recorded. Public does not mean we
            invent a license. Private stays private. OpenSmell and HNDL have
            papers on this shelf.
          </p>
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {OPEN_SOURCE.map((repo) => (
              <article
                key={repo.id}
                className="rounded-xl border border-line bg-panel p-4"
              >
                <p className="text-[10px] font-medium uppercase tracking-wider text-fg-subtle">
                  {repo.visibility} · {repo.license}
                </p>
                <p className="font-display text-sm font-semibold text-fg">{repo.name}</p>
                <p className="mt-1 text-xs leading-relaxed text-fg-muted">{repo.role}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <a
                    href={repo.github}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-teal underline-offset-2 hover:underline"
                  >
                    GitHub
                  </a>
                  {repo.paperId ? (
                    <Link
                      to="/papers"
                      search={{ p: repo.paperId }}
                      className="text-xs text-amber underline-offset-2 hover:underline"
                    >
                      Paper
                    </Link>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>
    </AthanorShell>
  );
}
