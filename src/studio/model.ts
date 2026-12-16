/** STUDYX Studio — opérations pures sur le modèle : identité, géométrie,
 * alignement, ajustement (snap), redimensionnement, connexions et styles partagés.
 * Aucun accès DOM : ce module est testable sous Node. */

import type {
  AlignAction,
  ConnectorElement,
  ElementBase,
  ElementKind,
  QuizElement,
  Rect,
  ResizeHandle,
  ShapeElement,
  ShapeKind,
  StudioDoc,
  StudioElement,
  StudioPage,
  TextElement,
} from './types.ts';

/** Identité visuelle STUDYX 01B. */
export const IDENTITY = {
  violetDeep: '#43129A',
  violet: '#792EF0',
  cyanDeep: '#08B0D1',
  cyan: '#32C4E0',
  light: '#EDF3EB',
  dark: '#15121D',
} as const;

export const MIN_SIZE = 8;
export const SNAP_THRESHOLD = 6;

export const KIND_LABEL: Record<ElementKind, string> = {
  text: 'Texte',
  shape: 'Forme',
  image: 'Image',
  latex: 'Formule',
  path: 'Tracé',
  connector: 'Lien',
  quiz: 'Quiz',
};

export const SHAPE_LABEL: Record<ShapeKind, string> = {
  rect: 'Rectangle',
  round: 'Arrondi',
  ellipse: 'Ellipse',
  triangle: 'Triangle',
  diamond: 'Losange',
  star: 'Étoile',
  arrow: 'Flèche',
};

export function uid(prefix = 'el'): string {
  const rand =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : Math.random().toString(36).slice(2) + Date.now().toString(36);
  return `${prefix}-${rand}`;
}

export function normalizeRotation(deg: number): number {
  const r = deg % 360;
  return r < 0 ? r + 360 : r;
}

export function cloneDoc(doc: StudioDoc): StudioDoc {
  return structuredClone(doc);
}

/* ------------------------------------------------------------------ géométrie */

export function rotateVec(dx: number, dy: number, deg: number): [number, number] {
  const r = (deg * Math.PI) / 180;
  const c = Math.cos(r);
  const s = Math.sin(r);
  return [dx * c - dy * s, dx * s + dy * c];
}

/** Coins de l’élément tourné autour de son centre (sens horaire, écran). */
export function elementCorners(el: ElementBase): [number, number][] {
  const cx = el.x + el.w / 2;
  const cy = el.y + el.h / 2;
  const local: [number, number][] = [
    [el.x, el.y],
    [el.x + el.w, el.y],
    [el.x + el.w, el.y + el.h],
    [el.x, el.y + el.h],
  ];
  if (!el.rotation) return local;
  return local.map(([px, py]) => {
    const [dx, dy] = rotateVec(px - cx, py - cy, el.rotation);
    return [cx + dx, cy + dy];
  });
}

/** Boîte englobante axiale (après rotation). */
export function boundsOf(el: ElementBase): Rect {
  if (!el.rotation) return { x: el.x, y: el.y, w: el.w, h: el.h };
  const pts = elementCorners(el);
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}

export function boundsOfAll(els: ElementBase[]): Rect | null {
  const visible = els.filter((e) => !e.hidden);
  if (!visible.length) return null;
  let x = Infinity;
  let y = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;
  for (const el of visible) {
    const b = boundsOf(el);
    x = Math.min(x, b.x);
    y = Math.min(y, b.y);
    right = Math.max(right, b.x + b.w);
    bottom = Math.max(bottom, b.y + b.h);
  }
  return { x, y, w: right - x, h: bottom - y };
}

