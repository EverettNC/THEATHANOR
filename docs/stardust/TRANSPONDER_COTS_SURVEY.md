# Stardust — micro transponder receiver COTS survey

**Logged:** 2026-08-17  
**What this is:** research on the little transponder receivers themselves.  
**Where they go:** robotics bodies. Not one product slot.  
**Physics / materials pass:** `TRANSPONDER_RESEARCH.md`.  
**Status:** Research library. Catalog classes, not a locked BOM. No invented MPN. Empirical still **0%**.

Operating temperature ≠ survival temperature. A tag that *survives* 220 °C in an oven often only *reads* from −40 °C to +85 °C. Do not quote the higher number as the working band.

---

## What COTS actually is

A passive transponder is a **chip + antenna** (sometimes both in one package). The reader / Sheath field supplies the energy. The node answers by load-modulating that field. That is the RFID / NFC class the Sheath FM-wake story already names.

Three radio bands, three jobs:

| Band | Frequency | Typical job | Range class |
|---|---|---|---|
| **LF** | 125 / 134.2 kHz | Glass capsule, wet / metal-near, animal / implant ISO 11784/11785 | cm, through water and tissue |
| **HF / NFC** | 13.56 MHz | Near-field wake, phones, ICODE / NTAG | mm–cm; best match to Sheath “wash over and wake” |
| **UHF / RAIN** | 860–960 MHz | Inventory, on-metal tools, longer read | cm–m depending on antenna |

SAW (surface-acoustic-wave) RFID is a fourth class: no silicon ID chip, the crystal itself is the transponder and can be a temperature sensor. Industrial / high-temp niche. Not a phone-NFC part.

---

## How small they come

**Bare silicon (not a working node by itself)**  
- Hitachi µ-Chip: **0.4 × 0.4 mm** with on-chip antenna (Hitachi 2003). Later research powder chips **0.15 mm** and **0.05 mm** — press / lab, not a Digi-Key bag.  
- NXP NTAG203 die: **0.673 × 0.673 mm** (NXP datasheet). You still need an antenna.

**Smallest packaged COTS you can actually buy**

| Class | Example (family, not locked MPN) | Size | Band |
|---|---|---|---|
| Built-in-antenna UHF brick | Murata MAGICSTRAP / LXMS (e.g. LXMSJZNCMF-198, LXMS21NCNH-147) | **1.25 × 1.25 × 0.55 mm** · **2.0 × 1.25 × 0.55 mm** | UHF |
| HF / NFC brick | Murata LXMS33HCNG-134 | **3.2 × 3.2 × 0.7 mm** | 13.56 MHz |
| Glass capsule | HID Glass Tag family | **Ø 1.4 × 8 mm** up to **Ø 4 × 22 mm** | LF 125 kHz or HF 13.56 |
| On-metal micro puck | Xerafy Dot XXS | **Ø 4.08 × 2.58 mm** | UHF |
| On-metal ceramic | HID FIT Ceramic Micro 100 | “penny-scale” embed; read > 1.6 m on metal (HID) | UHF |
| Flexible NFC inlay | Adafruit / NTAG203 micro | **15.6 × 6 mm** film | 13.56 MHz |

The die can be dust. The **working receiver** is die + antenna. Shrink the antenna and range collapses to millimeters. Murata’s 1.25 mm UHF brick is quoted at **~10 mm** read with a 500 mW reader; the 2.0 × 1.25 mm MAGICSTRAP at **~13 mm** at 24 dBm. That is Sheath-near-field territory, not warehouse inventory.

---

## Shapes they come in

Use these as the **form-factor fork** for first-article, not as decoration.

| Shape | What it is | Where it lives on a chassis |
|---|---|---|
| **Glass cylinder / ampoule** | Biomedical glass, coil + chip in oil | Embed in silicone, fingertip, wet zone. ISO 11784/11785 animal / implant lineage. |
| **Ceramic puck / brick / wedge** | High-temp, on-metal, epoxy or press-fit | Tools, metal limbs, autoclave path. HID FIT · Xerafy XS Wedge / MICRO. |
| **Disc / coin / button** | Round HF or UHF | Collar, palm, snap-in pocket. |
| **Washer / screw / cable-tie** | Mechanical fastener is the tag | Harness, zone isolate, serviceable. |
| **Wet / dry inlay** | Paper or PET + etched antenna | Skin, fabric, first cheap coupon. Detunes on metal and water. |
| **Flexible film / laundry** | Washable HF/UHF | Soft-touch skins. |
| **SMD brick (Murata)** | Overmold-capable ceramic/epoxy with antenna inside | Cast into platinum-cure silicone or overmold. Closest to “dust you can pick with tweezers.” |
| **PCB coil** | Custom spiral on flex | If we wind our own antenna to the Sheath FM band. |

HID Glass Tag lengths on the sheet: **8 / 12 / 13 / 22 mm**. Diameters **1.4 / 2.12 / 3.15 / 4 mm**. LF chips on that sheet include EM4305, Hitag S, Titan, Q5. HF: ICODE SLIX2, Vigo.

---

## Temperature — what is actually good

Two numbers. Do not mix them.

