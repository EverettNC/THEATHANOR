import { cn } from "@/lib/utils";
import type { StationId } from "@/lib/lab/first-article";

export function QejcCouponRig({
  station,
  mated,
}: {
  station: StationId;
  mated: boolean;
}) {
  const showPocket = after(station, "stock");
  const showBore = after(station, "pocket");
  const showLeft = after(station, "bore");
  const showRight = after(station, "left");
  const showValve = after(station, "right");
  const showClick = after(station, "valve");
  const showLines = station === "mate" || station === "k";
  const live = station === "k";

  return (
    <svg
      viewBox="0 0 720 420"
      className="h-auto w-full"
      role="img"
      aria-label="QEJC-01 first-article coupon"
    >
      <defs>
        <radialGradient id="qejc-heat" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#e8c470" stopOpacity={live ? 0.55 : 0.18} />
          <stop offset="100%" stopColor="#e8c470" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="qejc-plate" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1c212b" />
          <stop offset="100%" stopColor="#101318" />
        </linearGradient>
      </defs>

      <rect x="48" y="48" width="624" height="324" rx="18" fill="url(#qejc-plate)" stroke="#2a303a" strokeWidth="2" />
      <text x="68" y="78" fill="#6b7280" fontSize="11" fontFamily="IBM Plex Mono, monospace" letterSpacing="0.16em">
        QEJC-01 · COUPON · FROM SCRATCH
      </text>

      {showBore && (
        <g>
          <circle cx="148" cy="230" r="54" fill="url(#qejc-heat)" />
          <circle
            cx="148"
            cy="230"
            r="38"
            fill="#07080a"
            stroke={station === "bore" || live ? "#e8c470" : "#3a3428"}
            strokeWidth="2"
          />
          <text x="148" y="226" textAnchor="middle" fill="#c9a27a" fontSize="10" fontFamily="DM Sans, sans-serif">
            HEAT
          </text>
          <text x="148" y="240" textAnchor="middle" fill="#6b7280" fontSize="9" fontFamily="DM Sans, sans-serif">
            BORE
          </text>
        </g>
      )}

      {showPocket && (
        <rect
          x="230"
          y="118"
          width="360"
          height="184"
          rx="14"
          fill="#07080a"
          stroke={station === "pocket" ? "#7ec8b8" : "#2a303a"}
          strokeWidth="2"
        />
      )}

      {showLeft && (
        <Diaphragm cx={320} cy={210} label="L" hot={station === "left" || live} twitch={live} />
      )}
      {showRight && (
        <Diaphragm cx={500} cy={210} label="R" hot={station === "right" || live} twitch={live} />
      )}

      {showValve && (
        <g>
          <rect
            x="378"
            y="178"
            width="64"
            height="64"
            rx="8"
            fill="#13161c"
            stroke={station === "valve" || station === "click" ? "#7ec8b8" : "#3a424e"}
            strokeWidth="2"
          />
          <text x="410" y="206" textAnchor="middle" fill="#9aa0ab" fontSize="10" fontFamily="DM Sans, sans-serif">
            VALVE
          </text>
          <text x="410" y="220" textAnchor="middle" fill="#6b7280" fontSize="8" fontFamily="DM Sans, sans-serif">
            FAIL-CLOSED
          </text>
        </g>
      )}

      {showClick && (
        <g>
          <circle cx="410" cy="150" r="16" fill="#1a3530" stroke="#7ec8b8" strokeWidth="2" />
          <circle cx="410" cy="150" r={live ? 28 : 22} fill="none" stroke="#7ec8b8" strokeOpacity="0.35" />
          <text x="410" y="154" textAnchor="middle" fill="#7ec8b8" fontSize="8" fontFamily="DM Sans, sans-serif">
            CLK
          </text>
        </g>
      )}

      {showLines && (
        <g stroke="#7ec8b8" strokeWidth="2" fill="none" opacity="0.85">
          <path d="M352 210 H378" />
          <path d="M442 210 H468" />
          <path d="M410 166 V178" />
        </g>
      )}

      {mated && (
        <text x="360" y="344" fill="#7ec8b8" fontSize="11" fontFamily="IBM Plex Mono, monospace" letterSpacing="0.12em">
          ONE UNIT · LEFT AND RIGHT PEAK TOGETHER
        </text>
      )}
    </svg>
  );
}

function Diaphragm({
  cx,
  cy,
  label,
  hot,
  twitch,
}: {
  cx: number;
  cy: number;
  label: string;
  hot: boolean;
  twitch: boolean;
}) {
  const r = twitch ? 46 : 42;
  return (
    <g>
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill="#1a3530"
        stroke={hot ? "#7ec8b8" : "#2a403a"}
        strokeWidth="2"
      />
      <circle cx={cx} cy={cy} r={26} fill="none" stroke="#7ec8b8" strokeOpacity="0.35" />
      <text
        x={cx}
        y={cy + 5}
        textAnchor="middle"
        fill="#f0f1f3"
        fontSize="16"
        fontFamily="Syne, sans-serif"
        fontWeight="600"
      >
        {label}
      </text>
    </g>
  );
}

function after(current: StationId, gate: StationId) {
  const order: StationId[] = [
    "stock",
    "pocket",
    "bore",
    "left",
    "right",
    "valve",
    "click",
    "mate",
    "k",
  ];
  return order.indexOf(current) >= order.indexOf(gate);
}

export function StationMark({
  active,
  done,
  className,
}: {
  active?: boolean;
  done?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-block h-2 w-2 rounded-full",
        done && "bg-accent",
        active && !done && "bg-pollen",
        !active && !done && "bg-fg-subtle/40",
        className,
      )}
      aria-hidden
    />
  );
}
