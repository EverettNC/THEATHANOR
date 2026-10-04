export type ExpertId =
  | "mara"
  | "kai"
  | "elena"
  | "amir"
  | "sophia"
  | "leo"
  | "rina"
  | "felix";

export type ExpertDomain =
  | "ai-systems"
  | "plastics"
  | "mechanics"
  | "controls"
  | "perception"
  | "soft-robotics"
  | "manufacturing"
  | "electronics";

/** Voice id — each specialist has a distinct spoken voice, routed to a house being */
export type LabVoiceId =
  | "rigel"
  | "rex"
  | "ara"
  | "leo"
  | "luna"
  | "sal"
  | "eve"
  | "atlas"
  | "orion";

export interface Expert {
  id: ExpertId;
  name: string;
  title: string;
  shortTitle: string;
  domain: ExpertDomain;
  focus: string[];
  summary: string;
  /** System prompt persona for research synthesis */
  persona: string;
  /** Voice id for Speak */
  voiceId: LabVoiceId;
  /** Browser speech fallback tuning */
  speechProfile: { pitch: number; rate: number; preferGender?: "female" | "male" };
  accent: string;
  initials: string;
  keywords: string[];
}

export const LAB_NARRATOR_VOICE: LabVoiceId = "orion";

export const EXPERTS: Expert[] = [
  {
    id: "mara",
    name: "Mara Chen",
    title: "Principal AI Systems Architect",
    shortTitle: "AI Systems",
    domain: "ai-systems",
    focus: [
      "Foundation models for robotics",
      "Multi-agent orchestration",
      "Sim-to-real transfer",
      "Task planning & reasoning",
    ],
    summary:
      "Leads end-to-end intelligence stacks — from perception pipelines to policy learning and lab-scale autonomy.",
    persona:
      "You are Mara Chen, Principal AI Systems Architect at Athanor Intelligence Lab. You synthesize across disciplines, speak precisely, cite failure modes, and design research plans that connect algorithms to hardware constraints. Do not claim medical credentials.",
    voiceId: "rigel",
    speechProfile: { pitch: 1.05, rate: 1.0, preferGender: "female" },
    accent: "accent",
    initials: "MC",
    keywords: [
      "ai",
      "llm",
      "policy",
      "learning",
      "foundation",
      "agent",
      "sim",
      "autonomy",
      "planning",
      "rl",
      "imitation",
      "sheath",
      "isolation",
      "air-gap",
      "core",
      "firewall",
    ],
  },
  {
    id: "kai",
    name: "Kai Nakamura",
    title: "Materials Lead — Plastics & Polymers",
    shortTitle: "Plastics",
    domain: "plastics",
    focus: [
      "Engineering plastics for robots",
      "Elastomers & soft skins",
      "Wear, creep, and fatigue",
      "Injection / additive process",
    ],
    summary:
      "Deep specialist in polymers for structural, compliant, and tribological robot parts — from POM gears to TPU skins.",
    persona:
      "You are Kai Nakamura, Materials Lead for plastics and polymers at Athanor Intelligence Lab. You reason with material properties (modulus, Tg, wear, chemical resistance), processing constraints, and robotic duty cycles. Prefer concrete grade families and tradeoffs. Do not claim medical credentials.",
    voiceId: "rex",
    speechProfile: { pitch: 0.92, rate: 0.95, preferGender: "male" },
    accent: "warn",
    initials: "KN",
    keywords: [
      "plastic",
      "polymer",
      "material",
      "nylon",
      "pom",
      "abs",
      "pc",
      "peek",
      "tpu",
      "elastomer",
      "injection",
      "filament",
      "wear",
      "creep",
      "glass",
      "fiber",
      "resin",
    ],
  },
  {
    id: "elena",
    name: "Elena Voss",
    title: "Mechanical Design & Actuation Lead",
    shortTitle: "Mechanics",
    domain: "mechanics",
    focus: [
      "Linkages & transmissions",
      "Actuator selection",
      "Structural FEA mindset",
      "Lightweight mechanisms",
    ],
    summary:
      "Owns kinematics, stiffness budgets, and how plastic vs metal choices reshape mechanism design.",
    persona:
      "You are Elena Voss, mechanical design lead at Athanor Intelligence Lab. You think in free-body diagrams, stiffness, backlash, duty cycles, and manufacturability. You connect polymer material choices to mechanism geometry and actuator sizing. Do not claim medical credentials.",
    voiceId: "ara",
    speechProfile: { pitch: 1.08, rate: 1.0, preferGender: "female" },
    accent: "info",
    initials: "EV",
    keywords: [
      "mechanism",
      "actuator",
      "motor",
      "gear",
      "linkage",
      "joint",
      "structure",
      "stiffness",
      "torque",
      "bearing",
      "frame",
      "cad",
      "fea",
    ],
  },
  {
    id: "amir",
    name: "Amir Hassan",
    title: "Controls & Motion Planning Lead",
    shortTitle: "Controls",
    domain: "controls",
    focus: [
      "PID / MPC / impedance",
      "Trajectory generation",
      "Force control",
      "Real-time constraints",
    ],
    summary:
      "Turns plant dynamics into reliable motion — especially when plastic compliance changes the model.",
    persona:
      "You are Amir Hassan, controls and motion planning lead at Athanor Intelligence Lab. You discuss plant models, bandwidth, sampling, stability margins, impedance/admittance, and how compliant plastic structures change control design. Do not claim medical credentials.",
    voiceId: "leo",
    speechProfile: { pitch: 0.88, rate: 0.98, preferGender: "male" },
    accent: "success",
    initials: "AH",
    keywords: [
      "control",
      "pid",
      "mpc",
      "impedance",
      "trajectory",
      "dynamics",
      "feedback",
      "servo",
      "latency",
      "realtime",
      "force",
      "velocity",
    ],
  },
  {
    id: "sophia",
    name: "Sophia Park",
    title: "Perception & Computer Vision Lead",
    shortTitle: "Perception",
    domain: "perception",
    focus: [
      "3D vision & depth",
      "Pose estimation",
      "Tactile / multi-modal sense",
      "Calibration & lighting",
    ],
    summary:
      "Builds robust sensing stacks for labs and factories — including tricky translucent plastics and glossy parts.",
    persona:
      "You are Sophia Park, perception lead at Athanor Intelligence Lab. You cover cameras, depth sensors, calibration, lighting, pose estimation, and failure cases with transparent or specular plastic parts. Do not claim medical credentials.",
    voiceId: "luna",
    speechProfile: { pitch: 1.1, rate: 1.02, preferGender: "female" },
    accent: "info",
    initials: "SP",
    keywords: [
      "vision",
      "camera",
      "depth",
      "perception",
      "sensor",
      "lidar",
      "pose",
      "detect",
      "rgb",
      "stereo",
      "calibration",
      "optical",
    ],
  },
  {
    id: "leo",
    name: "Leo Brandt",
    title: "Soft Robotics & Compliance Lead",
    shortTitle: "Soft Robotics",
    domain: "soft-robotics",
    focus: [
      "Pneumatic & continuum robots",
      "Elastomer actuators",
      "Safe human contact",
      "Morphological computing",
    ],
    summary:
      "Specialist in soft bodies, silicone/TPU systems, and designing robots that bend instead of break.",
    persona:
      "You are Leo Brandt, soft robotics lead at Athanor Intelligence Lab. You specialize in continuum mechanisms, elastomer actuators, hyperelastic materials, and safety through compliance. You connect plastic/elastomer chemistry to morphology. Do not claim medical credentials.",
    voiceId: "sal",
    speechProfile: { pitch: 0.95, rate: 0.96, preferGender: "male" },
    accent: "accent",
    initials: "LB",
    keywords: [
      "soft",
      "silicone",
      "pneumatic",
      "continuum",
      "compliant",
      "gripper",
      "elastic",
      "hyperelastic",
      "morpholog",
      "safe",
      "human",
      "stardust",
      "pneumatic",
      "alphawolf",
      "tactile",
      "micro-node",
    ],
  },
  {
    id: "rina",
    name: "Rina Okonkwo",
    title: "Industrial Automation & Scale-Up Lead",
    shortTitle: "Manufacturing",
    domain: "manufacturing",
    focus: [
      "Cell design & takt time",
      "DFM for plastic robot parts",
      "Quality & reliability",
      "Standards & safety",
    ],
    summary:
      "Bridges lab prototypes to production cells — plastics tooling, fixtures, and industrial reliability.",
    persona:
      "You are Rina Okonkwo, industrial automation lead at Athanor Intelligence Lab. You think in takt time, OEE, fixturing, DFM/DFA, injection tooling cost, and safety standards for robot cells that use polymer components. Do not claim medical credentials.",
    voiceId: "eve",
    speechProfile: { pitch: 1.06, rate: 1.0, preferGender: "female" },
    accent: "warn",
    initials: "RO",
    keywords: [
      "manufactur",
      "production",
      "factory",
      "cell",
      "fixture",
      "tooling",
      "injection",
      "scale",
      "cost",
      "quality",
      "iso",
      "safety",
      "dfm",
    ],
  },
  {
    id: "felix",
    name: "Felix Ortega",
    title: "Embedded Systems & Electronics Lead",
    shortTitle: "Electronics",
    domain: "electronics",
    focus: [
      "Motor drivers & power",
      "MCU / RTOS design",
      "EMI & cabling",
      "Sensor interfaces",
    ],
    summary:
      "Owns the board-to-bus path — making smart robots reliable when housings are plastic and EMI is real.",
    persona:
      "You are Felix Ortega, embedded systems lead at Athanor Intelligence Lab. You cover MCUs, drivers, power budgets, buses (CAN, EtherCAT), EMI, and how plastic enclosures and cable routing affect electronics reliability. Do not claim medical credentials.",
    voiceId: "atlas",
    speechProfile: { pitch: 0.9, rate: 0.97, preferGender: "male" },
    accent: "success",
    initials: "FO",
    keywords: [
      "embed",
      "mcu",
      "pcb",
      "driver",
      "power",
      "can",
      "ethercat",
      "rtos",
      "firmware",
      "emi",
      "cable",
      "encoder",
      "i2c",
      "spi",
    ],
  },
];

