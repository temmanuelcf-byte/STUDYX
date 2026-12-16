/** Rendu d’un élément du Studio (partagé écran / export via renderHtml). */

import React from 'react';
import type { QuizElement, ShapeElement, StudioElement, StudioPage, TextElement } from './types.ts';
import { connectorPathLocal, connectorGeometry, textStyleOf } from './model.ts';
import { labelStyleOf, quizHtml } from './renderHtml.ts';
import { renderLatex } from './latex.ts';

function shapeMarkup(el: ShapeElement): React.ReactNode {
  const { w, h } = el;
  const stroke = el.strokeWidth > 0 ? { stroke: el.stroke, strokeWidth: el.strokeWidth } : {};
  const fill = el.fill;
  let body: React.ReactNode;
  switch (el.shape) {
    case 'rect':
      body = <rect x={0} y={0} width={w} height={h} fill={fill} {...stroke} />;
      break;
    case 'round':
      body = (
        <rect x={0} y={0} width={w} height={h} rx={Math.min(el.radius, w / 2, h / 2)} ry={Math.min(el.radius, w / 2, h / 2)} fill={fill} {...stroke} />
      );
      break;
    case 'ellipse':
      body = <ellipse cx={w / 2} cy={h / 2} rx={w / 2} ry={h / 2} fill={fill} {...stroke} />;
      break;
    case 'triangle':
      body = <polygon points={`${w / 2},0 ${w},${h} 0,${h}`} fill={fill} {...stroke} />;
      break;
    case 'diamond':
      body = <polygon points={`${w / 2},0 ${w},${h / 2} ${w / 2},${h} 0,${h / 2}`} fill={fill} {...stroke} />;
      break;
    case 'star': {
      const cx = w / 2;
      const cy = h / 2;
      const outer = Math.min(w, h) / 2;
      const inner = outer * 0.46;
      const pts: string[] = [];
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? outer : inner;
        const a = (Math.PI / 5) * i - Math.PI / 2;
        pts.push(`${(cx + Math.cos(a) * r * (w / Math.min(w, h))).toFixed(2)},${(cy + Math.sin(a) * r * (h / Math.min(w, h))).toFixed(2)}`);
      }
      body = <polygon points={pts.join(' ')} fill={fill} {...stroke} />;
      break;
    }
    case 'arrow': {
      const headW = Math.min(w * 0.3, h * 0.6);
      const shaft = h * 0.42;
      const y0 = (h - shaft) / 2;
      body = (
        <polygon
          points={`0,${y0} ${w - headW},${y0} ${w - headW},0 ${w},${h / 2} ${w - headW},${h} ${w - headW},${y0 + shaft} 0,${y0 + shaft}`}
          fill={fill}
          {...stroke}
        />
      );
      break;
    }
  }
  return (
    <svg
      className="sx-shape"
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      overflow="visible"
      aria-hidden="true"
    >
      {body}
    </svg>
  );
}

