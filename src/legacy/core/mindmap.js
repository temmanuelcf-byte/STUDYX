/* STUDYX — moteur de cartes mentales
   Mise en page multi-modèles, rendu SVG, mesures de texte réelles,
   garantie de non-chevauchement par espacement calculé.
*/
import { subColor } from '../data/index.js';

const canvas = document.createElement('canvas');
const ctx = canvas.getContext('2d');
let FONT = '600 14px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
const measureCache = new Map();
function measure(text, font = FONT) {
  const key = font + '|' + text;
  if (measureCache.has(key)) return measureCache.get(key);
  ctx.font = font;
  const w = ctx.measureText(text).width;
  measureCache.set(key, w);
  return w;
}

/** Découpe un texte en lignes tenant dans une largeur donnée */
export function wrapText(text, maxWidth, font = FONT) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? cur + ' ' + w : w;
    if (measure(test, font) <= maxWidth || !cur) cur = test;
    else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  return lines;
}

const LAYOUTS = {
  radial: { name: 'Radial', icon: 'mindmap' },
  tree: { name: 'Arborescent', icon: 'list' },
  horizontal: { name: 'Horizontal', icon: 'columns' },
  vertical: { name: 'Vertical', icon: 'arrow-up-down' },
  timeline: { name: 'Chronologique', icon: 'history' },
  compare: { name: 'Comparatif', icon: 'swap' },
  process: { name: 'Processus', icon: 'arrow-right' },
  concept: { name: 'Conceptuel', icon: 'puzzle' },
  science: { name: 'Scientifique', icon: 'flask' },
  free: { name: 'Libre', icon: 'pen' },
};
export const LAYOUT_LIST = LAYOUTS;

const NODE_FONT_L1 = '600 14px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
const NODE_FONT_L2 = '400 12.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
const CENTER_FONT = '700 19px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

function nodeSize(text, level, { maxW = 200, minW = 90 } = {}) {
  const font = level === 0 ? CENTER_FONT : level === 1 ? NODE_FONT_L1 : NODE_FONT_L2;
  const padX = level === 1 ? 14 : 11, padY = level === 1 ? 11 : 9;
  const lines = wrapText(text, maxW - padX * 2, font);
  const lineH = level === 0 ? 24 : level === 1 ? 19 : 17;
  const textW = Math.max(...lines.map(l => measure(l, font)), minW - padX * 2);
  const w = Math.min(maxW, Math.ceil(textW + padX * 2));
  const h = Math.max(level === 0 ? 62 : level === 2 ? 30 : 44, lines.length * lineH + padY * 2);
  return { w, h, lines, font, lineH, padX, padY };
}

