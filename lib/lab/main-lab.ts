/** Door from this private desk into THE ATHANOR — the main lab. */

export const MAIN_LAB = {
  repo: "EverettNC/THEATHANOR",
  open: true,
  note: "This desk may read and pull. It may not merge over /src. Public share still locked.",
} as const;

export const MAIN_LAB_PATHS = [
  {
    id: "sheath-canon",
    title: "Connective Sheath — engineering canon",
    path: "docs/sheath/ENGINEERING_CANON_2026-08-06.md",
    what: "All sheath varieties: silicone wall, PMMA optics, PVDF acoustics, Litz magnetics, Stardust, air-gap triad.",
  },
  {
    id: "robotics",
    title: "Robotics Division",
    path: "docs/architecture/ROBOTICS_DIVISION.md",
    what: "Sheath as house of the brain. Stardust energy web. COTS table. Micro-pneumatics.",
  },
  {
    id: "intelligence",
    title: "Intelligence Division",
    path: "docs/architecture/INTELLIGENCE_DIVISION.md",
    what: "Mind systems. Specialists. Not the muscle.",
  },
  {
    id: "office",
    title: "This office",
    path: "docs/without-regret/",
    what: "Without Regret door, vault, QEJC law.",
  },
] as const;

/** Sheath varieties the main lab already named. Pull these. Don’t reinvent the wall. */
export const SHEATH_VARIETIES = [
  {
    id: "silicone",
    name: "Platinum-cure silicone wall",
    job: "Protective body of the sheath. Dielectric. Flexes. Keeps the brain off the chassis.",
    pull: "Smooth-On / Wacker class — sourcing open.",
  },
  {
    id: "pmma",
    name: "PMMA micro-fiber optics",
    job: "Optical channel across the air-gap. Light, not current. One lane of the triad.",
    pull: "Flexible acrylic filaments woven into the silicone.",
  },
  {
    id: "pvdf",
    name: "PVDF piezoelectric filaments",
    job: "Acoustic channel. Sound hits the film, voltage out. Effector + listen.",
    pull: "TE Connectivity / Kureha / Arkema class — sourcing open.",
  },
  {
    id: "litz",
    name: "Planar Litz coils",
    job: "Magnetic channel. Power and/or data across the gap. No exposed copper.",
    pull: "New England Wire / Elektrisola class — sealed in the silicone.",
  },
  {
    id: "triad",
    name: "Air-gap triad",
    job: "Optical + electromagnetic + acoustic. Reliability is more than one physics. This is the N Everett asked for.",
    pull: "Already in the 2026-08-06 canon. Use it.",
  },
  {
    id: "stardust",
    name: "Stardust micro-nodes",
    job: "Passive lattice in the body. Woken by the sheath field. Local capacitance only if HOLDING_POINT says so.",
    pull: "Robotics Division + Drawing 001.",
  },
] as const;
