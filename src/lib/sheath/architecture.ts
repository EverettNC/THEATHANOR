/**
 * The Connective Sheath — Progressive Compounding Architecture
 * Hardware-level AI isolation & resilience.
 * Market-sober product form by default; vision plates optional.
 * A1 scope: no peripheral gloves yet.
 */

export type SheathPhaseId = 1 | 2 | 3 | 4;
export type SheathTone = "market" | "vision";

export interface SheathPhase {
  id: SheathPhaseId;
  code: string;
  title: string;
  subtitle: string;
  claim: string;
  visual: string;
  pitch: string;
  stack: string[];
  protects: string[];
  compoundsInto: string;
  accent: "teal" | "blue" | "amber" | "violet";
  plate: string;
  visionPlate?: string;
  video?: string;
}

export interface SheathProductMedia {
  id: string;
  title: string;
  kind: "image" | "video";
  src: string;
  poster?: string;
  note: string;
  phase?: SheathPhaseId;
  tone: SheathTone;
}

export interface SheathPhysicalSpec {
  id: string;
  label: string;
  value: string;
  detail: string;
  group: "geometry" | "material" | "anchor" | "matrix";
}

export interface SheathMaterial {
  id: string;
  name: string;
  short: string;
  role: string;
  why: string;
  form: string;
}

export interface SheathPatentPlate {
  id: string;
  fig: string;
  title: string;
  kind: "photo" | "drawing";
  src: string;
  note: string;
  tone: SheathTone;
}

export interface SheathClaimBlock {
  id: string;
  title: string;
  body: string;
  group: "isolation" | "power" | "actuation";
}

export const SHEATH_MODEL_A1 = {
  model: "A1",
  name: "The Connective Sheath · Model A1",
  class: "Baseline Physical Specifications",
  summary:
    "Universal adaptive cervical barrier for humanoid chassis. Pliable platinum-cure silicone — not hard plastic — housing LTO, Litz, PMMA, and PVDF. Strict envelope: neck + 4.5 in breastplate flare. No over-shoulder. Sited at the smoothest kinetic zone to avoid arm-motion shock and wear.",
} as const;

export const SHEATH_PHYSICAL_SPECS: SheathPhysicalSpec[] = [
  {
    id: "inner-circ",
    label: "Inner Circumference",
    value: "13.0 – 15.0 in",
    detail: "Universal adaptive fit for standard humanoid chassis models.",
    group: "geometry",
  },
  {
    id: "matrix-thickness",
    label: "Matrix Thickness",
    value: "0.65 in",
    detail:
      "Pliable dielectric body thickness at cervical collar — sensory embeds (PMMA/PVDF) live in this matrix. LTO pack + planar Litz live in the 4.5 in lower-anchor / breastplate flare volume, not distributed as bulk cells through the full collar. Thin enough for unrestricted cervical articulation; flexes under trauma, does not shatter.",
    group: "geometry",
  },
  {
    id: "substrate",
    label: "Base Substrate",
    value: "Platinum-Cure Silicone Elastomer",
    detail:
      "Rubberized, pliable, high-tensile. Completely dielectric. Optically clear grades available. Industrial drag-skin / mold-making class — not rigid plastic, not cracked acrylic.",
    group: "material",
  },
  {
    id: "lower-anchor",
    label: "Lower Anchor (Breastplate Flare)",
    value: "4.5 in base · +3 in front drop",
    detail:
      "Rounded breastplate flare: 4.5 in below cervical junction baseline. Front center over the sternum may drop an additional ~3 in for Stardust / field volume. Shoulders and deltoids stay bare — no side wrap.",
    group: "anchor",
  },
  {
    id: "synaptic-web",
    label: "Synaptic Web Density",
    value: "Thousands PMMA + PVDF filaments",
    detail:
      "Embedded flexible optical and piezoelectric acoustic filaments throughout the pliable substrate. Propagation delay over ~16 mm matrix is negligible; end-to-end latency is decode-bound (photoreceiver + C DSP), not 'zero-latency.'",
    group: "matrix",
  },
];

export const SHEATH_MATERIALS: SheathMaterial[] = [
  {
    id: "silicone",
    name: "Platinum-Cure Silicone Elastomer",
    short: "Substrate",
    role: "Body of the Sheath — rubberized, pliable, flexible matrix",
    why: "Completely dielectric: enforces the physical air-gap; will not conduct a rogue surge from a compromised chassis. Absorbs massive trauma — flexes rather than shatters — protecting the sovereign core and LTO pack (cycle-life design anchor; calendar life is a goal, not a derived 21-year proof).",
    form: "High-tensile industrial mold / drag-skin class silicone. Cast as a living blanket. Not hard plastic.",
  },
  {
    id: "pmma",
    name: "PMMA Micro-Fiber Optics",
    short: "Light path",
    role: "Optical data across the synaptic gap",
    why: "Flexible acrylic threads woven into silicone by the thousands. Light is not a copper surge path — electrical non-path. Data frames can still ride light; harden core parsers.",
    form: "Polymethyl methacrylate flexible optical filaments → photoreceivers at the core.",
  },
  {
    id: "pvdf",
    name: "PVDF Piezoelectric Filaments",
    short: "Acoustic path",
    role: "High-frequency acoustic data across the air-gap",
    why: "Chassis fires HF acoustic pulse. Sound crosses the gap. PVDF flexes microscopically and generates voltage for C-based DSP decode. One-way, physically decoupled.",
    form: "Polyvinylidene fluoride film/filaments embedded in the elastomer.",
  },
  {
    id: "litz",
    name: "Planar Litz Wire Micro-Coils",
    short: "Magnetic layer",
    role: "Magnetic induction for power scavenge + carrier-wave command",
    why: "Many thin insulated strands reduce skin/proximity losses at HF. Sealed inside silicone — zero exposed copper for hardware hack. Powers Stardust nodes and embeds command via frequency modulation.",
    form: "Ultra-flexible flat coils sealed at contact points in the lower anchor / matrix.",
  },
];