/** Construit la mise en page complète d'une carte */
export function layoutMap(map, {
  layout = 'radial', collapsed = new Set(), maxW = 210, sizes = {},
} = {}) {
  const nodes = [];
  const links = [];
  const visibleBranches = map.branches.filter(b => !collapsed.has(b.id));
  const C = nodeSize(map.center || map.title, 0, { maxW: 260, minW: 200 });

  const center = {
    id: 'center', level: 0, text: map.center || map.title, x: 0, y: 0, w: Math.max(200, C.w), h: 64,
    lines: wrapText(map.center || map.title, 220, CENTER_FONT), font: CENTER_FONT, lineH: 24, padX: 16, padY: 12,
  };
  nodes.push(center);

  /* pré-calcul de chaque branche */
  const branchData = visibleBranches.map((b, i) => {
    const bs = nodeSize(b.name, 1, { maxW, minW: 110 });
    const kids = collapsed.has(`${b.id}:kids`) ? [] : b.children.map(c => {
      const ks = nodeSize(c.t ? `${c.t} — ${c.d}` : c.d, 2, { maxW: maxW - 20, minW: 80 });
      return { ref: c, ...ks };
    });
    const kidsH = kids.reduce((n, k) => n + k.h + 10, 0);
    return { ref: b, index: i, ...bs, kids, blockH: Math.max(bs.h, kidsH) };
  });

  const gapB = 26;      /* espace vertical entre branches */
  const gapK = 10;      /* espace vertical entre sous-branches */
  const distX = 70;     /* écart horizontal centre → branche */
  const distK = 56;     /* écart horizontal branche → sous-branche */

  if (layout === 'radial' || layout === 'concept' || layout === 'science' || layout === 'free') {
    /* répartition angulaire régulière, rayon adapté pour éviter les chevauchements */
    const n = branchData.length || 1;
    const totalH = branchData.reduce((s, b) => s + b.blockH + gapB, 0);
    const R = Math.max(230, totalH / (2 * Math.PI) * 1.15);
    let angleOffset = -Math.PI / 2;
    branchData.forEach((b, i) => {
      const ang = angleOffset + (i / n) * Math.PI * 2;
      const bx = Math.cos(ang) * (R + (sizes[b.ref.id]?.r || 0));
      const by = Math.sin(ang) * R;
      const node = { id: b.ref.id, level: 1, text: b.ref.name, x: bx, y: by, w: b.w, h: b.h, lines: b.lines, font: b.font, lineH: b.lineH, padX: b.padX, padY: b.padY, branch: b.ref, color: b.ref.color };
      nodes.push(node);
      links.push({ from: center, to: node, level: 1 });
      const dir = Math.cos(ang) >= 0 ? 1 : -1;
      /* les enfants forment une colonne verticale centrée sur la branche,
         décalée horizontalement de l'épaisseur complète de la branche ET de l'enfant
         (sinon un enfant plus large que sa branche recouvre cette dernière) */
      const kidsH = b.kids.reduce((s, k) => s + k.h + gapK, 0) - (b.kids.length ? gapK : 0);
      let ky = by - kidsH / 2;
      b.kids.forEach((k) => {
        const kx = bx + dir * (b.w / 2 + distK + k.w / 2);
        const knode = {
          id: `${b.ref.id}:${k.ref.id}`, level: 2, text: k.ref.t ? `${k.ref.t} — ${k.ref.d}` : k.ref.d,
          x: kx, y: ky + k.h / 2, w: k.w, h: k.h, lines: k.lines, font: k.font, lineH: k.lineH,
          padX: k.padX, padY: k.padY, branch: b.ref, child: k.ref, color: b.ref.color,
        };
        ky += k.h + gapK;
        nodes.push(knode);
        links.push({ from: node, to: knode, level: 2 });
      });
    });
  } else if (layout === 'tree' || layout === 'timeline' || layout === 'process') {
    /* centre à gauche, branches empilées verticalement */
    const totalH = branchData.reduce((s, b) => s + b.blockH + gapB, 0) - gapB;
    let y = -totalH / 2;
    const anchorX = 0;
    center.x = anchorX; center.y = 0;
    branchData.forEach((b) => {
      const bx = anchorX + center.w / 2 + distX + b.w / 2;
      const by = y + b.blockH / 2;
      const node = { id: b.ref.id, level: 1, text: b.ref.name, x: bx, y: by, w: b.w, h: b.h, lines: b.lines, font: b.font, lineH: b.lineH, padX: b.padX, padY: b.padY, branch: b.ref };
      nodes.push(node);
      links.push({ from: center, to: node, level: 1 });
      let ky = y;
      b.kids.forEach((k) => {
        const kx = bx + b.w / 2 + distK + k.w / 2;
        const knode = {
          id: `${b.ref.id}:${k.ref.id}`, level: 2, text: k.ref.t ? `${k.ref.t} — ${k.ref.d}` : k.ref.d,
          x: kx, y: ky + k.h / 2, w: k.w, h: k.h, lines: k.lines, font: k.font, lineH: k.lineH, padX: k.padX, padY: k.padY, branch: b.ref, child: k.ref,
        };
        ky += k.h + gapK;
        nodes.push(knode);
        links.push({ from: node, to: knode, level: 2 });
      });
      y += b.blockH + gapB;
    });
  } else if (layout === 'vertical') {
    const totalW = branchData.reduce((s, b) => s + Math.max(b.w, 170) + gapB, 0) - gapB;
    let x = -totalW / 2;
    branchData.forEach((b) => {
      const bx = x + Math.max(b.w, 170) / 2;
      const by = center.h / 2 + distX + b.h / 2;
      const node = { id: b.ref.id, level: 1, text: b.ref.name, x: bx, y: by, w: Math.max(b.w, 170), h: b.h, lines: b.lines, font: b.font, lineH: b.lineH, padX: b.padX, padY: b.padY, branch: b.ref };
      nodes.push(node);
      links.push({ from: center, to: node, level: 1 });
      let ky = by + b.h / 2 + 26;
      b.kids.forEach((k) => {
        const knode = {
          id: `${b.ref.id}:${k.ref.id}`, level: 2, text: k.ref.t ? `${k.ref.t} — ${k.ref.d}` : k.ref.d,
          x: bx, y: ky + k.h / 2, w: Math.min(k.w + 20, 230), h: k.h, lines: k.lines, font: k.font, lineH: k.lineH, padX: k.padX, padY: k.padY, branch: b.ref, child: k.ref,
        };
        ky += k.h + gapK;
        nodes.push(knode);
        links.push({ from: node, to: knode, level: 2 });
      });
      x += Math.max(b.w, 170) + gapB;
    });
  } else if (layout === 'compare') {
    /* deux colonnes : branches paires à gauche, impaires à droite */
    const left = branchData.filter((_, i) => i % 2 === 0);
    const right = branchData.filter((_, i) => i % 2 === 1);
    const place = (arr, dir) => {
      const totalH = arr.reduce((s, b) => s + b.blockH + gapB, 0) - gapB;
      let y = -totalH / 2;
      arr.forEach((b) => {
        const bx = dir * (center.w / 2 + distX + Math.max(b.w, 260) / 2 + 40);
        const by = y + b.blockH / 2;
        const node = { id: b.ref.id, level: 1, text: b.ref.name, x: bx, y: by, w: Math.max(b.w, 260), h: b.h, lines: b.lines, font: b.font, lineH: b.lineH, padX: b.padX, padY: b.padY, branch: b.ref };
        nodes.push(node); links.push({ from: center, to: node, level: 1 });
        let ky = y;
        b.kids.forEach((k) => {
          const knode = {
            id: `${b.ref.id}:${k.ref.id}`, level: 2, text: k.ref.t ? `${k.ref.t} — ${k.ref.d}` : k.ref.d,
            x: bx, y: ky + k.h / 2 + b.h + 18, w: Math.min(k.w, 240), h: k.h, lines: k.lines, font: k.font, lineH: k.lineH, padX: k.padX, padY: k.padY, branch: b.ref, child: k.ref,
          };
          ky += k.h + gapK;
          nodes.push(knode); links.push({ from: node, to: knode, level: 2 });
        });
        y += b.blockH + gapB;
      });
    };
    place(left, -1); place(right, 1);
  } else {
    /* horizontal : hémisphères gauche/droite */
    const half = Math.ceil(branchData.length / 2);
    const sides = [branchData.slice(0, half), branchData.slice(half)];
    sides.forEach((arr, si) => {
      const dir = si === 0 ? 1 : -1;
      const totalH = arr.reduce((s, b) => s + b.blockH + gapB, 0) - gapB;
      let y = -totalH / 2;
      arr.forEach((b) => {
        const bx = dir * (center.w / 2 + distX + b.w / 2);
        const by = y + b.blockH / 2;
        const node = { id: b.ref.id, level: 1, text: b.ref.name, x: bx, y: by, w: b.w, h: b.h, lines: b.lines, font: b.font, lineH: b.lineH, padX: b.padX, padY: b.padY, branch: b.ref };
        nodes.push(node); links.push({ from: center, to: node, level: 1 });
        let ky = y;
        b.kids.forEach((k) => {
          const knode = {
            id: `${b.ref.id}:${k.ref.id}`, level: 2, text: k.ref.t ? `${k.ref.t} — ${k.ref.d}` : k.ref.d,
            x: bx + dir * (b.w / 2 + distK + k.w / 2), y: ky + k.h / 2, w: k.w, h: k.h, lines: k.lines, font: k.font,
            lineH: k.lineH, padX: k.padX, padY: k.padY, branch: b.ref, child: k.ref,
          };
          ky += k.h + gapK;
          nodes.push(knode); links.push({ from: node, to: knode, level: 2 });
        });
        y += b.blockH + gapB;
      });
    });
  }

  /* positions libres personnalisées */
  for (const n of nodes) {
    const custom = sizes[n.id];
    if (custom?.x != null) { n.x = custom.x; n.y = custom.y; }
  }

  /* détection de chevauchement (théorique) → résolution par écartement */
  resolveOverlaps(nodes);
  /* les colonnes d'enfants sont empilées proprement de chaque côté du centre */
  separateColumns(nodes);

  /* bornes calculées APRÈS résolution, sinon le cadrage est faux */
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const n of nodes) {
    minX = Math.min(minX, n.x - n.w / 2); maxX = Math.max(maxX, n.x + n.w / 2);
    minY = Math.min(minY, n.y - n.h / 2); maxY = Math.max(maxY, n.y + n.h / 2);
  }
  const bounds = { x: minX, y: minY, w: maxX - minX, h: maxY - minY };

  return { nodes, links, bounds };
}

