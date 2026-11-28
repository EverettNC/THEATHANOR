/**
 * Stardust Chassis & Pneumatic Matrix — physical execution layer.
 * Completely decentralized. No central computational nervous system.
 * Receives command/power only across absolute physical air-gap from The Sheath.
 */

export const STARDUST_META = {
  name: "Stardust Chassis & Pneumatic Matrix",
  role: "Physical execution layer",
  mandate: "It has to work in the real world. Reality over theory.",
  summary:
    "A completely decentralized, pneumatically driven robotic body that operates without a central computational nervous system. Commands and power arrive across the Sheath’s dielectric material air-gap. Built with braided silicone McKibben muscles, pre-charged zone air accumulators, a pelvic maglev balance core, hollow heat/RF conduits, and Parylene C wet-care sealing for trauma-aware assistive care with zero single points of mechanical failure.",
  tagline: "Heavy-metal resilience meets trauma-aware precision.",
} as const;

export interface StardustPillar {
  id: string;
  title: string;
  short: string;
  body: string;
  bullets: string[];
}

export const STARDUST_PILLARS: StardustPillar[] = [
  {
    id: "micro-nodes",
    title: "Stardust Micro-Node Matrix & Three-Stage Trigger",
    short: "Decentralized command",
    body: "Replaces centralized servo trunks with passive micro-nodes and capacitive residual energy threads distributed evenly through the frame. Quantum/crystalline readout acts strictly as a frequency-selective trigger—never a power source—gating capacitive pulses into the diamond + LiNbO3 piezo valve layer.",
    bullets: [
      "Passive transponder receivers + capacitive residual energy threads (baseline tension + valve gain)",
      "Three-stage chain: Diamond NV / qubit trigger → capacitive pulse → LiNbO3 piezo translation → PWM fail-closed valve",
      "COTS size class for Lab #46 survey: Murata 1.25 mm brick · HID glass Ø 1.4 × 8 mm · ceramic puck (docs/stardust/TRANSPONDER_COTS_SURVEY.md)",
      "Wake only under Sheath field. Valves / muscle are a separate pillar. Do not collapse node into compressor",
    ],
  },
  {
    id: "pneumatics",
    title: "Distributed Micro-Pneumatics & Zone Accumulators",
    short: "QEJC-01 muscle & burst reserve",
    body: "Proximity principle: localized mini-diaphragm compressor pairs and pre-charged air accumulator packs sit directly at articulation zones—eliminating central air trunks, chest pumps, and hydraulics.",
    bullets: [
      "Pre-charged zone accumulator compartments (Big Boy B) deliver instant burst force for bathing slip catches, meltdown containment, or split-second deflection",
      "Vascular resilience: crush an arm → isolation valves seal the zone; remaining zones stay operational",
      "Fail-closed HOLD on Sheath FM carrier drop or pair asymmetry (zero drop, zero drift)",
      "Near-silent fire-for-mm duty protects the core’s acoustic sensors across the gap",
    ],
  },
  {
    id: "soft-touch",
    title: "Biological Soft-Touch & Wet-Care Barrier",
    short: "Trauma-aware limbs",
    body: "Electric servos are rigid and hydraulics leak. Braided platinum-cure silicone (Shore A20–A30) McKibben bundles yield naturally under air compression, sealed with vapor-deposited Parylene C for safe bathing and dementia care.",
    bullets: [
      "Physical air-yield on contact prevents bruising and skin tears during quadriplegic, ALS, dementia, and nonverbal care",
      "Vapor-deposited Parylene C (microns thick) seals the capacitive/piezoresistive lattice beneath the outer silicone skin",
      "Non-conductive, non-magnetic, minimal dielectric loss — preserves RF drive and touch sensing in wet/bathing transfers",
    ],
  },
  {
    id: "core-hollows",
    title: "Pelvic Maglev Core & Biomimetic Hollow Chassis",
    short: "Agility, RF bridge & heat path",
    body: "A contactless magnetically levitated flywheel sits at the pelvic center of mass while hollow structural members ('pterodactyl-bone' conduits) carry frequency and route waste heat out of the body.",
    bullets: [
      "Pelvic maglev flywheel acts as a Control Moment Gyroscope for transient dynamic balance and agility",
      "Generates an internal magnetic envelope helping control frequencies bridge across joint gaps without wire harnesses",
      "Hollow structural conduits maximize strength-to-weight ratio and route process heat to charge nodes/QEJC before exhausting (path locked; conversion mechanism OPEN — do not lock TEGs)",
    ],
  },
  {
    id: "tactile",
    title: "Bi-Directional Tactile & 5-Sense Preponderance",
    short: "Seraphina & offline sensory edge",
    body: "The chassis feels physical interactions via the capacitive/PVDF lattice and returns acoustic pulses across the air-gap with zero copper into the core. Action is gated by multi-sensory preponderance across all five offline senses.",
    bullets: [
      "Seraphina two-way tactile loop: reads grip tension/micro-tremors while delivering a calming physical heartbeat tick",
      "Full offline sensory edge: OpenSmell (proven VOCs), Lucent (C++ cornea + MedGemma 1.5 4B pure C++), Corti (silicon cochlea), Christman Sound (custom C DSP + nonverbal acoustic engine)",
      "Preponderance rule: no single-input crisis decisions; the ear measures and never votes on valence",
      "AlphaWolf (dementia/Alzheimer’s) and AlphaVox (nonverbal autistic youth) deploy on the same air-gapped Sheath architecture",
    ],
  },
];