export const SHEATH_META = {
  name: "The Connective Sheath",
  architecture: "Progressive Compounding Architecture",
  tagline: "Hardware-level AI isolation & resilience",
  close:
    "Pliable dielectric fortress. Material air-gap. Optical + acoustic + magnetic triad (electrical non-path). LTO-class independent power (cycle anchor; calendar goal). Stardust soft-touch.",
  formationVideo: "/media/sheath/product/formation.mp4",
  formationPoster: "/media/board-frames/shot_05.jpg",
  installHero: "/media/sheath/patent/a1_dim_strict_collar.jpg",
  engageVideo: "/media/sheath/product/full-engage.mp4",
  meshVideo: "/media/sheath/product/neural-mesh.mp4",
  connectorStill: "/media/sheath/product/connector.jpg",
  model: SHEATH_MODEL_A1,
} as const;

/** A1 dimensional discipline — do not violate in product form */
export const SHEATH_DIMENSION_LOCK = {
  title: "Dimensional discipline · kinetic siting",
  rule: "Model A1 lives at the cervical junction. Rounded breastplate flare: 4.5 in below the cervical junction for seat and retain, with an optional ~3 in extra front drop over the sternum for Stardust field volume. Never over the shoulders or deltoids.",
  why: "Shoulder and arm travel dump continuous kinetic energy into any material that crosses the deltoid path. That geometry wears and fails faster. The cervical zone is the smoothest place to avoid kinetic shocks — that is why the dimensions are specific, not fashion.",
  envelope: "13.0–15.0 in · 0.65 in matrix · Flare 4.5 in below cervical junction · Front sternum drop +~3 in (rounded) · No shoulder cape · No arm wrap",
  lock: "Christman A1 stays dimensional. No over-shoulder cape. No arm wrap. Envelope is fixed for kinetic longevity.",
  /** Frozen drawing callouts for Product Lab / mold tool */
  frozenDrawing: {
    status: "LOCKED for A1 mold tool",
    callouts: [
      "Inner circumference 13.0–15.0 in (adaptive)",
      "Matrix thickness 0.65 in",
      "Lower flare 4.5 in below cervical junction",
      "Front sternum drop +~3 in rounded only",
      "Bare shoulders / deltoids — no cape, no arm wrap",
    ],
  },
} as const;

/**
 * Engineering lock — design anchors for P1+ Product Lab (not bench-measured yet).
 * Honest: these are datasheet-class targets + COTS lanes so the gate has real numbers.
 * Prove on first article; swap alternates without changing architecture.
 */
