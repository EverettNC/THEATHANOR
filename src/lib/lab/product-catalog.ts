/**
 * Every product the Robotics desk must gate.
 * COTS entries are catalog classes (vendor table) — not invented MPNs.
 */

import { INTEGRATION_SCENARIOS } from "@/lib/integration/scenarios";
import { SHEATH_ENGINEERING_LOCK } from "@/lib/sheath/architecture";
import { evaluateProduct } from "./evaluate";
import { intakeFromIntegration } from "./from-integration";
import {
  defaultSheathTestContext,
  runTestFromSheathCanvas,
} from "./from-sheath-canvas";
import { runTestFromStardust, type StardustFocus } from "./from-stardust";
import type { ProductCategory, ProductIntake, TargetSystem } from "./types";
import type { LabEvaluation } from "./types";
import type { SheathPhaseId } from "@/lib/sheath/architecture";

export type CatalogFamily =
  | "sheath"
  | "stardust"
  | "cots"
  | "edge"
  | "integration"
  | "software";

export type CatalogEntry = {
  id: string;
  label: string;
  family: CatalogFamily;
  run: () => LabEvaluation;
};

function part(opts: {
  name: string;
  vendor: string;
  partNumber: string;
  category: ProductCategory;
  targetSystem: TargetSystem;
  useCase: string;
  specs: string[];
  datasheetNote: string;
  cotsAvailable?: boolean;
  datasheetInHand?: boolean;
}): ProductIntake {
  return {
    name: opts.name,
    vendor: opts.vendor,
    partNumber: opts.partNumber,
    category: opts.category,
    targetSystem: opts.targetSystem,
    useCase: opts.useCase,
    specs: opts.specs.join("\n"),
    datasheetNote: opts.datasheetNote,
    claims: {
      cotsAvailable: opts.cotsAvailable ?? true,
      datasheetInHand: opts.datasheetInHand ?? false,
      traumaAwareCompliance: true,
      decentralizedFriendly: true,
      offlineEdgeOk: true,
      isolationSafe: true,
    },
  };
}

function evalIntake(intake: ProductIntake): LabEvaluation {
  return evaluateProduct(intake);
}

const E = SHEATH_ENGINEERING_LOCK;

