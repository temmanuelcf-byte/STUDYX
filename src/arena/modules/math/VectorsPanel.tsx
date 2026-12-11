import { useMemo, useState } from 'react';
import { ArrowRight, Check, RotateCcw } from 'lucide-react';
import { recordAttempt } from '../../core/services/attemptService';
import { Badge } from '../../shared/components/Badge';
import { Button, Card, Field, Input, SectionHeader, Stat } from '../../shared/components/ui';
import { notify } from '../../core/store';

const round = (n: number) => Math.round(n * 1000) / 1000;

export function VectorsPanel() {
  const [u, setU] = useState({ x: 3, y: 1 });
  const [v, setV] = useState({ x: -1, y: 2 });
  const [exercise, setExercise] = useState<{ u: { x: number; y: number }; v: { x: number; y: number }; answer: string } | null>(null);
  const [given, setGiven] = useState('');
  const [feedback, setFeedback] = useState<{ correct: boolean; message: string } | null>(null);

  const norm = (vec: { x: number; y: number }) => Math.sqrt(vec.x ** 2 + vec.y ** 2);
  const sum = useMemo(() => ({ x: u.x + v.x, y: u.y + v.y }), [u, v]);
  const diff = useMemo(() => ({ x: u.x - v.x, y: u.y - v.y }), [u, v]);
  const determinant = u.x * v.y - u.y * v.x;
  const collinear = Math.abs(determinant) < 1e-9;
  const midpoint = { x: (u.x + v.x) / 2, y: (u.y + v.y) / 2 };

  const scale = 30;
  const origin = { x: 220, y: 190 };
  const toSvg = (point: { x: number; y: number }) => ({
    x: origin.x + point.x * scale,
    y: origin.y - point.y * scale,
  });

  function newExercise() {
    const a = { x: Math.floor(Math.random() * 9) - 4, y: Math.floor(Math.random() * 9) - 4 };
    const b = { x: Math.floor(Math.random() * 9) - 4, y: Math.floor(Math.random() * 9) - 4 };
    if (a.x === b.x && a.y === b.y) b.x += 1;
    setExercise({ u: a, v: b, answer: `${a.x + b.x};${a.y + b.y}` });
    setGiven('');
    setFeedback(null);
    setU(a);
    setV(b);
  }

  async function validate() {
    if (!exercise) return;
    const normalized = given.replace(/\s/g, '').replace(',', '.').replace('(', '').replace(')', '');
    const [gx, gy] = normalized.split(/[;,]/).map(Number);
    const correct = gx === exercise.u.x + exercise.v.x && gy === exercise.u.y + exercise.v.y;
    setFeedback({
      correct,
      message: correct
        ? `Exact : (${exercise.u.x + exercise.v.x} ; ${exercise.u.y + exercise.v.y}).`
        : `Attendu : (${exercise.u.x + exercise.v.x} ; ${exercise.u.y + exercise.v.y}).`,
    });
    const res = await recordAttempt({
      exercise: {
        id: 'ex_math_vect_add',
        conceptId: 'c_vecteurs',
        subjectId: 'math',
        chapterId: 'ch_math_4',
        title: 'Somme de deux vecteurs',
        prompt: `u(${exercise.u.x} ; ${exercise.u.y}) + v(${exercise.v.x} ; ${exercise.v.y})`,
        answer: exercise.answer,
        solution: [
          'On additionne les coordonnées composante par composante.',
          `x = ${exercise.u.x} + ${exercise.v.x} = ${exercise.u.x + exercise.v.x}`,
          `y = ${exercise.u.y} + ${exercise.v.y} = ${exercise.u.y + exercise.v.y}`,
        ],
        difficulty: 1,
      },
      given: `${gx};${gy}`,
      source: 'math',
      durationMs: 20_000,
    });
    if (!res.correct) notify('Erreur ajoutée au carnet', { description: 'Visible dans Mistakes et Mastery.', tone: 'info' });
  }

  return (
    <div className="grid gap-3 lg:grid-cols-[1.2fr_1fr]">
      <Card padding="md">
        <SectionHeader title="Représentation des vecteurs" description="Vecteurs u et v, somme et différence, milieu de [AB]." />
        <svg viewBox="0 0 440 380" className="w-full rounded-[11px] border border-line bg-surface" role="img" aria-label="Repère avec vecteurs u et v">
          {Array.from({ length: 11 }, (_, i) => (
            <g key={i}>
              <line x1={origin.x + (i - 5) * scale} y1={20} x2={origin.x + (i - 5) * scale} y2={360} stroke="var(--line)" strokeWidth="0.6" />
              <line x1={60} y1={origin.y + (i - 5) * scale} x2={400} y2={origin.y + (i - 5) * scale} stroke="var(--line)" strokeWidth="0.6" />
            </g>
          ))}
          <line x1={60} y1={origin.y} x2={400} y2={origin.y} stroke="var(--ink-3)" strokeWidth="1" />
          <line x1={origin.x} y1={20} x2={origin.x} y2={360} stroke="var(--ink-3)" strokeWidth="1" />
          <defs>
            <marker id="arrow-u" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
              <path d="M0,0 L6,3 L0,6 Z" fill="var(--primary)" />
            </marker>
            <marker id="arrow-v" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
              <path d="M0,0 L6,3 L0,6 Z" fill="var(--ok)" />
            </marker>
            <marker id="arrow-s" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
              <path d="M0,0 L6,3 L0,6 Z" fill="var(--violet)" />
            </marker>
          </defs>
          {[['u', u, 'var(--primary)', 'arrow-u'], ['v', v, 'var(--ok)', 'arrow-v'], ['u+v', sum, 'var(--violet)', 'arrow-s']].map(([label, vec, color, marker]) => {
            const target = toSvg(vec as { x: number; y: number });
            return (
              <g key={label as string}>
                <line x1={origin.x} y1={origin.y} x2={target.x} y2={target.y} stroke={color as string} strokeWidth="2" markerEnd={`url(#${marker})`} />
                <text x={(origin.x + target.x) / 2 + 5} y={(origin.y + target.y) / 2 - 4} fontSize="11" fill={color as string}>
                  {label as string}
                </text>
              </g>
            );
          })}
          <circle cx={toSvg(midpoint).x} cy={toSvg(midpoint).y} r="3.5" fill="var(--warn)" />
          <text x={toSvg(midpoint).x + 6} y={toSvg(midpoint).y + 12} fontSize="10" fill="var(--warn)">milieu</text>
        </svg>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Stat label="‖u‖" value={round(norm(u))} />
          <Stat label="‖v‖" value={round(norm(v))} />
          <Stat label="Déterminant" value={round(determinant)} tone={collinear ? 'warn' : 'default'} />
          <Stat label="Colinéaires ?" value={collinear ? 'Oui' : 'Non'} tone={collinear ? 'warn' : 'ok'} />
        </div>
      </Card>

      <div className="space-y-3">
        <Card padding="md">
          <SectionHeader title="Coordonnées" />
          <div className="grid grid-cols-2 gap-2">
            <Field label="u.x"><Input type="number" value={u.x} onChange={(e) => setU({ ...u, x: Number(e.target.value) })} /></Field>
            <Field label="u.y"><Input type="number" value={u.y} onChange={(e) => setU({ ...u, y: Number(e.target.value) })} /></Field>
            <Field label="v.x"><Input type="number" value={v.x} onChange={(e) => setV({ ...v, x: Number(e.target.value) })} /></Field>
            <Field label="v.y"><Input type="number" value={v.y} onChange={(e) => setV({ ...v, y: Number(e.target.value) })} /></Field>
          </div>
          <div className="mt-2 space-y-1 text-[12px]">
            <p className="flex justify-between"><span className="text-ink-3">u + v</span><span className="font-mono">({round(sum.x)} ; {round(sum.y)})</span></p>
            <p className="flex justify-between"><span className="text-ink-3">u − v</span><span className="font-mono">({round(diff.x)} ; {round(diff.y)})</span></p>
            <p className="flex justify-between"><span className="text-ink-3">Milieu de [AB]</span><span className="font-mono">({round(midpoint.x)} ; {round(midpoint.y)})</span></p>
            <p className="flex justify-between"><span className="text-ink-3">Translation de u</span><span className="font-mono">M → M + u</span></p>
          </div>
        </Card>

        <Card padding="md">
          <SectionHeader title="Exercice interactif" description="Somme de vecteurs — corrigé et enregistré dans Mastery." />
          {exercise ? (
            <div className="space-y-2">
              <p className="text-[12.5px]">
                u({exercise.u.x} ; {exercise.u.y}) et v({exercise.v.x} ; {exercise.v.y}). Calculez u + v.
              </p>
              <div className="flex gap-1.5">
                <Input value={given} onChange={(e) => setGiven(e.target.value)} placeholder="ex. 2;3" aria-label="Coordonnées de la somme" />
                <Button variant="primary" size="sm" icon={<Check size={13} />} onClick={validate}>Valider</Button>
              </div>
              {feedback && (
                <p className={feedback.correct ? 'text-[12px] text-ok' : 'text-[12px] text-danger'}>{feedback.message}</p>
              )}
              <div className="flex gap-1.5">
                <Button size="sm" variant="outline" icon={<RotateCcw size={13} />} onClick={newExercise}>Nouvel exercice</Button>
                <Badge tone="primary">notion : vecteurs du plan</Badge>
              </div>
            </div>
          ) : (
            <Button size="sm" variant="primary" icon={<ArrowRight size={13} />} onClick={newExercise}>Générer un exercice</Button>
          )}
        </Card>
      </div>
    </div>
  );
}
