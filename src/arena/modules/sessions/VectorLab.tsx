import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Crosshair, Move, RotateCcw } from 'lucide-react';
import { Button } from '../../shared/components/ui';
import { labProgress } from '../../../sessions/engine.mjs';
import type { VectorsLab } from '../../../sessions/types';

type PointName = 'A' | 'B';
type Point = [number, number];

const WIDTH = 460;
const HEIGHT = 400;
const PAD = 26;

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

export function VectorLab({
  lab,
  onProgress,
}: {
  lab: VectorsLab;
  onProgress?: (done: number, total: number) => void;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [points, setPoints] = useState<{ A: Point; B: Point }>({
    A: [...lab.initial.A] as Point,
    B: [...lab.initial.B] as Point,
  });
  const [dragging, setDragging] = useState<PointName | null>(null);

  const { min, max } = lab.bounds;
  const span = Math.max(1, max - min);
  const scale = Math.min((WIDTH - 2 * PAD) / span, (HEIGHT - 2 * PAD) / span);
  const origin = { x: WIDTH / 2, y: HEIGHT / 2 };
  const toSvg = (point: Point) => ({
    x: origin.x + point[0] * scale,
    y: origin.y - point[1] * scale,
  });
  const toWorld = (event: React.PointerEvent<SVGSVGElement>): Point => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return [0, 0];
    const x = ((event.clientX - rect.left) / rect.width) * WIDTH;
    const y = ((event.clientY - rect.top) / rect.height) * HEIGHT;
    return [
      clamp(Math.round((x - origin.x) / scale), min, max),
      clamp(Math.round((origin.y - y) / scale), min, max),
    ];
  };

  const tasks = useMemo(() => labProgress(lab, points) as Array<{ id: string; label: string; done: boolean }>, [lab, points]);
  const done = tasks.filter((task) => task.done).length;

  useEffect(() => {
    onProgress?.(done, tasks.length);
  }, [done, tasks.length, onProgress]);

  const ab: Point = [points.B[0] - points.A[0], points.B[1] - points.A[1]];
  const norm = Math.hypot(ab[0], ab[1]);
  const determinant = points.A[0] * points.B[1] - points.A[1] * points.B[0];
  const dot = points.A[0] * points.B[0] + points.A[1] * points.B[1];
  const area = Math.abs(determinant);

  function movePoint(name: PointName, next: Point) {
    setPoints((current) => ({ ...current, [name]: next }));
  }

  function handleKey(event: React.KeyboardEvent<SVGCircleElement>, name: PointName) {
    const deltas: Record<string, Point> = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, 1],
      ArrowDown: [0, -1],
    };
    const delta = deltas[event.key];
    if (!delta) return;
    event.preventDefault();
    const current = points[name];
    movePoint(name, [
      clamp(current[0] + delta[0], min, max),
      clamp(current[1] + delta[1], min, max),
    ]);
  }

  const a = toSvg(points.A);
  const b = toSvg(points.B);
  const o = toSvg([0, 0]);
  const sum = toSvg([points.A[0] + points.B[0], points.A[1] + points.B[1]]);
  const ticks = Array.from({ length: span + 1 }, (_, index) => min + index);

  return (
    <div className="sx-lab grid gap-3 lg:grid-cols-[1.15fr_1fr]">
      <div>
        <svg
          ref={svgRef}
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          className="sx-lab-board w-full rounded-[12px] border"
          style={{ borderColor: 'var(--sx-line, rgba(67,18,154,.14))', background: 'var(--sx-soft, #f4f7f2)' }}
          role="group"
          aria-label={`Repère orthonormé interactif. Point A (${points.A[0]} ; ${points.A[1]}), point B (${points.B[0]} ; ${points.B[1]}).`}
          onPointerMove={(event) => {
            if (!dragging) return;
            movePoint(dragging, toWorld(event));
          }}
          onPointerUp={() => setDragging(null)}
          onPointerCancel={() => setDragging(null)}
          onPointerLeave={() => setDragging(null)}
        >
          {ticks.map((value) => (
            <g key={`tick-${value}`}>
              <line
                x1={toSvg([value, min]).x} y1={PAD}
                x2={toSvg([value, min]).x} y2={HEIGHT - PAD}
                stroke={value === 0 ? 'rgba(21,18,29,0.42)' : 'rgba(67,18,154,0.09)'}
                strokeWidth={value === 0 ? 1.2 : 1}
              />
              <line
                x1={PAD} y1={toSvg([min, value]).y}
                x2={WIDTH - PAD} y2={toSvg([min, value]).y}
                stroke={value === 0 ? 'rgba(21,18,29,0.42)' : 'rgba(67,18,154,0.09)'}
                strokeWidth={value === 0 ? 1.2 : 1}
              />
              {value % 2 === 0 && value !== 0 && (
                <>
                  <text x={toSvg([value, 0]).x - 3} y={origin.y + 12} fontSize="8" fill="var(--sx-muted, #5c5868)">{value}</text>
                  <text x={origin.x - 13} y={toSvg([0, value]).y + 3} fontSize="8" fill="var(--sx-muted, #5c5868)">{value}</text>
                </>
              )}
            </g>
          ))}

          <polygon
            points={`${o.x},${o.y} ${a.x},${a.y} ${sum.x},${sum.y} ${b.x},${b.y}`}
            fill="rgba(223,204,178,0.28)"
            stroke="#DFCCB2"
            strokeWidth="1.2"
            strokeDasharray="3 3"
          />

          <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#08B0D1" strokeWidth="2.4" />
          <line x1={o.x} y1={o.y} x2={a.x} y2={a.y} stroke="rgba(121,46,240,0.52)" strokeWidth="1.6" strokeDasharray="5 4" />
          <line x1={o.x} y1={o.y} x2={b.x} y2={b.y} stroke="rgba(67,18,154,0.52)" strokeWidth="1.6" strokeDasharray="5 4" />

          <circle
            cx={a.x}
            cy={a.y}
            r="9"
            fill="#43129A"
            stroke="#fff"
            strokeWidth="2.2"
            className="sx-lab-point"
            tabIndex={0}
            role="button"
            aria-label={`Point A, coordonnées ${points.A[0]} et ${points.A[1]}. Utilise les flèches pour le déplacer.`}
            onPointerDown={(event) => {
              event.currentTarget.setPointerCapture(event.pointerId);
              setDragging('A');
            }}
            onKeyDown={(event) => handleKey(event, 'A')}
          />
          <text x={a.x + 12} y={a.y - 10} fontSize="11" fontWeight="700" fill="#43129A">A</text>

          <circle
            cx={b.x}
            cy={b.y}
            r="9"
            fill="#792EF0"
            stroke="#fff"
            strokeWidth="2.2"
            className="sx-lab-point"
            tabIndex={0}
            role="button"
            aria-label={`Point B, coordonnées ${points.B[0]} et ${points.B[1]}. Utilise les flèches pour le déplacer.`}
            onPointerDown={(event) => {
              event.currentTarget.setPointerCapture(event.pointerId);
              setDragging('B');
            }}
            onKeyDown={(event) => handleKey(event, 'B')}
          />
          <text x={b.x + 12} y={b.y - 10} fontSize="11" fontWeight="700" fill="#792EF0">B</text>

          <text x={(a.x + b.x) / 2 + 6} y={(a.y + b.y) / 2 - 6} fontSize="10" fontWeight="700" fill="#08B0D1">
            AB
          </text>
          <text x={o.x + 6} y={o.y - 6} fontSize="9" fill="var(--sx-muted, #5c5868)">O</text>
        </svg>

        <div className="mt-2 flex flex-wrap items-center gap-2 text-[10.5px] sx-muted">
          <span className="inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5" style={{ borderColor: 'var(--sx-line)' }}>
            <Move size={11} /> Glisse A ou B
          </span>
          <span className="inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5" style={{ borderColor: 'var(--sx-line)' }}>
            <Crosshair size={11} /> Clavier : flèches
          </span>
          <Button
            size="sm"
            variant="ghost"
            icon={<RotateCcw size={12} />}
            onClick={() => setPoints({ A: [...lab.initial.A] as Point, B: [...lab.initial.B] as Point })}
          >
            Réinitialiser
          </Button>
        </div>
      </div>

      <div>
        <div className="mb-2 grid grid-cols-2 gap-1.5 text-[11px]">
          <div className="rounded-[9px] border p-2" style={{ borderColor: 'var(--sx-line)', background: 'var(--sx-soft)' }}>
            <span className="sx-muted">A</span>
            <p className="font-semibold tabular-nums">({points.A[0]} ; {points.A[1]})</p>
          </div>
          <div className="rounded-[9px] border p-2" style={{ borderColor: 'var(--sx-line)', background: 'var(--sx-soft)' }}>
            <span className="sx-muted">B</span>
            <p className="font-semibold tabular-nums">({points.B[0]} ; {points.B[1]})</p>
          </div>
          <div className="rounded-[9px] border p-2" style={{ borderColor: 'var(--sx-line)', background: 'var(--sx-soft)' }}>
            <span className="sx-muted">AB</span>
            <p className="font-semibold tabular-nums">({ab[0]} ; {ab[1]})</p>
          </div>
          <div className="rounded-[9px] border p-2" style={{ borderColor: 'var(--sx-line)', background: 'var(--sx-soft)' }}>
            <span className="sx-muted">‖AB‖</span>
            <p className="font-semibold tabular-nums">{norm.toFixed(2).replace('.', ',')}</p>
          </div>
          <div className="rounded-[9px] border p-2" style={{ borderColor: 'var(--sx-line)', background: 'var(--sx-soft)' }}>
            <span className="sx-muted">det(OA, OB)</span>
            <p className="font-semibold tabular-nums">{determinant}</p>
          </div>
          <div className="rounded-[9px] border p-2" style={{ borderColor: 'var(--sx-line)', background: 'var(--sx-soft)' }}>
            <span className="sx-muted">OA · OB</span>
            <p className="font-semibold tabular-nums">{dot}</p>
          </div>
        </div>

        <div className="mb-1.5 flex items-center justify-between">
          <p className="text-[11.5px] font-bold" style={{ color: 'var(--sx-ink, #15121D)' }}>Défis du laboratoire</p>
          <span className="text-[10.5px] font-semibold" style={{ color: 'var(--sx-cyan-600, #08B0D1)' }}>{done}/{tasks.length}</span>
        </div>
        <div className="sx-progress-track mb-2">
          <div className="sx-progress-fill" style={{ width: `${(done / Math.max(1, tasks.length)) * 100}%` }} />
        </div>
        <ul className="space-y-1.5">
          {tasks.map((task) => (
            <li className="sx-lab-task" data-done={task.done} key={task.id}>
              <span
                className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full text-white"
                style={{ background: task.done ? '#2F8F6B' : 'rgba(67,18,154,0.24)' }}
                aria-hidden="true"
              >
                {task.done ? <Check size={10} /> : null}
              </span>
              <span>{task.label}</span>
            </li>
          ))}
        </ul>

        <details className="mt-2 rounded-[10px] border p-2" style={{ borderColor: 'var(--sx-line)', background: 'var(--sx-soft)' }}>
          <summary className="cursor-pointer text-[11px] font-semibold" style={{ color: 'var(--sx-violet-900, #43129A)' }}>
            Aire du parallélogramme : {area}
          </summary>
          <p className="mt-1 text-[10.5px] leading-snug sx-muted">
            L’aire de O-A-(A+B)-B vaut |det(OA, OB)| = {area}. Elle s’annule quand A, O et B sont alignés.
          </p>
        </details>

        <div className="mt-2 rounded-[10px] border p-2" style={{ borderColor: 'var(--sx-line)' }}>
          <p className="text-[10.5px] leading-relaxed sx-muted">{lab.instructions}</p>
        </div>
      </div>
    </div>
  );
}
