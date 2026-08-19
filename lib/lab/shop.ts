/** Everett locked the blueprint. Silicon answers the shop. */

import { QEJC_BLUEPRINT } from "./blueprint";

export const BLUEPRINT = QEJC_BLUEPRINT;

export const BUILD_START = {
  start: "The pair coupon.",
  notThis: [
    "Do not open a whole-body materials program. This product is the pair.",
    "Do not machine a production compressor casing first. That is a torso. We do not have K.",
  ],
  firstArticle:
    "One rectangular pair-pocket (Drawing 001 slot) + two diaphragms we make + one fail-closed valve we make + sound click. Measure time-to-peak left vs right.",
} as const;

export const SHOP_PUZZLES = [
  {
    id: "peak",
    owner: "Amir / Elena / Felix",
    problem: "Left and right must peak together. A lag is not a pair.",
    research:
      "Matched volumes and matched orifices already get you most of the way. Acoustic simultaneity is a bonus, not the only lever. Closed-loop PWM is how every proportional pair on a bench is trimmed. A single wavefront will not save two different dead volumes.",
    cures: [
      {
        title: "Geometric twins first",
        how: "Same pour, same orifice, same line length, same pocket. Build them as one article. Then measure Δ.",
      },
      {
        title: "One pulse, then trim",
        how: "One sound command hits the one valve both sides sit on. PWM trim only if twins still lag after geometry. That band is K. Empty until the acceptance rule is met.",
      },
      {
        title: "Shared plenum, last",
        how: "One chamber feeds both sides so they cannot lead. Changes the pair. Only if twins + trim fail on the coupon.",
      },
    ],
  },
  {
    id: "address",
    owner: "Kai / Sophia / Forge",
    problem: "A command meant for a knee must not fire a shoulder.",
    research:
      "Addressing is channel plus locality, not a new compound. PVDF at the joint for sound. Litz for will and ack. PMMA as the spare. A whole-body speaker is the wrong plant.",
    cures: [
      {
        title: "Local transducer at the joint",
        how: "The driver sits on the joint. Knee strip does not drive the shoulder.",
      },
      {
        title: "Field talks, sound moves",
        how: "Will and address ride the field. Sound only clicks the valve that was addressed.",
      },
      {
        title: "Light spare ack",
        how: "If the wrong joint heard something, it has no field address and no light ack. Fail-closed.",
      },
    ],
  },
  {
    id: "heat-path",
    owner: "Kai / Felix / Rina",
    problem: "Heat in the hollows must charge nodes and QEJC. TEGs got named as the only answer. They are not.",
    research:
      "Thermoelectrics need a real ΔT and a cold sink. A closed hollow may not give you that. Drawing 001 already shows copper residual threads. The pair itself makes vibration and a heat pulse. Do not lock TEGs. Do not invent watts.",
    cures: [
      {
        title: "Capacitive residual already drawn",
        how: "Copper threads on Drawing 001 are the first coupon lining. Charge the node memory off residual, not a new part.",
      },
      {
        title: "Piezo / pyro off the pair",
        how: "The compressor pulse is heat and motion. Harvest that locally. Same stack as the valve transducer, not a second plant.",
      },
      {
        title: "TEG only if a gradient exists",
        how: "Line the bore (circular hollow) if a coupon shows a usable ΔT. If it does not, TEGs are dead weight. Measure first.",
      },
    ],
  },
] as const;
