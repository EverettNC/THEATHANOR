import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Play } from "lucide-react";
import { AppShell } from "@/components/layout/shell";
import { QejcBench } from "@/components/qejc-bench";
import {
  FLOOR_MIX,
  freshCoupon,
  rest,
  sendWill,
  toggle,
  toggleSide,
  type Channel,
  type CouponState,
  type Side,
} from "@/lib/lab/coupon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/play")({ component: PlayPage });

function PlayPage() {
  const [c, setC] = useState<CouponState>(freshCoupon);
  const [pulse, setPulse] = useState(0);

  useEffect(() => {
    if (!c.flexed && c.heat <= 0) return;
    const t = window.setTimeout(() => setC((s) => rest(s)), 520);
    return () => window.clearTimeout(t);
  }, [c.flexed, c.heat, pulse]);

  function fire() {
    setC((s) => sendWill(s));
    setPulse((n) => n + 1);
  }

  function kill(ch: Channel) {
    setC((s) => toggle(s, ch));
  }

  function killSide(side: Side) {
    setC((s) => toggleSide(s, side));
  }

  const held = c.last?.kind === "hold";
  const silent = c.last?.kind === "heard-silent";

  return (
    <AppShell>
      <div className="space-y-5">
        <header className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="accent">QEJC joint</Badge>
            <Badge variant="warn">Sim · not a first article</Badge>
          </div>
          <h1 className="font-display text-2xl font-semibold tracking-tight md:text-3xl">
            Run the pair
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-fg-muted">
            Kill a channel or a seat. Send a will. One side dead is HOLD both.
            Sim. Not metal.
          </p>
        </header>

        <section className="rounded-[var(--radius-lg)] border border-border bg-bg-elevated p-5">
          <QejcBench />
        </section>

        <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="overflow-hidden rounded-[var(--radius-lg)] border border-border bg-bg-elevated">
            <CouponRig c={c} held={held} />
            <div className="flex flex-wrap items-center gap-2 border-t border-border p-3">
              <Button type="button" className="min-h-11" onClick={fire}>
                <Play className="h-4 w-4" aria-hidden />
                Send will
              </Button>
              <ChannelKill label="Sound" on={c.sound} onClick={() => kill("sound")} />
              <ChannelKill label="Field" on={c.field} onClick={() => kill("field")} />
              <ChannelKill label="Light" on={c.light} onClick={() => kill("light")} />
              <ChannelKill label="Left" on={c.left} onClick={() => killSide("left")} />
              <ChannelKill label="Right" on={c.right} onClick={() => killSide("right")} />
              <span
                className={cn(
                  "ml-auto text-xs font-semibold uppercase tracking-[0.12em]",
                  held && "text-danger",
                  silent && "text-warn",
                  c.flexed && "text-accent",
                  !held && !silent && !c.flexed && "text-fg-subtle",
                )}
              >
                {held ? "HOLD" : silent ? "Heard · silent" : c.flexed ? "Twitch" : "Idle"}
              </span>
            </div>
          </div>

          <div className="space-y-3">
            <ul className="space-y-2 text-xs leading-relaxed text-fg-muted">
              <li>
                <span className="font-semibold text-fg">Sound. </span>
                {FLOOR_MIX.sound}
              </li>
              <li>
                <span className="font-semibold text-fg">Field. </span>
                {FLOOR_MIX.field}
              </li>
              <li>
                <span className="font-semibold text-fg">Light. </span>
                {FLOOR_MIX.light}
              </li>
              <li>
                <span className="font-semibold text-fg">Hold. </span>
                {FLOOR_MIX.hold}
              </li>
              <li>
                <span className="font-semibold text-fg">Split. </span>
                {FLOOR_MIX.split}
              </li>
            </ul>
            <ol className="max-h-64 space-y-1 overflow-auto rounded-[var(--radius-md)] border border-border bg-bg px-3 py-2 font-mono text-[11px] leading-relaxed text-fg-subtle">
              {c.log.map((line, i) => (
                <li key={`${i}-${line}`}>{line}</li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

function ChannelKill({
  label,
  on,
  onClick,
}: {
  label: string;
  on: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      type="button"
      variant={on ? "secondary" : "outline"}
      size="sm"
      className={cn("min-h-11", !on && "border-danger/50 text-danger")}
      onClick={onClick}
    >
      {on ? label : `${label} dead`}
    </Button>
  );
}

function CouponRig({ c, held }: { c: CouponState; held: boolean }) {
  const heat = 0.12 + c.heat * 0.7;
  return (
    <svg
      viewBox="0 0 640 440"
      className="h-auto w-full"
      role="img"
      aria-label="Drawing 001 coupon: plate, gold facing, honeycomb, heat bore, pair pocket"
    >
      <rect width="640" height="440" fill="#07080a" />
      <rect
        x="40"
        y="18"
        width="560"
        height="64"
        rx="14"
        fill="#1a1610"
        stroke={c.field || c.light ? "#c9a27a" : "#5a4030"}
        strokeWidth="2"
      />
      <circle cx="320" cy="50" r="16" fill="#2a2218" stroke="#e8c470" strokeWidth="1.5" />
      <text x="72" y="38" fill="#9aa0ab" fontSize="11" fontFamily="DM Sans, sans-serif">
        COMMAND — not in the chassis. Does not touch the muscle.
      </text>
      <text x="320" y="54" textAnchor="middle" fill="#e8c470" fontSize="9" fontFamily="Syne, sans-serif">
        WILL
      </text>
      <ChannelLine x={180} on={c.sound} color="#7ec8b8" label="sound" y1={82} y2={118} />
      <ChannelLine x={320} on={c.field} color="#c9a27a" label="field" y1={82} y2={118} />
      <ChannelLine x={460} on={c.light} color="#d7dde8" label="light" y1={82} y2={118} />

      <rect
        x="48"
        y="118"
        width="544"
        height="292"
        rx="10"
        fill="#101214"
        stroke={held ? "#d97a7a" : "#2a313c"}
        strokeWidth="2"
      />
      <rect x="56" y="126" width="22" height="276" fill="#0a0b0d" stroke="#2a2e36" />
      <rect x="78" y="126" width="8" height="276" fill="#c9a27a" />
      <rect x="86" y="126" width="498" height="276" fill="#3a2414" />
      {honeycombCells()}

      <circle
        cx="200"
        cy="320"
        r="52"
        fill="rgba(8,8,10,0.85)"
        stroke={`rgba(232,196,112,${heat})`}
        strokeWidth="6"
      />
      <circle cx="200" cy="320" r="36" fill={`rgba(232,196,112,${0.08 + c.heat * 0.45})`} />
      <text x="200" y="324" textAnchor="middle" fill="#e8c470" fontSize="10">
        HEAT BORE
      </text>

      <rect
        x="300"
        y="168"
        width="250"
        height="120"
        rx="10"
        fill="#0d1016"
        stroke={c.flexed ? "#7ec8b8" : "#3a424e"}
        strokeWidth="2"
      />
      <text x="425" y="188" textAnchor="middle" fill="#9aa0ab" fontSize="10">
        PAIR POCKET
      </text>
      <Qejc x={318} y={200} live={c.flexed && c.left} label="QEJC L" />
      <Qejc x={452} y={200} live={c.flexed && c.right} label="QEJC R" />

      <text x="320" y="408" textAnchor="middle" fill="#6b7280" fontSize="10">
        {held && c.last?.reason === "pair-asymmetric"
          ? "HOLD both — one side did not rise."
          : held
            ? "HOLD — no ack. Valve closed."
            : c.flexed
              ? "Twitch in the pocket. Heat into the bore."
              : "QEJC coupon · sim · not metal"}
      </text>
    </svg>
  );
}

function honeycombCells() {
  const cells: { cx: number; cy: number }[] = [];
  for (let row = 0; row < 8; row += 1) {
    for (let col = 0; col < 14; col += 1) {
      const cx = 118 + col * 32 + (row % 2 === 0 ? 0 : 16);
      const cy = 148 + row * 30;
      if (cx > 560 || cy > 390) continue;
      cells.push({ cx, cy });
    }
  }
  return cells.map(({ cx, cy }) => (
    <polygon
      key={`${cx}-${cy}`}
      points={hex(cx, cy, 12)}
      fill="#5a3218"
      stroke="#e8c470"
      strokeWidth="0.6"
      opacity="0.55"
    />
  ));
}

function hex(cx: number, cy: number, r: number) {
  const pts: string[] = [];
  for (let i = 0; i < 6; i += 1) {
    const a = (Math.PI / 180) * (60 * i - 30);
    pts.push(`${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`);
  }
  return pts.join(" ");
}

function ChannelLine({
  x,
  on,
  color,
  label,
  y1 = 116,
  y2 = 210,
}: {
  x: number;
  on: boolean;
  color: string;
  label: string;
  y1?: number;
  y2?: number;
}) {
  return (
    <g>
      <line
        x1={x}
        y1={y1}
        x2={x}
        y2={y2}
        stroke={on ? color : "#2a2e36"}
        strokeWidth={on ? 3 : 1.5}
        strokeDasharray={on ? "0" : "4 6"}
        opacity={on ? 0.95 : 0.45}
      />
      <text x={x} y={y2 - 6} textAnchor="middle" fill={on ? color : "#6b7280"} fontSize="10">
        {label}
      </text>
    </g>
  );
}

function Qejc({ x, y, live, label }: { x: number; y: number; live: boolean; label: string }) {
  return (
    <g>
      <rect
        x={x}
        y={y}
        width="80"
        height="48"
        rx="8"
        fill={live ? "#16332c" : "#14181e"}
        stroke={live ? "#7ec8b8" : "#3a424e"}
        strokeWidth="1.5"
      />
      <text x={x + 40} y={y + 28} textAnchor="middle" fill={live ? "#7ec8b8" : "#9aa0ab"} fontSize="10">
        {label}
      </text>
    </g>
  );
}
