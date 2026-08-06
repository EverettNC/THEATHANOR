import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import type { Expert } from "@/lib/research/experts";
import { ReadButton } from "@/components/research/read-aloud";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const accentRing: Record<string, string> = {
  accent: "from-accent/25 to-transparent",
  warn: "from-warn/20 to-transparent",
  info: "from-info/20 to-transparent",
  success: "from-success/20 to-transparent",
};

const badgeVariant: Record<string, "accent" | "warn" | "info" | "success" | "default"> = {
  accent: "accent",
  warn: "warn",
  info: "info",
  success: "success",
};

export function ExpertCard({ expert, compact }: { expert: Expert; compact?: boolean }) {
  const speech = [
    `${expert.name}, ${expert.title}.`,
    expert.summary,
    `Focus areas: ${expert.focus.join(". ")}.`,
  ].join(" ");

  return (
    <Card className="group relative overflow-hidden transition-[border-color,background-color] hover:border-border-strong hover:bg-surface-hover">
      <div
        className={cn(
          "pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b opacity-80",
          accentRing[expert.accent] ?? accentRing.accent,
        )}
        aria-hidden
      />
      <CardHeader className="relative">
        <div className="flex items-start gap-3">
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-border bg-bg-elevated text-sm font-semibold tracking-tight"
            aria-hidden
          >
            {expert.initials}
          </div>
          <div className="min-w-0">
            <CardTitle className="text-[15px]">{expert.name}</CardTitle>
            <CardDescription className="mt-0.5 text-xs">{expert.title}</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="relative space-y-4">
        {!compact && (
          <p className="text-sm leading-relaxed text-fg-muted">{expert.summary}</p>
        )}
        <div className="flex flex-wrap gap-1.5">
          {expert.focus.slice(0, compact ? 2 : 4).map((f) => (
            <Badge key={f} variant={badgeVariant[expert.accent] ?? "default"}>
              {f}
            </Badge>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <ReadButton
            text={speech}
            label={expert.name}
            expertId={expert.id}
            actionLabel="Speak"
          />
          <Button asChild variant="secondary" size="sm" className="min-h-10">
            <Link to="/research" search={{ expert: expert.id, mode: "solo" }}>
              Consult
              <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