export const SHEATH_ENGINEERING_LOCK = {
  status: "DESIGN ANCHOR · 2026-08-09",
  honesty:
    "Targets and COTS lanes locked for A1. Not claimed as measured first-article results until trauma/power coupons are run.",

  /** Materials — Shore / modulus / temp so Kai gate has numbers */
  elastomer: {
    class: "Platinum-cure silicone elastomer",
    primaryCots: "Smooth-On Ecoflex / Dragon Skin class (platinum-cure)",
    alternateCots: "Wacker Elastosil · Dow / Momentive industrial platinum-cure",
    shoreA_matrix: "Shore A 40–55 (pliable matrix — flex, not shatter)",
    shoreA_flareSeat: "Shore A 60–75 (flare seat / retain — higher modulus)",
    tensile: "≥ 3 MPa tensile design floor (datasheet grade before first mold)",
    elongation: "≥ 300% elongation at break (matrix grade)",
    continuousTempC_elastomer: "−40 °C to +150 °C elastomer grade envelope (grade-dependent) — silicone only",
    continuousTempC_assembly:
      "Whole-Sheath continuous rating is BINDING on LTO + local electronics, not silicone max. Quote cell datasheet for assembly.",
    dielectric: "Fully dielectric substrate — no copper mind bus through matrix",
  },

  pvdf: {
    primaryCots: "TE Connectivity piezo film (ex Measurement Specialties)",
    alternateCots: "Kureha · Arkema Piezotech",
    role: "Acoustic path across air-gap → core-side DSP",
  },

  pmma: {
    class: "PMMA / industrial POF micro-fiber",
    role: "Optical data path across material gap — electrical non-path only (not data non-path)",
  },

  litz: {
    primaryCots: "New England Wire / industrial Litz stock",
    alternateCots: "Elektrisola-class magnet wire multi-strand",
    placement: "Planar multi-turn coils sealed in 4.5 in lower anchor / breastplate flare only",
    designTurns: "Multi-turn planar pack (tooling BOM locks exact turns at first article)",
    designCurrent:
      "Two classes: (1) node-wake / FM carrier — mA-range short bursts; (2) pack-charge scavenge — higher sustained watts per powerBudget — not one line for both",
    isolation: "Zero exposed copper at skin — sealed in silicone",
    /** Highest-value open surface — must not ship vague */
    fmCommandAuth: {
      threat:
        "FM magnetic carrier is a command path into the sovereign plane. A compromised chassis — or an external coil near the breastplate flare outside the trust boundary — can inject carriers unless authenticated.",
      /**
       * Return path resolved: prefer one-way schemes so we do not force a new core→chassis emitter.
       * Challenge-response needs a return path; optical reverse is optional and must not be assumed.
       */
      returnPath:
        "No required core→chassis return path for command auth. Challenge-response is NOT the default — it would need a core emitter (optical reverse or other), which opens a new surface and is not assumed in the I/O map. Acoustic is one-way (chassis→core). Magnetic command is chassis→core / external near-field.",
      preferredScheme:
        "Primary: rolling code or pre-shared signed frames on the FM carrier (one-way, no challenge return). Secondary (optional later): optical reverse for challenge-response only if a core→chassis emitter is deliberately added and threat-modeled — not required for A1 paper lock.",
      requiredBeforeClaim: [
        "Pick rolling code XOR signed frame as A1 primary; document key provisioning and replay window",
        "Rate limits: max command rate / energy per window from induction path",
        "Unauthenticated carrier: core must refuse or fail-closed (no actuate, no trust elevation)",
        "External-coil attack: treat flare near-field as hostile until auth holds under spoofed induction",
        "Do not assume keyed challenge-response until a return path is explicitly designed",
      ],
      status: "OPEN — design anchor only; not claimed secure until auth stack is specified and tested",
    },
  },

  ltoCore: {
    primaryCots: "Toshiba SCiB (LTO) class cells",
    alternateCots: "Other LTO suppliers ~2000+ cycle class",
    placement:
      "LTO pack geometry in lower-anchor / breastplate flare volume (with planar Litz) — not bulk cells filling the full 0.65 in cervical collar ring",
    cycleAnchor: "~2000 recharges design anchor (datasheet-class)",
    /**
     * 21-year is a design goal, not a derived calendar proof.
     * Binding thermal envelope is the CELL, not the silicone.
     */
    calendarStory:
      "Long calendar life / body-loss survival is a design goal. Cycle count alone does not prove 21 years — calendar aging is temperature-dependent and binds the envelope.",
    continuousTempC_cell:
      "Binding continuous temp = chosen cell + pack datasheet. SCiB/LTO is often wider-range than consumer Li-ion — do not use a generic 0–45 °C placeholder if the selected SCiB grade allows more; pull exact range from the chosen datasheet. Still never quote silicone −40…+150 °C as whole-Sheath continuous rating.",
    continuousTempC_note:
      "Assembly continuous rating is cell/electronics-limited. Silicone max is material-only.",
    holdUp:
      "Sovereign core remains powered for emergency cognition + comms after chassis death (duty-profile prove-out on chosen cell)",
    noExposedPins: true,
    year21:
      "“21-year” is aspirational packaging language until calendar aging + duty + temp profile are modeled for the chosen LTO pack. ~2000 cycles is the cycle-life anchor only.",
  },

  /**
   * P3 power budget — DESIGN TARGETS only (not measured).
   * Ranges must CLOSE arithmetically: scavenge floor > idle ceiling with margin.
   * Structured numbers live in SHEATH_POWER_NUMBERS for the Closure check.
   */
  powerBudget: {
    status: "DESIGN TARGETS · arithmetic-closed for safety Closure gates · prove on fixture / first article",
    honesty:
      "Ranges closed against net-charge (scavenge ≥ 2× idle), hold-up floor after 80% DoD, burst affordability, refill window, and burst+hold-up. Not coupon results. Product Lab Closure sweeps corners/grid.",
    scavengeRateW:
      "Design target: 4–6 W average recoverable at contact coupling (material gap). Floor 4 W ≥ 2× idle ceiling 1.0 W so the grid carries idle AND banks reserve at every corner. Peak higher for short windows — prove on induction fixture. Thermal becomes more relevant at this power — chassis contact heat path required.",
    ltoPackWh:
      "Design target: 20–30 Wh LTO pack in flare volume. Sized for ≥4 h hold-up at idle max with 80% DoD, one 30-min emergency burst ≤50% pack, and refill ≤8 h at scavenge min.",
    coreDrawW: {
      idle: "Design target: 0.4–1.0 W idle sovereign cognition + listen (ceiling 1.0 W — must stay ≤ scavenge/2)",
      active:
        "Design target: 3–8 W emergency/comms burst; budget as 30-min event for Closure (8 W × 0.5 h = 4 Wh). Hard duty-limit; same pack as hold-up.",
    },
    holdUpDuration:
      "Design target: ≥ 4 h hold-up at idle after body death (scavenge=0), using pack × 0.8 DoD. Stretch 24 h is a design gate (may fail some corners — severity design).",
    twoBudgets: {
      stardustNodeWake:
        "mA-range / mW-class induction events to wake passive Stardust nodes and ride FM command — small reflected load, short bursts. Not the pack-charge budget.",
      packChargeSurvival:
        "Sustained scavenge 4–6 W avg into LTO for survival reserve — separate thermal and reflected-load problem from node-wake.",
    },
    rechargeDeadZone:
      "Named state: SURVIVAL-NOT-READY while pack is below hold-up reserve after deep discharge. Example: refill 20 Wh at 4 W ≈ 5 h chassis-alive (within ≤8 h Closure ceiling at pack max / scavenge min). Must be logged — never claim always survival-ready.",
    burstVsHoldUp:
      "Active burst and hold-up draw the SAME pack. Closure requires one 30-min max burst ≤ 50% pack AND hold-up floor still met after that burst (grid sample).",
    cycleDuty:
      "2000 full-equivalent cycles ≈ 21 yr only at ~1 cycle / 3.8 days. Marginal net scavenge causes continuous micro-cycling and burns cycle life in ~1–2 years. Closed net scavenge (scavenge ≥ 2× idle) is required for the cycle anchor to be reachable.",
    survivalClaimGate:
      "Do not claim body-death survival as proven until Closure safety gates are CLOSED and measurements match. Product Lab runs Closure instantly on declared ranges.",
  },

  /**
   * Thermal — not binding at low watts; becomes relevant at 4–6 W continuous without chassis heat path.
   */
  thermalPath: {
    status: "DESIGN ANCHOR · relevant at closed 4–6 W scavenge · chassis contact heat path required",
    problem:
      "Litz I²R + LTO heat in silicone (~0.2 W/m·K). At ~0.5–2 W, through-silicone ΔT is often single-digit K. At 4–6 W continuous pack-charge, plan for contact conduction into chassis; without it thermal couples to the LTO continuous-temp limit.",
    heatSources: [
      "Planar Litz AC/I²R under pack-charge scavenge and FM carrier",
      "LTO pack charge/discharge heat",
      "Local core electronics in Sheath (if any in flare volume)",
    ],
    heatPathOut: [
      "Primary: conduction at flare contact into chassis structure (OEM pad)",
      "Secondary: limited lateral conduction in silicone — not the heat sink",
      "Control: duty-cycle scavenge if thermistors approach cell continuous limit",
    ],
    coupledFailure:
      "Raising scavenge further without a heat path cooks the LTO. At 4–6 W targets, treat thermal as design constraint with chassis contact, not as the primary open arithmetic gap.",
    firstArticle:
      "Thermistors on LTO surface + Litz region under max design scavenge; abort if above cell continuous limit.",
  },

  /**
   * Coupling vs spoofing — both are real goals that trade against each other.
   */
  couplingVsSpoof: {
    scavengeGoal:
      "Tight coupling (induction scavengers at contact) maximizes power transfer into the pack.",
    attackGoal:
      "FM auth treats flare near-field as hostile — an external coil near the flare is in-path. Tighter coupling also improves attacker coupling.",
    position:
      "A1 position: design for contact / specified material-gap coupling distance for scavenge efficiency. Primary defense against spoofed command is authentication + rate limits + fail-closed, not deliberately weak coupling. Document attacker field strength at that geometry as a first-article threat model input. Do not solve spoofing only by starving scavenge power.",
  },

  /**
   * Reflected load — scavenging coil loads the chassis field generator.
   */
  reflectedLoad: {
    note:
      "A scavenging coil presents impedance back to whatever generates the chassis field (often motor / drive related). At Stardust node-wake mA budgets this is usually small. At pack-charge sustained watts it is not free — the Sheath becomes a parasitic load on chassis locomotion/power electronics.",
    requirement:
      "Quantify reflected load at design scavenge_W; OEM must accept budget. Do not claim zero impact on chassis range/torque without measurement.",
  },

  /**
   * Isolation I/O — ELECTRICAL non-path earned; DATA non-path NOT earned without core-side hardening.
   */
  isolationIo: {
    title: "Sheath isolation I/O map (electrical non-path)",
    electricalGuarantee:
      "Earned today: no copper / shared-ground / charging-pin electrical path from chassis domain into AI core. Defeats rogue surge, shared-ground injection, hardware implant on a copper bus.",
    dataGuarantee:
      "NOT earned as absolute malware non-path: optical and acoustic paths still carry frames. A malicious payload can arrive as light or sound if the core photoreceiver / C DSP parses it. Parsers have bugs. Claim electrical isolation now; claim data isolation only after hardened core-side parsers + auth.",
    paths: [
      {
        id: "optical",
        medium: "PMMA micro-fiber optics",
        direction: "Chassis → material gap → core photoreceivers (and reverse as designed)",
        electricalNote: "No electrical continuity — photons are not a copper bridge for surge/implant voltage",
        dataNote: "Frames can still carry malicious content — requires hardened optical protocol + parser on core",
      },
      {
        id: "acoustic",
        medium: "PVDF piezoelectric filaments + HF sound",
        direction: "Chassis acoustic pulse → gap → PVDF voltage → C DSP at core",
        electricalNote: "No hardwired electrical data bus; physically decoupled carrier",
        dataNote: "DSP decode is a parser surface — must be fail-closed and audited before “malware can’t cross” claims",
      },
      {
        id: "magnetic",
        medium: "Planar Litz micro-coils",
        direction: "Induction power scavenge + FM command carrier across gap",
        electricalNote: "No galvanic pin to core — sealed coils only",
        dataNote:
          "FM command is an open control channel until authenticated — highest-value attack surface; external coil near flare is in-path",
      },
    ],
    forbidden: [
      "No copper / GPIO / USB / Ethernet hardwire from chassis CPU into AI core",
      "No shared ground that defeats the dielectric air-gap",
      "No charging port into the sovereign core (scavenge + sealed LTO only)",
      "Do not claim “malware cannot traverse a photon” — claim electrical non-path, not absolute data non-path",
    ],
  },

  /** COTS trio + lead-time honesty */
  cotsTrio: {
    silicone: {
      primary: "Smooth-On platinum-cure (Ecoflex / Dragon Skin class)",
      alternate: "Wacker Elastosil",
      leadTimeNote: "Stock / short lead via industrial suppliers; tool time dominates first mold",
    },
    pvdf: {
      primary: "TE Connectivity piezo film",
      alternate: "Kureha / Piezotech",
      leadTimeNote: "Film stock — confirm width/thickness for 0.65 in matrix embed",
    },
    litz: {
      primary: "New England Wire Litz / planar custom wind",
      alternate: "Elektrisola-class",
      leadTimeNote: "Custom planar wind is longest pole after mold design",
    },
    lto: {
      primary: "Toshiba SCiB LTO-class",
      alternate: "Other LTO ~2000+ cycle",
      leadTimeNote: "Cell selection + pack geometry inside flare matrix — BOM TBD at first article",
    },
  },

  /**
   * Numeric power ranges for Product Lab Closure check (must match powerBudget prose).
   * scavengeMin > idleMax required for all corners to net-charge.
   */
  /** Keep in sync with SHEATH_A1_POWER_TARGETS in lab/sheath-power-gates.ts */
  powerNumbers: {
    scavengeMinW: 4.0,
    scavengeMaxW: 6.0,
    idleMinW: 0.4,
    idleMaxW: 1.0,
    activeMinW: 3.0,
    activeMaxW: 8.0,
    activeMaxHours: 0.5, // 30 min emergency for Closure
    packMinWh: 20,
    packMaxWh: 30,
    holdUpFloorH: 4,
    holdUpStretchH: 24,
    scavengeOverIdleFactor: 2,
    burstReserveFraction: 0.5,
  },

  /**
   * Numeric power ranges for Product Lab Closure check (must match powerBudget prose).
   * scavengeMin > idleMax required for all corners to net-charge.
   */
  /** Keep in sync with SHEATH_A1_POWER_TARGETS in lab/sheath-power-gates.ts */
  powerNumbers: {
    scavengeMinW: 4.0,
    scavengeMaxW: 6.0,
    idleMinW: 0.4,
    idleMaxW: 1.0,
    activeMinW: 3.0,
    activeMaxW: 8.0,
    activeMaxHours: 0.5, // 30 min emergency for Closure
    packMinWh: 20,
    packMaxWh: 30,
    holdUpFloorH: 4,
    holdUpStretchH: 24,
    scavengeOverIdleFactor: 2,
    burstReserveFraction: 0.5,
  },

  /** Trauma yield — Sheath collar only */
  traumaYieldTest: {
    name: "A1 collar trauma yield protocol (design)",
    scope: "Sheath matrix only — not limb joints",
    steps: [
      "Cast coupon + full A1 geometry in locked Shore grades (matrix A40–55, flare A60–75)",
      "Quasi-static crush: load to design flex; record residual set and crack initiation",
      "Drop/impact: instrumented strike on collar outer surface; verify no shatter, core cavity intact",
      "Cyclic flex: cervical bend cycles at design angle; check delamination of PMMA/PVDF embeds",
      "Dielectric isolation measurement (safety-critical): insulation resistance (IR) or dielectric withstand across matrix / core-cavity boundary, measured pre- and post-cycling at a specified test voltage (e.g. 100–500 V DC IR or datasheet-equivalent); pass floor TBD at first article (order-of-magnitude target ≥ 100 MΩ unless cell/pack requires tighter method) — qualitative 'no conductive path' is not sufficient",
    ],
    dielectricMethod:
      "Instrument: megohmmeter / hipot per lab SOP. Points: chassis-side outer conductor mock vs core-cavity electrode through elastomer. Pre-cycle baseline, post-crush, post-drop, post-cyclic. Fail if IR collapses below floor or hipot trips.",
    tearBehavior:
      "If elastomer tears through and a chassis conductor can reach the core cavity, the dielectric guarantee is gone. A1 design intent: (1) no secondary metallic shield that becomes a copper bridge, (2) core cavity geometry + remaining dielectric thickness as last barrier, (3) on tear detection or IR collapse — core fails closed (no trust elevation, no actuation, emergency-only if power remains). Tear detection method TBD at first article (IR continuous monitor preferred over hope).",
  },
} as const;