function separateColumns(nodes) {
  for (const side of [1, -1]) {
    const col = nodes.filter((n) => n.level === 2 && Math.sign(n.x) === side).sort((a, b) => a.y - b.y);
    for (let i = 1; i < col.length; i++) {
      const prev = col[i - 1], cur = col[i];
      const need = (prev.h + cur.h) / 2 + 12;
      if (cur.y - prev.y < need) cur.y = prev.y + need;
    }
    /* on recentre la colonne pour garder un rendu équilibré */
    if (col.length > 1) {
      const first = col[0], last = col[col.length - 1];
      const shift = -(first.y + last.y) / 2;
      if (Math.abs(shift) > 0.5) for (const n of col) n.y += shift;
    }
  }
}

function resolveOverlaps(nodes) {
  const GAP = 10;
  const movable = (n) => n.level !== 0; /* le nœud central ne bouge jamais */
  let guard = 0;
  let moved = true;
  while (moved && guard++ < 60) {
    moved = false;
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i], b = nodes[j];
        const ox = (a.w + b.w) / 2 + GAP - Math.abs(a.x - b.x);
        const oy = (a.h + b.h) / 2 + GAP - Math.abs(a.y - b.y);
        if (ox > 0 && oy > 0) {
          /* on sépare sur l'axe qui demande le moins de déplacement */
          const dx = (a.x <= b.x ? -1 : 1) * (ox / 2);
          const dy = (a.y <= b.y ? -1 : 1) * (oy / 2);
          const useY = oy <= ox;
          const am = movable(a), bm = movable(b);
          if (!am && !bm) continue;
          if (useY) {
            if (am && bm) { a.y += dy; b.y -= dy; }
            else if (am) a.y += dy * 2; else b.y -= dy * 2;
          } else {
            if (am && bm) { a.x += dx; b.x -= dx; }
            else if (am) a.x += dx * 2; else b.x -= dx * 2;
          }
          moved = true;
        }
      }
    }
  }
}