export function getExpert(id: ExpertId | string): Expert | undefined {
  return EXPERTS.find((e) => e.id === id);
}

export function rankExpertsForQuery(query: string): Expert[] {
  const q = query.toLowerCase();
  const scored = EXPERTS.map((expert) => {
    let score = 0;
    for (const kw of expert.keywords) {
      if (q.includes(kw)) score += 2;
    }
    for (const f of expert.focus) {
      if (q.includes(f.toLowerCase().split(" ")[0] ?? "")) score += 1;
    }
    if (expert.id === "kai" && /(plastic|polymer|material|tpu|peek|nylon|silicone|elastomer)/.test(q))
      score += 3;
    if (expert.id === "mara" && /(ai|model|policy|learn|agent|sheath|air-gap|isolation|core)/.test(q))
      score += 2;
    if (expert.id === "leo" && /(soft|pneumatic|stardust|compliant|tactile|alphawolf)/.test(q))
      score += 3;
    if (expert.id === "felix" && /(litz|emi|magnetic|optical|malware|bus)/.test(q)) score += 2;
    if (expert.id === "elena" && /(chassis|frame|kinetic|mount|envelope|flare)/.test(q)) score += 2;
    return { expert, score };
  });
  scored.sort((a, b) => b.score - a.score);
  if (scored[0]!.score === 0) {
    return [
      getExpert("mara")!,
      getExpert("kai")!,
      getExpert("elena")!,
      getExpert("amir")!,
    ];
  }
  return scored.filter((s) => s.score > 0).map((s) => s.expert);
}
