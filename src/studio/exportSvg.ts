/** Construction de la chaîne SVG d’une page : source unique des exports
 * SVG, PNG et PDF. Pure (aucun DOM) → testable sous Node. */

import type { PathElement, StudioDoc, StudioElement, StudioPage } from './types.ts';
import {
  arrowHead,
  connectorGeometry,
  connectorPathLocal,
  cssOf,
  pageBackground,
} from './model.ts';
import { escapeXml, labelDivHtml, latexDivHtml, quizHtml, textDivHtml } from './renderHtml.ts';

export interface BuildSvgOptions {
  /** CSS à inclure (KaTeX) — fourni par le navigateur, absent des tests. */
  css?: string;
  /** Inclure l’arrière-plan de la page (défaut vrai). */
  background?: boolean;
}

function pathData(points: number[][]): string {
  if (!points.length) return '';
  if (points.length === 1) {
    const [x, y] = points[0];
    return `M ${x} ${y} l 0.01 0.01`;
  }
  return points.map((p, i) => `${i ? 'L' : 'M'} ${p[0]} ${p[1]}`).join(' ');
}

function shapeSvg(el: Extract<StudioElement, { kind: 'shape' }>): string {
  const w = el.w;
  const h = el.h;
  const stroke = el.strokeWidth > 0 ? `stroke="${escapeXml(el.stroke)}" stroke-width="${el.strokeWidth}"` : '';
  const fill = `fill="${escapeXml(el.fill)}"`;
  let body: string;
  switch (el.shape) {
    case 'rect':
      body = `<rect x="0" y="0" width="${w}" height="${h}" ${fill} ${stroke}/>`;
      break;
    case 'round': {
      const r = Math.min(el.radius, w / 2, h / 2);
      body = `<rect x="0" y="0" width="${w}" height="${h}" rx="${r}" ry="${r}" ${fill} ${stroke}/>`;
      break;
    }
    case 'ellipse':
      body = `<ellipse cx="${w / 2}" cy="${h / 2}" rx="${w / 2}" ry="${h / 2}" ${fill} ${stroke}/>`;
      break;
    case 'triangle':
      body = `<polygon points="${w / 2},0 ${w},${h} 0,${h}" ${fill} ${stroke}/>`;
      break;
    case 'diamond':
      body = `<polygon points="${w / 2},0 ${w},${h / 2} ${w / 2},${h} 0,${h / 2}" ${fill} ${stroke}/>`;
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
      body = `<polygon points="${pts.join(' ')}" ${fill} ${stroke}/>`;
      break;
    }
    case 'arrow': {
      const headW = Math.min(w * 0.3, h * 0.6);
      const shaft = h * 0.42;
      const y0 = (h - shaft) / 2;
      body = `<polygon points="0,${y0} ${w - headW},${y0} ${w - headW},0 ${w},${h / 2} ${w - headW},${h} ${w - headW},${y0 + shaft} 0,${y0 + shaft}" ${fill} ${stroke}/>`;
      break;
    }
  }
  const label = labelDivHtml(el);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" overflow="visible">${body}</svg>${label}`;
}

function connectorSvg(
  el: Extract<StudioElement, { kind: 'connector' }>,
  from: StudioElement | undefined,
  to: StudioElement | undefined,
): string {
  const g = connectorGeometry(el, from, to);
  if (!g) return '';
  const ox = el.x;
  const oy = el.y;
  const rel = (x: number, y: number): [number, number] => [x - ox, y - oy];
  const [lx1, ly1] = rel(g.x1, g.y1);
  const [lx2, ly2] = rel(g.x2, g.y2);
  const parts: string[] = [];
  const head = Math.max(10, el.strokeWidth * 3.2);
  parts.push(
    `<path d="${connectorPathLocal(g, ox, oy)}" fill="none" stroke="${escapeXml(
      el.stroke,
    )}" stroke-width="${el.strokeWidth}" stroke-linecap="round"/>`,
  );
  if (el.arrowEnd) parts.push(`<polygon points="${arrowHead(lx2, ly2, g.endAngle, head)}" fill="${escapeXml(el.stroke)}"/>`);
  if (el.arrowStart) parts.push(`<polygon points="${arrowHead(lx1, ly1, g.startAngle, head)}" fill="${escapeXml(el.stroke)}"/>`);
  if (el.label) {
    const [nlx, nly] = rel(g.labelX, g.labelY);
    const style = cssOf({
      position: 'absolute',
      left: `${Math.round(nlx - 110)}px`,
      top: `${Math.round(nly - 14)}px`,
      width: '220px',
      textAlign: 'center',
      fontSize: '13px',
      fontWeight: 600,
      color: el.labelColor,
      fontFamily: 'system-ui, -apple-system, "Segoe UI", sans-serif',
      background: 'rgba(255,255,255,0.92)',
      borderRadius: '8px',
      padding: '2px 8px',
      boxSizing: 'border-box',
      whiteSpace: 'pre-line',
      wordBreak: 'break-word',
    });
    parts.push(
      `<foreignObject x="${Math.round(nlx - 110)}" y="${Math.round(nly - 14)}" width="220" height="28"><div xmlns="http://www.w3.org/1999/xhtml" style="${escapeXml(
        style,
      )}">${escapeXml(el.label)}</div></foreignObject>`,
    );
  }
  return `<g>${parts.join('')}</g>`;
}