export function rectsIntersect(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/** Point sur le bord d’une boîte, en direction d’un point donné. */
export function boxEdgePoint(box: Rect, tx: number, ty: number): [number, number] {
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  const dx = tx - cx;
  const dy = ty - cy;
  if (dx === 0 && dy === 0) return [cx, cy];
  const sx = dx !== 0 ? box.w / 2 / Math.abs(dx) : Infinity;
  const sy = dy !== 0 ? box.h / 2 / Math.abs(dy) : Infinity;
  const t = Math.min(sx, sy);
  return [cx + dx * t, cy + dy * t];
}

/* --------------------------------------------------------------- alignement */

function frameRect(els: ElementBase[], frame?: Rect | null): Rect {
  if (frame) return frame;
  const b = boundsOfAll(els);
  if (!b) throw new Error('alignement impossible : sélection vide');
  return b;
}

/** Nouvelles positions absolues après alignement. « frame » = page (sélection
 * d’un seul élément) ou boîte englobante de la sélection (plusieurs). */
export function alignOffsets(
  els: ElementBase[],
  action: AlignAction,
  frame?: Rect | null,
): Record<string, { x: number; y: number }> {
  if (!els.length) return {};
  const f = frameRect(els, frame);
  const out: Record<string, { x: number; y: number }> = {};
  const put = (el: ElementBase, x: number, y: number) => {
    out[el.id] = { x: round2(x), y: round2(y) };
  };
  if (action === 'distH' || action === 'distV') {
    if (els.length < 3) return {};
    const sorted = [...els].sort((a, b) =>
      action === 'distH' ? a.x - b.x || a.y - b.y : a.y - b.y || a.x - b.x,
    );
    const first = sorted[0];
    const last = sorted[sorted.length - 1];
    if (action === 'distH') {
      const total = sorted.reduce((s, e) => s + e.w, 0);
      const span = last.x + last.w - first.x;
      const gap = (span - total) / (sorted.length - 1);
      let cursor = first.x;
      for (const el of sorted) {
        put(el, cursor, el.y);
        cursor += el.w + gap;
      }
    } else {
      const total = sorted.reduce((s, e) => s + e.h, 0);
      const span = last.y + last.h - first.y;
      const gap = (span - total) / (sorted.length - 1);
      let cursor = first.y;
      for (const el of sorted) {
        put(el, el.x, cursor);
        cursor += el.h + gap;
      }
    }
    return out;
  }
  for (const el of els) {
    switch (action) {
      case 'left':
        put(el, f.x, el.y);
        break;
      case 'centerH':
        put(el, f.x + f.w / 2 - el.w / 2, el.y);
        break;
      case 'right':
        put(el, f.x + f.w - el.w, el.y);
        break;
      case 'top':
        put(el, el.x, f.y);
        break;
      case 'middleV':
        put(el, el.x, f.y + f.h / 2 - el.h / 2);
        break;
      case 'bottom':
        put(el, el.x, f.y + f.h - el.h);
        break;
    }
  }
  return out;
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/* ------------------------------------------------------------------ ajustement */

export interface SnapGuide {
  axis: 'v' | 'h';
  pos: number;
}

/** Ajustement d’une boîte en déplacement aux bords/centres des éléments fixes
 * (et à la page, fournie dans « statics »). Seuil en unités monde. */
export function snapMove(
  box: Rect,
  statics: Rect[],
  threshold = SNAP_THRESHOLD,
): { x: number; y: number; guides: SnapGuide[] } {
  let x = box.x;
  let y = box.y;
  const guides: SnapGuide[] = [];
  if (threshold <= 0) return { x, y, guides };

  const movingV = [box.x, box.x + box.w / 2, box.x + box.w];
  const movingH = [box.y, box.y + box.h / 2, box.y + box.h];
  let bestDx: { delta: number; guide: number } | null = null;
  let bestDy: { delta: number; guide: number } | null = null;

  for (const s of statics) {
    const targetsV = [s.x, s.x + s.w / 2, s.x + s.w];
    const targetsH = [s.y, s.y + s.h / 2, s.y + s.h];
    for (const mv of movingV) {
      for (const t of targetsV) {
        const delta = t - mv;
        if (Math.abs(delta) <= threshold && (!bestDx || Math.abs(delta) < Math.abs(bestDx.delta)))
          bestDx = { delta, guide: t };
      }
    }
    for (const mh of movingH) {
      for (const t of targetsH) {
        const delta = t - mh;
        if (Math.abs(delta) <= threshold && (!bestDy || Math.abs(delta) < Math.abs(bestDy.delta)))
          bestDy = { delta, guide: t };
      }
    }
  }
  if (bestDx) {
    x = round2(x + bestDx.delta);
    if (!guides.some((g) => g.axis === 'v' && g.pos === bestDx!.guide))
      guides.push({ axis: 'v', pos: bestDx.guide });
  }
  if (bestDy) {
    y = round2(y + bestDy.delta);
    if (!guides.some((g) => g.axis === 'h' && g.pos === bestDy!.guide))
      guides.push({ axis: 'h', pos: bestDy.guide });
  }
  return { x, y, guides };
}

/* -------------------------------------------------------- redimensionnement */

/** Redimensionnement dans l’espace local (non tourné) d’une boîte de départ.
 * Le bord opposé à la poignée reste fixe ; `keepAspect` contraint le ratio. */
export function resizeBox(
  start: Rect,
  handle: ResizeHandle,
  dx: number,
  dy: number,
  opts: { min?: number; keepAspect?: boolean } = {},
): Rect {
  const min = opts.min ?? MIN_SIZE;
  const west = handle.includes('w');
  const east = handle.includes('e');
  const north = handle.includes('n');
  const south = handle.includes('s');
  const horizontal = west || east;
  const vertical = north || south;

  let nx = start.x;
  let ny = start.y;
  let nw = start.w;
  let nh = start.h;
  if (west) {
    nx = start.x + dx;
    nw = start.w - dx;
  }
  if (east) nw = start.w + dx;
  if (north) {
    ny = start.y + dy;
    nh = start.h - dy;
  }
  if (south) nh = start.h + dy;

  if (opts.keepAspect && start.w > 0 && start.h > 0) {
    const ratio = start.w / start.h;
    if (horizontal && vertical) {
      const scale = Math.max(nw / start.w, nh / start.h, min / start.w, min / start.h);
      nw = start.w * scale;
      nh = start.h * scale;
      if (west) nx = start.x + start.w - nw;
      if (north) ny = start.y + start.h - nh;
    } else if (horizontal) {
      nw = Math.max(nw, min);
      nh = nw / ratio;
      ny = start.y;
    } else if (vertical) {
      nh = Math.max(nh, min);
      nw = nh * ratio;
      nx = start.x;
    }
  }

  if (nw < min) {
    if (west) nx = start.x + start.w - min;
    nw = min;
  }
  if (nh < min) {
    if (north) ny = start.y + start.h - min;
    nh = min;
  }
  return { x: round2(nx), y: round2(ny), w: round2(nw), h: round2(nh) };
}

/* --------------------------------------------------------------- connexions */

export interface ConnectorGeometry {
  /** Points absolus. */
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  /** Point de contrôle (courbe) ou milieu (ligne droite), en absolu. */
  cx: number;
  cy: number;
  labelX: number;
  labelY: number;
  /** Angle de la flèche finale en degrés. */
  endAngle: number;
  startAngle: number;
}

function arrowAngle(from: [number, number], to: [number, number]): number {
  return (Math.atan2(to[1] - from[1], to[0] - from[0]) * 180) / Math.PI;
}

/** Géométrie d’un lien entre deux éléments (boîtes axiales, centres reliés). */
export function connectorGeometry(
  el: Pick<ConnectorElement, 'curve'>,
  from: ElementBase | undefined,
  to: ElementBase | undefined,
): ConnectorGeometry | null {
  if (!from || !to) return null;
  const a = boundsOf(from);
  const b = boundsOf(to);
  const ac: [number, number] = [a.x + a.w / 2, a.y + a.h / 2];
  const bc: [number, number] = [b.x + b.w / 2, b.y + b.h / 2];
  const [x1, y1] = boxEdgePoint(a, bc[0], bc[1]);
  const [x2, y2] = boxEdgePoint(b, ac[0], ac[1]);
  let cx: number;
  let cy: number;
  let labelX: number;
  let labelY: number;
  if (el.curve) {
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    cx = mx + (-dy / len) * len * 0.18;
    cy = my + (dx / len) * len * 0.18;
    labelX = (x1 + 2 * cx + x2) / 4;
    labelY = (y1 + 2 * cy + y2) / 4;
  } else {
    cx = (x1 + x2) / 2;
    cy = (y1 + y2) / 2;
    labelX = cx;
    labelY = cy;
  }
  return {
    x1: round2(x1),
    y1: round2(y1),
    x2: round2(x2),
    y2: round2(y2),
    cx: round2(cx),
    cy: round2(cy),
    labelX: round2(labelX),
    labelY: round2(labelY),
    endAngle: arrowAngle([x1, y1], [x2, y2]),
    startAngle: arrowAngle([x2, y2], [x1, y1]),
  };
}

/** `d` d’un lien en coordonnées locales de l’élément (origine = son coin haut-gauche). */
export function connectorPathLocal(g: ConnectorGeometry, originX: number, originY: number): string {
  const p = (x: number, y: number): [number, number] => [round2(x - originX), round2(y - originY)];
  const [x1, y1] = p(g.x1, g.y1);
  const [x2, y2] = p(g.x2, g.y2);
  if (Math.abs(g.cx - (g.x1 + g.x2) / 2) < 0.01 && Math.abs(g.cy - (g.y1 + g.y2) / 2) < 0.01) {
    return `M ${x1} ${y1} L ${x2} ${y2}`;
  }
  const [cx, cy] = p(g.cx, g.cy);
  return `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`;
}

/** Pointe de flèche (triangle) pour un angle en degrés. */
export function arrowHead(x: number, y: number, angleDeg: number, size: number): string {
  const a = (angleDeg * Math.PI) / 180;
  const back = a + Math.PI;
  const spread = 0.42;
  const p1: [number, number] = [x, y];
  const p2: [number, number] = [x + Math.cos(back + spread) * size, y + Math.sin(back + spread) * size];
  const p3: [number, number] = [x + Math.cos(back - spread) * size, y + Math.sin(back - spread) * size];
  return [p1, p2, p3].map((p) => `${round2(p[0])},${round2(p[1])}`).join(' ');
}

/** Boîte englobante approximative d’un lien (pour calques et sélection). */
export function connectorBox(el: ConnectorElement, from?: ElementBase, to?: ElementBase): Rect {
  const g = connectorGeometry(el, from, to);
  if (!g) return { x: el.x, y: el.y, w: Math.max(el.w, MIN_SIZE), h: Math.max(el.h, MIN_SIZE) };
  const pad = el.strokeWidth + 6;
  const x = Math.min(g.x1, g.x2) - pad;
  const y = Math.min(g.y1, g.y2) - pad;
  return {
    x: round2(x),
    y: round2(y),
    w: round2(Math.max(Math.abs(g.x2 - g.x1) + pad * 2, pad * 2)),
    h: round2(Math.max(Math.abs(g.y2 - g.y1) + pad * 2, pad * 2)),
  };
}

/* ------------------------------------------------------------------- quiz */

export function quizFeedback(el: Pick<QuizElement, 'answers' | 'correct'>, choice: number): 'correct' | 'wrong' | 'none' {
  if (el.correct < 0 || el.correct >= el.answers.length) return 'none';
  if (choice === el.correct) return 'correct';
  return 'wrong';
}

/* ---------------------------------------------------------- éléments & pages */

const FONT_STACKS = [
  'system-ui, -apple-system, "Segoe UI", sans-serif',
  'Georgia, "Times New Roman", serif',
  '"Courier New", monospace',
];

export function fontStacks(): string[] {
  return [...FONT_STACKS];
}

export function makeElement(kind: ElementKind, patch: Partial<StudioElement> = {}): StudioElement {
  const base = {
    id: uid(),
    x: 80,
    y: 80,
    rotation: 0,
    opacity: 1,
  };
  let el: StudioElement;
  switch (kind) {
    case 'text':
      el = {
        ...base,
        kind: 'text',
        w: 340,
        h: 64,
        text: 'Nouveau texte',
        fontSize: 26,
        fontWeight: 500,
        fontFamily: FONT_STACKS[0],
        color: IDENTITY.dark,
        align: 'left',
        lineHeight: 1.35,
        ...patch,
      } as TextElement;
      break;
    case 'shape':
      el = {
        ...base,
        kind: 'shape',
        w: 220,
        h: 150,
        shape: 'round',
        fill: IDENTITY.violet,
        stroke: IDENTITY.violetDeep,
        strokeWidth: 2,
        radius: 18,
        label: '',
        labelSize: 20,
        labelColor: '#FFFFFF',
        labelWeight: 600,
        ...patch,
      } as ShapeElement;
      break;
    case 'image':
      el = {
        ...base,
        kind: 'image',
        w: 340,
        h: 240,
        src: '',
        fit: 'cover',
        radius: 12,
        ...patch,
      } as StudioElement;
      break;
    case 'latex':
      el = {
        ...base,
        kind: 'latex',
        w: 300,
        h: 90,
        source: 'E = mc^{2}',
        color: IDENTITY.dark,
        fontSize: 44,
        ...patch,
      } as StudioElement;
      break;
    case 'path':
      el = {
        ...base,
        kind: 'path',
        w: 120,
        h: 80,
        points: [
          [0, 40],
          [40, 10],
          [80, 60],
          [120, 30],
        ],
        stroke: IDENTITY.violetDeep,
        strokeWidth: 4,
        ...patch,
      } as StudioElement;
      break;
    case 'connector':
      el = {
        ...base,
        kind: 'connector',
        w: 120,
        h: 60,
        from: '',
        to: '',
        curve: false,
        arrowEnd: true,
        arrowStart: false,
        stroke: IDENTITY.cyanDeep,
        strokeWidth: 3,
        label: '',
        labelColor: IDENTITY.dark,
        ...patch,
      } as ConnectorElement;
      break;
    case 'quiz':
      el = {
        ...base,
        kind: 'quiz',
        w: 460,
        h: 300,
        question: 'Pose ta question ici ?',
        answers: ['Réponse A', 'Réponse B', 'Réponse C'],
        correct: 0,
        accent: IDENTITY.violetDeep,
        ...patch,
      } as QuizElement;
      break;
  }
  return el;
}

/** Duplique un élément avec un nouvel identifiant et un décalage. */
export function cloneElement(el: StudioElement, offset = 16): StudioElement {
  const copy = structuredClone(el);
  copy.id = uid();
  copy.x = round2(el.x + offset);
  copy.y = round2(el.y + offset);
  delete copy.name;
  return copy;
}

export function makePage(name: string, background?: string): StudioPage {
  return { id: uid('page'), name, ...(background ? { background } : {}), elements: [] };
}

export function pageBackground(doc: StudioDoc, page: StudioPage): string {
  return page.background || doc.background;
}

export function currentPage(doc: StudioDoc, pageId: string | null): StudioPage {
  const page = pageId ? doc.pages.find((p) => p.id === pageId) : null;
  return page || doc.pages[0];
}

export function elementAt(page: StudioPage, id: string | null | undefined): StudioElement | undefined {
  if (!id) return undefined;
  return page.elements.find((e) => e.id === id);
}

export function displayName(el: StudioElement, index: number): string {
  if (el.name && el.name.trim()) return el.name.trim();
  if (el.kind === 'shape' && el.label) return el.label.split('\n')[0].slice(0, 28);
  if (el.kind === 'text') return el.text.split('\n')[0].slice(0, 28) || KIND_LABEL.text;
  if (el.kind === 'quiz') return el.question.slice(0, 28) || KIND_LABEL.quiz;
  if (el.kind === 'latex') return el.source.slice(0, 28) || KIND_LABEL.latex;
  return `${KIND_LABEL[el.kind]} ${index + 1}`;
}

/* ------------------------------------------------------------ styles partagés */

export type StyleRecord = Record<string, string | number>;

/** Style du texte, unique pour l’écran et l’export SVG. */
export function textStyleOf(el: TextElement): StyleRecord {
  return {
    fontSize: `${el.fontSize}px`,
    fontWeight: el.fontWeight,
    fontFamily: el.fontFamily,
    color: el.color,
    textAlign: el.align,
    lineHeight: el.lineHeight,
    fontStyle: el.italic ? 'italic' : 'normal',
    textDecoration: el.underline ? 'underline' : 'none',
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
    overflow: 'hidden',
    margin: 0,
    padding: 0,
    width: '100%',
    height: '100%',
  };
}

const KEBAB = {
  fontSize: 'font-size',
  fontWeight: 'font-weight',
  fontFamily: 'font-family',
  textAlign: 'text-align',
  lineHeight: 'line-height',
  fontStyle: 'font-style',
  textDecoration: 'text-decoration',
  whiteSpace: 'white-space',
  wordBreak: 'word-break',
  letterSpacing: 'letter-spacing',
} as const;

/** Conversion d’un objet de style React en déclaration CSS pour l’export. */
export function cssOf(style: StyleRecord): string {
  return Object.entries(style)
    .map(([k, v]) => {
      const name = (KEBAB as Record<string, string>)[k] || k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());
      return `${name}:${typeof v === 'number' && !UNITLESS.has(k) ? `${v}px` : String(v)}`;
    })
    .join(';');
}

const UNITLESS = new Set(['fontWeight', 'lineHeight', 'opacity', 'zIndex', 'flexGrow', 'order']);

/* ------------------------------------------------------------- utilitaires */

/** Déplace les éléments sélectionnés (deltas monde), sans toucher aux verrouillés. */
export function translateElements(els: StudioElement[], ids: string[], dx: number, dy: number): void {
  const set = new Set(ids);
  for (const el of els) {
    if (set.has(el.id) && !el.locked) {
      el.x = round2(el.x + dx);
      el.y = round2(el.y + dy);
    }
  }
}

/** Ajuste les points d’un tracé lors d’un redimensionnement. */
export function scalePathPoints(el: { points: number[][]; w: number; h: number }, startW: number, startH: number): void {
  if (startW <= 0 || startH <= 0) return;
  const sx = el.w / startW;
  const sy = el.h / startH;
  el.points = el.points.map(([px, py]) => [round2(px * sx), round2(py * sy)]);
}
