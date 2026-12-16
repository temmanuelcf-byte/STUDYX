import { useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Check, ListOrdered, RotateCcw, X } from 'lucide-react';
import { Button } from '../../shared/components/ui';
import { evaluateMethodOrder } from '../../../sessions/engine.mjs';
import type { MethodOrderLab } from '../../../sessions/types';

function shuffledIds(lab: MethodOrderLab): string[] {
  const seed = [...lab.id].reduce((sum, character) => sum + character.charCodeAt(0), 0);
  const ranked = lab.steps
    .map((step, index) => ({
      id: step.id,
      rank: (index * 31 + seed * 17) % (lab.steps.length * 7 + 1),
    }))
    .sort((left, right) => left.rank - right.rank || left.id.localeCompare(right.id))
    .map((entry) => entry.id);
  if (ranked.every((id, index) => id === lab.solution[index])) {
    const first = ranked.shift();
    if (first) ranked.push(first);
  }
  return ranked;
}

export function MethodLab({
  lab,
  onProgress,
}: {
  lab: MethodOrderLab;
  onProgress?: (done: number, total: number) => void;
}) {
  const [order, setOrder] = useState<string[]>(() => shuffledIds(lab));
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    setOrder(shuffledIds(lab));
    setChecked(false);
  }, [lab.id]);

  const result = useMemo(() => evaluateMethodOrder(lab, order) as {
    correct: number;
    total: number;
    complete: boolean;
  }, [lab, order]);

  useEffect(() => {
    onProgress?.(checked ? result.correct : 0, result.total);
  }, [checked, result.correct, result.total, onProgress]);

  const byId = useMemo(() => new Map(lab.steps.map((step) => [step.id, step])), [lab.steps]);

  function move(index: number, delta: number) {
    const target = index + delta;
    if (target < 0 || target >= order.length) return;
    const next = [...order];
    [next[index], next[target]] = [next[target], next[index]];
    setOrder(next);
    setChecked(false);
  }

  function reset() {
    setOrder(shuffledIds(lab));
    setChecked(false);
  }

  return (
    <div className="sx-lab grid gap-3 lg:grid-cols-[1.15fr_1fr]">
      <div>
        <div className="mb-2 flex items-center gap-1.5">
          <ListOrdered size={14} style={{ color: 'var(--sx-cyan-600, #08B0D1)' }} />
          <p className="text-[11.5px] font-bold" style={{ color: 'var(--sx-ink, #15121D)' }}>
            {lab.title}
          </p>
        </div>
        <p className="mb-2 text-[10.5px] leading-snug sx-muted">{lab.instructions}</p>

        <ol className="space-y-1.5" aria-label="Étapes à remettre dans l’ordre">
          {order.map((stepId, index) => {
            const step = byId.get(stepId);
            if (!step) return null;
            return (
              <li
                key={step.id}
                className="flex items-start gap-2 rounded-[10px] border px-2 py-1.5"
                style={{ borderColor: 'var(--sx-line)', background: 'var(--sx-soft)' }}
              >
                <span
                  className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-[10px] font-bold"
                  style={{ background: 'rgba(67,18,154,.1)', color: 'var(--sx-violet-900, #43129A)' }}
                  aria-hidden="true"
                >
                  {index + 1}
                </span>
                <span className="min-w-0 flex-1 text-[11.5px] leading-snug">{step.label}</span>
                <span className="flex shrink-0 gap-0.5">
                  <button
                    type="button"
                    className="grid h-6 w-6 place-items-center rounded-md border disabled:opacity-30"
                    style={{ borderColor: 'var(--sx-line)' }}
                    onClick={() => move(index, -1)}
                    disabled={index === 0}
                    aria-label={`Monter l’étape ${index + 1}`}
                  >
                    <ArrowUp size={11} />
                  </button>
                  <button
                    type="button"
                    className="grid h-6 w-6 place-items-center rounded-md border disabled:opacity-30"
                    style={{ borderColor: 'var(--sx-line)' }}
                    onClick={() => move(index, 1)}
                    disabled={index === order.length - 1}
                    aria-label={`Descendre l’étape ${index + 1}`}
                  >
                    <ArrowDown size={11} />
                  </button>
                </span>
              </li>
            );
          })}
        </ol>

        <div className="mt-2 flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="primary"
            icon={checked && result.complete ? <Check size={13} /> : <ListOrdered size={13} />}
            onClick={() => setChecked(true)}
            disabled={checked && result.complete}
          >
            {checked && result.complete ? 'Méthode reconstituée' : 'Vérifier l’ordre'}
          </Button>
          <Button size="sm" variant="ghost" icon={<RotateCcw size={12} />} onClick={reset}>
            Réinitialiser
          </Button>
        </div>

        <div className="mt-2 min-h-[2.2rem]" role="status" aria-live="polite">
          {checked && (
            <p
              className="flex items-start gap-1.5 rounded-[10px] border px-2 py-1.5 text-[11px] leading-snug"
              style={{
                borderColor: result.complete ? 'rgba(47,143,107,.35)' : 'rgba(178,58,72,.28)',
                background: result.complete ? 'rgba(47,143,107,.08)' : 'rgba(178,58,72,.06)',
              }}
            >
              {result.complete ? <Check size={13} className="mt-0.5 shrink-0" /> : <X size={13} className="mt-0.5 shrink-0" />}
              <span>
                {result.complete
                  ? `Méthode reconstituée : ${result.correct}/${result.total} étapes bien placées.`
                  : `${result.correct}/${result.total} étapes sont déjà à la bonne place. Déplace les autres puis vérifie à nouveau.`}
              </span>
            </p>
          )}
        </div>
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <p className="text-[11.5px] font-bold" style={{ color: 'var(--sx-ink, #15121D)' }}>Progression du laboratoire</p>
          <span className="text-[10.5px] font-semibold" style={{ color: 'var(--sx-cyan-600, #08B0D1)' }}>
            {checked ? result.correct : 0}/{result.total}
          </span>
        </div>
        <div className="sx-progress-track mb-2">
          <div
            className="sx-progress-fill"
            style={{ width: `${((checked ? result.correct : 0) / Math.max(1, result.total)) * 100}%` }}
          />
        </div>
        <div className="rounded-[10px] border p-2" style={{ borderColor: 'var(--sx-line)' }}>
          <p className="text-[10.5px] font-semibold" style={{ color: 'var(--sx-violet-900, #43129A)' }}>
            À observer
          </p>
          <ul className="mt-1 list-disc space-y-1 pl-4 text-[10.5px] leading-snug sx-muted">
            {lab.observations.map((observation) => <li key={observation}>{observation}</li>)}
          </ul>
        </div>
      </div>
    </div>
  );
}
