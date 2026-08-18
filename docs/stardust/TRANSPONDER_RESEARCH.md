# Stardust — research on the transponder itself

**Logged:** 2026-08-17 (second pass)  
**What this is:** the little micro-mini transponder receivers. Research on *them*.  
**Where they go:** robotics bodies. Not one being. Not one glove. Not one ear. The body.  
**What this is not:** a placement menu. Do not treat the lists below as “pick which product.”

Sources at the bottom. Datasheet vs marketing called out. Empirical on our coupons still 0.

---

## What the thing is

A passive transponder is a **receiver that answers**. It has no battery. A field hits it. The coil (or antenna) takes energy out of that field. A rectifier makes a few volts. The chip wakes. It answers by **changing how it loads the field** (near-field) or **how it scatters it** (UHF). The reader hears that change.

That is the whole machine. Stardust is a field of these.

Two physics, not one:

| | Near-field (LF / HF / NFC) | Far-field (UHF / RAIN) |
|---|---|---|
| How it wakes | Mutual inductance. Induced voltage `V = j ω M I_reader` | Radiated wave. Friis forward link |
| How it answers | Load modulation on the shared magnetic field | Backscatter. Reader hears Δσ. Power falls ~R⁴ |
| Field falloff | Magnetic intensity ~1/d³. Available power ~1/d⁶ | Inverse-square forward, radar-like reverse |
| Honest range when tiny | millimetres to centimetres | centimetres to metres if the antenna is big enough |
| Water / tissue / metal | LF goes through water and tissue. HF still near-field | UHF skin-depth at 900 MHz is ~2.7 µm. Water and metal eat it |

Measured near-field example from the literature: reader coil ~1.82 µH, tag coil ~2.1 µH, 35 mm apart → M ≈ 127 nH, coupling k ≈ 0.065. That is a real small-coil number, not a brochure.

UHF passive chips typically need **10–50 µW** (−20 to −13 dBm) to turn on. Reader EIRP is legally capped (~36 dBm in North America). Tiny antennas do not get warehouse range. Murata’s 1.25 mm brick is quoted ~10 mm at 500 mW. That is physics, not a defect.

---

## Why “little little mini” fights range

Inductance of a coil goes as `L ∝ µ N² A / ℓ`. Mutual inductance (how much energy it can steal) goes as coil area and how close it sits to the driver.

To get smaller and still wake:

- more turns (raises L, also raises winding capacitance, drops self-resonant frequency)
- ferrite core (µr can be thousands at LF; Curie point on a high-µ ferrite example CF199A is ≥120 °C — the core dies as a magnet before the glass melts)
- on-chip antenna (Hitachi µ-Chip 0.4 mm; research powder 0.05 mm). Range collapses to contact / millimetres
- shrink Q so the resonance is wide enough for the protocol (HF tag Q is often damped to **15–30** on purpose)

There is no free lunch. Dust-size and metre-range do not live in the same part. A body field of thousands of tiny receivers is a **near-field** problem: the Sheath (or a body-local coil) has to wash over them.

---

## What they are made of

| Piece | Material | Why it matters |
|---|---|---|
| Capsule | Soda-lime / biomedical glass | Hermetic. ε′ ~7.2 at 1 MHz. Transformation temp ~525 °C. Water cannot get in. HID-class glass cylinders live here. |
| High-temp body | Alumina / engineered ceramic | Low loss, on-metal, autoclave / oven survival. HID FIT · Xerafy MICRO. |
| Core | Ferrite | Makes a tiny LF/HF coil act bigger. Loss and µ fall with temperature. |
| Brick | Ceramic / epoxy SMD with antenna inside | Murata MAGICSTRAP / LXMS. Overmold-capable. Tweezers-size. |
| Skin | Silicone encapsulant | Typical silicones −115 °C to +300 °C. Compatible with platinum-cure body cast **if** the process does not inhibit cure. Epoxy + platinum silicone can **poison the cure** — process fact, not a vibe. |
| Inlay | PET / paper + etched copper/alu | Cheap coupon. Detunes on metal and water. Not a cast-in node. |

Skin depth (how deep RF lives in a conductor): ~0.23 mm at 125 kHz · ~22 µm at 13.56 MHz · ~2.7 µm at 900 MHz. That is why LF glass still talks in wet tissue and UHF inlays go deaf on a wet metal limb.

---

## Temperature of the *node*, not of a product

Two numbers on every datasheet. Mixing them is a lie.