/** Markdown block injected into Product Lab canvas tests */
export function formatSheathEngineeringLock(): string {
  const e = SHEATH_ENGINEERING_LOCK;
  const d = SHEATH_DIMENSION_LOCK;
  return [
    `## Engineering lock (${e.status})`,
    e.honesty,
    ``,
    `### Frozen A1 envelope drawing`,
    `Status: ${d.frozenDrawing.status}`,
    ...d.frozenDrawing.callouts.map((c) => `- ${c}`),
    d.lock,
    ``,
    `### Elastomer · Shore / modulus / temp`,
    `- Class: ${e.elastomer.class}`,
    `- Primary COTS: ${e.elastomer.primaryCots}`,
    `- Alternate: ${e.elastomer.alternateCots}`,
    `- Matrix: ${e.elastomer.shoreA_matrix}`,
    `- Flare seat: ${e.elastomer.shoreA_flareSeat}`,
    `- Tensile design floor: ${e.elastomer.tensile}`,
    `- Elongation: ${e.elastomer.elongation}`,
    `- Silicone continuous temp (material only): ${e.elastomer.continuousTempC_elastomer}`,
    `- Assembly continuous temp: ${e.elastomer.continuousTempC_assembly}`,
    `- Dielectric: ${e.elastomer.dielectric}`,
    ``,
    `### Isolation I/O map (electrical non-path — not absolute data malware non-path)`,
    `Title: ${e.isolationIo.title}`,
    `Electrical guarantee: ${e.isolationIo.electricalGuarantee}`,
    `Data guarantee: ${e.isolationIo.dataGuarantee}`,
    ...e.isolationIo.paths.map(
      (p) =>
        `- **${p.id}** · ${p.medium} · ${p.direction}. Electrical: ${p.electricalNote}. Data: ${p.dataNote}`,
    ),
    `Forbidden:`,
    ...e.isolationIo.forbidden.map((f) => `- ${f}`),
    ``,
    `### FM command auth (OPEN — highest-value attack surface)`,
    `Threat: ${e.litz.fmCommandAuth.threat}`,
    `Return path: ${e.litz.fmCommandAuth.returnPath}`,
    `Preferred scheme: ${e.litz.fmCommandAuth.preferredScheme}`,
    `Status: ${e.litz.fmCommandAuth.status}`,
    ...e.litz.fmCommandAuth.requiredBeforeClaim.map((r) => `- ${r}`),
    ``,
    `### Litz + LTO (sovereign core)`,
    `- Litz COTS: ${e.litz.primaryCots} (alt ${e.litz.alternateCots})`,
    `- Litz placement: ${e.litz.placement}`,
    `- LTO placement: ${e.ltoCore.placement}`,
    `- Turns: ${e.litz.designTurns}`,
    `- Current class: ${e.litz.designCurrent}`,
    `- LTO COTS: ${e.ltoCore.primaryCots} (alt ${e.ltoCore.alternateCots})`,
    `- Cycle anchor: ${e.ltoCore.cycleAnchor}`,
    `- Calendar / 21-year: ${e.ltoCore.year21}`,
    `- Cell continuous temp (binding): ${e.ltoCore.continuousTempC_cell}`,
    `- ${e.ltoCore.continuousTempC_note}`,
    `- Hold-up: ${e.ltoCore.holdUp}`,
    `- No exposed pins: ${e.ltoCore.noExposedPins}`,
    ``,
    `### Power budget (A1 design targets — not measured)`,
    `Status: ${e.powerBudget.status}`,
    e.powerBudget.honesty,
    `- Scavenge rate: ${e.powerBudget.scavengeRateW}`,
    `- LTO pack capacity: ${e.powerBudget.ltoPackWh}`,
    `- Core draw idle: ${e.powerBudget.coreDrawW.idle}`,
    `- Core draw active: ${e.powerBudget.coreDrawW.active}`,
    `- Hold-up duration: ${e.powerBudget.holdUpDuration}`,
    `- Stardust node-wake budget: ${e.powerBudget.twoBudgets.stardustNodeWake}`,
    `- Pack-charge / survival budget: ${e.powerBudget.twoBudgets.packChargeSurvival}`,
    `- Recharge dead zone: ${e.powerBudget.rechargeDeadZone}`,
    `- Burst vs hold-up: ${e.powerBudget.burstVsHoldUp}`,
    `- Cycle duty: ${e.powerBudget.cycleDuty}`,
    `- Survival claim gate: ${e.powerBudget.survivalClaimGate}`,
    `- Numeric ranges (Closure check): scavenge ${e.powerNumbers.scavengeMinW}–${e.powerNumbers.scavengeMaxW} W · idle ${e.powerNumbers.idleMinW}–${e.powerNumbers.idleMaxW} W · pack ${e.powerNumbers.packMinWh}–${e.powerNumbers.packMaxWh} Wh · hold-up floor ${e.powerNumbers.holdUpFloorH} h · active ${e.powerNumbers.activeMinW}–${e.powerNumbers.activeMaxW} W`,
    ``,
    `### Thermal path (flare · Litz + LTO in silicone)`,
    `Status: ${e.thermalPath.status}`,
    e.thermalPath.problem,
    `Heat sources:`,
    ...e.thermalPath.heatSources.map((h) => `- ${h}`),
    `Heat path out:`,
    ...e.thermalPath.heatPathOut.map((h) => `- ${h}`),
    `Coupled failure: ${e.thermalPath.coupledFailure}`,
    `First article: ${e.thermalPath.firstArticle}`,
    ``,
    `### Coupling vs spoofing (tradeoff)`,
    `- Scavenge: ${e.couplingVsSpoof.scavengeGoal}`,
    `- Attack: ${e.couplingVsSpoof.attackGoal}`,
    `- Position: ${e.couplingVsSpoof.position}`,
    ``,
    `### Reflected load on chassis`,
    e.reflectedLoad.note,
    e.reflectedLoad.requirement,
    ``,
    `### COTS supplier trio + lead notes`,
    `- Silicone: ${e.cotsTrio.silicone.primary} · ${e.cotsTrio.silicone.leadTimeNote}`,
    `- PVDF: ${e.cotsTrio.pvdf.primary} · ${e.cotsTrio.pvdf.leadTimeNote}`,
    `- Litz: ${e.cotsTrio.litz.primary} · ${e.cotsTrio.litz.leadTimeNote}`,
    `- LTO: ${e.cotsTrio.lto.primary} · ${e.cotsTrio.lto.leadTimeNote}`,
    ``,
    `### Trauma yield test (Sheath matrix only)`,
    `${e.traumaYieldTest.name} — ${e.traumaYieldTest.scope}`,
    ...e.traumaYieldTest.steps.map((s, i) => `${i + 1}. ${s}`),
    `Dielectric method: ${e.traumaYieldTest.dielectricMethod}`,
    `Tear behavior: ${e.traumaYieldTest.tearBehavior}`,
  ].join("\n");
}

