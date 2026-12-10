import clsx from 'clsx';
import type { ReactNode } from 'react';

const TONES: Record<string, string> = {
  default: 'bg-surface-3 text-ink-2',
  primary: 'bg-primary-soft text-primary-ink',
  ok: 'bg-ok-soft text-ok',
  warn: 'bg-warn-soft text-warn',
  danger: 'bg-danger-soft text-danger',
  violet: 'bg-violet-soft text-violet',
};

export function Badge({
  children,
  tone = 'default',
  icon,
  className,
}: {
  children: ReactNode;
  tone?: keyof typeof TONES;
  icon?: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={clsx(
        'inline-flex h-[23px] items-center gap-1 rounded-[7px] px-1.5 text-[11px] font-medium',
        TONES[tone] ?? TONES.default,
        className,
      )}
    >
      {icon}
      {children}
    </span>
  );
}

export function MasteryBadge({ score }: { score: number | null }) {
  if (score === null) {
    return (
      <span className="inline-flex items-center gap-1 text-[11.5px] font-medium text-ink-3">
        <span className="h-1.5 w-1.5 rounded-full bg-line-strong" />
        Non évalué
      </span>
    );
  }
  const tone = score >= 85 ? 'ok' : score >= 65 ? 'primary' : score >= 45 ? 'warn' : 'danger';
  const label = score >= 85 ? 'Maîtrisée' : score >= 65 ? 'Solide' : score >= 45 ? 'En cours' : 'Fragile';
  return (
    <span className={clsx('chip', `chip-${tone}`)}>
      <span className="tabular-nums">{score} %</span>
      <span className="opacity-70">·</span>
      {label}
    </span>
  );
}
