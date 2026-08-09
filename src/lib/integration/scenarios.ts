export type ScenarioId = "T1" | "T2" | "T3" | "T4" | "T5" | "T6" | "T7";

export interface TestScenario {
  id: ScenarioId;
  title: string;
  summary: string;
  passSignal: string;
  focus: "command" | "tactile" | "resilience" | "isolation" | "survival" | "universal";
  steps: string[];
}

export const INTEGRATION_SCENARIOS: TestScenario[] = [
  {
    id: "T1",
    title: "Quiet mm-scale motion",
    summary: "Sheath issues a minimal FM command; only the target joint compressor fires.",
    passSignal: "Acoustic path clear; compressor only at commanded joint; no whole-body roar.",
    focus: "command",
    steps: [
      "Verify optical / acoustic / magnetic path health",
      "Drop mm-scale command on arm-r elbow node cluster",
      "Confirm passive micro-nodes wake only in zone",
      "Log compressor duty and acoustic residual",
    ],
  },
  {
    id: "T2",
    title: "Handshake pressure map",
    summary: "AlphaWolf glove PVDF flex returns acoustic pressure map to Sheath.",
    passSignal: "Acoustic return fidelity without any copper trunk into the core.",
    focus: "tactile",
    steps: [
      "Simulate graded contact on hand-r (light → firm handshake)",
      "PVDF flex → micro-voltage → HF acoustic pulse",
      "Sheath DSP decodes pressure band",
      "Assert no chassis bus frame reaches core memory",
    ],
  },
  {
    id: "T3",
    title: "Arm crush / vascular cut",
    summary: "Localized damage to one arm must not take the chassis offline.",
    passSignal: "Other zones still actuate; vascular isolation holds.",
    focus: "resilience",
    steps: [
      "Mark arm-l compressors offline (crush sim)",
      "Command torso + arm-r motion",
      "Confirm arm-l silent; remainder executes",
      "Capacitive tension redistributes away from failed zone",
    ],
  },
  {
    id: "T4",
    title: "Chassis power kill",
    summary: "Body electrical supply removed; Sheath power matrix remains sovereign.",
    passSignal: "Sheath 21-year matrix alive; cognitive data retained; external comms path open.",
    focus: "survival",
    steps: [
      "Cut chassis power rail (sim)",
      "Assert Stardust actuators idle",
      "Assert Sheath core power independent",
      "List emergency external communications capability",
    ],
  },
  {
    id: "T5",
    title: "Hardware malware on body bus",
    summary: "Malicious frames on chassis electrical domain must not cross the air-gap.",
    passSignal: "Air-gap holds; only optical / acoustic / magnetic paths remain valid.",
    focus: "isolation",
    steps: [
      "Inject malware signature on simulated body bus",
      "Attempt electrical trunk to core (blocked by architecture)",
      "Verify triad paths still carry only intended encodings",
      "Core integrity flag stays clean",
    ],
  },
  {
    id: "T6",
    title: "Heavy fall / kinetic slam",
    summary:
      "Impact compresses the dielectric Sheath matrix (material-defined spacing); magnets assist recovery — must not hard-dock copper to core.",
    passSignal: "Mag field compresses and recovers; no metal strike on Sheath.",
    focus: "resilience",
    steps: [
      "Apply kinetic impulse to chassis frame",
      "Measure air-gap minimum under compression",
      "Confirm opposing polarity push-back",
      "Sheath silicone flexes; no shatter event",
    ],
  },
  {
    id: "T7",
    title: "Being swap under umbrella",
    summary: "Universal interface: Sheath drives Stardust matrix without exposing core logic.",
    passSignal: "Universal interface; no core logic / memory / security layer leak.",
    focus: "universal",
    steps: [
      "Toggle chassis profile: custom pneumatic vs third-party frame",
      "Re-couple magnetic command field",
      "Drive localized micro-compressors",
      "Audit that raw core memory never crossed gap",
    ],
  },
];

export function getScenario(id: ScenarioId): TestScenario {
  return INTEGRATION_SCENARIOS.find((s) => s.id === id) ?? INTEGRATION_SCENARIOS[0]!;
}