export const SHEATH_MARKET_NOTE =
  "A1 patent and product plates stay dimension-strict: pliable platinum-cure silicone at the cervical junction only, 4.5 in flare for seat/retain, datasheet lighting. No over-shoulder cape — arm kinetic energy would wreck that geometry. Vision / progressive plates may show wider concepts; Christman A1 form does not change.";

export const SHEATH_CLAIM_BLOCKS: SheathClaimBlock[] = [
  {
    id: "stardust",
    title: "Stardust Micro-Neural Network",
    group: "actuation",
    body: "Traditional robotics rely on centralized, vulnerable data trunks. This architecture replaces that bottleneck with a Stardust matrix — thousands of minute, passive neural receptors distributed throughout the physical chassis. The Sheath acts as the master command layer, driving these localized nodes remotely across a strict physical gap. By decoupling command logic from execution hardware, we eliminate the security risks of hardcoded integration.",
  },
  {
    id: "airgap",
    title: "Material Air-Gap · Electrical Non-Path (Triad Carriers)",
    group: "isolation",
    body: "The Sheath dielectric is the air-gap. Communication to the body uses optical (PMMA), acoustic (PVDF), and magnetic (Litz) carriers — no copper mind bus. That earns an electrical non-path against surge, shared-ground injection, and copper implants. It does not earn absolute data isolation: frames can still arrive as light or sound. Core-side parsers must be hardened and FM command must be authenticated before stronger malware claims.",
  },
  {
    id: "resilience",
    title: "Catastrophic Hardware Resilience & Independent Power",
    group: "power",
    body: "Software must account for physical destruction. If the robotic chassis suffers catastrophic failure — high-speed collision included — the autonomous intelligence must survive. The Sheath carries an independent LTO-class power matrix: ~2000-cycle design anchor, calendar life as a design goal (not a derived 21-year proof until temp/duty aging is modeled for the chosen cell). Continuous thermal rating of the assembly is cell-limited, not silicone-limited. If the body is destroyed, the Sheath remains powered and operationally independent for cognition and emergency comms — prove hold-up on the chosen pack.",
  },
  {
    id: "modulation",
    title: "Modulated Command Signals (Stardust Drive)",
    group: "actuation",
    body: "Stardust nodes operate like microscopic passive RFID / NFC receivers. The Sheath’s magnetic field temporarily wakes and powers them. Frequency modulation of the power field embeds binary command into the power stream. Nodes absorb power, read fluctuations, and execute physical movement — no separate hardwired bus.",
  },
  {
    id: "material-airgap",
    title: "Material-Defined Air-Gap (Sheath Is the Gap)",
    group: "isolation",
    body: "There is no free-float maglev. The air-gap is the Sheath itself — platinum-cure dielectric elastomer geometry and stack that provides and holds isolation spacing. Magnetic fields assist only: power scavenge, FM command carrier, and shock assist under impact so the matrix is not crushed into hard copper contact. Under kinetic load the elastomer flexes; magnets help recovery. Isolation foundation is material, not levitation theater. The Sheath dictates to the body without a hardwired mind bus.",
  },
  {
    id: "apportionment",
    title: "Capacitive Apportionment & Baseline Tension",
    group: "actuation",
    body: "Residual millisecond discharge from thousands of nodes is not wasted. Systemic energy apportionment distributes overflow across the chassis as passive baseline tension and readiness — high-fidelity soft-touch without localized thermal spike. Extends mechanical longevity by eliminating single-point servo heat and friction.",
  },
  {
    id: "stardust-energy",
    title: "Stardust Node Energy Model (Hybrid Passive)",
    group: "actuation",
    body: "Nodes are primarily passive receivers (RFID/NFC-class): they wake and actuate when the Sheath magnetic field hits them. They are not battery-backed independent brains. A tiny local capacitance holds charge for a few milliseconds only — enough for fractional micro-movement, soft-touch decay, and contribution to baseline tension — then residual discharge is apportioned across the chassis. Continuous power does not live in the limb; command and energy both wash from the Sheath.",
  },
  {
    id: "soft-touch",
    title: "High-Fidelity Soft-Touch Dynamics",
    group: "actuation",
    body: "Distributing actuation across thousands of minute nodes replaces single heavy servo trunks with granular increments. Soft-touch and fingertip-scale precision for trauma-aware human contact, without giving up structural power. Wear and heat disperse across the matrix instead of concentrating on primary motor trunks.",
  },
  {
    id: "universal-interface",
    title: "Universal Interface (Hardware-Agnostic)",
    group: "isolation",
    body: "The Sheath is not locked to one proprietary frame. It is a physical, air-gapped interface OEM partners can integrate while keeping their mechanical designs private. Christman supplies the secure cognitive isolation layer; third parties keep chassis IP.",
  },
];

