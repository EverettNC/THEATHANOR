import { cn } from "@/lib/utils";
import type { LogLine } from "@/lib/studio/types";
import { formatTime } from "@/lib/utils";
import type { ReactNode, ButtonHTMLAttributes } from "react";
import { ReadChip } from "./read-chip";

export function Label({
  children,
  hint,
  className,
}: {
  children: ReactNode;
  hint?: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "mb-2.5 block text-[10px] font-bold uppercase tracking-[0.18em] text-fg-3",
        className,
      )}
    >
      {children}
      {hint ? (
        <span className="ml-1.5 font-medium normal-case tracking-normal text-muted">
          {hint}
        </span>
      ) : null}
    </span>
  );
}

export function Pill({
  active,
  onClick,
  children,
  accent,
  className,
}: {
  active?: boolean;
  onClick?: () => void;
  children: ReactNode;
  accent?: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-panel-2/80 px-3.5 py-2.5",
        "text-[13px] font-semibold text-fg-2 backdrop-blur-sm transition duration-200",
        "hover:border-line-2 hover:bg-panel-3 hover:text-fg",
        active &&
          !accent &&
          "border-transparent bg-teal text-teal-dim shadow-[0_0_0_1px_rgba(31,200,184,0.4),0_0_22px_rgba(31,200,184,0.28)]",
        active && accent && "bg-panel-2 text-fg",
        className,
      )}
      style={
        active && accent
          ? {
              boxShadow: `inset 3px 0 0 0 ${accent}, 0 0 0 1px ${accent}66, 0 0 18px ${accent}40`,
              paddingLeft: 16,
            }
          : undefined
      }
    >
      {accent ? (
        <span
          className="size-2 shrink-0 rounded-full"
          style={{ background: accent, opacity: active ? 1 : 0.4 }}
        />
      ) : null}
      {children}
    </button>
  );
}