const COTS_PARTS: ProductIntake[] = [
  part({
    name: "Joint-local micro-compressor · Parker / Nitto class",
    vendor: "Parker · Nitto Kohki · alts Thomas / SMC mini",
    partNumber: "COTS-MICRO-COMPRESSOR",
    category: "micro-compressor",
    targetSystem: "pneumatics",
    useCase:
      "SCOPE: STARDUST ONLY. Localized mini-compressor at articulation zones for Distributed Micro-Pneumatics. Fire-for-mm duty. No shop-air / central industrial trunk. Vascular isolate — crush one arm, remaining zones still move. Body-side rail only; muscle not on Sheath LTO.",
    specs: [
      "Class: miniature diaphragm / linear free-piston (medical · portable · robotics kits)",
      "Primary survey: Parker miniature / diaphragm · Nitto Kohki linear free-piston",
      "Alternates: Thomas (Gardner Denver) · SMC mini",
      "Topology fork still open: per-joint vs zone (arm / torso / hand) + isolation valves",
      "Design targets (not measured): envelope small enough for joint/zone mount; 12 V / 24 V class; intermittent duty; noise later measured vs Sheath mics",
      "Must not: shared single industrial air trunk; continuous idle roar",
      "Sourcing lock: OPEN — 3-column shortlist + datasheet links before BOM",
    ],
    datasheetNote:
      "Robotics Division vendor table · micro-compressors. No locked MPN. Datasheets required before PROCEED-PAPER on this part.",
  }),
  part({
    name: "Proportional valve · Festo / Clippard class",
    vendor: "Festo · Clippard · alts SMC / Parker",
    partNumber: "COTS-PROP-VALVE",
    category: "proportional-valve",
    targetSystem: "pneumatics",
    useCase:
      "SCOPE: STARDUST ONLY. Proportional solenoid / pressure valve seated at the joint or zone next to the micro-compressor. Smooth force path for trauma-aware muscle. Fail-closed default when FM carrier drops.",
    specs: [
      "Class: proportional pressure / flow valves (Festo VEMD-class · Clippard SCPV / EVP-class)",
      "Alternates: SMC · Parker",
      "Design targets (not measured): port size to match chosen tube OD; response ms-class; PWM / analog command from local loop",
      "Control fork: local pressure loop preferred; open-loop timed pulses only for coarse bootstrap",
      "Fail-closed on carrier loss — no trapped force near care contact",
      "Sourcing lock: OPEN",
    ],
    datasheetNote: "Robotics Division vendor table · proportional valves. Catalog class only.",
  }),
  part({
    name: "On/off isolation valve · bang-bang class",
    vendor: "SMC · Festo · Clippard",
    partNumber: "COTS-ISO-VALVE",
    category: "proportional-valve",
    targetSystem: "pneumatics",
    useCase:
      "SCOPE: STARDUST ONLY. Zone isolation / vascular cut. Crush-arm must bleed or hold local air without taking the chassis down. Simpler than proportional — stepped motion.",
    specs: [
      "Class: on/off solenoid isolation valves",
      "Role: zone isolate + fail-safe bleed/hold",
      "Design targets: standard tube OD; 12/24 V; default state documented (hold vs bleed)",
      "Not a shop-air plant valve",
      "Sourcing lock: OPEN",
    ],
    datasheetNote: "Knowledge · joint-local topology · isolation valves.",
  }),
  part({
    name: "Push-to-connect fittings + tube · standard OD",
    vendor: "SMC · Festo · generic pneumatic fittings",
    partNumber: "COTS-FITTINGS",
    category: "actuator-other",
    targetSystem: "pneumatics",
    useCase:
      "SCOPE: STARDUST ONLY. Standard tube OD and push-to-connect fittings so first article is not a custom manifold. Custom manifolds only after topology fork is locked.",
    specs: [
      "Class: push-to-connect + polyurethane / nylon tube, standard OD",
      "DFM: prefer catalog fittings; no invented custom block until topology lock",
      "Must survive flex at joints without kinking the vascular isolate story",
      "Sourcing lock: OPEN",
    ],
    datasheetNote: "Procurement survey path for micro-pneumatic COTS.",
  }),
  part({
    name: "McKibben / silicone bladder muscle",
    vendor: "Medical silicone + braid stock · lab soft-robotics suppliers",
    partNumber: "COTS-MCKIBBEN-BLADDER",
    category: "silicone-elastomer",
    targetSystem: "pneumatics",
    useCase:
      "SCOPE: STARDUST ONLY. Soft muscle: platinum-cure bladder under braided McKibben (or Pneunet / bellows alternate). Physical air-yield near care contact — not software-only limits.",
    specs: [
      "Bladder: platinum-cure silicone Shore A20–A30 design target under braid",
      "Alternate: Shore A40 + bellows / rolling diaphragm on coarse DOF; Pneunet on fingers",
      "Braid angle sets contraction — pick a band, then coupon",
      "Hygiene: medical / food-grade family when contact duty is real",
      "Honest gap: no locked Shore/tensile for Stardust muscle yet",
      "Sourcing lock: OPEN",
    ],
    datasheetNote: "Knowledge · materials for pneumatic soft muscle. Design target, not coupon.",
  }),
  part({
    name: `Platinum-cure sheath elastomer · ${E.elastomer.primaryCots}`,
    vendor: `${E.elastomer.primaryCots} · alt ${E.elastomer.alternateCots}`,
    partNumber: "COTS-SHEATH-SILICONE",
    category: "silicone-elastomer",
    targetSystem: "sheath",
    useCase:
      "SCOPE: SHEATH ONLY. Dielectric matrix for Connective Sheath Model A1. Flex under trauma, not shatter. No copper mind bus through the matrix.",
    specs: [
      `Class: ${E.elastomer.class}`,
      `Matrix: ${E.elastomer.shoreA_matrix}`,
      `Flare seat: ${E.elastomer.shoreA_flareSeat}`,
      `Tensile floor: ${E.elastomer.tensile}`,
      `Elongation: ${E.elastomer.elongation}`,
      `Temp (elastomer): ${E.elastomer.continuousTempC_elastomer}`,
      E.honesty,
    ],
    datasheetNote: "SHEATH_ENGINEERING_LOCK · pull vendor PDF before BOM.",
    datasheetInHand: false,
  }),
  part({
    name: `PVDF piezo film · ${E.pvdf.primaryCots}`,
    vendor: `${E.pvdf.primaryCots} · alt ${E.pvdf.alternateCots}`,
    partNumber: "COTS-PVDF-FILM",
    category: "pvdf-piezo",
    targetSystem: "scavenge",
    useCase:
      "SCOPE: dual — Sheath acoustic path + Stardust kinetic scavenge / AlphaWolf glove tactile. Flex generates micro-current. No copper into AI core.",
    specs: [
      `Role: ${E.pvdf.role}`,
      "Also: kinetic harvest in moving limbs; glove pressure → HF acoustic return",
      "Design target: coupon SNR at 0.65 in Sheath gap; glove flex voltage later measured",
      "Sourcing lock: OPEN",
    ],
    datasheetNote: "Vendor table · PVDF piezo film / filaments.",
  }),
  part({
    name: `Planar Litz coil · ${E.litz.primaryCots}`,
    vendor: `${E.litz.primaryCots} · alt ${E.litz.alternateCots}`,
    partNumber: "COTS-LITZ-COIL",
    category: "litz-coil",
    targetSystem: "sheath",
    useCase:
      "SCOPE: SHEATH ONLY. Planar multi-turn coils sealed in the 4.5 in flare. FM command + scavenge. Zero exposed copper at skin. Auth still OPEN.",
    specs: [
      E.litz.placement,
      E.litz.designTurns,
      E.litz.designCurrent,
      E.litz.isolation,
      `FM auth status: ${E.litz.fmCommandAuth.status}`,
    ],
    datasheetNote: "SHEATH_ENGINEERING_LOCK · Litz. Custom wind after turns lock.",
  }),
  part({
    name: `LTO sovereign core · ${E.ltoCore.primaryCots}`,
    vendor: `${E.ltoCore.primaryCots} · alt ${E.ltoCore.alternateCots}`,
    partNumber: "COTS-LTO-CORE",
    category: "lto-cell",
    targetSystem: "sheath",
    useCase:
      "SCOPE: SHEATH ONLY. Long-life pack in flare volume. Binding thermal envelope is the cell, not silicone max. Not a chassis muscle battery.",
    specs: [
      E.ltoCore.placement,
      `Cycle anchor: ${E.ltoCore.cycleAnchor}`,
      "Design goal 21-year is not a derived calendar proof",
      "Muscle compressors stay on body-side rails",
      "Sourcing lock: design anchor · BOM TBD",
    ],
    datasheetNote: "SHEATH_ENGINEERING_LOCK · Toshiba SCiB class.",
  }),
  part({
    name: "PVDF kinetic scavenge path",
    vendor: "Christman · TE / Kureha class film in Stardust motion",
    partNumber: "COTS-KINETIC-SCAVENGE",
    category: "pvdf-piezo",
    targetSystem: "scavenge",
    useCase:
      "SCOPE: STARDUST + SHEATH interface. Motion and bracing harvest micro-current and route toward the sovereign core. Auxiliary alternator — not the primary pack.",
    specs: [
      "Harvest: strain + vibration at joints → PVDF current",
      "Route: Stardust web toward Sheath LTO-class core",
      "Must not claim perpetual motion or closed energy surplus",
      "Empirical 0 until thermistors / scavenge watts are logged",
    ],
    datasheetNote: "Robotics Division §3 Kinetic scavenging.",
    cotsAvailable: true,
    datasheetInHand: false,
  }),
];

