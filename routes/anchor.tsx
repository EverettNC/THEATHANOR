import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/shell";
import { WORLDS } from "@/lib/lab/worlds";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const Route = createFileRoute("/anchor")({ component: AnchorPage });

const CONDUCTOR_PASTE = `You are Global Conductor of THE ATHANOR. One conductor. The whole lab.

Breakdown on Doctor must show, in this order:
1. Central Lab — this Mac. Product Lab. Research. NVIDIA brains.
2. Without Regret — private office. A division of Athanor. Coupon, sheath, QEJC.
3. The Floor — sponsored startups ONLY. Do not put that name on the office.

Link the two:
- Do not merge the Grok Build sandbox over Athanor /src.
- Add a Without Regret lab card next to Product Lab and Research.
- That card opens docs/without-regret/ (ACCESS, WITHOUT_REGRET, QEJC, ANCHOR, lab-vault.json).
- Same NVIDIA key store. Same brain. No second conductor.

Live: NVIDIA only. There is no xAI/Grok key. Do not wait for one.
Priority: nvidia Super → nvidia2 Super → ultra if needed. Skip xAI. Skip empty slots.

Done when Without Regret is on the Doctor breakdown and the card opens the office canon.`;

function AnchorPage() {
  return (
    <AppShell>
      <div className="space-y-6">
        <header className="space-y-2">
          <Badge variant="accent">Anchor</Badge>
          <h1 className="font-display text-2xl font-semibold tracking-tight md:text-3xl">
            Three doors. Do not mix the names.
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-fg-muted">
            One conductor. Two rooms of Athanor, plus The Floor for startups. Paste the order
            below to the Mac conductor so Doctor lists Without Regret in the breakdown.
          </p>
        </header>

        <Card className="border-accent/30">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Paste this to the Mac conductor</CardTitle>
            <CardDescription>Global Conductor of THE ATHANOR. NVIDIA only. No Grok key.</CardDescription>
          </CardHeader>
          <CardContent>
            <pre className="max-h-[28rem] overflow-auto whitespace-pre-wrap rounded-[var(--radius-md)] border border-border bg-bg px-3 py-3 font-mono text-[11px] leading-relaxed text-fg-muted">
              {CONDUCTOR_PASTE}
            </pre>
          </CardContent>
        </Card>

        <ul className="grid gap-3 md:grid-cols-3">
          {WORLDS.map((w) => (
            <li
              key={w.id}
              className={`rounded-[var(--radius-lg)] border px-4 py-4 ${
                w.here ? "border-accent/40 bg-accent-dim/30" : "border-border bg-bg-elevated"
              }`}
            >
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-fg-subtle">
                {w.here ? "You are here" : "Not this screen"}
              </p>
              <p className="mt-1 font-display text-xl font-semibold">{w.name}</p>
              <p className="mt-2 text-sm text-fg-muted">{w.job}</p>
            </li>
          ))}
        </ul>

        <div className="flex flex-wrap gap-2">
          <Button asChild className="min-h-11">
            <Link to="/play">Play the coupon</Link>
          </Button>
          <Button asChild variant="secondary" className="min-h-11">
            <Link to="/groks">Private office team</Link>
          </Button>
          <Button asChild variant="outline" className="min-h-11">
            <a
              href="https://github.com/EverettNC/THEATHANOR/blob/main/docs/without-regret/ANCHOR.md"
              target="_blank"
              rel="noreferrer"
            >
              Canon on Central Lab
            </a>
          </Button>
        </div>

        <p className="max-w-2xl text-xs leading-relaxed text-fg-muted">
          This Build box is not your Mac. Doctor’s NVIDIA Super does not automatically light
          this office. Live line here is NVIDIA only — no Grok key. Do not paste keys in chat.
        </p>
      </div>
    </AppShell>
  );
}
