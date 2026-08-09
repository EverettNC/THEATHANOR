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
      "Passive execution — no internal power banks on nodes",
      "Microscopic receivers + pneumatic valves wake only under Sheath FM magnetic field",
      "Capacitive apportionment: residual discharge becomes baseline mechanical tension, not ground dump",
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