export const STARDUST_ZONES = [
  { id: "neck", label: "Cervical mount", note: "Sheath interface · dielectric air-gap · kinetic smooth zone" },
  { id: "torso", label: "Torso & pelvic core", note: "Micro-node matrix · pelvic maglev flywheel · hollow heat/RF conduits" },
  { id: "arm-l", label: "Left arm", note: "QEJC-01 pair · zone air accumulator · vascular isolate" },
  { id: "arm-r", label: "Right arm", note: "QEJC-01 pair · zone air accumulator · vascular isolate" },
  { id: "hand-l", label: "Left glove", note: "Seraphina PVDF/capacitive tactile return · Parylene C barrier" },
  { id: "hand-r", label: "Right glove", note: "Seraphina PVDF/capacitive tactile return · Parylene C barrier" },
] as const;

export type StardustZoneId = (typeof STARDUST_ZONES)[number]["id"];

/**
 * First article the lab can actually build: one left-arm zone.
 * Locked forks are architecture / COTS class. No invented MPN or measured bar.
 */
export const STARDUST_FIRST_ARTICLE = {
  id: "fa-arm-l",
  partNumber: "STARDUST-FA-ARM-L",
  name: "First article · Left-arm zone",
  zone: "arm-l" as StardustZoneId,
  zoneLabel: "Left arm",
  role: "One care-contact limb zone — not the full chassis, not Sheath.",
  honesty:
    "Design targets and class shortlist only. Empirical 0 until a coupon exists. No locked MPN.",
  locked: [
    {
      slot: "Topology",
      use: "Zone micro-compressor + pre-charged air accumulator + isolation valves (crush-arm vascular isolate)",
      alt: "Per-joint QEJC-01 pair (Drawing 001 slot) once K acceptance repeats",
    },
    {
      slot: "Muscle",
      use: "Platinum-cure silicone bladder Shore A20–A30 under braided McKibben",
      alt: "Shore A40 + bellows / rolling diaphragm on coarse DOF",
    },
    {
      slot: "Moisture barrier",
      use: "Vapor-deposited Parylene C over capacitive/piezoresistive lattice + outer silicone skin",
      alt: "Conformal silicone-only seal for dry-bench coupon 0",
    },
    {
      slot: "Valve / control",
      use: "Local pressure loop + PWM proportional fail-closed valve (diamond + LiNbO3 piezo translation target; Festo / Clippard shape class)",
      alt: "Bang-bang + pressure deadband if proportional lead time blocks the bench article",
    },
    {
      slot: "Safety",
      use: "Fail-closed HOLD on Sheath carrier drop · physical air-yield at contact · 5-sense preponderance gating",
      alt: "Zone bleed-to-safe if HOLD would trap force near a person",
    },
    {
      slot: "Power",
      use: "Body-side rail + capacitive energy threads. Muscle is not on Sheath LTO.",
      alt: "Zone capacitive buffer if compressor inrush trips the edge rail",
    },
    {
      slot: "Duty",
      use: "Fire-for-mm only — no idle roar against Sheath mics",
      alt: "Burst off-cycle from acoustic listening windows",
    },
  ],
  survey: [
    "Mini diaphragm / linear free-piston compressor (shape class): Parker · Nitto · alt Thomas / SMC mini",
    "Proportional valve (shape class): Festo VEMD-class · Clippard SCPV / EVP · alt SMC / Parker",
    "Isolation valve: SMC / Festo / Clippard on/off class",
    "Tube + push-to-connect: standard OD, no custom manifold until this zone coupons",
    "Bladder & wet barrier: platinum-cure silicone Shore A20–A30 (Smooth-On / Wacker class) + Parylene C vapor coat",
  ],
  stillOpen: [
    "No BOM-locked manufacturer part number",
    "No measured pressure, flow, force, or duty",
    "Heat-to-electric conversion mechanism in hollow chassis remains OPEN (no locked TEGs)",
    "Datasheets not in hand",
    "Which exact tube OD / voltage class (12 V vs 24 V) waits on the compressor sheet",
  ],
} as const;

