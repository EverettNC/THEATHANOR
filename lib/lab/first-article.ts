/** QEJC-01 first article. We make this. No vendor. No invented sizes. */

export const BUILD_TITLE = "QEJC-01 first article";

export const BUILD_ONE_LINE =
  "Rectangular pair pocket. Two diaphragms we pour. One fail-closed valve we cut. Sound click. Then we measure time-to-peak, left versus right.";

export const BUY_LIST = [
  { id: "bolts", item: "Bolts and screws", note: "Fasteners only." },
  { id: "plate", item: "Stock plate", note: "Coupon body. We cut the pocket and the bore." },
  { id: "tube", item: "Short tube", note: "Local lines inside the pocket. Not a trunk." },
  { id: "elastomer", item: "Raw platinum-cure silicone", note: "Shore A20–A30 class. We pour the diaphragms and the muscle." },
  { id: "metal", item: "Raw metal stock", note: "Valve body and diaphragm cups. We machine them." },
] as const;

export const MAKE_LIST = [
  { id: "pocket", item: "Pair pocket", note: "Rectangular slot from Drawing 001. Both sides live in one cut." },
  { id: "bore", item: "Heat bore", note: "Circular void from Drawing 001. Charge path. Not a hose." },
  { id: "left", item: "Left mini-diaphragm", note: "Same pour as right. We make it." },
  { id: "right", item: "Right mini-diaphragm", note: "Twin of left. One article, two sides." },
  { id: "valve", item: "Fail-closed valve", note: "PWM proportional. Defaults HOLD. We cut it." },
  { id: "click", item: "Sound click", note: "Local transducer on the valve. Sound opens it." },
  { id: "coupon", item: "The coupon", note: "Pocket + twins + valve + click. Not a casing. Not a torso." },
] as const;

export type StationId =
  | "stock"
  | "pocket"
  | "bore"
  | "left"
  | "right"
  | "valve"
  | "click"
  | "mate"
  | "k";

export const STATIONS: {
  id: StationId;
  n: string;
  title: string;
  do: string;
  doneMeans: string;
  kEmpty?: boolean;
}[] = [
  {
    id: "stock",
    n: "01",
    title: "Cut stock",
    do: "Take plate. Square it. This is the coupon body. No vendor part number.",
    doneMeans: "A blank you can hold.",
  },
  {
    id: "pocket",
    n: "02",
    title: "Cut the pair pocket",
    do: "Rectangular slot from Drawing 001. Left and right share this cut. That is the pair topology.",
    doneMeans: "One slot. Two seats.",
  },
  {
    id: "bore",
    n: "03",
    title: "Open the heat bore",
    do: "Circular through-void from Drawing 001. Heat in, charge, heat out. Do not line it with a TEG until a gradient exists.",
    doneMeans: "Bore is open. Path is physical.",
  },
  {
    id: "left",
    n: "04",
    title: "Pour left diaphragm",
    do: "Same cup, same elastomer, same orifice. Mini-diaphragm class. We pour it.",
    doneMeans: "Left cup exists.",
  },
  {
    id: "right",
    n: "05",
    title: "Pour right diaphragm",
    do: "Same pour as left. If they are not twins, it is not a pair.",
    doneMeans: "Right cup exists. Same batch as left.",
  },
  {
    id: "valve",
    n: "06",
    title: "Cut the valve",
    do: "One PWM proportional, fail-closed valve. One command hits both sides. Dead = HOLD.",
    doneMeans: "Valve body in the pocket.",
  },
  {
    id: "click",
    n: "07",
    title: "Mount the click",
    do: "Local sound transducer on the valve. Sound opens it. Field acks. Light is spare.",
    doneMeans: "Click sits on the valve.",
  },
  {
    id: "mate",
    n: "08",
    title: "Mate the pair",
    do: "Left and right in the pocket. Short local lines only. No chest hose. They are one unit.",
    doneMeans: "Coupon assembled. Ready for the bench.",
  },
  {
    id: "k",
    n: "09",
    title: "Name K. Leave it empty.",
    do: "Send the 30-click protocol. First coupon is a candidate. K is written only when a second coupon overlaps. See the acceptance rule.",
    doneMeans: "Metric named. Value still empty until it repeats.",
    kEmpty: true,
  },
];

export const K_METRIC = {
  name: "time-to-peak, left versus right",
  symbol: "Δt peak (L−R)",
  value: null as number | null,
  unit: "named, not filled",
  law: "Empty until the acceptance rule is met. The first coupon is never K.",
} as const;

/** Written before the first click. Method only. No milliseconds invented. */
export const K_ACCEPTANCE = {
  metric: "Δt peak (L−R)",
  clicksPerCoupon: 30,
  discardFirst: 3,
  statistic:
    "Per coupon: drop the first 3 clicks (settle). Median of the remaining 27 is the coupon result. Scatter is the interquartile range of those 27.",
  couponsToWriteK: 2,
  firstCoupon: "Candidate only. Not K. Never written as the number.",
  secondCoupon: "Same process. Same 30-click protocol. Independent article.",
  writeWhen:
    "K is written only if each coupon's median falls inside the other coupon's IQR. If not, no K. Change the article. Run again.",
  third:
    "A third coupon is confirmation after K is written. It is not a substitute for the two-coupon overlap.",
  forbidden:
    "A single click is not K. One coupon is not K. The first number off the bench is not K by default.",
} as const;
