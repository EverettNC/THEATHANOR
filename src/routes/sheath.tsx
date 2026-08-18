import { createFileRoute, Link } from "@tanstack/react-router";
import { pageHead } from "@/lib/athanor/page-title";
import { pageHead } from "@/lib/athanor/page-title";
import { AthanorShell } from "@/components/athanor/shell";
import { BaySheath } from "@/components/sheath/bay-sheath";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { SHEATH_META } from "@/lib/sheath/architecture";

export const Route = createFileRoute("/sheath")({
  ...pageHead("The Sheath"),
  component: SheathPage,
});

function SheathPage() {
  return (
    <AthanorShell>
      <div className="space-y-6">
        <header className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Badge variant="warn">Spec A · Mind housing</Badge>
            <Badge variant="accent">Physical firewall</Badge>
          </div>
          <h1 className="font-display text-3xl font-bold text-fg md:text-4xl">
            {SHEATH_META.name}
          </h1>
          <p className="max-w-3xl text-sm leading-relaxed text-fg-muted md:text-base">
            Air-gapped, shock-absorbing, dielectric housing engineered to isolate and protect the
            autonomous AI intelligence core from physical destruction, kinetic trauma, and
            hardware-level malware. Master command layer and physical firewall — completely
            decoupling mind from body. Sovereign umbrella above the frame — not the robot.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button asChild size="sm" variant="accent">
              <Link to="/lab">Score a part in Product Lab</Link>
            </Button>
            <Button asChild size="sm" variant="secondary">
              <Link to="/integration">Test marriage in Integration</Link>
            </Button>
            <Button asChild size="sm" variant="secondary">
              <Link
                to="/research"
                search={{
                  q: "The Connective Sheath air-gap triad: PMMA optical, PVDF acoustic, Planar Litz magnetic. How does zero-trust isolation protect the AI core from chassis malware and kinetic trauma?",
                  mode: "team",
                }}
              >
                Consult Intelligence
              </Link>
            </Button>
            <Button asChild size="sm" variant="ghost">
              <Link to="/stardust">View Stardust body</Link>
            </Button>
          </div>
        </header>

        <Card className="border-amber/25 bg-amber-dim/20">
          <CardContent className="space-y-1 p-4 text-sm leading-relaxed text-fg-2">
            <p className="font-semibold text-amber">Compound law</p>
            <p>
              The Sheath houses the intelligence. Robotics / Stardust is the body. They meet only
              across the multi-modal air-gap. A1 dimensional discipline (cervical siting, bare
              shoulders) remains locked for kinetic longevity.
            </p>
          </CardContent>
        </Card>

        <BaySheath />
      </div>
    </AthanorShell>
  );
}