**Operating (the node still talks)**  
- Consumer NFC / NTAG inlays: often **−25 °C to +70 °C** (some NTAG product sheets).  
- Murata HF LXMS33HCNG-134: **−40 °C to +85 °C**.  
- NXP NT3H (HF + I²C): operate **−40 °C to +95 °C**, store **−55 °C to +125 °C**.  
- Alien Higgs-3 IC: **−50 °C to +85 °C**.  
- HID EXO industrial UHF pack: **−40 °C to +85 °C**.  
- HID Glass Tag: **−25 °C to +85 °C** operate (family sheet; confirm per chip).  
- Typical passive UHF “works”: **−40 °C to +85 °C**.

**Survival (it lives through the oven, then you read it later)**  
- Xerafy MICRO Heat: **200 °C**.  
- Xerafy XS Wedge: **−50 °C to +220 °C for 168 h**, peak **250 °C** (distributor / datasheet family).  
- Xerafy XSKIN Theta: **230 °C / 24 h** (injection-mold embed).  
- Xerafy ROSWELL / MICRO manufacturing: **250 °C** survival class.  
- HID FIT Ceramic HT: cycling **to +225 °C**; sticker versions only **to 85 °C**.  
- Hitachi Chemical ultra-small UHF package: claimed survive **solder / mold 260 °C**.

**Working read vs process heat:**  
the **−40 °C to +85 °C** class is when the silicon still talks. High-temp ceramics are for **casting / autoclave / oven** — survival, not the working read. A robotics body can need both: nodes that talk at ordinary temperature, packages that live through the mold.

**If we cast them in platinum-cure silicone:** pick a package rated for the **cure cycle**, not just body temp. Overmold-rated Murata SMD and high-temp ceramic are the classes. Inlay stickers are not.

---

## What they can be used for (this matrix)

| Use | COTS class | Honest limit |
|---|---|---|
| **Wake / ID when Sheath field hits** | HF 13.56 or LF 125/134.2 glass / Murata HF brick | Best match to RFID/NFC-class passive wake. UHF works but is a different antenna problem. |
| **Zone aliveness** (neck / arm / glove still there) | One transponder per zone | Read = alive. No read ≠ dead — could be detuned. |
| **Soft-touch / glove node** | Glass Ø1.4×8 or Murata 1.25 mm brick | Small enough for fingertip. Range will be mm. |
| **On-metal limb / tool** | Xerafy Dot / HID FIT ceramic | Inlays fail on metal. These are built for it. |
| **Temperature at the node** | Axzon Magnus / Farsens PYROS (passive sensor tags) | ID + temp. Farsens cites ±0.5 °C. Not a medical thermometer until we coupon it. |
| **FM command in the power field** | HF load-modulation is the physics | Sheath “frequency wobble = bits” is **our** protocol. COTS NFC/ICODE speak ISO 14443 / 15693. We either speak their protocol or we use them as dumb resonators. Do not claim a Murata brick already runs Sheath FM. |
| **Millisecond local hold** | Chip rectifier + tiny cap | NFC energy-harvest parts (NT3H) exist. Still not a limb battery. |
| **Cast-in / overmold** | Murata overmold SMD · Xerafy Theta · ceramic | Inlay glue fails the mold. |

---

## What we must not collapse

- **This survey** = Track B micro-nodes (transponder receivers).  
- **PhotoTruth / shimmer** = presence powder. Different.  
- **StarDust MINI 0.8–2.0 µm swarm** = earpiece guides. Different size class by three orders of magnitude. No COTS RFID die is a micrometre. Hitachi powder is 50 µm, still 25× larger than the cinematic swarm card.

---

## Open forks (Everett picks)

1. **Band:** HF 13.56 (Sheath-near) vs LF glass (wet / tissue) vs UHF brick (smallest SMD).  
2. **Shape for first coupon:** glass 1.4×8 vs Murata 1.25 mm brick vs ceramic puck.  
3. **Duty:** ID-only vs ID+temp (Axzon / Farsens).  
4. **Protocol:** speak ISO NFC/ICODE, or treat the part as a dumb load for Sheath FM.  
5. **Cast vs pocket:** overmold into silicone vs serviceable washer / snap.

No fork is locked. Datasheet PDF on the trail before any PROCEED-PAPER on a named MPN.

---

## Sources (opened or vendor-sheet)

- Hitachi µ-Chip 0.4 mm / 0.15 mm / 0.05 mm announcements  
- Murata LXMS / MAGICSTRAP articles + datasheets (1.25 mm, 2.0×1.25 mm, HF 3.2 mm, −40…+85 °C)  
- NXP NTAG203 die 0.673 mm; NT3H −40…+95 °C operate  
- HID Glass Tag family datasheet (Ø 1.4×8 … 4×22 mm, LF + HF chips)  
- HID FIT Ceramic (embed, autoclave / 225 °C cycling class)  
- Xerafy MICRO / XS Wedge / Dot XXS (on-metal; operate ~85 °C; survive 200–250 °C by series)  
- Alien Higgs-3 −50…+85 °C  
- Impinj Monza R6 family (inlay IC, not a finished micro node)  
- Axzon Magnus / Farsens PYROS (passive temperature)  
- ISO/IEC 14443, 15693, 18000-63, 11784/11785

*Survey for THE ATHANOR Product Lab. Re-run the micro-nodes trail after Everett picks a band + shape.*