**Operating — the chip still talks**  
Most silicon RFID ICs: **−40 °C to +85 °C**.  
NXP NT3H: −40 to +95 °C operate, store −55 to +125 °C.  
Alien Higgs-3: −50 to +85 °C.  
Murata HF brick: −40 to +85 °C.  
HID glass family: typically −25 to +85 °C operate.

**Survival — the package lives through a process, then you read it later**  
Xerafy MICRO Heat 200 °C · XS Wedge 220 °C / 168 h, peak 250 °C · Theta 230 °C / 24 h (injection mold) · HID FIT Ceramic HT cycling to 225 °C.  
Solder / overmold pulses to 260 °C are claimed on some ultra-small UHF packages.

**Outside silicon**  
SAW (no ID chip, the crystal *is* the transponder): research from ~0.5 K to ~544 K. Packaged SAW programmes report hundreds of °C (CORDIS / langasite, targets toward 650–900 °C). Abracon-class SAW app notes still say **do not store above 85 °C**. Those two sentences are both in the literature. Reconcile per part, do not pick the exciting one.

**What fails first when you heat them:** chip-to-antenna bond, encapsulant glass transition, ferrite Curie point (~120 °C on the high-µ example), then the glass itself (~525 °C). The brochure “250 °C tag” is almost always **package survival**, not the IC talking at 250 °C.

---

## What a node can do besides have a name

The field pays for everything. If the sensor current does not fit inside the harvested microwatts, it does not run.

| Function | How | Honest limit |
|---|---|---|
| ID | Load-modulate or backscatter a number | Baseline. Every COTS tag. |
| Temperature | On-chip sensor IC (Axzon Magnus, Farsens PYROS) | Farsens sheet ±0.5 °C. Harvested. Not a clinical instrument until couponed. |
| Moisture | Impedance / specialized ceramic (HID FIT moisture variant exists) | Environment, not blood chemistry. |
| Strain / pressure | Detune the antenna or a SAW resonance | The body *is* the sensor. Mass loading shifts SAW. |
| Energy harvest | Rectify the field. NT3H has an I²C / harvest mode | Milliseconds of hold, not a limb battery. Turn-on 10–50 µW class on UHF ICs. |
| Answer-only when washed | Passive. No field, no node | Fail-dark. That is the Sheath-wake property. |

Chipless / SAW: no silicon ID logic. Smaller thermally tougher. Less “smart.” The crystal reflects a signature. Good when heat kills CMOS.

---

## Thousands in one body

ISO 15693 (HF) and ISO 18000-63 (UHF) already have anti-collision. Readers can inventory many IDs. That is not the hard part.

The hard part is **mutual coupling**. Pack high-Q coils in elastomer and they pull each other’s resonance. Delivered power drops. The driver looks like it is driving a moving load. Mitigation in the literature: lower the driver Q (even single-turn reader coils), adaptive matching, do not pack high-Q tags like sardines.

A robotics body with a dust of nodes is a **dense near-field** problem. Protocol anti-collision is necessary and not sufficient.

---

## Shapes the component comes in

Glass cylinder (Ø 1.4×8 mm → Ø 4×22 mm) · ceramic puck / brick / wedge · disc · washer / screw · wet/dry inlay · flexible film · SMD brick 1.25 mm with antenna inside · on-chip dust (Hitachi, research).

The die can be 0.4 mm. The working receiver is die + antenna. Always.

---

## What we still have not couponed

- Harvested microwatts of a node inside platinum-cure at body distance from a Sheath-class coil  
- How many nodes detune each other in a cast matrix  
- Whether we speak ISO (14443 / 15693 / 18000-63) or use them as dumb loads on our own FM  
- SAW vs silicon for the hot / cast path  
- Cure inhibition if epoxy-finished bricks go into platinum silicone

Those are lab questions. They are about the **node**, not about which being wears it.

---

## Sources

Washington / Matthai energy scavenging for inductive RFID · NIST monostatic UHF load-modulation · Microwave Journal UHF link budget · ISO/IEC 14443-2 · Keysight mutual inductance · Nikitin near-field UHF · soda-lime glass (Vidrasa / packaging-glass review) · Prodin CF199A ferrite sheet · Dow / generic silicone encapsulant ranges · Meridian epoxy–silicone cure inhibition · Murata LXMS / MAGICSTRAP · HID Glass Tag + FIT Ceramic · Xerafy MICRO / XS Wedge · NXP NT3H · Alien Higgs-3 · Axzon / Farsens · CORDIS SAW high-temp · Abracon SAW notes · Hitachi µ-Chip announcements.

Full COTS size table remains in `TRANSPONDER_COTS_SURVEY.md`. This file is the physics and materials pass.