function connectorMarkup(
  el: Extract<StudioElement, { kind: 'connector' }>,
  page: StudioPage,
  resolve?: (e: StudioElement) => StudioElement,
): React.ReactNode {
  const rawFrom = page.elements.find((e) => e.id === el.from);
  const rawTo = page.elements.find((e) => e.id === el.to);
  const from = rawFrom && resolve ? resolve(rawFrom) : rawFrom;
  const to = rawTo && resolve ? resolve(rawTo) : rawTo;
  const g = connectorGeometry(el, from, to);
  if (!g) {
    return (
      <div className="sx-conn-missing">
        Lien incomplet — choisis deux éléments dans les propriétés.
      </div>
    );
  }
  const d = connectorPathLocal(g, el.x, el.y);
  const head = Math.max(10, el.strokeWidth * 3.2);
  const angle = (a: number) => (a * Math.PI) / 180;
  const local = (x: number, y: number): [number, number] => [x - el.x, y - el.y];
  const [e2x, e2y] = local(g.x2, g.y2);
  const [e1x, e1y] = local(g.x1, g.y1);
  const [lx, ly] = local(g.labelX, g.labelY);
  const headPts = (x: number, y: number, aDeg: number): string => {
    const a = angle(aDeg) + Math.PI;
    const s = 0.42;
    const p2: [number, number] = [x + Math.cos(a + s) * head, y + Math.sin(a + s) * head];
    const p3: [number, number] = [x + Math.cos(a - s) * head, y + Math.sin(a - s) * head];
    return `${x},${y} ${p2[0].toFixed(2)},${p2[1].toFixed(2)} ${p3[0].toFixed(2)},${p3[1].toFixed(2)}`;
  };
  return (
    <svg className="sx-conn" width={el.w} height={el.h} viewBox={`0 0 ${el.w} ${el.h}`} overflow="visible" aria-hidden="true">
      <path d={d} fill="none" stroke={el.stroke} strokeWidth={el.strokeWidth} strokeLinecap="round" />
      {el.arrowEnd && <polygon points={headPts(e2x, e2y, g.endAngle)} fill={el.stroke} />}
      {el.arrowStart && <polygon points={headPts(e1x, e1y, g.startAngle)} fill={el.stroke} />}
      {el.label && (
        <foreignObject x={lx - 110} y={ly - 14} width={220} height={30}>
          <div
            style={{
              textAlign: 'center',
              fontSize: 13,
              fontWeight: 600,
              color: el.labelColor,
              fontFamily: 'system-ui, -apple-system, "Segoe UI", sans-serif',
              background: 'rgba(255,255,255,0.92)',
              borderRadius: 8,
              padding: '2px 8px',
              boxSizing: 'border-box',
              whiteSpace: 'pre-line',
              wordBreak: 'break-word',
            }}
          >
            {el.label}
          </div>
        </foreignObject>
      )}
    </svg>
  );
}

export interface ElementViewProps {
  el: StudioElement;
  page: StudioPage;
  /** Réponse choisie en aperçu quiz. */
  choice?: number | null;
  /** Applique l’état transitoire (glisser) aux éléments liés. */
  resolve?: (e: StudioElement) => StudioElement;
}

/** Corps visuel de l’élément (sans interaction : l’enveloppe Canvas s’en charge). */
export function ElementView({ el, page, choice, resolve }: ElementViewProps) {
  switch (el.kind) {
    case 'text':
      return <div className="sx-text" style={textStyleOf(el as TextElement) as React.CSSProperties}>{(el as TextElement).text}</div>;
    case 'shape': {
      const shape = el as ShapeElement;
      return (
        <>
          {shapeMarkup(shape)}
          {shape.label ? <div className="sx-label" style={labelStyleOf(shape) as React.CSSProperties}>{shape.label}</div> : null}
        </>
      );
    }
    case 'image':
      return el.src ? (
        <img
          className="sx-image"
          src={el.src}
          alt=""
          draggable={false}
          style={{ objectFit: el.fit, borderRadius: el.radius }}
        />
      ) : (
        <div className="sx-image-empty" style={{ borderRadius: el.radius }}>
          <span>Image</span>
        </div>
      );
    case 'latex':
      return (
        <div
          className="sx-latex"
          style={{ color: el.color, fontSize: `${el.fontSize}px` }}
          dangerouslySetInnerHTML={{ __html: renderLatex(el.source, true) }}
        />
      );
    case 'path':
      return (
        <svg className="sx-path" width={el.w} height={el.h} viewBox={`0 0 ${el.w} ${el.h}`} overflow="visible" aria-hidden="true">
          <path
            d={el.points.map((p, i) => `${i ? 'L' : 'M'} ${p[0]} ${p[1]}`).join(' ') || undefined}
            fill="none"
            stroke={el.stroke}
            strokeWidth={el.strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'connector':
      return connectorMarkup(el, page, resolve);
    case 'quiz':
      return (
        <div
          className="sx-quiz"
          dangerouslySetInnerHTML={{ __html: quizHtml(el as QuizElement, choice ?? null) }}
        />
      );
    default:
      return null;
  }
}