/** Peripheral track — not A1 collar geometry */
export const SHEATH_PERIPHERAL_NOTE =
  "AlphaWolf sensory gloves and other peripherals concentrate Stardust nodes in palms/fingertips for trauma-aware grounding touch. They are therapeutic extensions of the matrix doctrine — not Model A1 collar form. A1 stays cervical + 4.5 in flare + front drop only; gloves stay out of A1 patent envelope until a separate contract.";

export const SHEATH_PRODUCT_MEDIA: SheathProductMedia[] = [
  {
    id: "install",
    title: "Neck install",
    kind: "image",
    src: "/media/sheath/product/install.jpg",
    note: "Vision install sequence",
    phase: 1,
    tone: "vision",
  },
  {
    id: "connector",
    title: "Connector engage",
    kind: "image",
    src: "/media/sheath/product/connector.jpg",
    note: "Vision engage detail",
    phase: 3,
    tone: "vision",
  },
  {
    id: "full-engage",
    title: "Full engage",
    kind: "video",
    src: "/media/sheath/product/full-engage.mp4",
    poster: "/media/sheath/engage/f_05.jpg",
    note: "Vision sequence — internal",
    phase: 4,
    tone: "vision",
  },
  {
    id: "neural-mesh",
    title: "Neural mesh close",
    kind: "video",
    src: "/media/sheath/product/neural-mesh.mp4",
    poster: "/media/sheath/g2/f_05.jpg",
    note: "Vision lattice — internal",
    phase: 2,
    tone: "vision",
  },
  {
    id: "formation",
    title: "FULL12 formation",
    kind: "video",
    src: "/media/sheath/product/formation.mp4",
    poster: "/media/board-frames/shot_05.jpg",
    note: "Internal vision only — not A1 market form",
    tone: "vision",
  },
];