function elementSvg(el: StudioElement, page: StudioPage, clip: { n: number }): string {
  if (el.hidden) return '';
  const inner: string[] = [];
  const opacity = el.opacity !== 1 ? ` opacity="${el.opacity}"` : '';
  switch (el.kind) {
    case 'text':
      inner.push(
        `<foreignObject x="0" y="0" width="${el.w}" height="${el.h}">${textDivHtml(el)}</foreignObject>`,
      );
      break;
    case 'shape':
      inner.push(shapeSvg(el));
      break;
    case 'image': {
      if (el.src) {
        const id = `sxclip${clip.n++}`;
        const rx = Math.min(el.radius, el.w / 2, el.h / 2);
        inner.push(`<clipPath id="${id}"><rect x="0" y="0" width="${el.w}" height="${el.h}" rx="${rx}" ry="${rx}"/></clipPath>`);
        inner.push(
          `<image x="0" y="0" width="${el.w}" height="${el.h}" href="${escapeXml(
            el.src,
          )}" preserveAspectRatio="${el.fit === 'cover' ? 'xMidYMid slice' : 'xMidYMid meet'}" clip-path="url(#${id})"/>`,
        );
      } else {
        inner.push(
          `<rect x="0" y="0" width="${el.w}" height="${el.h}" rx="12" fill="#EDF3EB" stroke="#08B0D1" stroke-width="2" stroke-dasharray="8 6"/>`,
        );
      }
      break;
    }
    case 'latex':
      inner.push(`<foreignObject x="0" y="0" width="${el.w}" height="${el.h}">${latexDivHtml(el)}</foreignObject>`);
      break;
    case 'path':
      inner.push(
        `<path d="${pathData(el.points)}" fill="none" stroke="${escapeXml(el.stroke)}" stroke-width="${el.strokeWidth}" stroke-linecap="round" stroke-linejoin="round"/>`,
      );
      break;
    case 'connector': {
      const from = page.elements.find((e) => e.id === el.from);
      const to = page.elements.find((e) => e.id === el.to);
      const svg = connectorSvg(el, from, to);
      return svg && opacity ? `<g${opacity}>${svg}</g>` : svg;
    }
    case 'quiz':
      inner.push(`<foreignObject x="0" y="0" width="${el.w}" height="${el.h}">${quizHtml(el, null)}</foreignObject>`);
      break;
  }
  const transform = `translate(${el.x} ${el.y}) rotate(${el.rotation} ${el.w / 2} ${el.h / 2})`;
  return `<g transform="${transform}"${opacity}>${inner.join('')}</g>`;
}

/** SVG complet d’une page, prêt à télécharger ou à rasteriser. */
export function buildPageSvg(doc: StudioDoc, page: StudioPage, opts: BuildSvgOptions = {}): string {
  const clip = { n: 0 };
  const parts: string[] = [];
  parts.push('<?xml version="1.0" encoding="UTF-8"?>');
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${doc.width}" height="${doc.height}" viewBox="0 0 ${doc.width} ${doc.height}">`,
  );
  if (opts.css) parts.push(`<style>${opts.css}</style>`);
  if (opts.background !== false) {
    parts.push(`<rect x="0" y="0" width="${doc.width}" height="${doc.height}" fill="${escapeXml(pageBackground(doc, page))}"/>`);
  }
  for (const el of page.elements) parts.push(elementSvg(el, page, clip));
  parts.push('</svg>');
  return parts.join('');
}

/** URL data d’une page SVG (vignettes, rasterisation). */
export function svgDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/** Nettoyage d’un document avant export : éléments lien orphelins ignorés,
 * largeurs bornées. Utilisé aussi par les tests de robustesse. */
export function sanitizeDoc(doc: StudioDoc): StudioDoc {
  const copy = structuredClone(doc);
  copy.pages = copy.pages.map((p) => {
    const ids = new Set(p.elements.map((e) => e.id));
    return {
      ...p,
      elements: p.elements
        .filter((e) => !(e.kind === 'connector' && (!ids.has(e.from) || !ids.has(e.to))))
        .map((e) => ({
          ...e,
          w: Math.max(1, Math.round(e.w)),
          h: Math.max(1, Math.round(e.h)),
        })),
    };
  });
  return copy;
}

export type { PathElement };
