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
    "A completely decentralized, pneumatically driven robotic body that operates without a central computational nervous system. Commands and power arrive across the Sheath’s material air-gap (dielectric spacing — not free-float maglev; magnets assist power/command only). Built for biological-level dexterity and trauma-aware physical interaction with zero single points of mechanical failure.",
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
    title: "Stardust Micro-Node Matrix",
    short: "Decentralized command",
    body: "Traditional robotics rely on heavy, centralized servo trunks. This chassis replaces that bottleneck with thousands of passive micro-nodes distributed evenly throughout the physical frame.",
    bullets: [
      "Passive transponder receivers — chip + antenna, no node battery (RFID / NFC class)",
      "COTS size class: Murata 1.25 mm brick · HID glass Ø 1.4 × 8 mm · ceramic puck. Survey in docs/stardust/TRANSPONDER_COTS_SURVEY.md",
      "Operate −40…+85 °C for a care chassis. 200–250 °C is survival/cast, not the working read",
      "Wake only under Sheath field. Valves / muscle are a separate pillar. Do not collapse node into compressor",
    ],
  },
  {
    id: "pneumatics",
    title: "Distributed Micro-Pneumatics",
    short: "The muscle",
    body: "Proximity principle: things that collaborate sit shoulder-to-shoulder. Actuation is driven by localized mini-compressors at articulation points — not a central industrial air trunk.",
    bullets: [
      "Vascular resilience: crush an arm → remaining zones stay operational",
      "Acoustic preservation: compressors fire only for the exact mm of needed motion",
      "Near-silent operation protects the core’s acoustic sensors across the gap",
    ],
  },
  {
    id: "soft-touch",
    title: "Biological Soft-Touch Dynamics",
    short: "Trauma-aware limbs",
    body: "Electric servos are inherently rigid and dangerous in clinical contact. Compressed air naturally compresses — spongy, shock-absorbing resistance built into the limbs.",
    bullets: [
      "Kinetic yield under patient or load shift",
      "Organic-muscle-like give instead of stripping gears",
      "Safe physical interaction by material physics, not only software limits",
    ],
  },
  {
    id: "tactile",
    title: "Bi-Directional Tactile Feedback",
    short: "AlphaWolf sensory gloves",
    body: "The chassis feels physical interactions and returns data across the air-gap without compromising the hardware firewall. PVDF filaments in peripheral sensory gloves flex under touch.",
    bullets: [
      "Micro-voltage from PVDF flex → high-frequency acoustic pulse",
      "Acoustic return to The Sheath — zero exposed wiring into the core",
      "Granular pressure (e.g. handshake) readable by the isolated AI",
    ],
  },
];

export const STARDUST_ZONES = [
  { id: "neck", label: "Cervical mount", note: "Sheath interface · kinetic smooth zone" },
  { id: "torso", label: "Torso matrix", note: "Micro-node density · baseline tension" },
  { id: "arm-l", label: "Left arm", note: "Localized compressors · vascular isolate" },
  { id: "arm-r", label: "Right arm", note: "Localized compressors · vascular isolate" },
  { id: "hand-l", label: "Left glove", note: "AlphaWolf PVDF tactile return" },
  { id: "hand-r", label: "Right glove", note: "AlphaWolf PVDF tactile return" },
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
      use: "Zone micro-compressor + isolation valves (crush-arm vascular isolate)",
      alt: "Per-joint compressor only if zone mass fails the envelope",
    },
    {
      slot: "Muscle",
      use: "Platinum-cure silicone bladder Shore A20–A30 under braided McKibben",
      alt: "Shore A40 + bellows / rolling diaphragm on coarse DOF",
    },
    {
      slot: "Valve / control",
      use: "Local pressure loop + PWM / proportional valve (Festo / Clippard class)",
      alt: "Bang-bang + pressure deadband if proportional lead time blocks the article",
    },
    {
      slot: "Safety",
      use: "Fail-closed HOLD on Sheath carrier drop · physical air-yield at contact",
      alt: "Zone bleed-to-safe if HOLD would trap force near a person",
    },
    {
      slot: "Power",
      use: "Body-side rail only. Muscle is not on Sheath LTO.",
      alt: "Zone capacitive buffer if compressor inrush trips the edge rail",
    },
    {
      slot: "Duty",
      use: "Fire-for-mm only — no idle roar against Sheath mics",
      alt: "Burst off-cycle from acoustic listening windows",
    },
  ],
  survey: [
    "Mini diaphragm / linear free-piston compressor: Parker · Nitto · alt Thomas / SMC mini",
    "Proportional valve: Festo VEMD-class · Clippard SCPV / EVP · alt SMC / Parker",
    "Isolation valve: SMC / Festo / Clippard on/off class",
    "Tube + push-to-connect: standard OD, no custom manifold until this zone coupons",
    "Bladder: medical / platinum-cure silicone family (Smooth-On / Wacker class)",
  ],
  stillOpen: [
    "No BOM-locked manufacturer part number",
    "No measured pressure, flow, force, or duty",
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
] as const;
