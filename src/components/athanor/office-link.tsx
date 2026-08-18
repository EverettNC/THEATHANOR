import { Link } from "@tanstack/react-router";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ReadButton } from "@/components/research/read-aloud";

export function OfficeLink() {
  return (
    <Card className="border-amber/40 bg-panel">
      <CardContent className="space-y-3 p-4 md:p-5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="warn">Attached</Badge>
          <Badge variant="accent">Division · not a guest</Badge>
        </div>
        <h2 className="font-display text-lg font-semibold text-fg">
          Without Regret · QEJC
        </h2>
        <p className="text-sm leading-relaxed text-fg-2">
          Everett’s desk is on this lab. Quantum Entangled Joint Compressors live in
          Without Regret. Public locker is EverettNC/QEJC. Same conductor. Same Mac.
          The sandbox was never merged over Doctor’s code — the rooms are linked.
        </p>
        <p className="text-xs leading-relaxed text-fg-subtle">
          Internal. Pair coupon first. K empty. No invented numbers. Public share
          locked until it repeats.
        </p>
        <div className="flex flex-wrap gap-2">
          <ReadButton
            text="Without Regret is attached to Central Lab. It is a division of Athanor. QEJC is on Everett’s desk. Same conductor. Not a guest. Not The Floor."
            label="QEJC attachment"
            actionLabel="Read"
          />
          <Button asChild size="sm" variant="accent">
            <Link to="/without-regret">Open the desk</Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
