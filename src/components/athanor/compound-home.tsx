import { Link } from "@tanstack/react-router";
import { Bot, GraduationCap, HeartHandshake, Mic, Users } from "lucide-react";
import { ProductLabDesk } from "@/components/athanor/product-lab-desk";
import { LabBreakdown } from "@/components/athanor/lab-breakdown";
import { OfficeLink } from "@/components/athanor/office-link";
import { namedCount } from "@/lib/fleet/roster";

const SIDE_DOORS = [
  { to: "/robotics" as const, label: "Robotics", icon: Bot },
  { to: "/research" as const, label: "Research", icon: HeartHandshake },
  { to: "/fleet" as const, label: "Fleet", icon: Users },
  { to: "/train" as const, label: "Train", icon: GraduationCap },
  { to: "/voices" as const, label: "Hands-free", icon: Mic },
];

export function CompoundHome() {
  const recorded = namedCount();

  return (
    <div className="space-y-8">
      <LabBreakdown here="central" />
      <OfficeLink />
      <ProductLabDesk central />

      <nav aria-label="Other rooms" className="flex flex-wrap gap-2 border-t border-line pt-4">
        {SIDE_DOORS.map(({ to, label, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-line bg-panel px-3 text-sm text-fg-2 hover:border-line-2 hover:bg-panel-2 hover:text-fg"
          >
            <Icon className="h-3.5 w-3.5 text-fg-subtle" aria-hidden />
            {label}
            {to === "/fleet" ? ` · ${recorded}` : ""}
          </Link>
        ))}
      </nav>
    </div>
  );
}
