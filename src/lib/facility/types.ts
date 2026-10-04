/** Facility types. Type-only, so tests can load this under plain node. */
import type { ClientFacing, FleetWing } from "@/lib/fleet/roster";

export type { ClientFacing, FleetWing };

/** The slice of a NamedBeing the facility needs. A NamedBeing satisfies it. */
export type FacilityBeing = {
  id: string;
  name: string;
  role: string;
  wing: FleetWing;
  clientFacing: ClientFacing;
};
