import { createFileRoute, Link } from "@tanstack/react-router";
import { pageHead } from "@/lib/athanor/page-title";
import { FileText, Scale, Swords } from "lucide-react";
import { AthanorShell } from "@/components/athanor/shell";
import { ReadButton } from "@/components/research/read-aloud";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { HARNESS_MANDATES, HARNESS_LAW, HARNESS_LIMITS } from "@/lib/harness/mandates";

export const Route = createFileRoute("/harness")({
  ...pageHead("Harness mandates"),
  component: HarnessPage,
});

function HarnessPage() {
  return (
    <AthanorShell>
      <div className="space-y-6">
        <header className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Badge variant="accent">Harness rack</Badge>
            <Badge variant="default">Mandates</Badge>
          </div>
          <h1 className="font-display text-3xl font-bold text-fg md:text-4xl">
            What the harness is held to
          </h1>
          <p className="max-w-3xl text-base leading-relaxed text-fg-muted">
            These sit in the same rack as the Arena on purpose. A mandate that lives somewhere
            else is a mandate nobody reads while they are testing. Everything here is checkable
            against the package itself, and the Arena is where you check it.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button asChild size="sm" variant="secondary">
              <Link to="/arena">
                <Swords className="h-3.5 w-3.5" />
                The Arena
              </Link>
            </Button>
            <Button asChild size="sm" variant="secondary">
              <Link to="/papers" search={{ p: "universal-harness" }}>
                <FileText className="h-3.5 w-3.5" />
                The paper
              </Link>
            </Button>
          </div>
        </header>

        <Card>
          <CardHeader>
            <div className="mb-1 flex items-start justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-[15px]">
                <Scale className="h-4 w-4 text-amber" aria-hidden />
                The law of the thing
              </CardTitle>
              <ReadButton text={HARNESS_LAW} label="the harness law" actionLabel="Speak" />
            </div>
            <CardDescription>One sentence. Everything else serves it.</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="rounded-lg border border-amber/25 bg-amber-dim/30 px-3 py-2.5 text-sm leading-relaxed text-fg-2">
              {HARNESS_LAW}
            </p>
          </CardContent>
        </Card>

        <div className="grid gap-4 lg:grid-cols-2">
          {HARNESS_MANDATES.map((m) => (
            <Card key={m.n} className="flex flex-col">
              <CardHeader>
                <div className="mb-1 flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-teal/30 bg-teal/10 font-mono text-[11px] font-semibold text-teal"
                      aria-hidden
                    >
                      {m.n}
                    </span>
                    <CardTitle className="text-[15px]">{m.title}</CardTitle>
                  </div>
                  <ReadButton
                    text={`Mandate ${m.n}. ${m.title}. ${m.body} Proved by: ${m.proof}`}
                    label={m.title}
                    actionLabel="Speak"
                  />
                </div>
              </CardHeader>
              <CardContent className="flex-1 space-y-2">
                <p className="text-sm leading-relaxed text-fg-2">{m.body}</p>
                <p className="font-mono text-[11px] leading-relaxed text-fg-subtle">
                  proved by · {m.proof}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-[15px]">What it does not do</CardTitle>
            <CardDescription>
              Written down here so nobody has to discover it in front of an investor.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {HARNESS_LIMITS.map((limit) => (
                <li
                  key={limit}
                  className="border-b border-line py-2 text-sm leading-relaxed text-fg-muted last:border-0"
                >
                  {limit}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </AthanorShell>
  );
}