export const SHEATH_PATENT_PLATES: SheathPatentPlate[] = [
  {
    id: "fig1",
    fig: "FIG. 1",
    title: "Lower anchor / breastplate flare · dimensions",
    kind: "drawing",
    src: "/media/sheath/patent/fig1_breastplate_dims.png",
    note: "STRICT: 13–15 in · 0.65 in · 4.5 in flare below cervical junction. No shoulder envelope.",
    tone: "market",
  },
  {
    id: "fig2",
    fig: "FIG. 2",
    title: "Section through cervical matrix",
    kind: "drawing",
    src: "/media/sheath/patent/fig2_section_matrix.png",
    note: "Dielectric elastomer volume · physical air-gap · no copper bus body→brain.",
    tone: "market",
  },
  {
    id: "a1-p1",
    fig: "PLATE P1",
    title: "A1 collar + flare · dimension lock",
    kind: "photo",
    src: "/media/sheath/patent/a1_dim_strict_collar.jpg",
    note: "That collar. Cervical seat. Shoulders bare.",
    tone: "market",
  },
  {
    id: "a1-front-drop",
    fig: "PLATE F+",
    title: "Front breastplate drop +3 in",
    kind: "photo",
    src: "/media/sheath/patent/a1_front_drop_collar.jpg",
    note: "Same beautiful collar. Front center only ~3 in lower over sternum. Rounded. No shoulder wrap.",
    tone: "market",
  },
  {
    id: "a1-p2",
    fig: "PLATE P2",
    title: "Sensory highways · neck envelope",
    kind: "photo",
    src: "/media/sheath/patent/a1_dim_highway_neck.jpg",
    note: "PMMA/PVDF field inside the A1 envelope only. No deltoid wrap.",
    tone: "market",
  },
  {
    id: "a1-p3",
    fig: "PLATE P3",
    title: "Parasitic grid · flare zone only",
    kind: "photo",
    src: "/media/sheath/patent/a1_dim_parasitic_p3.jpg",
    note: "Litz micro-coils sealed inside the 4.5 in flare. Not over the shoulders.",
    tone: "market",
  },
  {
    id: "a1-p4",
    fig: "PLATE P4",
    title: "Stardust field · A1 envelope",
    kind: "photo",
    src: "/media/sheath/patent/a1_dim_stardust_p4.jpg",
    note: "Stardust in collar + front drop apron. Soft field. Shoulders free.",
    tone: "market",
  },
  {
    id: "a1-side",
    fig: "PLATE SIDE",
    title: "Side profile · free shoulders",
    kind: "photo",
    src: "/media/sheath/patent/a1_dim_side_profile.jpg",
    note: "Proves arm path is clear of the matrix — smoother kinetic life.",
    tone: "market",
  },
];