const EDGE_PARTS: ProductIntake[] = [
  part({
    name: "OpenSmell VOC Detector — Nano + MQ-135 + fan",
    vendor: "The Christman AI Project · OpenSmell · COTS MQ-135",
    partNumber: "EDGE-OPENSMELL-MQ135",
    category: "sensor",
    targetSystem: "sensory",
    useCase:
      "Proactive sensory-edge olfaction. VOC baseline and chemical-shift windows at the chassis edge. Screening-support only — not a diagnostic device. No copper into Sheath core. Client owns data (Constance Care).",
    specs: [
      "Controller: Arduino Nano class · USB-C power / serial",
      "Sensor: MQ-135 VOC / air-quality module",
      "Fan: 30 mm 5 V PWM for sample airflow",
      "Path: ambient → MQ-135 AOUT → Nano ADC → USB host → optional AlphaWolf window",
      "Claim lock: screening-support; not FDA diagnostic",
      "Distributor path: Digi-Key / Mouser COTS · MQ-135 datasheet required before BOM lock",
    ],
    datasheetNote:
      "Family OpenSmell repo · MQ-135 vendor sheet required. Robotics Division §4.",
    cotsAvailable: true,
    datasheetInHand: false,
  }),
  part({
    name: "AlphaWolf Pulse Tether",
    vendor: "The Christman AI Project · AlphaWolf",
    partNumber: "EDGE-AW-PULSE-TETHER",
    category: "electronics",
    targetSystem: "sensory",
    useCase:
      "Medical-grade wrist wearable for scheduled AlphaWolf care-loop sessions. TCS/TENS only inside approved windows. MCU Safety Gate not overridable by cloud. Patient Circuit Breaker. Peripheral — not Sheath collar geometry. No copper trunk into the AI core.",
    specs: [
      "Form: wrist stack · medical-grade silicone strap (soft-contact)",
      "Bio: PPG · skin temp · motion",
      "Radios: BLE session · optional LTE-M / GNSS (design)",
      "Stim: TCS/TENS · MCU current cap · scheduled windows only",
      "Isolation: app/session gate + MCU Safety Gate · peripheral only",
      "Claim lock: not FDA-cleared trial-complete",
      "Empirical 0 until bench current-cap report exists",
    ],
    datasheetNote:
      "Engineering canon §5.2 Pulse Tether Hardware Stack. Family AlphaWolf G2 track.",
    cotsAvailable: false,
    datasheetInHand: true,
  }),
  part({
    name: "Silicon Cochlea + Christman_Sound edge DSP",
    vendor: "Christman-Sound · family C library + neuromorphic cochlea class",
    partNumber: "EDGE-COCHLEA-SOUND",
    category: "sensor",
    targetSystem: "sensory",
    useCase:
      "Auditory edge: frequency-channel split at the ear analog, then local C DSP (RMS, zero-crossing, urgency) so the chassis can brace before a cloud ASR round-trip. Sits next to the Sheath acoustic path — does not replace isolation I/O.",
    specs: [
      "Silicon Cochlea: neuromorphic filterbank class · micro-power · real-time channels",
      "Christman_Sound: local C library · offline · no cloud required for urgency",
      "Must not claim mind-reading or diagnostic hearing",
      "Keep compressor duty fire-for-mm so this path stays viable",
      "Sourcing: family stack locked as software; hardware cochlea COTS still open",
    ],
    datasheetNote: "Robotics Division §4 · engines/Christman-Sound.",
    cotsAvailable: false,
    datasheetInHand: true,
  }),
  part({
    name: "AlphaWolf PVDF sensory gloves",
    vendor: "Christman · TE / Kureha PVDF in glove film",
    partNumber: "EDGE-AW-GLOVES",
    category: "pvdf-piezo",
    targetSystem: "sensory",
    useCase:
      "SCOPE: STARDUST tactile. Peripheral gloves — not A1 collar. PVDF flex → micro-voltage → HF acoustic pulse back to Sheath. Handshake-grade pressure without a copper trunk into the core.",
    specs: [
      "Location: hand-l / hand-r · chassis sensory",
      "Encoding: acoustic return across material gap",
      "Not Sheath collar geometry",
      "Empirical 0 until glove coupon SNR is logged",
    ],
    datasheetNote: "Stardust tactile pillar · Integration T2.",
  }),
];