/* ---------- couleurs ---------- */
const PASTELS = [
  ['#007AFF', '#E8F1FF'], ['#34C759', '#E6F8EA'], ['#FF9500', '#FFF2E0'], ['#8E5CE6', '#F0EAFF'],
  ['#FF2D55', '#FFE8ED'], ['#00B8C4', '#E0F7F9'], ['#D4A017', '#FBF3DC'], ['#5E5CE6', '#EBEBFF'],
  ['#00A97F', '#E0F5EF'], ['#E8798B', '#FDEBEE'],
];
function branchColor(map, i, theme) {
  if (theme === 'mono') return { stroke: subColor(map.sub), fill: 'var(--card-2)' };
  const p = PASTELS[i % PASTELS.length];
  const base = subColor(map.sub);
  /* on garde la couleur de la matière pour les 2 premières branches */
  if (i === 0) return { stroke: base, fill: mix(base, 12) };
  return { stroke: p[0], fill: mix(p[0], 10) };
}
function mix(hex, pct) { return `color-mix(in srgb, ${hex} ${pct}%, var(--card))`; }

/* ---------- rendu SVG ---------- */
export function buildSVG(map, {
  layout = 'radial', collapsed = new Set(), selected = null, hideLevel = 0, theme = 'color',
  interactive = true, scale = 1, customPositions = {}, onSelect = null, mini = false, dark = false,
} = {}) {
  const { nodes, links, bounds } = layoutMap(map, { layout, collapsed, sizes: customPositions });
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'mm-svg');
  const pad = 60;
  svg.setAttribute('viewBox', `${bounds.x - pad} ${bounds.y - pad} ${bounds.w + pad * 2} ${bounds.h + pad * 2}`);
  svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', `Carte mentale : ${map.title}`);

  const defs = document.createElementNS(NS, 'defs');
  defs.innerHTML = `<filter id="mmShadow" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="2" stdDeviation="3" flood-color="rgba(0,0,0,.14)"/></filter>`;
  svg.appendChild(defs);

  const gLinks = document.createElementNS(NS, 'g');
  const gNodes = document.createElementNS(NS, 'g');
  svg.append(gLinks, gNodes);

  const byId = Object.fromEntries(nodes.map(n => [n.id, n]));

  for (const l of links) {
    const a = byId[l.from.id], b = byId[l.to.id];
    if (!a || !b) continue;
    const col = l.level === 1
      ? branchColor(map, map.branches.indexOf(l.to.branch), theme).stroke
      : branchColor(map, map.branches.indexOf(l.to.branch), theme).stroke;
    /* ancre : bord du rectangle le plus proche */
    const dx = b.x - a.x, dy = b.y - a.y;
    let x1 = a.x, y1 = a.y, x2 = b.x, y2 = b.y;
    if (Math.abs(dx) > Math.abs(dy)) {
      x1 = a.x + Math.sign(dx) * (a.w / 2); x2 = b.x - Math.sign(dx) * (b.w / 2);
    } else {
      y1 = a.y + Math.sign(dy) * (a.h / 2); y2 = b.y - Math.sign(dy) * (b.h / 2);
    }
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    const path = document.createElementNS(NS, 'path');
    const d = Math.abs(dx) > Math.abs(dy)
      ? `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`
      : `M${x1},${y1} C${x1},${my} ${x2},${my} ${x2},${y2}`;
    path.setAttribute('d', d);
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', col);
    path.setAttribute('stroke-width', l.level === 1 ? '2.2' : '1.4');
    path.setAttribute('stroke-opacity', l.level === 1 ? '.75' : '.5');
    path.setAttribute('stroke-linecap', 'round');
    gLinks.appendChild(path);
  }

  for (const n of nodes) {
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('class', 'mm-node');
    g.setAttribute('transform', `translate(${n.x - n.w / 2},${n.y - n.h / 2})`);
    g.dataset.id = n.id;
    const isCenter = n.level === 0;
    const isSelected = selected === n.id;
    const hidden = (n.level === 1 && hideLevel >= 2) || (n.level === 2 && hideLevel >= 3) || (n.level === 0 && hideLevel >= 4);

    const rect = document.createElementNS(NS, 'rect');
    rect.setAttribute('width', n.w); rect.setAttribute('height', n.h);
    rect.setAttribute('rx', isCenter ? 18 : n.level === 1 ? 14 : 11);
    rect.setAttribute('fill', isCenter ? subColor(map.sub) : n.level === 1 ? branchColor(map, map.branches.indexOf(n.branch), theme).fill : 'var(--card)');
    rect.setAttribute('stroke', isCenter ? 'none' : isSelected ? 'var(--accent)' : branchColor(map, map.branches.indexOf(n.branch), theme).stroke);
    rect.setAttribute('stroke-width', isSelected ? '2.4' : isCenter ? '0' : '1.3');
    if (isCenter) rect.setAttribute('filter', 'url(#mmShadow)');
    if (isSelected) rect.setAttribute('filter', 'url(#mmShadow)');
    g.appendChild(rect);

    const textColor = isCenter ? '#fff' : n.level === 1 ? branchColor(map, map.branches.indexOf(n.branch), theme).stroke : 'var(--text)';
    if (hidden) {
      const txt = document.createElementNS(NS, 'text');
      txt.setAttribute('x', n.w / 2); txt.setAttribute('y', n.h / 2 + 5);
      txt.setAttribute('text-anchor', 'middle');
      txt.setAttribute('fill', textColor); txt.setAttribute('font-size', '15');
      txt.textContent = '?';
      g.appendChild(txt);
    } else if (!mini) {
      const totalH = n.lines.length * n.lineH;
      n.lines.forEach((line, i) => {
        const txt = document.createElementNS(NS, 'text');
        txt.setAttribute('x', n.w / 2);
        txt.setAttribute('y', n.h / 2 - totalH / 2 + n.lineH * (i + 0.78));
        txt.setAttribute('text-anchor', 'middle');
        txt.setAttribute('font-family', isCenter ? '-apple-system, BlinkMacSystemFont, sans-serif' : '-apple-system, BlinkMacSystemFont, sans-serif');
        txt.setAttribute('font-size', isCenter ? '17' : n.level === 1 ? '13' : '11.5');
        txt.setAttribute('font-weight', isCenter ? '700' : n.level === 1 ? '650' : '450');
        txt.setAttribute('fill', textColor);
        txt.textContent = line;
        g.appendChild(txt);
      });
    } else {
      const txt = document.createElementNS(NS, 'text');
      txt.setAttribute('x', n.w / 2); txt.setAttribute('y', n.h / 2 + 4);
      txt.setAttribute('text-anchor', 'middle');
      txt.setAttribute('font-size', '9');
      txt.setAttribute('fill', textColor);
      txt.textContent = (n.text || '').slice(0, Math.max(3, Math.floor(n.w / 5.2)));
      g.appendChild(txt);
    }

    if (n.level === 1 && interactive) {
      /* pastille de repli */
      const hasKids = n.branch?.children?.length;
      if (hasKids) {
        const badge = document.createElementNS(NS, 'g');
        badge.setAttribute('class', 'mm-toggle');
        badge.style.cursor = 'pointer';
        const cx = n.w + 2, cy = n.h / 2;
        const c = document.createElementNS(NS, 'circle');
        c.setAttribute('cx', cx); c.setAttribute('cy', cy); c.setAttribute('r', 9);
        c.setAttribute('fill', 'var(--card)');
        c.setAttribute('stroke', branchColor(map, map.branches.indexOf(n.branch), theme).stroke);
        c.setAttribute('stroke-width', '1.2');
        const t = document.createElementNS(NS, 'text');
        t.setAttribute('x', cx); t.setAttribute('y', cy + 4);
        t.setAttribute('text-anchor', 'middle'); t.setAttribute('font-size', '11');
        t.setAttribute('fill', branchColor(map, map.branches.indexOf(n.branch), theme).stroke);
        t.textContent = collapsed.has(`${n.branch.id}:kids`) ? '+' : '−';
        badge.append(c, t);
        badge.addEventListener('click', (ev) => { ev.stopPropagation(); onSelect?.(n, 'toggle'); });
        g.appendChild(badge);
      }
    }

    if (interactive) {
      g.addEventListener('click', (ev) => { ev.stopPropagation(); onSelect?.(n, 'select'); });
    }
    gNodes.appendChild(g);
  }
  return { svg, nodes, links, bounds };
}

/** Vignette statique d'une carte (galerie) */
export function thumbnail(map, layout = 'radial', size = 320) {
  const { svg } = buildSVG(map, { layout, interactive: false, mini: true });
  svg.removeAttribute('class');
  svg.setAttribute('aria-hidden', 'true');
  const wrap = document.createElement('div');
  wrap.className = 'mm-thumb';
  wrap.appendChild(svg);
  /* nœud central coloré visible */
  return wrap;
}

export { PASTELS };
