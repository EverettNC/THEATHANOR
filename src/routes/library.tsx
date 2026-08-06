import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { AthanorShell } from "@/components/athanor/shell";
import { ReadButton } from "@/components/research/read-aloud";
import { KNOWLEDGE } from "@/lib/research/knowledge";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/library")({ component: LibraryPage });

function LibraryPage() {
  const [q, setQ] = useState("");
  const [domain, setDomain] = useState<string>("all");

  const domains = useMemo(
    () => ["all", ...Array.from(new Set(KNOWLEDGE.map((k) => k.domain)))],
    [],
  );

  const filtered = useMemo(() => {
    const term = q.toLowerCase().trim();
    return KNOWLEDGE.filter((k) => {
      if (domain !== "all" && k.domain !== domain) return false;
      if (!term) return true;
      const hay = `${k.title} ${k.summary} ${k.detail} ${k.tags.join(" ")}`.toLowerCase();
      return hay.includes(term);
    });
  }, [q, domain]);

  return (
    <AthanorShell>
      <div className="space-y-6">
        <header className="space-y-2">
          <Badge variant="info">Grounding corpus</Badge>
          <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">Knowledge library</h1>
          <p className="max-w-2xl text-sm leading-relaxed text-fg-muted md:text-base">
            Curated robotics + plastics knowledge. Press{" "}
            <strong className="font-medium text-fg-muted">Speak</strong> to hear a card in the lab
            narrator voice (set under Voices).
          </p>
        </header>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-subtle"
              aria-hidden
            />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search materials, controls, vision…"
              className="pl-9 min-h-11"
              aria-label="Search library"
            />
          </div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by domain">
            {domains.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDomain(d)}
                aria-pressed={domain === d}
                className={`min-h-10 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                  domain === d
                    ? "border-accent/40 bg-accent-dim text-accent"
                    : "border-border bg-surface text-fg-muted hover:text-fg"
                }`}
              >
                {d === "all" ? "All domains" : d}
              </button>
            ))}
          </div>
        </div>

        <p className="text-xs text-fg-subtle" aria-live="polite">
          {filtered.length} entr{filtered.length === 1 ? "y" : "ies"}
        </p>

        <div className="grid gap-4 lg:grid-cols-2">
          {filtered.map((entry) => {
            const speechText = `${entry.title}. ${entry.summary}. ${entry.detail}`;
            return (
              <Card key={entry.id} className="flex flex-col">
                <CardHeader>
                  <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      <Badge variant="default">{entry.domain}</Badge>
                      {entry.tags.slice(0, 3).map((t) => (
                        <Badge key={t} variant="default">
                          {t}
                        </Badge>
                      ))}
                    </div>
                    <ReadButton text={speechText} label={entry.title} actionLabel="Speak" />
                  </div>
                  <CardTitle className="text-[15px]">{entry.title}</CardTitle>
                  <CardDescription>{entry.summary}</CardDescription>
                </CardHeader>
                <CardContent className="flex-1">
                  <div className="space-y-2 whitespace-pre-wrap text-sm leading-relaxed text-fg-muted">
                    {entry.detail.split("\n").map((line, i) => {
                      if (line.startsWith("**") && line.includes("**")) {
                        const m = line.match(/^\*\*(.+?)\*\*\s*(.*)$/);
                        if (m) {
                          return (
                            <p key={i}>
                              <strong className="font-medium text-fg">{m[1]}</strong>
                              {m[2] ? ` ${m[2]}` : ""}
                            </p>
                          );
                        }
                      }
                      if (line.startsWith("- ")) {
                        return (
                          <p key={i} className="pl-2 before:mr-2 before:content-['•']">
                            {line.slice(2)}
                          </p>
                        );
                      }
                      return line ? <p key={i}>{line}</p> : null;
                    })}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {filtered.length === 0 && (
          <Card>
            <CardContent className="p-8 text-center text-sm text-fg-muted">
              No library entries match that filter. Try a broader term like “TPU” or “EMI”.
            </CardContent>
          </Card>
        )}
      </div>
    </AthanorShell>
  );
}