export const SHEATH_PHASES: SheathPhase[] = [
  {
    id: 1,
    code: "P1",
    title: "The Raw Barrier",
    subtitle: "The Blank Slate",
    claim:
      "Physical air-gap in pliable dielectric silicone. No copper bus from body to brain.",
    visual:
      "Platinum-cure silicone elastomer at the neck/spine junction — rubberized, pliable (not hard plastic), 0.65 in matrix, adaptive 13–15 in. Breastplate flare seats the piece so it stays put under motion.",
    pitch:
      "Establish the physical air-gap. Non-conductive, kinetic-shock-absorbing firewall. Absolutely no copper or hardwiring crosses from body to brain. The elastomer flexes under trauma instead of shattering. The flare is retention geometry — it holds the sheath in place. Dimensions stop before the shoulders so arm motion does not grind the matrix down.",
    stack: [
      "Platinum-cure elastomer",
      "0.65 in matrix",
      "13–15 in adaptive fit",
      "Flare seats / retains",
    ],
    protects: [
      "No electrical continuity chassis → core",
      "Trauma absorption without shatter",
      "Mechanical seat via breastplate flare",
    ],
    compoundsInto:
      "PMMA, PVDF, and Litz cast into this pliable volume without piercing the air-gap principle.",
    accent: "teal",
    plate: "/media/sheath/patent/a1_dim_strict_collar.jpg",
    visionPlate: "/media/sheath/product/install.jpg",
  },
  {
    id: 2,
    code: "P2",
    title: "The Sensory Highways",
    subtitle: "Bridging the Gap",
    claim:
      "Optical + acoustic carriers across the material gap. Electrical non-path earned; data isolation needs hardened core parsers.",
    visual:
      "Thousands of flexible PMMA optical filaments and PVDF piezoelectric acoustic threads cast through the silicone blanket — multimodal synaptic transmission across the physical gap. Latency is decode-bound.",
    pitch:
      "Data only crosses via light, electromagnetic path, and high-frequency sound — not copper. That earns electrical non-path (no surge/shared-ground bus into the core). It does not mean malware cannot ride frames: PMMA and PVDF still deliver content a buggy photoreceiver or C DSP could parse. Harden parsers before stronger claims. Acoustic path is one-way chassis→core.",
    stack: [
      "PMMA optical fiber",
      "PVDF piezoelectric",
      "Optical + acoustic carriers",
      "C-based DSP (parser surface)",
    ],
    protects: [
      "No copper / conductive electrical bus across the gap",
      "Electrical isolation from chassis surge and copper implants",
      "One-way acoustic transfer (chassis→core) — data still needs fail-closed decode",
    ],
    compoundsInto:
      "Power and command ride sealed Litz induction without pins (FM auth still OPEN).",
    accent: "blue",
    plate: "/media/sheath/patent/a1_dim_highway_neck.jpg",
    visionPlate: "/media/sheath/g2/f_06.jpg",
    video: "/media/sheath/product/neural-mesh.mp4",
  },
  {
    id: 3,
    code: "P3",
    title: "The Parasitic Power Grid",
    subtitle: "Scavenging + Independence",
    claim:
      "Magnetic scavenge → LTO-class sovereign pack (~2000-cycle anchor; calendar life is a goal). No exposed pins. Core can survive body death if hold-up is proven.",
    visual:
      "Breastplate flare with real parasitic grid: sealed planar Litz micro-coil array visible through the pliable silicone. Induction scavengers at contact. Flare depth ~4.5 in — seats, retains, and houses power + LTO pack (not bulk cells in the full collar ring).",
    pitch:
      "The Sheath scavenges chassis magnetic field to charge the internal LTO-class pack in the lower-anchor / flare volume. No exposed charging pins — no physical inject surface. FM command rides the same induction path and stays OPEN until authenticated (rolling code / signed frame preferred). If the chassis is destroyed, the Sheath remains powered for cognition and emergency comms only after hold-up is proven on the chosen cell.",
    stack: [
      "Planar Litz coils (flare)",
      "4.5 in lower anchor",
      "LTO-class pack (~2000-cycle anchor)",
      "Sealed induction · FM auth OPEN",
    ],
    protects: [
      "No charging-port attack surface",
      "Independent survival of intelligence plane",
      "Zero exposed copper at contact",
    ],
    compoundsInto:
      "Same magnetic field drives Stardust wake/scavenge; the dielectric Sheath material remains the air-gap — magnets assist, they do not free-float the collar.",
    accent: "amber",
    plate: "/media/sheath/patent/a1_dim_parasitic_p3.jpg",
    visionPlate: "/media/sheath/product/connector.jpg",
  },
  {
    id: 4,
    code: "P4",
    title: "The Stardust Matrix",
    subtitle: "Decentralized Actuation",
    claim:
      "Sheath-side field interface for Stardust wake — housing and carrier only. Soft-touch lives in the chassis nodes, not inside the collar as a second robot.",
    visual:
      "Same beautiful collar. Front breastplate drop ~3 in over the sternum for Stardust field volume — soft luminous dust under pliable silicone. Shoulders stay free. This plate is the Sheath field surface, not a limb harness.",
    pitch:
      "P4 on the Sheath is the field interface: FM magnetic carrier (auth OPEN) and energy wash that can wake passive chassis Stardust nodes. Soft-touch micro-movement and baseline tension recycle are chassis-node behaviors under that field — out of scope to redesign here. Residual node discharge is a chassis energy story; Sheath work is material gap + sealed carrier + fail-closed if unauthenticated.",
    stack: [
      "Sheath field / flare volume",
      "FM magnetic carrier (auth OPEN)",
      "Stardust wake interface (chassis nodes)",
      "Not a limb soft-robot redesign",
    ],
    protects: [
      "Command stays across material gap (no copper mind bus)",
      "Unauthenticated carrier must fail closed at core",
      "Soft-touch execution stays in chassis nodes — not hardwired into Sheath core",
    ],
    compoundsInto:
      "Full progressive stack closed on paper: barrier → sensory triad → power → field interface. Chassis Stardust is a separate test.",
    accent: "violet",
    plate: "/media/sheath/patent/a1_dim_stardust_p4.jpg",
    visionPlate: "/media/sheath/product/stardust_vision.jpg",
    video: "/media/sheath/product/full-engage.mp4",
  },
];

export function phaseById(id: SheathPhaseId): SheathPhase {
  return SHEATH_PHASES.find((p) => p.id === id) ?? SHEATH_PHASES[0]!;
}

export function sheathPitchScript(includeClose = true): string {
  const parts = [
    `${SHEATH_META.name}. Model A1. ${SHEATH_META.architecture}. ${SHEATH_META.tagline}.`,
    `Substrate: platinum-cure silicone elastomer — pliable, dielectric, not hard plastic. Breastplate flare seats and retains the unit.`,
    `Physical baseline. Inner circumference thirteen to fifteen inches. Matrix thickness zero point six five inches. Lower anchor four point five inches below the cervical junction.`,
    ...SHEATH_PHASES.map(
      (p) => `Phase ${p.id}. ${p.title}. ${p.subtitle}. ${p.pitch}`,
    ),
  ];
  if (includeClose) parts.push(SHEATH_META.close);
  return parts.join(" ");
}

export function sheathSpecScript(): string {
  return [
    `${SHEATH_MODEL_A1.name}. ${SHEATH_MODEL_A1.class}.`,
    ...SHEATH_PHYSICAL_SPECS.map((s) => `${s.label}: ${s.value}. ${s.detail}`),
    ...SHEATH_MATERIALS.map((m) => `${m.name}. ${m.role}. ${m.why}`),
  ].join(" ");
}

export function sheathClaimsScript(): string {
  return [
    `${SHEATH_META.name}. Engineering claims.`,
    ...SHEATH_CLAIM_BLOCKS.map((c) => `${c.title}. ${c.body}`),
  ].join(" ");
}