export function Panel({
  children,
  className,
  tight,
  accent,
}: {
  children: ReactNode;
  className?: string;
  tight?: boolean;
  accent?: "teal" | "amber" | "none";
}) {
  return (
    <div
      className={cn(
        "panel transition-[box-shadow,transform] duration-300",
        tight ? "p-4 sm:p-5" : "p-5 sm:p-6",
        accent === "teal" && "ring-1 ring-teal/15",
        accent === "amber" && "ring-1 ring-amber/15",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function PrimaryButton({
  className,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={cn(
        "group relative inline-flex w-full min-h-14 items-center justify-center gap-2.5 overflow-hidden",
        "rounded-xl bg-teal px-5 py-4 pl-5 pr-4",
        "font-display text-[15px] font-bold uppercase tracking-[0.12em] text-teal-dim",
        "shadow-[0_1px_0_rgba(255,255,255,0.2)_inset,0_10px_28px_-10px_rgba(31,200,184,0.55)]",
        "transition duration-200 hover:-translate-y-px hover:shadow-[0_1px_0_rgba(255,255,255,0.25)_inset,0_0_0_1px_rgba(31,200,184,0.45),0_14px_36px_-8px_rgba(31,200,184,0.5)]",
        "active:translate-y-0",
        "disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:translate-y-0 disabled:hover:shadow-none",
        className,
      )}
      {...props}
    >
      <span className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/18 to-transparent opacity-80" />
      <span className="relative inline-flex items-center gap-2.5">{children}</span>
    </button>
  );
}

export function GhostButton({
  className,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={cn(
        "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-line bg-panel-2/70 px-4 py-3",
        "text-[14px] font-semibold tracking-wide text-fg-2 backdrop-blur-sm",
        "transition duration-200 hover:border-line-2 hover:bg-panel-3 hover:text-fg",
        "disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function TextArea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={cn(
        "min-h-[128px] w-full resize-y rounded-xl border border-line bg-void/80 px-4 py-3.5",
        "text-[16px] leading-relaxed text-fg placeholder:text-muted",
        "outline-none transition duration-200",
        "focus:border-teal/60 focus:shadow-[0_0_0_3px_rgba(31,200,184,0.12),inset_0_1px_0_rgba(255,255,255,0.03)]",
        props.className,
      )}
    />
  );
}

export function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={cn(
        "w-full min-h-12 rounded-xl border border-line bg-void/80 px-4 py-3 text-[16px] text-fg outline-none",
        "placeholder:text-muted transition duration-200",
        "focus:border-teal/60 focus:shadow-[0_0_0_3px_rgba(31,200,184,0.12)]",
        props.className,
      )}
    />
  );
}

export function Slider({
  label,
  value,
  min,
  max,
  step,
  onChange,
  display,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  display?: string;
}) {
  return (
    <div className="mb-5 last:mb-0">
      <div className="mb-2.5 flex items-center justify-between">
        <Label className="mb-0">{label}</Label>
        <span className="min-w-[54px] rounded-md border border-line bg-void/80 px-2.5 py-0.5 text-center font-mono text-[12px] font-medium text-teal">
          {display ?? value}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step ?? 1}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-3 w-full cursor-pointer appearance-none rounded-full border border-line bg-void accent-teal"
      />
    </div>
  );
}

export function LogStream({
  lines,
  empty = "Waiting for engine…",
}: {
  lines: LogLine[];
  empty?: string;
}) {
  return (
    <div
      className="surface-inset max-h-56 space-y-1 overflow-y-auto p-3 font-mono text-[11.5px] leading-relaxed"
      data-read-region
    >
      {lines.length === 0 ? (
        <div className="text-muted">{empty}</div>
      ) : (
        lines.map((line, i) => (
          <div key={`${line.t}-${i}`} className="flex gap-2">
            <span className="shrink-0 text-muted">{formatTime(line.t)}</span>
            <span
              className={cn(
                line.k === "ok" && "text-green",
                line.k === "done" && "text-teal",
                line.k === "warn" && "text-amber",
                line.k === "err" && "text-red",
                line.k === "step" && "text-fg-3",
                line.k === "sys" && "italic text-fg-3",
              )}
            >
              {line.k === "ok" || line.k === "done" ? "● " : line.k === "err" ? "✕ " : "· "}
              {line.s}
            </span>
          </div>
        ))
      )}
    </div>
  );
}

export function ProgressBar({ value }: { value: number }) {
  const p = Math.max(0, Math.min(100, value));
  return (
    <div className="relative h-8 overflow-hidden rounded-xl border border-line bg-void/60">
      <div
        className="absolute inset-y-0 left-0 rounded-[10px] bg-gradient-to-r from-teal-soft via-teal to-[#5ee0d2] transition-[width] duration-300 ease-out"
        style={{
          width: `${p}%`,
          boxShadow: p > 0 ? "0 0 22px rgba(31,200,184,0.45)" : undefined,
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-white/10 to-transparent" />
      <div className="absolute inset-y-0 right-3 flex items-center font-mono text-xs font-bold tabular-nums text-fg drop-shadow">
        {Math.round(p)}%
      </div>
    </div>
  );
}

export function StatusDot({
  status,
}: {
  status: "online" | "offline" | "preview" | "checking";
}) {
  const map = {
    online: "bg-green shadow-[0_0_10px_rgba(91,232,129,0.85)]",
    offline: "bg-red shadow-[0_0_10px_rgba(255,90,90,0.7)]",
    preview: "bg-amber shadow-[0_0_10px_rgba(232,168,56,0.7)]",
    checking: "bg-fg-3 animate-pulse",
  };
  return (
    <span
      className={cn(
        "inline-block size-2.5 rounded-full",
        map[status],
        status === "preview" && "animate-[pulse-soft_2.4s_ease-in-out_infinite]",
      )}
    />
  );
}

export function Badge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "teal" | "amber" | "green";
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em]",
        tone === "neutral" && "border-line bg-panel-2 text-fg-3",
        tone === "teal" && "border-teal/25 bg-teal-dim/40 text-teal",
        tone === "amber" && "border-amber/30 bg-amber-dim/50 text-amber",
        tone === "green" && "border-green/25 bg-green/10 text-green",
      )}
    >
      {children}
    </span>
  );
}

export function SectionTitle({
  eyebrow,
  title,
  subtitle,
  right,
  readText,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  right?: ReactNode;
  readText?: string;
}) {
  const defaultRead = [title, subtitle].filter(Boolean).join(". ");
  return (
    <div
      className="anim-in mb-7 flex flex-col gap-4 border-b border-line/80 pb-6 sm:flex-row sm:items-end sm:justify-between"
      data-read-region
    >
      <div className="min-w-0">
        {eyebrow ? (
          <div className="mb-2.5 flex items-center gap-2">
            <span className="h-px w-6 bg-gradient-to-r from-teal to-transparent" />
            <div className="font-display text-[10px] font-semibold uppercase tracking-[0.34em] text-teal">
              {eyebrow}
            </div>
          </div>
        ) : null}
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-display text-[clamp(1.85rem,4.2vw,2.85rem)] font-bold leading-[1.05] tracking-wide text-fg">
            {title}
          </h1>
          <span data-read-skip>
            <ReadChip getText={() => readText ?? defaultRead} label="Read" />
          </span>
        </div>
        {subtitle ? (
          <p className="mt-2.5 max-w-2xl text-[15px] leading-relaxed text-fg-3">{subtitle}</p>
        ) : null}
      </div>
      {right ? (
        <div className="shrink-0" data-read-skip>
          {right}
        </div>
      ) : null}
    </div>
  );
}