/** Productions Everett dropped 2026-08-16 — full quality on disk, play in-room. */
export const STARDUST_REEL = [
  {
    id: "facialrec",
    src: "/media/stardust/reel/facialrec.mp4",
    poster: "/media/stardust/posters/facialrec.jpg",
    title: "Facial rec · silicon layer",
    note: "Matan Grinberg · green-screen silicon mesh. First stage of structure recreation.",
    seconds: 15,
  },
  {
    id: "siliconmata",
    src: "/media/stardust/reel/siliconmata.mp4",
    poster: "/media/stardust/posters/siliconmata.jpg",
    title: "Silicon Mata",
    note: "Same silicon layer, closer. Geometry lock on face and knit.",
    seconds: 6,
  },
  {
    id: "faviimatan",
    src: "/media/stardust/reel/faviimatan.mp4",
    poster: "/media/stardust/posters/faviimatan.jpg",
    title: "Stardust recreating structure",
    note: "Point cloud → wireframe → low-poly → carbon identity. How fast the structure comes back.",
    seconds: 10,
  },
  {
    id: "matannff",
    src: "/media/stardust/reel/matannff.mp4",
    poster: "/media/stardust/posters/matannff.jpg",
    title: "Matan · face geometry stages",
    note: "Geometry already done. Stages Everett walked.",
    seconds: 10,
  },
  {
    id: "matanfre",
    src: "/media/stardust/reel/matanfre.mp4",
    poster: "/media/stardust/posters/matanfre.jpg",
    title: "Matan · face geometry (free)",
    note: "Same pipeline, second cut.",
    seconds: 10,
  },
  {
    id: "congratualjenni",
    src: "/media/stardust/reel/congratualjenni.mp4",
    poster: "/media/stardust/posters/congratualjenni.jpg",
    title: "Celebrating the builders · Nebius",
    note: "Jennifer Werthwein · Founding GTM · Switzerland. Compute for AI natives.",
    seconds: 6,
  },
  {
    id: "nodesactivechassis",
    src: "/media/stardust/reel/nodesactivechassis.mp4",
    poster: "/media/stardust/posters/nodesactivechassis.jpg",
    title: "Nodes active · chassis",
    note: "Full-body micro-node matrix. No central servo trunk. Sheath FM field. Schematic numbers are diagram, not measured.",
    seconds: 10,
  },
  {
    id: "moobbyytt",
    src: "/media/stardust/reel/moobbyytt.mp4",
    poster: "/media/stardust/posters/moobbyytt.jpg",
    title: "Micro-node matrix · full figure",
    note: "Decentralized chassis · exploded layers · FM tension map.",
    seconds: 10,
  },
  {
    id: "matrixcloser",
    src: "/media/stardust/reel/matrixcloser.mp4",
    poster: "/media/stardust/posters/matrixcloser.jpg",
    title: "Micro-node matrix · push in",
    note: "Same full figure, camera moving in past the exploded layers. Schematic numbers are diagram, not measured.",
    seconds: 6,
  },
  {
    id: "celebratingbuilders",
    src: "/media/stardust/reel/celebratingbuilders.mp4",
    poster: "/media/stardust/posters/celebratingbuilders.jpg",
    title: "Celebrating the builders",
    note: "To every developer still showing up. Inception energy · developers · Tavily · Nebius.",
    seconds: 26,
  },
] as const;
