/* STUDYX — laboratoires interactifs (calculs réels, aucune simulation décorative) */
import { h, ico, clear, esc, toast, modal, pad } from '../core/ui.js';
import { icon } from '../core/icons.js';
import { store } from '../core/store.js';
import { evalExpr, nf, gcd } from '../core/mathx.js';
import { pageHeader } from './common.js';

export function labsView() {
  const wrap = h('div', { class: 'view' });
  wrap.dataset.title = 'Laboratoires';
  wrap.appendChild(pageHeader({
    title: 'Laboratoires', iconName: 'flask',
    subtitle: 'Six simulateurs calculés en direct : les valeurs affichées sont issues des formules du programme, pas d’animations décoratives.',
  }));
  const tabs = [['fonction', 'Fonctions', 'chart-line'], ['vecteurs', 'Vecteurs', 'move'], ['chimie', 'Solutions', 'flask'], ['genetique', 'Génétique', 'dna'], ['mecanique', 'Projectile', 'trending-up'], ['stats', 'Statistiques', 'chart']];
  let cur = 'fonction';
  const bar = h('div', { class: 'chips', style: { marginBottom: '14px' } });
  const stage = h('div', {});
  const render = () => {
    [...bar.children].forEach(b => b.classList.toggle('acc', b.dataset.k === cur));
    clear(stage);
    const map = { fonction: labFunction, vecteurs: labVectors, chimie: labChemistry, genetique: labGenetics, mecanique: labProjectile, stats: labStats };
    stage.appendChild(map[cur]());
  };
  for (const [k, l, ic] of tabs) bar.appendChild(h('button', { class: 'chip', dataset: { k }, html: `${ico(ic)}<span>${l}</span>`, onclick: () => { cur = k; render(); } }));
  wrap.append(bar, stage);
  render();
  return wrap;
}

