/**
 * Intelligence racks — copied from the live stack at :3000
 * (THE-CHRISTMAN-AI-COMPOUND · June 2026 orchestrated core).
 * Empty racks stay empty. Names come from the stack, not invention.
 */

import { COMPOUND_BLUEPRINTS, type CompoundBlueprint } from "@/lib/fleet/compound-roster";

export type IntelSpecialty = {
  id: string;
  label: string;
  short: string;
  /** Match recorded blueprint.division text. */
  match: RegExp;
};

/**
 * Top-to-bottom racks as they appear on localhost:3000.
 * Psych · Addiction · Oncology & Neurology · Gynecology
 * plus the source / guardian / care bands above the specialist fold.
 */
export const INTEL_SPECIALTIES: IntelSpecialty[] = [
  {
    id: "source",
    label: "CHRISTMAN_MIND · The Source",
    short: "Pistis · Dike · Juno Moneta · Metis · Chiron · Asklepios",
    match: /source & origin|constance care|counsel layer/i,
  },
  {
    id: "security",
    label: "Governance & Security",
    short: "Riley · Guardian · CSS · HNDL · Peekaboo",
    match: /truth architect|security layer|harvest now|unredaction|css axiom|law of the land/i,
  },
  {
    id: "guardians",
    label: "The Guardian Layer",
    short: "Virtus · Aegis · TCAP Custody · Brockston",
    match: /guardian|sovereign architecture|identity & auth|being router/i,
  },
  {
    id: "care",
    label: "Care beings & platforms",
    short: "AlphaVox · AlphaWolf · Inferno · Sierra · Seraphina · Eruptor · Endo twins · Carbon Liaison",
    match: /clinical care specialist/i,
  },
  {
    id: "psych",
    label: "Psych Division",
    short: "Clinical psychiatry, neuro-cognition, psychology, trauma recovery",
    match: /neuro-cognitive|neuro-behavioral|affective|stackmind sovereign division captain|christman laws/i,
  },
  {
    id: "addiction",
    label: "Addiction Division",
    short: "Chemical / substance-side · behavioral / relationship / tech",
    match: /addiction/i,
  },
  {
    id: "oncology",
    label: "Oncology & Neurology Division",
    short: "Cellular-side · virology / pathogen-side",
    match: /oncology|virology/i,
  },
  {
    id: "gynecology",
    label: "Gynecology Division",
    short: "Obstetric, maternal-fetal & gynecological pathology",
    match: /gynecol|maternal|obstetric/i,
  },
];

export function getSpecialty(id: string | undefined): IntelSpecialty | undefined {
  return INTEL_SPECIALTIES.find((s) => s.id === id);
}

export function blueprintsInSpecialty(id: string): CompoundBlueprint[] {
  const spec = getSpecialty(id);
  if (!spec) return [];
  return COMPOUND_BLUEPRINTS.filter((b) => spec.match.test(b.division));
}

/** Also pin care-band beings whose division string is "Clinical Care Specialist Node". */
export function clipSpecialties(text: string): IntelSpecialty[] {
  const hay = text.toLowerCase();
  return INTEL_SPECIALTIES.filter((s) => {
    if (s.id === "psych") {
      return /psych|dupage|yellow zone|trauma|ptsd|affective|sleep|dream|grief/.test(hay);
    }
    if (s.id === "addiction") return /addiction|substance|opioid|alcohol|nicotine/.test(hay);
    if (s.id === "oncology") return /oncolog|cancer|tumor|virolog|pathogen|viral/.test(hay);
    if (s.id === "gynecology") return /gynecol|maternal|obstetric/.test(hay);
    if (s.id === "care") {
      return /alphavox|alphawolf|inferno|sierra|nonverbal|aac|dementia|pulse tether/.test(hay);
    }
    if (s.id === "guardians") return /aegis|virtus|brockston|guardian layer/.test(hay);
    if (s.id === "security") return /hndl|harvest now|riley|peekaboo|css axiom/.test(hay);
    if (s.id === "source") return /christman_mind|constance|chiron|asklepios|metis|pistis/.test(hay);
    return s.match.test(hay);
  });
}