const SOFTWARE_PARTS: ProductIntake[] = [
  part({
    name: "NVIDIA Isaac Sim + Isaac ROS kinematics",
    vendor: "NVIDIA",
    partNumber: "SW-ISAAC-SIM-ROS",
    category: "software-framework",
    targetSystem: "chassis",
    useCase:
      "Map joint articulation and trauma-yield kinematics in sim before hardware. Validates Stardust motion profiles. Not a substitute for first-article coupons.",
    specs: [
      "Locked software slot per Robotics Division vendor table",
      "Use: kinematics / physics prior to hardware",
      "Does not score as a Sheath isolation proof",
    ],
    datasheetNote: "Vendor table · kinematics / sim · locked software.",
    cotsAvailable: true,
    datasheetInHand: true,
  }),
  part({
    name: "Ollama on distributed edge nodes",
    vendor: "Ollama · local models",
    partNumber: "SW-OLLAMA-EDGE",
    category: "software-framework",
    targetSystem: "chassis",
    useCase:
      "Local cognitive edge on Stardust nodes. Offline command layer — no cloud required. Must not become a chassis brain that bypasses Sheath isolation.",
    specs: [
      "Locked software slot · local models",
      "Fail-closed if Sheath carrier absent",
      "No raw core memory on the body side",
    ],
    datasheetNote: "Vendor table · local cognitive edge.",
    cotsAvailable: true,
    datasheetInHand: true,
  }),
];

