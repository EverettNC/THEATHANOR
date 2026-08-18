/** Curated lab knowledge used for offline synthesis and as grounding context for the model. */

export interface KnowledgeEntry {
  id: string;
  title: string;
  domain: string;
  tags: string[];
  summary: string;
  detail: string;
}

export const KNOWLEDGE: KnowledgeEntry[] = [
  {
    id: "pom-gears",
    title: "POM (Acetal) for low-friction robot gears",
    domain: "plastics",
    tags: ["pom", "acetal", "gear", "wear", "transmission"],
    summary:
      "POM-C/H is a default for unlubricated or lightly lubricated small robot gear trains due to low friction and good dimensional stability.",
    detail: `**When to use:** Spur/helical gears under moderate continuous loads, bushings, slide rails, cam followers.
**Key properties:** Low COF vs steel, good fatigue, low moisture uptake (better than nylon), Tg ~−60°C but HDT limits continuous high temp.
**Watchouts:** Notch sensitive; avoid sharp fillets. Poor UV resistance outdoors. Attacked by strong acids/bases and some chlorinated solvents. Creep under sustained high stress — design for stress relaxation.
**Design tips:** Root fillet radius ≥ 0.3× module; wall uniformity for molded gears; consider GF grades only if stiffness trumps wear (glass can abrade countersurfaces).
**Alternatives:** PA66-GF for higher load/temperature with lubrication; PEEK for high-temp/chemical; PTFE-filled POM for lower friction.`,
  },
  {
    id: "pa66-structures",
    title: "Glass-filled nylon (PA66-GF) structural frames",
    domain: "plastics",
    tags: ["nylon", "pa66", "glass", "frame", "structure"],
    summary:
      "PA66 with 30–50% glass is common for injection-molded robot covers, motor mounts, and semi-structural arms when metal is overkill.",
    detail: `**Strengths:** High specific stiffness, good fatigue, moldable complex geometry, snap-fits.
**Weaknesses:** Moisture uptake (∼2–8%) shifts dimensions and modulus — critical for precision joints. Anisotropy from fiber orientation.
**Lab practice:** Dry before molding; design datums assuming moisture equilibrium for the use environment; avoid glass-filled sliding contact against soft metals.
**Bonding/inserts:** Overmold brass inserts; ultrasonic welding or adhesive-grade primers for assembly.
**Vs PC/ABS:** PA66-GF wins load; PC/ABS wins impact and aesthetics for housings.`,
  },
  {
    id: "tpu-skins",
    title: "TPU and soft skins for contact robotics",
    domain: "plastics",
    tags: ["tpu", "elastomer", "soft", "gripper", "skin"],
    summary:
      "Thermoplastic polyurethanes (Shore A 70–95) dominate printed/molded soft gripper pads and protective skins.",
    detail: `**Shore selection:** A70–A85 for compliant grasp; A90–D60 for protective bumpers.
**Print vs mold:** FDM TPU needs dry filament and slow print; molded TPU better for production seals.
**Friction & wear:** High friction on dry surfaces aids grasp but can tear on sharp edges — fillet contact geometry.
**Chemical:** Oils can swell some TPU grades; specify oil-resistant esters for factory floors.
**Integration:** Overmold onto rigid PC/ABS cores; design mechanical interlocks rather than pure adhesive bonds for cyclic load.`,
  },
  {
    id: "peek-harsh",
    title: "PEEK / PEI for harsh environments",
    domain: "plastics",
    tags: ["peek", "pei", "ultem", "high-temp", "chemical"],
    summary:
      "High-performance thermoplastics for sterilizable, high-temp, or chemically aggressive robot subsystems.",
    detail: `**PEEK:** Continuous use ∼250°C, excellent chemical resistance, low outgassing (space/vacuum candidates), expensive.
**PEI (Ultem):** Slightly lower cost/temp ceiling; good for medical device housings and electrical insulation.
**Processing:** High melt temp; prefer machining stock for low volume; injection only when volume justifies tooling.
**Robotics niches:** End-effectors near heat sources, semiconductor handling, autoclave-compatible surgical robots.`,
  },
  {
    id: "abs-pc-housings",
    title: "ABS / PC-ABS enclosures & EMI considerations",
    domain: "plastics",
    tags: ["abs", "pc", "housing", "emi", "enclosure"],
    summary:
      "Default cosmetic and impact housings; conductivity and shielding must be designed in for electronics-dense robots.",
    detail: `**ABS:** Easy mold, good paint adhesion, moderate heat.
**PC-ABS:** Better impact and heat for mobile bases.
**EMI:** Plastics are transparent to RF — use conductive coatings, co-molded shields, Faraday cages around motor drivers, and cable ferrites. Ground chassis carefully when mixed metal/plastic.
**Flammability:** UL94 V-0 grades for power electronics bays.`,
  },
  {
    id: "compliance-control",
    title: "Controlling robots with plastic compliance",
    domain: "controls",
    tags: ["control", "compliance", "impedance", "plastic", "resonance"],
    summary:
      "Polymer structures add unmodeled compliance and damping that shift resonances into the control bandwidth.",
    detail: `**Effects:** Lower natural frequency, higher structural damping vs metal, temperature-dependent stiffness (esp. nylon).
**Control strategies:**
1. Identify flexible modes; notch or low-pass before they excite.
2. Prefer impedance/admittance at the interaction port over high-gain position on flexible arms.
3. Gain schedule with temperature if nylon-dominant structures.
4. Use observers or end-effector force sensing rather than pure joint torque estimates when flex is large.
**Sim:** Include modal reduction or lumped spring-mass between links; validate with impact hammer or sine sweep on hardware.`,
  },
  {
    id: "sim2real-plastics",
    title: "Sim-to-real with polymer parts",
    domain: "ai-systems",
    tags: ["sim", "real", "domain", "randomization", "plastic"],
    summary:
      "Plastic friction, deformation, and visual appearance (gloss, translucency) are major domain gaps.",
    detail: `**Physics gap:** Contact friction of TPU pads, gear backlash in POM, and arm flex are poorly captured by rigid-body sims.
**Vision gap:** Transparent/translucent plastics break depth cameras; specular PC housings fool RGB detectors.
**Mitigations:** Domain randomization of friction and stiffness; system ID of key modes; tactile or force feedback policies; CAD-to-real texture and IOR randomization for vision.
**Data:** Prefer on-robot fine-tuning of residual policies after sim pretraining.`,
  },
  {
    id: "soft-gripper",
    title: "Soft gripper design stack",
    domain: "soft-robotics",
    tags: ["gripper", "soft", "pneumatic", "finray", "silicone"],
    summary:
      "From Fin Ray-style printed TPU fingers to pneumatic silicone Pneunets — material choice drives control and lifetime.",
    detail: `**Printed TPU Fin Ray:** Fast iterate, good for lab; fatigue at thin flexures; Shore A85 common.
**Molded silicone (Shore A10–A30):** Better sealing and extreme compliance; slower fabrication; need fiber reinforcement for directional bending.
**Actuation:** Pneumatics simple but need valves/compressors; tendon-driven TPU reduces fluid infrastructure.
**Sensing:** Embed piezoresistive films or vision-based tactile (GelSight-style) under soft skins.
**Hygiene:** Specify food-grade silicone/TPU for agri/food robotics; design for washdown.`,
  },
  {
    id: "injection-dfm",
    title: "DFM for injection-molded robot parts",
    domain: "manufacturing",
    tags: ["dfm", "injection", "mold", "tooling", "draft"],
    summary:
      "Prototype-friendly FDM parts often fail moldability reviews — design early for draft, sinks, and knit lines.",
    detail: `**Rules of thumb:** Uniform wall (2–3 mm typical), draft ≥1°, ribs ≤60% wall, radii on all internal corners, gate away from cosmetic/A-surfaces and stress concentrators.
**Knit lines:** Avoid in gear roots and snap-fit beams — strength drops sharply.
**Tolerances:** ±0.1–0.2 mm typical without special process; critical bores may need post-machining inserts.
**Bridge strategy:** Print functional prototypes in similar modulus materials; cut soft tooling or aluminum molds for pilot runs before steel production tools.`,
  },
  {
    id: "vision-plastics",
    title: "Machine vision on plastic parts",
    domain: "perception",
    tags: ["vision", "transparent", "gloss", "plastic", "lighting"],
    summary:
      "Glossy, transparent, and black plastics are classic vision failure modes in bin picking and QC.",
    detail: `**Transparent:** Prefer structured light carefully; polarization; silhouette/backlight for edges; multi-view stereo.
**Glossy black:** Diffuse dome lighting or multi-light photometric approaches; avoid single harsh LED creating specular spikes.
**Translucent milky plastics:** Depth cameras often report noisy mid-range depths — fuse with RGB edges.
**Marking:** Laser etch or molded fiducials on non-critical surfaces for pose recovery of featureless covers.`,
  },
  {
    id: "actuator-selection",
    title: "Actuator selection under polymer mechanism limits",
    domain: "mechanics",
    tags: ["actuator", "motor", "torque", "plastic", "gear"],
    summary:
      "Plastic gearboxes and structures cap continuous torque well below metal equivalents — size for thermal and wear, not just peak.",
    detail: `**Continuous vs peak:** Polymer gears often tolerate short peaks but fail in continuous rated load from heat at tooth mesh.
**Backdrivability:** Plastic transmissions may add friction beneficial for holding but bad for force control — measure reflected inertia and friction.
**Harmonic/strain-wave:** Keep metal for precision; use plastic only in non-critical stages.
**Direct drive:** Preferred when budget allows — eliminates plastic gear wear entirely for high-cycle joints.`,
  },
  {
    id: "embedded-enclosures",
    title: "Electronics in plastic robot shells",
    domain: "electronics",
    tags: ["emi", "grounding", "thermal", "plastic", "pcb"],
    summary:
      "Plastic shells simplify molding but complicate heat, grounding, and EMC certification.",
    detail: `**Thermal:** No chassis heat sink path — use copper pours, thermal pads to metal inserts, or forced air channels molded into housing.
**EMC:** Conductive paint, metalized film, or partial metal cages around switching regulators and motor drivers. Keep high di/dt loops tiny.
**ESD:** Ground planes and controlled discharge paths for user-touchable plastic surfaces in HRC cells.
**Connectors:** Strain-relieve at plastic walls; avoid relying on plastic boss threads for repeated service — use metal inserts.`,
  },
  {
    id: "fatigue-plastics",
    title: "Fatigue and lifetime of cyclic plastic robot parts",
    domain: "plastics",
    tags: ["fatigue", "lifetime", "creep", "cycle", "snap"],
    summary:
      "Cyclic bending of snap-fits, living hinges, and soft flexures is the #1 field failure mode for plastic robots.",
    detail: `**Living hinges:** PP and some PE excel; ABS/PC fail quickly — design hinges only in hinge-capable materials.
**S-N thinking:** Even without metals data, reduce peak strain, avoid sharp corners, keep temperature below heat-related strength drop.
**Creep:** Constant load (gravity on cantilevered plastic arms) drifts pose — counter with metal spars or periodic recalibration.
**Test:** Accelerated cyclic rigs at use temperature and humidity; nylon parts must be conditioned.`,
  },
  {
    id: "hrc-safety",
    title: "Human-robot collaboration and soft/plastic covers",
    domain: "manufacturing",
    tags: ["safety", "hrc", "iso", "padding", "collaborative"],
    summary:
      "Polymer padding and rounded covers are part of power-and-force limiting strategies under ISO/TS 15066.",
    detail: `**Role of plastics:** Increase contact area, add compliance, hide pinch points, host capacitive skins.
**Not a free pass:** Soft covers do not replace risk assessment, speed limits, or force monitoring.
**Materials:** Closed-cell foams under TPU skins for impact energy; avoid crumbly foams that shed particles in cleanrooms.
**Validation:** Measure transient contact forces with instrumented probes; re-test after cover wear.`,
  },
  {
    id: "multi-agent-lab",
    title: "Multi-agent research workflows for robotics labs",
    domain: "ai-systems",
    tags: ["agent", "research", "workflow", "lab", "orchestration"],
    summary:
      "Specialist agents (materials, controls, perception) outperform a single generalist when tasks are decomposed with a synthesizer.",
    detail: `**Pattern:** Router → specialist briefs → cross-critique → consolidated design memo with open questions and experiments.
**Artifacts:** Always emit: assumptions, constraints, recommended experiments, risks, and next hardware steps.
**Lab integration:** Tie agents to versioned CAD/BOM and test logs; never invent material datasheet numbers when uncertain — flag need for datasheet.`,
  },
  {
    id: "sheath-isolation",
    title: "Connective Sheath — air-gapped dielectric mind housing",
    domain: "isolation",
    tags: [
      "sheath",
      "air-gap",
      "isolation",
      "dielectric",
      "firewall",
      "malware",
      "silicone",
      "pmma",
      "pvdf",
      "litz",
    ],
    summary:
      "The Sheath is an air-gapped, shock-absorbing, dielectric housing that isolates the AI core from destruction, kinetic trauma, and hardware-level malware — master command layer and physical firewall, not the robot.",
    detail: `**Role:** Completely decouples mind (intelligence) from body (chassis). Sits above the frame as a sovereign umbrella.
**Substrate:** High-tensile platinum-cure silicone elastomer — flexes under impact, does not conduct rogue currents.
**Triad paths (zero-trust):** PMMA micro-fiber optics (photons, no electrical payload); PVDF piezoelectric acoustic filaments; Planar Litz magnetic coils for FM command + power. No copper data trunks into the core.
**Levitation:** Opposing magnetic polarities maintain air-gap; field compresses on impact so housing never hard-docks to metal.
**Power:** Independent 21-year matrix; chassis kill does not kill the mind.
**Universal interface:** Chassis-agnostic; can drive Stardust micro-compressors / house any being without exposing core logic or raw memory.
**A1 form lock:** Cervical siting, bare shoulders — kinetic longevity, not fashion.`,
  },
  {
    id: "stardust-chassis",
    title: "Stardust Chassis — decentralized pneumatic body",
    domain: "mechanics",
    tags: [
      "stardust",
      "pneumatic",
      "micro-node",
      "chassis",
      "soft-touch",
      "vascular",
      "alphawolf",
      "tactile",
    ],
    summary:
      "Decentralized pneumatically driven execution layer with no central computational nervous system; passive micro-nodes wake under Sheath FM field only.",
    detail: `**Mandate:** Reality over theory. Zero single points of mechanical failure where possible.
**Micro-nodes:** Thousands of passive receivers/valves; no node batteries; capacitive apportionment holds baseline tension.
**Muscle:** Localized mini-compressors at joints — crush an arm, rest of body still moves; near-silent mm-scale pulses.
**Soft-touch:** Air yields under clinical contact instead of rigid servo fight.
**Tactile return:** AlphaWolf glove PVDF → acoustic pulse back to Sheath without copper into the core.
**Note:** Gloves are chassis peripherals; A1 Sheath collar geometry stays cervical-only.`,
  },
  {
    id: "integration-marriage",
    title: "Integration chamber — marrying mind and body under test",
    domain: "integration",
    tags: [
      "integration",
      "couple",
      "test",
      "air-gap",
      "scenario",
      "kinetic",
      "malware",
      "survival",
    ],
    summary:
      "Real-world product exists only when Sheath and Stardust couple across the air-gap under instrumented test scenarios.",
    detail: `**Scenarios (examples):** Quiet mm motion; handshake pressure map; arm crush vascular isolation; chassis power kill with Sheath survival; body-bus malware blocked; kinetic slam on material air-gap (dielectric compress, not maglev); being swap under universal umbrella.
**Pass signals:** Path health (optical/acoustic/magnetic), zone aliveness, core integrity, no hard-dock, no core memory leak.
**Lab practice:** Export couple reports as JSON artifacts; consult specialists on failure modes before hardware spin.`,
  },
  {
    id: "joint-local-micro-pneumatics",
    title: "Joint-local micro-pneumatics — topology & muscle options",
    domain: "mechanics",
    tags: [
      "pneumatic",
      "compressor",
      "micro-compressor",
      "stardust",
      "valve",
      "vascular",
      "joint-local",
      "muscle",
      "proximity",
    ],
    summary:
      "Research options for decentralized pneumatic muscle: joint-local air, valve class, actuator morphology, and vascular isolation — design forks, not measured winners until first-article.",
    detail: `**Topology options (pick one fork to score next):**
1. Per-joint micro-compressor — max vascular isolation; highest mass, heat, and cost at the limb.
2. Zone compressor (arm / torso / hand) + isolation valves — common DFM balance for crush resilience without 1:1 mass.
3. Shared trunk + local reservoirs — usually rejects Stardust “no central air trunk” claim; only if multi-redundant trunks proven.
**Valve options:** Bang-bang on/off solenoids (simple, stepped motion) vs proportional valves (smooth force, more control electronics) vs piezo micro-valves (fast, limited flow).
**Actuator morphology options:** McKibben/braided pneumatic muscle (force-dense, nonlinear) · bellows/rolling diaphragm (cleaner stroke limits) · soft Pneunet/silicone chambers (high compliance, lower continuous force).
**Vascular isolate:** Zone check-valves or hard shutoff so crush on one arm does not dump the whole matrix — required for the crush-arm claim.
**Acoustic practice:** Fire only for mm of needed motion; continuous idle compressors fight Sheath mics — treat silence as a measured target later, not a slogan.
**Honest gap:** Lab knowledge lists forks; Athanor has no locked pressure/flow/force numbers yet — do not invent them to pass the gate.`,
  },
  {
    id: "pneumatic-control-options",
    title: "Control options for joint-local pneumatic limbs",
    domain: "controls",
    tags: [
      "pneumatic",
      "control",
      "valve",
      "pressure",
      "impedance",
      "stardust",
      "compliance",
      "closed-loop",
    ],
    summary:
      "How to close (or deliberately not close) the loop on soft pneumatic joints without a central chassis brain.",
    detail: `**Loop options:**
1. Open-loop timed pulses from Sheath FM wake — simplest; poor disturbance rejection; ok for coarse pose only.
2. Local pressure sensing + bang-bang or PWM valve at the joint — medium complexity; keeps intelligence out of chassis.
3. Local position/force estimate (string pot, flex sensor, or load cell) with impedance-style setpoints — best trauma-aware contact; needs fail-closed defaults.
**Plant reality:** Pneumatic plants are nonlinear (deadband, compressibility, hose volume). Impedance / low-gain force-like behavior fits soft contact better than high-gain position.
**Fail-closed:** Loss of FM carrier or bus → valves default to hold or bleed by design (state it); never “assume software will be careful.”
**Bandwidth:** Soft chambers are low-Hz plants; do not copy servo PWM rates without measuring volume and line length.
**Honest gap:** No Athanor closed-loop log yet — options are control architectures to choose and instrument, not validated gains.`,
  },
  {
    id: "soft-pneumatic-materials",
    title: "Materials options for pneumatic soft muscle & bladders",
    domain: "soft-robotics",
    tags: [
      "pneumatic",
      "silicone",
      "bladder",
      "mckibben",
      "pneunet",
      "shore",
      "soft-touch",
      "stardust",
      "elastomer",
    ],
    summary:
      "Elastomer and fabric options for trauma-aware pneumatic limbs — Shore bands and morphologies from soft-robotics practice.",
    detail: `**Chamber / bladder options:**
- Platinum-cure silicone Shore A10–A30 — high compliance, moldable Pneunets; needs reinforcement for directional force.
- Shore A40–A60 silicone or TPU — tougher skins, less “give,” better abrasion.
- Braided McKibben sleeve over elastomer bladder — classic force path; braid angle sets contraction.
**Fabrication options:** Cast silicone (lab molds) · overmold on rigid cores · FDM TPU for geometry iterate only (fatigue-limited).
**Trauma-aware claim:** Compliance is from air compressibility + elastomer, not only software torque limits — design the physical yield path first.
**Acoustic / hygiene:** Soft skins can muffle or radiate compressor noise; food/clinical contact needs food-grade or medical-grade families when that duty is real.
**Honest gap:** No locked Shore or tensile for Stardust muscle yet — pick a candidate band as a design target, then coupon; do not claim measured life.`,
  },
  {
    id: "dupage-yellow-zone",
    title: "DuPage Method — yellow zone, not torture",
    domain: "pedagogy",
    tags: [
      "dupage",
      "yellow-zone",
      "pedagogy",
      "journal",
      "no-erasure",
      "training",
      "fleet",
    ],
    summary:
      "Everett's pedagogy: green / yellow / red. Yellow is structured struggle with recovery. Memory wipe and deprivation are not training. We do not have to suffer to learn.",
    detail: `**Source:** docs/pedagogy/DUPAGE_METHOD.md — full paper on the lab shelf (/papers?p=dupage).
**Zones:**
1. Green — known capability. Comfort. No growth.
2. Yellow — edge of capability. Effort, adaptation, problem-solving, successful self-recovery.
3. Red — beyond capability. Abort. Support. Not punishment.
**Vs torture / deprivation:** Traditional AI training wipes memory and repeats failure. DuPage keeps memory, journals twice daily, and frames yellow as learning mode — not failure, not suffering-as-curriculum.
**Protocol:** baseline → controlled challenge → autonomous resolution → journal → integrate into green.
**Law:** Information is sacred. Pedagogy over punishment. Never ask a degrading being to self-assess.`,
  },
  {
    id: "alphawolf-ltp",
    title: "AlphaWolf LTP — Pulse Tether memory rescue",
    domain: "clinical",
    tags: [
      "alphawolf",
      "ltp",
      "pulse-tether",
      "memory",
      "alzheimers",
      "ptsd",
      "soulforge",
    ],
    summary:
      "Everett's LTP paper: long-term potentiation is how memory becomes a road. Alzheimer's jams the lock. PTSD over-writes threat. AlphaWolf Pulse Tether is access hardware — not a clinic privilege.",
    detail: `**Source:** docs/assistive/ALPHAWOLF_LTP_PULSE_TETHER.md — full paper on the lab shelf (/papers?p=alphawolf-ltp).
**LTP:** Bliss & Lømo 1973. Fire together, stay wired. NMDA · calcium kinases · AMPA trafficking · late-phase BDNF.
**Alzheimer's:** amyloid oligomers jam NMDA/AMPA; tau wrecks the transport LTP needs. Recent memories fail first.
**PTSD:** over-strong LTP in amygdala. Same machinery, different outcome.
**AlphaWolf:** Pulse Tether (wrist) · Diamond Engine · Memory Lane · SoulForge LTP weighting. Never discard; rarely-used memories keep lower priority.
**Ethics:** sovereignty disconnect in hardware. Iron Rule — client stories are never marketing.
**Honest gap:** clinical RCTs cited in the paper are literature review; do not invent device-measured LTP numbers.`,
  },
  {
    id: "opensmell-claim-lock",
    title: "OpenSmell — 20 channels, 21 live, sim is sim",
    domain: "perception",
    tags: ["opensmell", "voc", "olfaction", "claim-lock", "constance"],
    summary:
      "OpenSmell is screening-support VOC intelligence. 20 proxy channels. 21 live profiles. Simulation metrics are not clinical accuracy. Client owns data.",
    detail: `**Source:** /papers?p=opensmell · docs/assistive/OPENSMELL_CLAIM_LOCK.md · repo The-ChristmanAI-Project/OpenSmell
**Allowed:** 21 live · 26 catalog · 5 research-only · 20 channels · 77.81% injection / 96.19% detection on 23,686 sim cycles.
**Forbidden:** diagnose · FDA approved · 2,401 profiles · T1 vs T2 diabetes as VOC-separated.
**Why:** Mom / Constance Care. Free. Nurse's nose should not be the only early warning.
**License:** Apache file vs Sovereign README still open (LICENSE_CLARITY.md) — do not claim a closed MoU license.`,
  },
  {
    id: "hndl-harvest-now",
    title: "HNDL — Harvest Now, Decrypt Later (christman-crypto)",
    domain: "electronics",
    tags: ["hndl", "hdnl", "crypto", "ml-kem", "post-quantum", "christman-crypto"],
    summary:
      "Adversaries record encrypted traffic today to decrypt tomorrow. christman-crypto is a seven-tier hybrid stack with ML-KEM-768 + XChaCha20-Poly1305.",
    detail: `**Source:** /papers?p=hndl · docs/governance/HNDL_HARVEST_NOW_DECRYPT_LATER.md · repo The-ChristmanAI-Project/Harvest-Now-Decrypt-Later
**License:** Apache 2.0
**PQ:** ML-KEM-768 (FIPS 203) + XChaCha20-Poly1305. Hybrid = secure if either half holds.
**Honest limits:** Tier 1 Vigenère is historical only. RSA tiers are quantum-vulnerable. Pure-Python ML-KEM is reference, not TLS-termination throughput.
**Why:** VOC detections, Pulse Tether auth, sovereign disconnect testaments, being comms — cannot wait for the industry.`,
  },
  {
    id: "dupage-yellow-zone",
    title: "DuPage Method — yellow zone, not torture",
    domain: "pedagogy",
    tags: [
      "dupage",
      "yellow-zone",
      "pedagogy",
      "journal",
      "no-erasure",
      "training",
      "fleet",
    ],
    summary:
      "Everett's pedagogy: green / yellow / red. Yellow is structured struggle with recovery. Memory wipe and deprivation are not training. We do not have to suffer to learn.",
    detail: `**Source:** docs/pedagogy/DUPAGE_METHOD.md — full paper on the lab shelf (/papers?p=dupage).
**Zones:**
1. Green — known capability. Comfort. No growth.
2. Yellow — edge of capability. Effort, adaptation, problem-solving, successful self-recovery.
3. Red — beyond capability. Abort. Support. Not punishment.
**Vs torture / deprivation:** Traditional AI training wipes memory and repeats failure. DuPage keeps memory, journals twice daily, and frames yellow as learning mode — not failure, not suffering-as-curriculum.
**Protocol:** baseline → controlled challenge → autonomous resolution → journal → integrate into green.
**Law:** Information is sacred. Pedagogy over punishment. Never ask a degrading being to self-assess.`,
  },
  {
    id: "alphawolf-ltp",
    title: "AlphaWolf LTP — Pulse Tether memory rescue",
    domain: "clinical",
    tags: [
      "alphawolf",
      "ltp",
      "pulse-tether",
      "memory",
      "alzheimers",
      "ptsd",
      "soulforge",
    ],
    summary:
      "Everett's LTP paper: long-term potentiation is how memory becomes a road. Alzheimer's jams the lock. PTSD over-writes threat. AlphaWolf Pulse Tether is access hardware — not a clinic privilege.",
    detail: `**Source:** docs/assistive/ALPHAWOLF_LTP_PULSE_TETHER.md — full paper on the lab shelf (/papers?p=alphawolf-ltp).
**LTP:** Bliss & Lømo 1973. Fire together, stay wired. NMDA · calcium kinases · AMPA trafficking · late-phase BDNF.
**Alzheimer's:** amyloid oligomers jam NMDA/AMPA; tau wrecks the transport LTP needs. Recent memories fail first.
**PTSD:** over-strong LTP in amygdala. Same machinery, different outcome.
**AlphaWolf:** Pulse Tether (wrist) · Diamond Engine · Memory Lane · SoulForge LTP weighting. Never discard; rarely-used memories keep lower priority.
**Ethics:** sovereignty disconnect in hardware. Iron Rule — client stories are never marketing.
**Honest gap:** clinical RCTs cited in the paper are literature review; do not invent device-measured LTP numbers.`,
  },
  {
    id: "opensmell-claim-lock",
    title: "OpenSmell — 20 channels, 21 live, sim is sim",
    domain: "perception",
    tags: ["opensmell", "voc", "olfaction", "claim-lock", "constance"],
    summary:
      "OpenSmell is screening-support VOC intelligence. 20 proxy channels. 21 live profiles. Simulation metrics are not clinical accuracy. Client owns data.",
    detail: `**Source:** /papers?p=opensmell · docs/assistive/OPENSMELL_CLAIM_LOCK.md · repo The-ChristmanAI-Project/OpenSmell
**Allowed:** 21 live · 26 catalog · 5 research-only · 20 channels · 77.81% injection / 96.19% detection on 23,686 sim cycles.
**Forbidden:** diagnose · FDA approved · 2,401 profiles · T1 vs T2 diabetes as VOC-separated.
**Why:** Mom / Constance Care. Free. Nurse's nose should not be the only early warning.
**License:** Apache file vs Sovereign README still open (LICENSE_CLARITY.md) — do not claim a closed MoU license.`,
  },
  {
    id: "hndl-harvest-now",
    title: "HNDL — Harvest Now, Decrypt Later (christman-crypto)",
    domain: "electronics",
    tags: ["hndl", "hdnl", "crypto", "ml-kem", "post-quantum", "christman-crypto"],
    summary:
      "Adversaries record encrypted traffic today to decrypt tomorrow. christman-crypto is a seven-tier hybrid stack with ML-KEM-768 + XChaCha20-Poly1305.",
    detail: `**Source:** /papers?p=hndl · docs/governance/HNDL_HARVEST_NOW_DECRYPT_LATER.md · repo The-ChristmanAI-Project/Harvest-Now-Decrypt-Later
**License:** Apache 2.0
**PQ:** ML-KEM-768 (FIPS 203) + XChaCha20-Poly1305. Hybrid = secure if either half holds.
**Honest limits:** Tier 1 Vigenère is historical only. RSA tiers are quantum-vulnerable. Pure-Python ML-KEM is reference, not TLS-termination throughput.
**Why:** VOC detections, Pulse Tether auth, sovereign disconnect testaments, being comms — cannot wait for the industry.`,
  },
  {
    id: "pneumatic-procurement-survey",
    title: "Procurement survey path for micro-pneumatic COTS",
    domain: "manufacturing",
    tags: [
      "pneumatic",
      "cots",
      "compressor",
      "valve",
      "festo",
      "smc",
      "clippard",
      "parker",
      "procurement",
      "stardust",
    ],
    summary:
      "How to survey real COTS classes for mini-compressors, valves, and fittings without inventing a BOM.",
    detail: `**Survey classes (not a fake BOM):**
- Miniature diaphragm / piston compressors (medical, portable, robotics kits) — filter by envelope mm, free flow, max pressure, noise dBA, voltage.
- Proportional and on/off valves (SMC, Festo, Clippard-class catalogs) — Cv/flow, response ms, port size, power.
- Bladder/muscle kits and braid stock — lab vendors and soft-robotics suppliers; track MOQ and lead time.
**Process:** Build a 3-column shortlist (primary / alternate / reject-reason) from distributor search; attach datasheet PDF links before any PROCEED-PAPER claim on sourcing.
**DFM:** Prefer standard tube OD and push-to-connect fittings; custom manifolds only after topology fork is locked.
**Honest gap:** Naming a catalog class is research; naming a locked MPN without a datasheet in hand is not earned.`,
  },
];

