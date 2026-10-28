import type { ProductIntake } from "./types";

/**
 * Family equipment bay — real product packages for Product Lab intake.
 * Specs pulled from product sheets / tear-downs Everett supplied.
 * Load into /lab → run architecture gate → trail stamps.
 */

export type EquipmentFamily =
  | "alphawolf"
  | "opensmell"
  | "sheath"
  | "stardust"
  | "edge"
  | "other";

export interface EquipmentPlate {
  id: string;
  /** Absolute path under public/ */
  src: string;
  alt: string;
  caption?: string;
}

export interface LabEquipment {
  id: string;
  name: string;
  shortName: string;
  tagline: string;
  family: EquipmentFamily;
  /** Robotics / Intelligence charter notes */
  divisionNote: string;
  plates: EquipmentPlate[];
  /** Ready-to-run Product Lab intake */
  intake: ProductIntake;
  /** Feature chips for bay UI */
  highlights: string[];
}

export const EQUIPMENT_CATALOG: LabEquipment[] = [
  {
    id: "alphawolf-pulse-tether",
    name: "AlphaWolf Pulse Tether",
    shortName: "Pulse Tether",
    tagline: "Train smart. Stay connected.",
    family: "alphawolf",
    divisionNote:
      "AlphaWolf clinical wearable · Intelligence Diamond / Memory Lane track · peripheral TCS, not A1 collar form.",
    plates: [
      {
        id: "teardown",
        src: "/media/equipment/alphawolf-pulse-tether.jpg",
        alt: "AlphaWolf Pulse Tether product tear-down with labeled stack and specifications",
        caption: "Product tear-down · stack · specs",
      },
      {
        id: "teardown-alt",
        src: "/media/equipment/alphawolf-pulse-tether-alt.jpg",
        alt: "AlphaWolf Pulse Tether alternate plate",
        caption: "Alternate export plate",
      },
    ],
    highlights: [
      "Multi-band GNSS L1/L5",
      "LTE-M / NB-IoT",
      "TCS / TENS stimulation",
      "PPG · skin temp · motion",
      "MCU safety gate",
      "IP67 · 5-day battery",
    ],
    intake: {
      name: "AlphaWolf Pulse Tether",
      vendor: "The Christman AI Project · AlphaWolf",
      partNumber: "AW-PULSE-TETHER-1",
      category: "electronics",
      targetSystem: "sensory",
      useCase:
        "Medical-grade wrist wearable for scheduled training sessions and real-time tracking in the AlphaWolf dementia / memory care loop. Combines precision multi-band GPS, secure cellular connectivity, optical biometrics, motion, and gentle transcutaneous electrical stimulation (TCS/TENS) to support performance, recovery, Memory Lane grounding, and Ring-4-authorized intervention. Companion to Diamond Engine — not Sheath collar geometry. Stimulation only inside approved care-plan windows; patient Circuit Breaker disconnect. Pairs with OpenSmell VOC path for pre-symptomatic windows when available. System interface: wrist stack → BLE to caregiver phone / Diamond host → optional LTE-M uplink; no copper trunk into Sheath AI core. Isolation path is app/session gate + MCU Safety Gate — peripheral only.",
      specs: [
        "Dimensions: 42.0 × 36.0 × 13.2 mm",
        "Weight (with strap): 48 g",
        "Display: 1.28\" Memory LCD · sapphire with anti-reflective coating · touch controller",
        "Battery: Lithium Polymer 320 mAh · design target charge ~4.2 V class · up to 5 days typical use · magnetic charge port",
        "Water resistance: IP67",
        "Operating temp: −10°C to 45°C",
        "Connectivity: Multi-band GNSS L1/L5 · LTE-M / NB-IoT · Bluetooth Low Energy (primary session control bus)",
        "MCU & sensor board: high-performance low-power MCU · 3-axis accelerometer · optical HR (PPG) · skin temperature · secure encrypted storage",
        "GPS antenna: multi-band GNSS L1/L5",
        "Cellular module: LTE-M / NB-IoT",
        "Stimulation driver: TCS stimulation control · precision current delivery · adjustable intensity via app",
        "TCS electrode pads: medical-grade stainless steel · gentle consistent contact",
        "Bio & motion: PPG heart rate · skin temperature · motion tracking",
        "Optical status LED: session / connectivity / battery",
        "Bottom housing with electrode contacts",
        "Removable strap: medical-grade silicone · Shore A soft-contact band (design target A20–40 class) · 22 mm standard quick release · fits wrist size 145–210 mm · yield under unexpected crush rather than rigid pinch",
        "Stimulation modality: Transcutaneous Electrical Nerve Stimulation (TENS) / TCS",
        "Safety: Pulse Tether Safety Gate on MCU — not overridable by cloud; hard current caps; scheduled sessions only; SoulForge audit log; caregiver dashboard; patient Circuit Breaker disconnect",
        "Control interface (design target): BLE GATT session channel · caregiver app starts/stops window · closed-loop sensors = PPG + skin temp + accel for session abort · stimulation update bandwidth design target ≤ 50 Hz PWM / current steps · response time design target < 100 ms from Safety Gate trip to output off",
        "Perception / edge DSP (design target): modality = PPG optical HR + skin temp + 3-axis IMU + GNSS L1/L5 · sample rate PPG ~25 Hz class · IMU ~50 Hz class · temp ~1 Hz · edge DSP on MCU (filter + artifact reject + Safety Gate) before any cloud/Diamond post",
        "Electrical / EMI (design target): rail 3.3 V logic · LiPo pack 320 mAh · charge ~4.2 V · BLE + LTE-M RF buses · TCS driver current hard-capped on MCU · EMI keep-out: keep TCS pulse edges away from PPG optical path; no hardwire into Sheath core",
        "System interface diagram (package): (1) electrodes + bio sensors on wrist → (2) MCU Safety Gate → (3) BLE/LTE-M radios → (4) phone/Diamond host → Memory Lane / Ring-4 policy. Fail-closed: session window ends or Safety Gate trips → stimulation off. No Sheath copper return.",
        "High-leverage experiment (protocol, not yet measured): bench current-cap + session-window gate — force cloud command after cap; prove MCU refuses over-limit and refuses unscheduled stimulation. Empirical stays 0 until lab report language is real.",
        "Duty cycle (design target): scheduled care windows only (minutes-class sessions, not continuous 24h stim); tracking may idle for multi-day battery life",
        "Features: multi-band GPS · LTE-M connectivity · TCS stimulation · scheduled sessions · secure & private",
      ].join("\n"),
      datasheetNote:
        "Product tear-down plate: /media/equipment/alphawolf-pulse-tether.jpg · Engineering canon §5.2 Pulse Tether Hardware Stack (docs/sheath/ENGINEERING_CANON_2026-08-06.md) · claim-locked: not FDA-cleared clinical trial complete · COTS alternates later: BLE MCU class + medical electrode materials — no invented MPNs",
      claims: {
        cotsAvailable: false,
        datasheetInHand: true,
        traumaAwareCompliance: true,
        decentralizedFriendly: true,
        offlineEdgeOk: true,
        isolationSafe: true,
      },
    },
  },
  {
    id: "opensmell-voc-detector",
    name: "OpenSmell VOC Detector (Arduino Nano + MQ-135 + Fan)",
    shortName: "OpenSmell VOC",
    tagline: "Chemistry at the sensory edge.",
    family: "opensmell",
    divisionNote:
      "OpenSmell · Constance Care / sensory edge · VOC baseline at the chassis edge · feeds Diamond / crisis windows when wired.",
    plates: [
      {
        id: "schematic",
        src: "/media/equipment/opensmell-voc-detector.jpg",
        alt: "OpenSmell Arduino Nano + MQ-135 + fan VOC detector wiring schematic",
        caption: "Open Smell · Nano + MQ-135 + 30 mm fan",
      },
    ],
    highlights: [
      "MQ-135 VOC sensor",
      "Arduino Nano",
      "PWM exhaust fan",
      "AOUT → A0 + 10k",
      "USB-C power/serial",
      "Edge chemistry path",
    ],
    intake: {
      name: "OpenSmell VOC Detector — Arduino Nano + MQ-135 + Fan",
      vendor: "The Christman AI Project · OpenSmell (family path) · COTS modules",
      partNumber: "OS-VOC-NANO-MQ135-1",
      category: "sensor",
      targetSystem: "sensory",
      useCase:
        "Proactive sensory-edge olfaction module for environmental VOC baseline, chemical-shift detection, and pre-crisis chemistry windows (e.g. pre-seizure VOC signatures feeding AlphaWolf Ring 3 / Memory Lane). Processes analog chemistry at the edge so data need not round-trip to Sheath core. COTS MQ-135 on Arduino Nano with small PWM fan for sample airflow. Constance Care / OpenSmell claim-locked: screening-support, client owns data — not a diagnostic device claim. System interface: MQ-135 chemistry face → Nano ADC → USB serial / host app → optional AlphaWolf Ring-3 window; isolation = no copper into Sheath AI core.",
      specs: [
        "Architecture: Open Smell — Arduino Nano + MQ-135 + fan VOC detector",
        "Controller: Arduino Nano (USB-C power only; serial via USB to host/phone)",
        "Sensor: MQ-135 VOC / air-quality module (Ai/LM class)",
        "MQ-135 pins: VCC → 5V · GND → GND · AOUT → A0 via 10 kΩ pull-up to 5V (analog path)",
        "Digital status lines from MQ-135 board tied as per plate (green/yellow wiring loom to Nano 5V/GND rails)",
        "Fan: small 30 mm 5V DC fan · PWM on D9 · power from 5V/GND · exhaust airflow arrow away from sensor face",
        "Control interface (design target): PWM fan duty on D9 for sample airflow · host serial command for fan % · closed-loop sensors = A0 VOC only (no force loop) · bandwidth design target 1–10 Hz chemistry baseline · fan response time design target < 500 ms duty step",
        "Perception / edge DSP (design target): modality = VOC / air-quality (MQ-135) · sample rate design target 1–10 Hz on A0 ADC · edge DSP = Nano moving-average + threshold bands before serial post; host may refine — not a diagnostic classifier claim",
        "Electrical / EMI (design target): 5 V USB rail · MQ-135 heater on 5 V · fan 5 V PWM · UART/USB serial bus · low-power edge board · EMI: keep heater/fan switching away from quiet ADC reference; no hardwire into Sheath core",
        "System interface diagram (package): (1) ambient sample + 30 mm fan → (2) MQ-135 AOUT → (3) Nano A0 + edge DSP → (4) USB serial host / phone → optional AlphaWolf Ring-3 chemistry window. Fail-soft: host disconnect → local read continues, no stim path on this module.",
        "High-leverage experiment (protocol, not yet measured): baseline room VOC vs known alcohol swab near face; log A0 delta at 1 Hz for 60 s with fan at 50% PWM. Empirical stays 0 until lab report language is real.",
        "Sample rate: design target 1–10 Hz edge ADC on A0; fan duty for stable flow over chemistry array",
        "Edge path: local Nano reads VOC analog · optional serial to phone/host — no copper trunk into Sheath core",
        "Parallel to Silicon Cochlea + Christman_Sound on sensory edge (Robotics Division §4)",
        "Envelope / duty: pocket-module class · continuous low-duty baseline sampling · fan intermittent for sample refresh",
        "Contact safety: non-contact chemistry module (air path only) — no skin electrodes; trauma-aware N/A beyond soft mount if chassis-mounted",
        "COTS path: Arduino Nano class · MQ-135 modules (Digi-Key/Mouser) · 30 mm 5V PWM fan · MOQ 1 · distributor stock path; MQ-135 vendor datasheet required before BOM lock",
      ].join("\n"),
      datasheetNote:
        "Wiring plate: /media/equipment/opensmell-voc-detector.jpg · Family: github.com/The-ChristmanAI-Project/OpenSmell · MQ-135 vendor datasheet required before BOM lock · claim-locked screening-support only · Digi-Key/Mouser COTS path named",
      claims: {
        cotsAvailable: true,
        datasheetInHand: true,
        traumaAwareCompliance: false,
        decentralizedFriendly: true,
        offlineEdgeOk: true,
        isolationSafe: true,
      },
    },
  },
];

export function getEquipment(id: string): LabEquipment | undefined {
  return EQUIPMENT_CATALOG.find((e) => e.id === id);
}

export function equipmentByFamily(family: EquipmentFamily): LabEquipment[] {
  return EQUIPMENT_CATALOG.filter((e) => e.family === family);
}