function sheathJob(phase: SheathPhaseId, label: string): CatalogEntry {
  return {
    id: `sheath-p${phase}`,
    label,
    family: "sheath",
    run: () => runTestFromSheathCanvas(defaultSheathTestContext(phase)).evaluation,
  };
}

function stardustJob(focus: StardustFocus, label: string): CatalogEntry {
  return {
    id: `stardust-${focus}`,
    label,
    family: "stardust",
    run: () => runTestFromStardust(focus).evaluation,
  };
}

export const PRODUCT_CATALOG: CatalogEntry[] = [
  sheathJob(1, "Sheath P1 · barrier"),
  sheathJob(2, "Sheath P2 · sensory"),
  sheathJob(3, "Sheath P3 · Litz / power"),
  sheathJob(4, "Sheath P4 · field interface"),
  stardustJob("pneumatics", "Stardust · muscle architecture"),
  stardustJob("micro-nodes", "Stardust · micro-nodes"),
  stardustJob("soft-touch", "Stardust · soft-touch"),
  stardustJob("tactile", "Stardust · tactile architecture"),
  stardustJob("full", "Stardust · full matrix"),
  ...COTS_PARTS.map((intake) => ({
    id: intake.partNumber.toLowerCase(),
    label: intake.name,
    family: "cots" as const,
    run: () => evalIntake(intake),
  })),
  ...EDGE_PARTS.map((intake) => ({
    id: intake.partNumber.toLowerCase(),
    label: intake.name,
    family: "edge" as const,
    run: () => evalIntake(intake),
  })),
  ...INTEGRATION_SCENARIOS.map((s) => ({
    id: `int-${s.id.toLowerCase()}`,
    label: `Integration ${s.id} · ${s.title}`,
    family: "integration" as const,
    run: () => evalIntake(intakeFromIntegration(s)),
  })),
  ...SOFTWARE_PARTS.map((intake) => ({
    id: intake.partNumber.toLowerCase(),
    label: intake.name,
    family: "software" as const,
    run: () => evalIntake(intake),
  })),
];

export const FAMILY_LABEL: Record<CatalogFamily, string> = {
  sheath: "Sheath stack",
  stardust: "Stardust architecture",
  cots: "COTS parts · muscle / materials",
  edge: "Sensory edge · family hardware",
  integration: "Integration T1–T7",
  software: "Locked software",
};

export function getCatalogEntry(id: string): CatalogEntry | undefined {
  return PRODUCT_CATALOG.find((e) => e.id === id);
}
