import type { ReactNode } from "react";
import { cn } from "../utils/cn";

export function Card({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6", className)}>
      {children}
    </div>
  );
}

export function Section({
  kicker,
  title,
  children,
  className,
}: {
  kicker?: string;
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("space-y-4", className)}>
      <header>
        {kicker && (
          <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">{kicker}</p>
        )}
        <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">{title}</h2>
      </header>
      {children}
    </section>
  );
}

const calloutStyles = {
  key: { box: "border-indigo-200 bg-indigo-50", title: "text-indigo-800", icon: "💡" },
  warn: { box: "border-amber-200 bg-amber-50", title: "text-amber-800", icon: "⚠️" },
  example: { box: "border-emerald-200 bg-emerald-50", title: "text-emerald-800", icon: "🧪" },
  info: { box: "border-slate-200 bg-slate-50", title: "text-slate-700", icon: "ℹ️" },
} as const;

export function Callout({
  type = "info",
  title,
  children,
}: {
  type?: keyof typeof calloutStyles;
  title?: string;
  children: ReactNode;
}) {
  const s = calloutStyles[type];
  return (
    <div className={cn("rounded-xl border p-4 text-sm leading-relaxed text-slate-700", s.box)}>
      {title && (
        <p className={cn("mb-1 font-semibold", s.title)}>
          <span aria-hidden className="mr-1.5">
            {s.icon}
          </span>
          {title}
        </p>
      )}
      <div className="space-y-2">{children}</div>
    </div>
  );
}

export function Slider({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  format,
  hint,
  accent = "accent-indigo-600",
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step?: number;
  format?: (v: number) => string;
  hint?: string;
  accent?: string;
}) {
  return (
    <label className="block">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="font-medium text-slate-700">{label}</span>
        <span className="font-semibold tabular-nums text-slate-900">
          {format ? format(value) : value}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className={cn("mt-2 h-2 w-full cursor-pointer", accent)}
      />
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </label>
  );
}

export function Stat({
  label,
  value,
  sub,
  tone = "default",
}: {
  label: string;
  value: string;
  sub?: string;
  tone?: "default" | "good" | "bad" | "accent";
}) {
  const tones = {
    default: "text-slate-900",
    good: "text-emerald-600",
    bad: "text-rose-600",
    accent: "text-indigo-600",
  };
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className={cn("mt-0.5 text-xl font-bold tabular-nums sm:text-2xl", tones[tone])}>{value}</p>
      {sub && <p className="mt-0.5 text-xs text-slate-500">{sub}</p>}
    </div>
  );
}

export function Chip({
  active,
  onClick,
  children,
  activeClass = "bg-slate-900 text-white border-slate-900",
}: {
  active?: boolean;
  onClick: () => void;
  children: ReactNode;
  activeClass?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "rounded-full border px-3.5 py-1.5 text-sm font-medium transition",
        active ? activeClass : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
      )}
    >
      {children}
    </button>
  );
}

export function Button({
  children,
  onClick,
  variant = "primary",
  disabled,
  className,
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: "primary" | "ghost" | "outline";
  disabled?: boolean;
  className?: string;
}) {
  const v = {
    primary: "bg-slate-900 text-white hover:bg-slate-700",
    ghost: "text-slate-600 hover:bg-slate-100",
    outline: "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50",
  };
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-40",
        v[variant],
        className
      )}
    >
      {children}
    </button>
  );
}

export function Disclaimer({ className }: { className?: string }) {
  return (
    <p className={cn("text-xs leading-relaxed text-slate-500", className)}>
      Contenu <strong>pédagogique</strong> : toutes les simulations utilisent des chiffres fictifs ou
      hypothétiques. Aucune transaction réelle n'est possible ici et rien de ce qui est affiché ne
      constitue un conseil en investissement personnalisé.
    </p>
  );
}

export function Formula({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-xl bg-slate-900 px-4 py-3 text-center font-mono text-sm text-emerald-300 sm:text-base">
      {children}
    </div>
  );
}