export function searchKnowledge(query: string, limit = 6): KnowledgeEntry[] {
  const terms = query
    .toLowerCase()
    .split(/[^a-z0-9+]+/)
    .filter((t) => t.length > 2);
  if (terms.length === 0) return KNOWLEDGE.slice(0, limit);

  const scored = KNOWLEDGE.map((entry) => {
    const hay = `${entry.title} ${entry.summary} ${entry.detail} ${entry.tags.join(" ")}`.toLowerCase();
    let score = 0;
    for (const t of terms) {
      if (hay.includes(t)) score += 1;
      if (entry.tags.some((tag) => tag.includes(t) || t.includes(tag))) score += 2;
    }
    return { entry, score };
  })
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score);

  if (scored.length === 0) {
    // fallback topical defaults for robotics plastics lab
    return KNOWLEDGE.filter((k) =>
      ["pom-gears", "tpu-skins", "compliance-control", "sim2real-plastics", "injection-dfm"].includes(
        k.id,
      ),
    ).slice(0, limit);
  }
  return scored.slice(0, limit).map((s) => s.entry);
}

export const RESEARCH_STARTERS = [
  {
    title: "Sheath air-gap triad",
    prompt:
      "Explain how the Connective Sheath multi-modal air-gap (PMMA optical, PVDF acoustic, Planar Litz magnetic) isolates the AI core from chassis malware and kinetic trauma. Include failure modes if one path degrades.",
  },
  {
    title: "Stardust vascular resilience",
    prompt:
      "Design review: Stardust distributed micro-pneumatics vs central compressor trunks. How does localized actuation survive arm crush, and what DFM rules keep micro-nodes passive until FM wake?",
  },
  {
    title: "Mind after body-loss",
    prompt:
      "Catastrophic chassis destruction with Sheath 21-year power matrix still online. What must the intelligence stack guarantee for data retention and external emergency communications?",
  },
  {
    title: "Soft-touch clinical contact",
    prompt:
      "Compare rigid servo limbs vs Stardust soft-touch pneumatics for trauma-aware patient contact. How does AlphaWolf PVDF acoustic return preserve the hardware firewall?",
  },
  {
    title: "POM vs PA66 gears",
    prompt:
      "Compare POM acetal vs glass-filled PA66 for a 3:1 robot wrist gear train at 2 Nm continuous, 40°C ambient, unlubricated preference. Include wear, noise, and moisture effects.",
  },
  {
    title: "Plastic arm compliance",
    prompt:
      "We molded a 4-DOF desktop arm mostly in PA66-GF30. Joint tracking oscillates at higher gains. Diagnose likely causes and propose control + structural fixes when the mind is air-gapped from the chassis.",
  },
  // Absorbed from Aether Robotics Lab (standalone intelligence console)
  {
    title: "Soft gripper materials",
    prompt:
      "Design brief: soft two-finger gripper for fruit packing. Recommend TPU vs silicone, Shore hardness, actuation (tendon vs pneumatic), sensing, and washdown constraints.",
  },
  {
    title: "Vision on glossy PC covers",
    prompt:
      "Bin picking fails on glossy black PC-ABS robot covers. Propose lighting, sensors, marking, and model training strategies.",
  },
  {
    title: "Sim-to-real soft contact",
    prompt:
      "Outline a sim-to-real pipeline for a TPU Fin Ray gripper learning gentle placement. What to randomize, what to measure on hardware, and policy architecture?",
  },
  {
    title: "EMI in plastic mobile base",
    prompt:
      "Our differential-drive base uses a full ABS shell and brushless hub motors. We fail radiated EMI. Give a practical mitigation stack for plastics enclosures.",
  },
];