/* ---------- 1. fonctions du second degré ---------- */
function labFunction() {
  const wrap = h('div', {});
  const a = h('input', { type: 'range', min: '-3', max: '3', step: '0.1', value: '1' });
  const b = h('input', { type: 'range', min: '-6', max: '6', step: '0.5', value: '-2' });
  const c = h('input', { type: 'range', min: '-6', max: '6', step: '0.5', value: '-3' });
  const canvas = h('canvas', { style: { width: '100%', height: '300px', borderRadius: 'var(--r-lg)', background: 'var(--card)' } });
  const info = h('div', { class: 'card', style: { marginTop: '12px' } });
  const fmt = (v) => Number(v).toFixed(1).replace('.', ',');
  const draw = () => {
    const A = +a.value, B = +b.value, C = +c.value;
    const dpr = Math.min(2, devicePixelRatio || 1);
    const W = canvas.clientWidth, H = canvas.clientHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    const ctx2 = canvas.getContext('2d');
    ctx2.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx2.clearRect(0, 0, W, H);
    const X = (x) => W / 2 + x * (W / 12);
    const Y = (y) => H / 2 - y * (H / 10);
    ctx2.strokeStyle = 'rgba(128,128,140,.18)';
    for (let i = -6; i <= 6; i++) { ctx2.beginPath(); ctx2.moveTo(X(i), 0); ctx2.lineTo(X(i), H); ctx2.stroke(); }
    for (let i = -5; i <= 5; i++) { ctx2.beginPath(); ctx2.moveTo(0, Y(i)); ctx2.lineTo(W, Y(i)); ctx2.stroke(); }
    ctx2.strokeStyle = 'rgba(128,128,140,.6)';
    ctx2.beginPath(); ctx2.moveTo(0, Y(0)); ctx2.lineTo(W, Y(0)); ctx2.stroke();
    ctx2.beginPath(); ctx2.moveTo(X(0), 0); ctx2.lineTo(X(0), H); ctx2.stroke();
    ctx2.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#007AFF';
    ctx2.lineWidth = 2.2; ctx2.beginPath();
    for (let px = 0; px <= W; px++) {
      const x = (px - W / 2) / (W / 12);
      const y = A * x * x + B * x + C;
      px === 0 ? ctx2.moveTo(px, Y(y)) : ctx2.lineTo(px, Y(y));
    }
    ctx2.stroke();
    const delta = B * B - 4 * A * C;
    const alpha = A ? -B / (2 * A) : NaN;
    const beta = A ? -(delta) / (4 * A) : NaN;
    let roots = 'aucune racine réelle';
    if (delta > 0.0001) { const r1 = (-B - Math.sqrt(delta)) / (2 * A), r2 = (-B + Math.sqrt(delta)) / (2 * A); roots = `x₁ = ${fmt(r1)} et x₂ = ${fmt(r2)}`; }
    else if (Math.abs(delta) <= 0.0001) roots = `x₀ = ${fmt(-B / (2 * A))} (racine double)`;
    for (const x of delta >= 0 ? [(-B - Math.sqrt(Math.max(0, delta))) / (2 * A), (-B + Math.sqrt(Math.max(0, delta))) / (2 * A)] : []) {
      ctx2.fillStyle = '#FF3B30'; ctx2.beginPath(); ctx2.arc(X(x), Y(0), 4, 0, Math.PI * 2); ctx2.fill();
    }
    ctx2.fillStyle = '#34C759'; ctx2.beginPath(); ctx2.arc(X(alpha), Y(beta), 4.5, 0, Math.PI * 2); ctx2.fill();
    clear(info);
    info.append(
      h('div', { style: { fontSize: '15px', fontWeight: '650', marginBottom: '8px' }, text: `f(x) = ${A === 1 ? '' : A === -1 ? '−' : fmt(A)}x² ${B >= 0 ? '+' : '−'} ${Math.abs(B) === 1 ? '' : fmt(Math.abs(B)) + '·'}x ${C >= 0 ? '+' : '−'} ${fmt(Math.abs(C))}` }),
      h('div', { class: 'kv' }, h('span', { class: 'k', text: 'Discriminant Δ = b² − 4ac' }), h('span', { class: 'v', text: fmt(delta) })),
      h('div', { class: 'kv' }, h('span', { class: 'k', text: 'Racines' }), h('span', { class: 'v', text: roots })),
      h('div', { class: 'kv' }, h('span', { class: 'k', text: 'Sommet (α ; β)' }), h('span', { class: 'v', text: A ? `(${fmt(alpha)} ; ${fmt(beta)})` : '—' })),
      h('div', { class: 'kv' }, h('span', { class: 'k', text: 'Sens de variation' }), h('span', { class: 'v', text: A > 0 ? 'décroissante puis croissante (minimum)' : A < 0 ? 'croissante puis décroissante (maximum)' : 'fonction affine' })),
      h('div', { class: 'kv' }, h('span', { class: 'k', text: 'Forme canonique' }), h('span', { class: 'v', text: A ? `${fmt(A)}(x ${alpha >= 0 ? '−' : '+'} ${fmt(Math.abs(alpha))})² ${beta >= 0 ? '+' : '−'} ${fmt(Math.abs(beta))}` : '—' })));
  };
  [a, b, c].forEach(s => s.addEventListener('input', draw));
  const row = (label, input, val) => h('div', { style: { display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' } },
    h('span', { class: 'tiny', style: { width: '90px', fontWeight: '600' }, text: label }), input,
    h('span', { class: 'tiny num', style: { width: '36px', textAlign: 'right' }, text: fmt(input.value) }));
  [a, b, c].forEach((s, i) => s.addEventListener('input', () => { s.parentNode.querySelector('.num').textContent = fmt(s.value); }));
  wrap.appendChild(h('div', { class: 'card' },
    h('div', { class: 'card-h' }, h('span', { class: 'ico', html: ico('chart-line') }), h('span', { class: 't', text: 'Second degré : ax² + bx + c' })),
    row('a', a), row('b', b), row('c', c)));
  wrap.appendChild(h('div', { style: { marginTop: '12px' } }, canvas));
  wrap.appendChild(info);
  setTimeout(draw, 30);
  return wrap;
}

/* ---------- 2. vecteurs ---------- */
function labVectors() {
  const wrap = h('div', {});
  const vals = { ux: 3, uy: 1, vx: 1, vy: 3 };
  const canvas = h('canvas', { style: { width: '100%', height: '330px', background: 'var(--card)', borderRadius: 'var(--r-lg)', touchAction: 'none' } });
  const info = h('div', { class: 'card', style: { marginTop: '12px' } });
  const fmt = (v) => Number(v).toFixed(2).replace('.', ',');
  const draw = () => {
    const dpr = Math.min(2, devicePixelRatio || 1);
    const W = canvas.clientWidth, H = canvas.clientHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    const c = canvas.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
    const ox = W / 2, oy = H / 2, sc = Math.min(W, H) / 12;
    const P = (x, y) => ({ x: ox + x * sc, y: oy - y * sc });
    c.strokeStyle = 'rgba(128,128,140,.18)';
    for (let i = -6; i <= 6; i++) {
      c.beginPath(); c.moveTo(ox + i * sc, 0); c.lineTo(ox + i * sc, H); c.stroke();
      c.beginPath(); c.moveTo(0, oy + i * sc); c.lineTo(W, oy + i * sc); c.stroke();
    }
    c.strokeStyle = 'rgba(128,128,140,.6)';
    c.beginPath(); c.moveTo(0, oy); c.lineTo(W, oy); c.stroke();
    c.beginPath(); c.moveTo(ox, 0); c.lineTo(ox, H); c.stroke();
    const arrow = (x, y, color) => {
      const p = P(x, y);
      c.strokeStyle = color; c.fillStyle = color; c.lineWidth = 2.6;
      c.beginPath(); c.moveTo(ox, oy); c.lineTo(p.x, p.y); c.stroke();
      const ang = Math.atan2(p.y - oy, p.x - ox);
      c.beginPath(); c.moveTo(p.x, p.y);
      c.lineTo(p.x - 11 * Math.cos(ang - 0.35), p.y - 11 * Math.sin(ang - 0.35));
      c.lineTo(p.x - 11 * Math.cos(ang + 0.35), p.y - 11 * Math.sin(ang + 0.35));
      c.closePath(); c.fill();
    };
    arrow(vals.ux, vals.uy, '#0A84FF');
    arrow(vals.vx, vals.vy, '#FF9F0A');
    arrow(vals.ux + vals.vx, vals.uy + vals.vy, 'rgba(52,199,89,.85)');
    const det = vals.ux * vals.vy - vals.uy * vals.vx;
    const dot = vals.ux * vals.vx + vals.uy * vals.vy;
    const nu = Math.hypot(vals.ux, vals.uy), nv = Math.hypot(vals.vx, vals.vy);
    const cos = nu && nv ? dot / (nu * nv) : 0;
    const angle = Math.acos(Math.max(-1, Math.min(1, cos))) * 180 / Math.PI;
    clear(info);
    info.append(
      h('div', { class: 'kv' }, h('span', { class: 'k', text: 'u' }), h('span', { class: 'v', text: `(${fmt(vals.ux)} ; ${fmt(vals.uy)}) · ‖u‖ = ${fmt(nu)}` })),
      h('div', { class: 'kv' }, h('span', { class: 'k', text: 'v' }), h('span', { class: 'v', text: `(${fmt(vals.vx)} ; ${fmt(vals.vy)}) · ‖v‖ = ${fmt(nv)}` })),
      h('div', { class: 'kv' }, h('span', { class: 'k', text: 'u + v' }), h('span', { class: 'v', text: `(${fmt(vals.ux + vals.vx)} ; ${fmt(vals.uy + vals.vy)})` })),
      h('div', { class: 'kv' }, h('span', { class: 'k', text: 'Déterminant xy′ − yx′' }), h('span', { class: 'v', text: fmt(det) })),
      h('div', { class: 'kv' }, h('span', { class: 'k', text: 'Produit scalaire' }), h('span', { class: 'v', text: fmt(dot) })),
      h('div', { class: 'kv' }, h('span', { class: 'k', text: 'Angle' }), h('span', { class: 'v', text: `${fmt(angle)}°` })),
      h('div', { class: 'kv' }, h('span', { class: 'k', text: 'Colinéarité' }), h('span', { class: 'v', text: Math.abs(det) < 1e-9 ? 'vecteurs colinéaires' : 'non colinéaires' })),
      h('div', { class: 'kv' }, h('span', { class: 'k', text: 'Orthogonalité' }), h('span', { class: 'v', text: Math.abs(dot) < 1e-9 ? 'vecteurs orthogonaux' : 'non orthogonaux' })));
  };
  let target = 'u';
  const readPos = (e) => {
    const rect = canvas.getBoundingClientRect();
    const sc = Math.min(rect.width, rect.height) / 12;
    return { x: (e.clientX - rect.left - rect.width / 2) / sc, y: -(e.clientY - rect.top - rect.height / 2) / sc };
  };
  canvas.addEventListener('pointerdown', (e) => {
    const p = readPos(e);
    target = Math.hypot(p.x - vals.ux, p.y - vals.uy) < Math.hypot(p.x - vals.vx, p.y - vals.vy) ? 'u' : 'v';
    canvas.setPointerCapture(e.pointerId);
    apply(p);
  });
  canvas.addEventListener('pointermove', (e) => { if (e.buttons) apply(readPos(e)); });
  function apply(p) {
    const x = Math.round(p.x * 2) / 2, y = Math.round(p.y * 2) / 2;
    if (target === 'u') { vals.ux = x; vals.uy = y; } else { vals.vx = x; vals.vy = y; }
    draw();
  }
  wrap.appendChild(h('div', { class: 'card' }, h('div', { class: 'card-h' }, h('span', { class: 'ico', html: ico('move') }), h('span', { class: 't', text: 'Laboratoire de vecteurs' })),
    h('p', { class: 'tiny muted', text: 'Fais glisser l’extrémité d’un vecteur : le déterminant, le produit scalaire et l’angle se recalculent. Le vecteur vert est la somme.' })));
  wrap.appendChild(h('div', { style: { marginTop: '12px' } }, canvas));
  wrap.appendChild(info);
  setTimeout(draw, 30);
  return wrap;
}

/* ---------- 3. solutions / dilution ---------- */
function labChemistry() {
  const wrap = h('div', {});
  const c1 = h('input', { class: 'input', type: 'number', value: '0.5', step: '0.1' });
  const v1 = h('input', { class: 'input', type: 'number', value: '10', step: '1' });
  const vf = h('input', { class: 'input', type: 'number', value: '100', step: '5' });
  const mass = h('input', { class: 'input', type: 'number', value: '5.85', step: '0.01' });
  const M = h('input', { class: 'input', type: 'number', value: '58.44', step: '0.01' });
  const vsol = h('input', { class: 'input', type: 'number', value: '0.5', step: '0.1' });
  const out1 = h('div', { class: 'tiny', style: { marginTop: '10px', lineHeight: 1.7 } });
  const out2 = h('div', { class: 'tiny', style: { marginTop: '10px', lineHeight: 1.7 } });
  const calc1 = () => {
    const C1 = +c1.value, V1 = +v1.value / 1000, Vf = +vf.value / 1000;
    if (!C1 || !V1 || !Vf) { out1.textContent = '—'; return; }
    const C2 = C1 * V1 / Vf;
    const factor = Vf / V1;
    out1.innerHTML = `Concentration finale : <b>C₂ = C₁ × V₁ / V₂ = ${nf(C1, 3)} × ${nf(V1 * 1000, 1)} / ${nf(Vf * 1000, 1)} = ${nf(C2, 4)} mol·L⁻¹</b><br>
      Facteur de dilution : ×${nf(factor, 2)} — il faut prélever ${nf(V1 * 1000, 1)} mL de solution mère et compléter à ${nf(Vf * 1000, 0)} mL d’eau distillée.`;
  };
  const calc2 = () => {
    const m = +mass.value, MM = +M.value, V = +vsol.value;
    if (!m || !MM || !V) { out2.textContent = '—'; return; }
    const n = m / MM, C = n / V;
    out2.innerHTML = `Quantité de matière : <b>n = m / M = ${nf(m, 2)} / ${nf(MM, 2)} = ${nf(n, 4)} mol</b><br>
      Concentration : <b>C = n / V = ${nf(n, 4)} / ${nf(V, 2)} = ${nf(C, 4)} mol·L⁻¹</b>`;
  };
  [c1, v1, vf].forEach(i => i.addEventListener('input', calc1));
  [mass, M, vsol].forEach(i => i.addEventListener('input', calc2));
  const field = (label, node, unit) => h('div', { class: 'field' }, h('label', { text: label }), node, unit ? h('span', { class: 'tiny muted', text: unit }) : null);
  wrap.appendChild(h('div', { class: 'grid-auto lg' },
    h('div', { class: 'card' },
      h('div', { class: 'card-h' }, h('span', { class: 'ico', html: ico('flask') }), h('span', { class: 't', text: 'Dilution — C₁V₁ = C₂V₂' })),
      field('Concentration mère C₁', c1, 'mol·L⁻¹'),
      field('Volume prélevé V₁', v1, 'mL'),
      field('Volume final V₂', vf, 'mL'),
      out1),
    h('div', { class: 'card' },
      h('div', { class: 'card-h' }, h('span', { class: 'ico', html: ico('scale') }), h('span', { class: 't', text: 'Préparation par dissolution' })),
      field('Masse pesée m', mass, 'g'),
      field('Masse molaire M', M, 'g·mol⁻¹'),
      field('Volume de solution V', vsol, 'L'),
      out2)));
  calc1(); calc2();
  /* tableau périodique masses utiles */
  wrap.appendChild(h('div', { class: 'card', style: { marginTop: '12px' } },
    h('div', { class: 'card-h' }, h('span', { class: 'ico', html: ico('info') }), h('span', { class: 't', text: 'Repères' })),
    h('p', { class: 'tiny muted', style: { lineHeight: 1.7 }, html: 'M(NaCl) = 58,44 g·mol⁻¹ · M(H₂O) = 18,02 g·mol⁻¹ · M(CuSO₄) = 159,61 g·mol⁻¹ · M(glucose C₆H₁₂O₆) = 180,16 g·mol⁻¹. La concentration molaire se calcule toujours en mol·L⁻¹ ; la concentration en masse en g·L⁻¹.' })));
  return wrap;
}

/* ---------- 4. génétique ---------- */
function labGenetics() {
  const wrap = h('div', {});
  const p1 = h('input', { class: 'input', value: 'Aa', maxlength: '2', style: { textTransform: 'uppercase' } });
  const p2 = h('input', { class: 'input', value: 'Aa', maxlength: '2', style: { textTransform: 'uppercase' } });
  const res = h('div', {});
  const compute = () => {
    const g1 = p1.value.toUpperCase().split('').sort(); const g2 = p2.value.toUpperCase().split('').sort();
    if (g1.length !== 2 || g2.length !== 2) { clear(res).appendChild(h('div', { class: 'tiny err', text: 'Saisis deux allèles par parent, ex. Aa ou AA.' })); return; }
    const combos = [];
    for (const a of g1) for (const b of g2) combos.push([a, b].sort().join(''));
    const count = {};
    combos.forEach(c => count[c] = (count[c] || 0) + 1);
    const alleles = [...new Set(g1.concat(g2))].sort();
    const dominant = alleles.find(a => a === a.toUpperCase()) || alleles[0];
    const table = h('table', { class: 'table punnett' });
    table.appendChild(h('thead', {}, h('tr', {}, h('th', { text: '×' }), ...g2.map(a => h('th', { text: a })))));
    const tb = h('tbody', {});
    for (const a of g1) tb.appendChild(h('tr', {}, h('th', { text: a }), ...g2.map(b => h('td', { text: [a, b].sort().join(''), class: [a, b].every(x => x === x.toUpperCase()) ? 'homo-dom' : [a, b].every(x => x === x.toLowerCase()) ? 'homo-rec' : 'hetero' }))));
    table.appendChild(tb);
    clear(res);
    res.append(
      h('div', { style: { overflowX: 'auto' } }, table),
      h('div', { style: { marginTop: '12px' } }, ...Object.entries(count).map(([k, n]) => h('div', { class: 'kv' },
        h('span', { class: 'k', text: k }),
        h('span', { class: 'v', text: `${(n / combos.length * 100).toFixed(1).replace('.', ',')} % (${n}/4)` })))),
      h('div', { class: 'tiny', style: { marginTop: '10px', lineHeight: 1.7 } },
        h('span', { html: `Phénotype dominant attendu : <b>${((Object.entries(count).filter(([k]) => [...k].some(x => x === x.toUpperCase())).reduce((a, [, n]) => a + n, 0)) / 4 * 100)} %</b>, phénotype récessif : <b>${((count[alleles.map(a => a.toLowerCase()).join('')] || 0) / 4 * 100)} %</b>.` })));
    store.state.settings.labGenetics = { p1: p1.value, p2: p2.value };
    store.save();
  };
  [p1, p2].forEach(i => i.addEventListener('input', compute));
  wrap.appendChild(h('div', { class: 'card' },
    h('div', { class: 'card-h' }, h('span', { class: 'ico', html: ico('dna') }), h('span', { class: 't', text: 'Croisement monohybride — échiquier de croisement' })),
    h('p', { class: 'tiny muted', text: 'Majuscule = allèle dominant, minuscule = allèle récessif. Le tableau et les proportions sont calculés à partir des génotypes saisis.' }),
    h('div', { style: { display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '8px' } },
      h('div', { class: 'field', style: { flex: 1 } }, h('label', { text: 'Parent 1' }), p1),
      h('div', { class: 'field', style: { flex: 1 } }, h('label', { text: 'Parent 2' }), p2)),
    res));
  compute();
  return wrap;
}

/* ---------- 5. projectile ---------- */
function labProjectile() {
  const wrap = h('div', {});
  const v0 = h('input', { type: 'range', min: '1', max: '40', step: '1', value: '20' });
  const ang = h('input', { type: 'range', min: '5', max: '85', step: '1', value: '45' });
  const canvas = h('canvas', { style: { width: '100%', height: '300px', background: 'var(--card)', borderRadius: 'var(--r-lg)' } });
  const info = h('div', { class: 'card', style: { marginTop: '12px' } });
  const g = 9.81;
  const draw = () => {
    const V = +v0.value, A = +ang.value * Math.PI / 180;
    const vx = V * Math.cos(A), vy = V * Math.sin(A);
    const T = 2 * vy / g;
    const range = vx * T;
    const hmax = vy * vy / (2 * g);
    const dpr = Math.min(2, devicePixelRatio || 1);
    const W = canvas.clientWidth, H = canvas.clientHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    const c = canvas.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
    const maxX = Math.max(range, 1) * 1.1, maxY = Math.max(hmax, 1) * 1.25;
    const X = (x) => 30 + (x / maxX) * (W - 50);
    const Y = (y) => H - 24 - (y / maxY) * (H - 50);
    c.strokeStyle = 'rgba(128,128,140,.5)';
    c.beginPath(); c.moveTo(28, Y(0)); c.lineTo(W - 10, Y(0)); c.stroke();
    c.beginPath(); c.moveTo(28, H - 10); c.lineTo(28, Y(0)); c.stroke();
    c.fillStyle = 'rgba(128,128,140,.9)'; c.font = '10px -apple-system, sans-serif';
    c.fillText(`${nf(range, 1)} m`, W - 70, Y(0) + 14);
    c.fillText(`${nf(hmax, 1)} m`, 32, Y(hmax) - 6);
    c.strokeStyle = '#0A84FF'; c.lineWidth = 2.3; c.beginPath();
    let pen = false;
    for (let t = 0; t <= T + 0.01; t += T / 120) {
      const x = vx * t, y = vy * t - 0.5 * g * t * t;
      if (y < 0) break;
      pen ? c.lineTo(X(x), Y(y)) : c.moveTo(X(x), Y(y)), pen = true;
    }
    c.stroke();
    c.fillStyle = '#FF9F0A'; c.beginPath(); c.arc(X(range), Y(0), 4, 0, Math.PI * 2); c.fill();
    const speed = Math.hypot(v0.value * Math.cos(A), v0.value * Math.sin(A));
    clear(info);
    info.append(
      h('div', { class: 'kv' }, h('span', { class: 'k', text: 'Vitesse initiale' }), h('span', { class: 'v', text: `${nf(+v0.value, 0)} m·s⁻¹ à ${ang.value}°` })),
      h('div', { class: 'kv' }, h('span', { class: 'k', text: 'Composantes' }), h('span', { class: 'v', text: `v₀ₓ = ${nf(vx, 1)} ; v₀y = ${nf(vy, 1)} m·s⁻¹` })),
      h('div', { class: 'kv' }, h('span', { class: 'k', text: 'Portée' }), h('span', { class: 'v', text: `${nf(range, 1)} m` })),
      h('div', { class: 'kv' }, h('span', { class: 'k', text: 'Hauteur maximale' }), h('span', { class: 'v', text: `${nf(hmax, 1)} m` })),
      h('div', { class: 'kv' }, h('span', { class: 'k', text: 'Durée du vol' }), h('span', { class: 'v', text: `${nf(T, 2)} s` })),
      h('div', { class: 'kv' }, h('span', { class: 'k', text: 'Énergie cinétique (m = 1 kg)' }), h('span', { class: 'v', text: `${nf(0.5 * speed * speed, 1)} J` })));
  };
  [v0, ang].forEach(i => i.addEventListener('input', draw));
  wrap.appendChild(h('div', { class: 'card' },
    h('div', { class: 'card-h' }, h('span', { class: 'ico', html: ico('trending-up') }), h('span', { class: 't', text: 'Tir balistique sans frottement (g = 9,81 m·s⁻²)' })),
    h('div', { style: { display: 'flex', alignItems: 'center', gap: '10px' } }, h('span', { class: 'tiny', style: { width: '120px' }, text: 'Vitesse v₀' }), v0, h('span', { class: 'tiny num', text: `${v0.value} m/s` })),
    h('div', { style: { display: 'flex', alignItems: 'center', gap: '10px' } }, h('span', { class: 'tiny', style: { width: '120px' }, text: 'Angle' }), ang, h('span', { class: 'tiny num', text: `${ang.value}°` }))));
  wrap.appendChild(h('div', { style: { marginTop: '12px' } }, canvas));
  wrap.appendChild(info);
  setTimeout(draw, 30);
  return wrap;
}

/* ---------- 6. statistiques ---------- */
function labStats() {
  const wrap = h('div', {});
  const input = h('textarea', { class: 'input', rows: '3', placeholder: '12, 15, 9, 12, 18, 7, 14' });
  const out = h('div', {});
  const compute = () => {
    const raw = input.value.split(/[,;\s]+/).map(s => parseFloat(s.replace(',', '.'))).filter(v => isFinite(v));
    if (raw.length < 2) { clear(out).appendChild(h('div', { class: 'tiny muted', text: 'Saisis au moins deux valeurs.' })); return; }
    const s = raw.slice().sort((a, b) => a - b);
    const n = s.length;
    const mean = s.reduce((a, b) => a + b, 0) / n;
    const med = n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
    const q = (p) => {
      const pos = (n - 1) * p, lo = Math.floor(pos), hi = Math.ceil(pos);
      return s[lo] + (s[hi] - s[lo]) * (pos - lo);
    };
    const variance = s.reduce((a, b) => a + (b - mean) ** 2, 0) / n;
    const sd = Math.sqrt(variance);
    const mode = () => {
      const c = {}; s.forEach(v => c[v] = (c[v] || 0) + 1);
      const max = Math.max(...Object.values(c));
      return max > 1 ? Object.keys(c).filter(k => c[k] === max).join(', ') : 'aucun mode';
    };
    clear(out);
    out.appendChild(h('div', { class: 'bars', style: { marginBottom: '12px' } }, ...s.map(v => h('div', { class: 'br' },
      h('span', { class: 'nm', style: { width: '28px' }, text: nf(v, 0) }),
      h('span', { class: 'tr' }, h('i', { style: { width: `${(v / Math.max(...s)) * 100}%` } })),
      h('span', { class: 'vv', text: '' })))));
    out.appendChild(h('div', {},
      h('div', { class: 'kv' }, h('span', { class: 'k', text: 'Effectif n' }), h('span', { class: 'v', text: String(n) })),
      h('div', { class: 'kv' }, h('span', { class: 'k', text: 'Moyenne' }), h('span', { class: 'v', text: nf(mean, 2) })),
      h('div', { class: 'kv' }, h('span', { class: 'k', text: 'Médiane' }), h('span', { class: 'v', text: nf(med, 2) })),
      h('div', { class: 'kv' }, h('span', { class: 'k', text: 'Q1 / Q3' }), h('span', { class: 'v', text: `${nf(q(0.25), 2)} / ${nf(q(0.75), 2)}` })),
      h('div', { class: 'kv' }, h('span', { class: 'k', text: 'Étendue' }), h('span', { class: 'v', text: nf(s[n - 1] - s[0], 2) })),
      h('div', { class: 'kv' }, h('span', { class: 'k', text: 'Variance' }), h('span', { class: 'v', text: nf(variance, 2) })),
      h('div', { class: 'kv' }, h('span', { class: 'k', text: 'Écart type' }), h('span', { class: 'v', text: nf(sd, 2) })),
      h('div', { class: 'kv' }, h('span', { class: 'k', text: 'Mode' }), h('span', { class: 'v', text: mode() }))));
  };
  input.addEventListener('input', compute);
  wrap.appendChild(h('div', { class: 'card' },
    h('div', { class: 'card-h' }, h('span', { class: 'ico', html: ico('chart') }), h('span', { class: 't', text: 'Série statistique' })),
    h('p', { class: 'tiny muted', text: 'Colle une série de notes ou de mesures (séparées par des virgules ou des espaces). Moyenne, médiane, quartiles, variance et écart type sont calculés.' }),
    input, h('div', { style: { marginTop: '12px' } }, out)));
  compute();
  return wrap;
}
