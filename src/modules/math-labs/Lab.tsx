import React, { useId, useRef, useState } from 'react';
import { Download, RotateCcw } from 'lucide-react';
import definitions from './definitions.json';
import { format, initialValues, point, simulate } from './engine.ts';
import type { LabDefinition, Point } from './lab.ts';

export const labs = definitions as LabDefinition[];
const ticks = Array.from({ length: 13 }, (_, i) => i - 6);
const scale = 23;
const origin = 150;
const pos = ([x, y]: Point): Point => [origin + x * scale, origin - y * scale];
const color = (index: number) => index % 2 === 0 ? 'var(--vector)' : 'var(--second-vector)';

function Diagram({ lab, result, move }: { lab: LabDefinition; result: ReturnType<typeof simulate>; move: (key: 'A' | 'B', p: Point) => void }) {
  const marker = useId();
  const active = useRef<{ key: 'A' | 'B'; pointer: number } | null>(null);
  function drag(event: React.PointerEvent<SVGSVGElement>) {
    if (active.current?.pointer !== event.pointerId) return;
    const ctm = event.currentTarget.getScreenCTM();
    if (!ctm) return;
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(ctm.inverse());
    const axis = (value: number) => Math.round(Math.min(4, Math.max(-4, value)));
    move(active.current.key, [axis((p.x - origin) / scale), axis((origin - p.y) / scale)]);
  }
  return <svg viewBox="0 0 300 300" role="img" aria-label={'Repère orthonormé. ' + result.measures.map(m => m.label + ' ' + m.value).join('. ')}
    className="lab-plot" onPointerMove={drag} onLostPointerCapture={() => { active.current = null; }}>
    <defs>{[0, 1].map(i => <marker key={i} id={marker + i} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 Z" fill={color(i)} /></marker>)}</defs>
    {ticks.map(i => <g key={i} stroke={i === 0 ? 'var(--axis)' : 'var(--grid)'}>
      <line x1={pos([i, 0])[0]} x2={pos([i, 0])[0]} y1="12" y2="288" />
      <line y1={pos([0, i])[1]} y2={pos([0, i])[1]} x1="12" x2="288" />
      {i !== 0 && i % 2 === 0 && <g stroke="none" fill="var(--muted)" fontSize="8">
        <text x={pos([i, 0])[0] + 2} y="160">{i}</text>
        <text x="140" y={pos([0, i])[1] - 3}>{i}</text>
      </g>}
    </g>)}
    <text x="286" y="146" fontSize="9" fill="var(--muted)">x</text><text x="154" y="17" fontSize="9" fill="var(--muted)">y</text>
    {result.curves.map(curve => <polyline key={curve.label} points={curve.points.map(p => pos(p).join(',')).join(' ')} fill="none" stroke={color(0)} strokeWidth="2.4" />)}
    {result.segments.map((seg, i) => {
      const [x1, y1] = pos(seg.from), [x2, y2] = pos(seg.to);
      if (x1 === x2 && y1 === y2 && seg.arrow) return <circle key={seg.label} cx={x1} cy={y1} r="3" fill={color(i)} />;
      return <g key={seg.label} stroke={seg.projection ? 'var(--axis)' : color(i)}>
        <line x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth={seg.projection ? 1.5 : 2.4} strokeDasharray={seg.projection ? '4 4' : undefined} markerEnd={seg.arrow ? 'url(#' + marker + (i % 2) + ')' : undefined} />
        {seg.arrow && lab.variant !== 'vector' && <text x={(x1 + x2) / 2 + 5} y={(y1 + y2) / 2 - 7} fill={color(i)} stroke="none" fontSize="11">{seg.label}</text>}
      </g>;
    })}
    {result.handles.map(handle => {
      const [cx, cy] = pos(handle.point);
      return <g key={handle.key} className="lab-handle" onPointerDown={(event) => {
        if (active.current || event.button !== 0) return;
        event.preventDefault();
        event.currentTarget.ownerSVGElement?.setPointerCapture(event.pointerId);
        active.current = { key: handle.key, pointer: event.pointerId };
      }}>
        <circle cx={cx} cy={cy} r="19" fill="transparent" />
        <circle cx={cx} cy={cy} r="5" fill={color(handle.key === 'A' ? 0 : 1)} stroke="var(--surface)" strokeWidth="2" />
        <text x={cx + (handle.key === 'A' ? -14 : 8)} y={cy - 9} fontSize="12" fill="var(--ink)">{handle.label}</text>
      </g>;
    })}
  </svg>;
}

function saveMeasures(lab: LabDefinition, result: ReturnType<typeof simulate>) {
  const header = 'Mesure;Valeur';
  const lines = result.measures.map(m => [m.label, m.value].map(v => '"' + v.replaceAll('"', '""') + '"').join(';'));
  const url = URL.createObjectURL(new Blob(['\ufeff' + [header, ...lines].join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = lab.variant + '-studyx.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function Laboratory({ lab }: { lab: LabDefinition }) {
  const [values, setValues] = useState(() => initialValues(lab));
  const result = simulate(lab, values);
  return <article className="contrib-lab">
    <header><h2>{lab.title}</h2><p>{lab.skill}</p></header>
    <div className="lab-grid">
      <figure><Diagram lab={lab} result={result} move={(key, [x, y]) => setValues(v => ({ ...v, [key.toLowerCase() + 'x']: x, [key.toLowerCase() + 'y']: y }))} />
        <figcaption>{result.handles.length ? 'Glisse les points ou règle leurs coordonnées.' : 'La figure évolue lorsque tu modifies les paramètres.'}</figcaption>
      </figure>
      <section aria-label="Paramètres du laboratoire">
        {lab.parameters.map(p => <label className="lab-range" key={p.key}>
          <span>{p.label}</span><output>{format(values[p.key])}</output>
          <input type="range" min={p.min} max={p.max} step={p.step} value={values[p.key]} aria-label={p.label}
            onChange={event => setValues(v => ({ ...v, [p.key]: Number(event.target.value) }))} />
        </label>)}
        <dl className="lab-measures" aria-live="polite">
          {result.handles.map(h => <div key={h.key}><dt>Point {h.label}</dt><dd>{point(h.point)}</dd></div>)}
          {result.measures.map(m => <div key={m.label}><dt>{m.label}</dt><dd>{m.value}</dd></div>)}
        </dl>
        <div className="contrib-actions"><button type="button" onClick={() => setValues(initialValues(lab))}><RotateCcw size={16} aria-hidden /> Réinitialiser</button>
        <button type="button" onClick={() => saveMeasures(lab, result)}><Download size={16} aria-hidden /> Exporter les mesures</button></div>
      </section>
    </div>
    <p>{lab.explanation}</p><p className="contrib-muted">{lab.assumptions[0]}</p>
    <section className="lab-challenge"><h3>À essayer</h3><p>{lab.challenge.question}</p><details><summary>Voir la correction</summary><p>{lab.challenge.correction}</p></details></section>
  </article>;
}

export default function Lab({ resourceId }: { resourceId: string }) {
  const lab = labs.find(item => item.id === resourceId);
  return lab ? <Laboratory key={lab.id} lab={lab} /> : <p role="status">Ce laboratoire ne fait pas partie du lot.</p>;
}
