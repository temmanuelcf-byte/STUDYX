/* STUDYX — outils : calculatrice, traceur, dictionnaire, conjugueur, lexiques, tableau périodique */
import { h, ico, clear, esc, toast, modal, popover, download, pad } from '../core/ui.js';
import { icon } from '../core/icons.js';
import { store } from '../core/store.js';
import { evalExpr, calcValue, nf } from '../core/mathx.js';
import { ELEMENTS, CAT_LABEL, FAMILY_COLORS, electronConfig, LEX_EN, LEX_ZH, DICO, conjugate, TENSES, infinitives } from '../data/references.js';
import { pageHeader, emptyState } from './common.js';

export function toolsView(mode = 'calc') {
  const root = h('div', { class: 'view' });
  const titles = { calc: 'Calculatrice', graph: 'Traceur de fonctions', dico: 'Dictionnaire', conj: 'Conjugueur', lexique: 'Lexiques', lexiques: 'Lexiques', periodic: 'Tableau périodique', periodique: 'Tableau périodique' };
  root.dataset.title = titles[mode];
  if (mode === 'calc') {root.appendChild(pageHeader({title:'Calculatrice',iconName:'calculator',subtitle:'Calculs scientifiques et historique conservé sur cet appareil.'}));root.appendChild(calcView());}
  else if (mode === 'graph') root.appendChild(graphView());
  else if (mode === 'dico') root.appendChild(dicoView());
  else if (mode === 'conj') root.appendChild(conjView());
  else if (mode === 'lexique' || mode === 'lexiques') root.appendChild(lexiqueView());
  else if (mode === 'periodic' || mode === 'periodique') root.appendChild(periodicView());
  return root;
}

/* ============================ CALCULATRICE ============================ */
function calcView() {
  const wrap = h('div', {});
  const expr = h('div', { class: 'calc-expr', text: '' });
  const res = h('div', { class: 'calc-res', text: '0' });
  const hist = h('div', { class: 'calc-hist' });
  let buf = '';

  const setBuf = (v) => { buf = v; expr.textContent = buf || '\u00a0'; update(); };
  const update = () => {
    const src = buf.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/π/g, 'pi').replace(/√\(/g, 'sqrt(').replace(/,/g, '.');
    try {
      if (!src.trim()) { res.textContent = '0'; res.classList.remove('err'); return; }
      const v = calcValue(src, {});
      res.textContent = typeof v === 'number' && isFinite(v) ? formatNum(v) : '—';
      res.classList.remove('err');
    } catch { res.textContent = '—'; }
  };
  function renderHistory(){
    clear(hist);
    const history=store.state.settings.calcHistory||[];
    if(!history.length){hist.appendChild(h('div',{class:'tiny muted',text:'Les calculs validés apparaissent ici.'}));return;}
    for(const saved of history){const i=saved.lastIndexOf(' = '),expression=i<0?saved:saved.slice(0,i),result=i<0?'':saved.slice(i+3);hist.appendChild(h('button',{class:'calc-hl',onclick:()=>setBuf(expression)},h('span',{text:expression}),h('b',{text:'= '+result})));}
  }
  const press = (t) => {
    if (t === 'C') return setBuf('');
    if (t === '⌫') return setBuf(buf.slice(0, -1));
    if (t === '=') {
      const src = buf.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/π/g, 'pi').replace(/√\(/g, 'sqrt(').replace(/,/g, '.');
      try {
        const v = calcValue(src, {});
        if (typeof v !== 'number' || !isFinite(v)) throw new Error('invalid');
        store.state.settings.calcHistory = [buf + ' = ' + formatNum(v), ...(store.state.settings.calcHistory || [])].slice(0, 20);
        store.save();renderHistory();
        res.textContent = formatNum(v);
        res.classList.remove('err');
      } catch { res.classList.add('err'); res.textContent = 'Erreur de syntaxe'; }
      return;
    }
    if (t === '±') { setBuf(buf.startsWith('-') ? buf.slice(1) : '-' + buf); return; }
    if (t === 'M+') { store.state.settings.calcMemory = (store.state.settings.calcMemory || 0) + (parseFloat(res.textContent.replace(/\s/g, '').replace(',', '.')) || 0); store.save(); toast('Mémoire mise à jour'); return; }
    if (t === 'MR') { setBuf(buf + String(store.state.settings.calcMemory || 0)); return; }
    setBuf(buf + t);
  };

  const keys = [
    ['C', '⌫', '(', ')', '÷'],
    ['7', '8', '9', '×', '√('],
    ['4', '5', '6', '−', '^'],
    ['1', '2', '3', '+', 'π'],
    ['0', ',', '±', 'M+', '='],
  ];
  const pad2 = h('div', { class: 'calc-pad' }, ...keys.flat().map(k => h('button', { class: `calc-k${k === '=' ? ' eq' : ''}${/[0-9]/.test(k) ? ' num' : ''}`, text: k, onclick: () => press(k) })));
  const sci = h('div', { class: 'calc-sci' }, ...[['sin(', 'sin'], ['cos(', 'cos'], ['tan(', 'tan'], ['ln(', 'ln'], ['exp(', 'eˣ'], ['abs(', '|x|'], ['MR', 'MR'], ['floor(', '⌊x⌋']].map(([v, l]) => h('button', { class: 'calc-k small', text: l, onclick: () => press(v) })));

  const body = h('div', { class: 'calc' }, h('div', { class: 'calc-screen' }, expr, res), sci, pad2);
  wrap.appendChild(h('div', { class: 'calc-wrap' }, body,
    h('div', { class: 'card', style: { minWidth: '220px', flex: 1 } },
      h('div', { class: 'card-h' }, h('span', { class: 'ico', html: ico('history') }), h('span', { class: 't', text: 'Historique' }),
        h('button', { class: 'chip', style: { marginLeft: 'auto' }, text: 'Effacer', onclick: () => { store.state.settings.calcHistory = []; store.save();renderHistory(); } })),
      hist)));

  renderHistory();
  const onKey = (e) => {
    if (!document.body.contains(wrap)) { window.removeEventListener('keydown', onKey); return; }
    if(e.ctrlKey||e.metaKey||e.altKey||e.target.closest('input,textarea,select,[contenteditable="true"]')||(e.key==='Enter'&&e.target.closest('button,a')))return;
    if (/^[0-9+\-*/().,^%]$/.test(e.key)) { e.preventDefault(); press(e.key.replace('*', '×').replace('/', '÷')); }
    else if (e.key === 'Enter') { e.preventDefault(); press('='); }
    else if (e.key === 'Backspace') { e.preventDefault(); press('⌫'); }
    else if (e.key === 'Escape') press('C');
  };
  window.addEventListener('keydown', onKey);
  window.addEventListener('studyx:dispose',()=>window.removeEventListener('keydown',onKey),{once:true});
  setTimeout(() => { update(); }, 0);
  return wrap;
}
function formatNum(v) {
  if (Math.abs(v) >= 1e12 || (Math.abs(v) < 1e-6 && v !== 0)) return v.toExponential(6).replace('e', ' × 10^');
  const s = Number(v.toFixed(10)).toString();
  return s.replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

/* ============================ TRACEUR ============================ */
function graphView() {
  const wrap = h('div', {});
  const input = h('input', { class: 'input', value: 'x^2 - 3*x + 1', placeholder: 'Ex. sin(x), x^2-3x+1, 1/x' });
  const canvas = h('canvas', { class: 'graph-cv', style: { height: 'min(62vh, 480px)' } });
  const tableBox = h('div', {});
  let win = { xmin: -8, xmax: 8, ymin: -5, ymax: 5 };
  let f = null;

  function compile() {
    const src = input.value.replace(/,/g, '.');
    f = (x) => {
      try {
        return calcValue(src, { x, pi: Math.PI, e: Math.E });
      } catch { return NaN; }
    };
    draw();
    buildTable();
  }
  function draw() {
    const dpr = Math.min(2, devicePixelRatio || 1);
    const W = canvas.clientWidth, H = canvas.clientHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    const c = canvas.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, W, H);
    const X = (x) => ((x - win.xmin) / (win.xmax - win.xmin)) * W;
    const Y = (y) => H - ((y - win.ymin) / (win.ymax - win.ymin)) * H;
    /* grille */
    const stepX = niceStep((win.xmax - win.xmin) / 10);
    const stepY = niceStep((win.ymax - win.ymin) / 8);
    c.strokeStyle = 'rgba(128,128,140,.20)'; c.lineWidth = 1;
    for (let x = Math.ceil(win.xmin / stepX) * stepX; x <= win.xmax; x += stepX) { c.beginPath(); c.moveTo(X(x), 0); c.lineTo(X(x), H); c.stroke(); }
    for (let y = Math.ceil(win.ymin / stepY) * stepY; y <= win.ymax; y += stepY) { c.beginPath(); c.moveTo(0, Y(y)); c.lineTo(W, Y(y)); c.stroke(); }
    /* axes */
    c.strokeStyle = 'rgba(128,128,140,.65)'; c.lineWidth = 1.4;
    c.beginPath(); c.moveTo(0, Y(0)); c.lineTo(W, Y(0)); c.stroke();
    c.beginPath(); c.moveTo(X(0), 0); c.lineTo(X(0), H); c.stroke();
    c.fillStyle = 'rgba(128,128,140,.9)'; c.font = '11px -apple-system, sans-serif';
    for (let x = Math.ceil(win.xmin / stepX) * stepX; x <= win.xmax; x += stepX) {
      if (Math.abs(x) < 1e-9) continue;
      c.fillText(nf(x, Math.abs(stepX) < 1 ? 1 : 0), X(x) + 2, Math.min(H - 4, Math.max(12, Y(0) + 13)));
    }
    /* courbe */
    if (!f) return;
    c.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#007AFF';
    c.lineWidth = 2.2; c.lineJoin = 'round';
    c.beginPath();
    let started = false;
    for (let px = 0; px <= W; px++) {
      const x = win.xmin + (px / W) * (win.xmax - win.xmin);
      const y = f(x);
      if (!isFinite(y)) { started = false; continue; }
      const py = Y(y);
      if (py < -1000 || py > H + 1000) { started = false; continue; }
      if (!started) { c.moveTo(px, py); started = true; } else c.lineTo(px, py);
    }
    c.stroke();
  }
  function buildTable() {
    clear(tableBox);
    if (!f) return;
    const t = h('table', { class: 'table' }, h('thead', {}, h('tr', {}, h('th', { text: 'x' }), h('th', { text: 'f(x)' }))));
    const tb = h('tbody', {});
    for (let x = win.xmin; x <= win.xmax + 1e-9; x += niceStep((win.xmax - win.xmin) / 8)) {
      const y = f(x);
      tb.appendChild(h('tr', {}, h('td', { text: nf(x, 2) }), h('td', { text: isFinite(y) ? nf(y, 3) : '—' })));
    }
    t.appendChild(tb); tableBox.appendChild(t);
  }
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const k = e.deltaY < 0 ? 0.9 : 1.1;
    const cx = (win.xmin + win.xmax) / 2, cy = (win.ymin + win.ymax) / 2;
    win = { xmin: cx + (win.xmin - cx) * k, xmax: cx + (win.xmax - cx) * k, ymin: cy + (win.ymin - cy) * k, ymax: cy + (win.ymax - cy) * k };
    draw();
  }, { passive: false });
  let drag = null;
  canvas.addEventListener('pointerdown', (e) => drag = { x: e.clientX, y: e.clientY, win: { ...win } });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const W = canvas.clientWidth, H = canvas.clientHeight;
    const dx = ((e.clientX - drag.x) / W) * (drag.win.xmax - drag.win.xmin);
    const dy = ((e.clientY - drag.y) / H) * (drag.win.ymax - drag.win.ymin);
    win = { xmin: drag.win.xmin - dx, xmax: drag.win.xmax - dx, ymin: drag.win.ymin + dy, ymax: drag.win.ymax + dy };
    draw();
  });
  canvas.addEventListener('pointerup', () => drag = null);

  wrap.appendChild(pageHeader({ title: 'Traceur de fonctions', iconName: 'chart-line', subtitle: 'Syntaxe : x^2, sqrt(x), sin(x), cos(x), tan(x), ln(x), exp(x), abs(x), pi. Molette pour zoomer, glisser pour déplacer.' }));
  wrap.appendChild(h('div', { class: 'card', style: { marginBottom: '12px' } },
    h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap' } }, h('span', { class: 'tiny', style: { alignSelf: 'center', fontWeight: '650' }, text: 'f(x) =' }), input,
      h('button', { class: 'btn pri', text: 'Tracer', onclick: compile }),
      h('button', { class: 'btn', text: 'Ajuster', onclick: () => {
        let min = Infinity, max = -Infinity;
        for (let i = 0; i <= 400; i++) { const x = win.xmin + (i / 400) * (win.xmax - win.xmin); const y = f(x); if (isFinite(y)) { min = Math.min(min, y); max = Math.max(max, y); } }
        if (isFinite(min) && isFinite(max) && max > min) { const p = (max - min) * 0.15; win = { ...win, ymin: min - p, ymax: max + p }; draw(); }
      } })),
    h('div', { class: 'chips', style: { marginTop: '8px' } }, ...['x^2-3x+1', 'sin(x)', '1/x', 'exp(-x^2)', 'sqrt(x)', 'ln(x)', 'abs(x)-2', 'x^3-3x'].map(q => h('button', { class: 'chip', text: q, onclick: () => { input.value = q; compile(); } })))));
  wrap.appendChild(h('div', { class: 'card', style: { padding: '10px' } }, canvas));
  wrap.appendChild(h('div', { class: 'card', style: { marginTop: '12px', maxWidth: '320px' } },
    h('div', { class: 'card-h' }, h('span', { class: 'ico', html: ico('table') }), h('span', { class: 't', text: 'Tableau de valeurs' })), tableBox));

  setTimeout(() => { draw(); compile(); }, 40);
  window.addEventListener('resize', draw);
  return wrap;
}
function niceStep(v) {
  const p = Math.pow(10, Math.floor(Math.log10(Math.abs(v) || 1)));
  const n = v / p;
  const s = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
  return s * p;
}

/* ============================ DICTIONNAIRE ============================ */
function dicoView() {
  const wrap = h('div', {});
  const q = h('input', { class: 'input', placeholder: 'Rechercher un mot (définitions STUDYX vérifiées)…' });
  const out = h('div', {});
  const render = () => {
    clear(out);
    const term = q.value.trim().toLowerCase();
    const list = !term ? DICO : DICO.filter(([w, d, syn, ant, ex]) => w.includes(term) || d.toLowerCase().includes(term) || syn.some(s => s.toLowerCase().includes(term)));
    if (!list.length) { out.appendChild(emptyState({ icon: 'search', title: 'Aucun mot trouvé', text: `« ${term} » ne figure pas encore dans le dictionnaire intégré (${DICO.length} entrées). Utilise le lexique de ta matière ou ajoute le mot dans tes fiches.` })); return; }
    for (const [w, d, syn, ant, ex] of list.sort((a, b) => a[0].localeCompare(b[0]))) {
      out.appendChild(h('div', { class: 'card', style: { marginBottom: '10px' } },
        h('div', { style: { display: 'flex', alignItems: 'baseline', gap: '8px' } },
          h('h3', { style: { fontSize: '16px', fontWeight: '700', margin: 0 }, text: w }),
          h('button', { class: 'icon-btn', html: ico('volume-2'), 'aria-label': 'Écouter', onclick: () => speak(w) })),
        h('p', { style: { fontSize: '13px', lineHeight: 1.55, margin: '6px 0' }, text: d }),
        syn.length ? h('div', { class: 'tiny muted', html: `Synonymes : ${syn.map(esc).join(', ')}` }) : null,
        ant.length ? h('div', { class: 'tiny muted', html: `Contraires : ${ant.map(esc).join(', ')}` }) : null,
        h('div', { class: 'tiny', style: { marginTop: '6px', fontStyle: 'italic', color: 'var(--text-2)' }, text: `« ${ex} »` })));
    }
  };
  q.addEventListener('input', render);
  wrap.appendChild(pageHeader({ title: 'Dictionnaire', iconName: 'book', subtitle: `${DICO.length} entrées rédigées, orientées programme de Seconde (maths, sciences, français, SES).` }));
  wrap.appendChild(h('div', { class: 'card', style: { marginBottom: '14px' } }, q));
  wrap.appendChild(out);
  render();
  return wrap;
}
function speak(text) {
  try {
    if (!('speechSynthesis' in window)) return toast('Synthèse vocale indisponible', 'warn');
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'fr-FR'; u.rate = 0.95;
    speechSynthesis.cancel(); speechSynthesis.speak(u);
  } catch { }
}

/* ============================ CONJUGUEUR ============================ */
function conjView() {
  const wrap = h('div', {});
  const infs = infinitives();
  const sel = h('select', { class: 'input' }, ...infs.map(v => h('option', { value: v, text: v })));
  const custom = h('input', { class: 'input', placeholder: '…ou saisis un verbe (chanter, finir, rendre)' });
  const out = h('div', {});
  const render = () => {
    clear(out);
    const verb = (custom.value.trim() || sel.value).toLowerCase();
    const tables = [];
    for (const t of TENSES) {
      const forms = conjugate(verb, t);
      if (!forms) continue;
      tables.push(h('div', { class: 'card', style: { marginBottom: '10px' } },
        h('div', { class: 'card-h' }, h('span', { class: 'ico', html: ico('pencil') }), h('span', { class: 't', text: t }),
          h('button', { class: 'icon-btn', style: { marginLeft: 'auto' }, html: ico('volume-2'), onclick: () => speak(forms.join(', ')) })),
        h('div', { class: 'conj' }, ...forms.map(f => h('div', { class: 'cj', text: f })))));
    }
    if (!tables.length) { out.appendChild(emptyState({ icon: 'alert', title: 'Verbe non reconnu', text: 'Le moteur gère les verbes réguliers en -er, -ir (2ᵉ groupe), -re ainsi qu’une liste de verbes irréguliers usuels.' })); return; }
    out.appendChild(h('div', { class: 'tiny muted', style: { marginBottom: '10px' }, text: `Verbe : ${verb} — ${/er$/.test(verb) ? '1ᵉʳ groupe' : /ir$/.test(verb) ? '2ᵉ groupe (régulier)' : '3ᵉ groupe ou irrégulier'}` }));
    tables.forEach(t => out.appendChild(t));
  };
  sel.addEventListener('change', () => { custom.value = ''; render(); });
  custom.addEventListener('input', render);
  wrap.appendChild(pageHeader({ title: 'Conjugueur', iconName: 'languages', subtitle: '7 temps, verbes réguliers et irréguliers usuels, avec écoute de la conjugaison.' }));
  wrap.appendChild(h('div', { class: 'card', style: { marginBottom: '14px', display: 'flex', gap: '10px', flexWrap: 'wrap' } }, sel, custom));
  wrap.appendChild(out);
  render();
  return wrap;
}

/* ============================ LEXIQUES ============================ */
function lexiqueView() {
  const wrap = h('div', {});
  let lang = 'en';
  const q = h('input', { class: 'input', placeholder: 'Filtrer…' });
  const out = h('div', {});
  const render = () => {
    clear(out);
    const term = q.value.trim().toLowerCase();
    if (lang === 'en') {
      const rows = LEX_EN.filter(([w, f, ex]) => !term || w.includes(term) || f.toLowerCase().includes(term) || ex.toLowerCase().includes(term));
      out.appendChild(h('div', { class: 'card' }, h('table', { class: 'table' },
        h('thead', {}, h('tr', {}, h('th', { text: 'Anglais' }), h('th', { text: 'Français' }), h('th', { text: 'Exemple' }), h('th', {}))),
        h('tbody', {}, ...rows.map(([w, f, ex]) => h('tr', {},
          h('td', { html: `<b>${esc(w)}</b>` }), h('td', { text: f }), h('td', { class: 'tiny muted', text: ex }),
          h('td', {}, h('button', { class: 'icon-btn', html: ico('volume-2'), onclick: () => { speak(w); } }))))))));
      if (!rows.length) out.appendChild(emptyState({ icon: 'search', title: 'Aucun résultat' }));
    } else {
      const rows = LEX_ZH.filter(([z, p, f, ex]) => !term || z.includes(term) || p.includes(term) || f.toLowerCase().includes(term));
      out.appendChild(h('div', { class: 'card' }, h('table', { class: 'table' },
        h('thead', {}, h('tr', {}, h('th', { text: 'Caractères' }), h('th', { text: 'Pinyin' }), h('th', { text: 'Français' }), h('th', { text: 'Exemple' }), h('th', {}))),
        h('tbody', {}, ...rows.map(([z, p, f, ex]) => h('tr', {},
          h('td', { style: { fontSize: '18px' }, text: z }), h('td', { class: 'tiny', text: p }), h('td', { text: f }),
          h('td', { class: 'tiny muted', text: ex }),
          h('td', {}, h('button', { class: 'icon-btn', html: ico('volume-2'), onclick: () => speakZh(z) }))))))));
      if (!rows.length) out.appendChild(emptyState({ icon: 'search', title: 'Aucun résultat' }));
    }
  };
  q.addEventListener('input', render);
  wrap.appendChild(pageHeader({ title: 'Lexiques', iconName: 'book-open', subtitle: `${LEX_EN.length} entrées anglais, ${LEX_ZH.length} entrées chinois (caractères, pinyin, traduction, exemple).` }));
  wrap.appendChild(h('div', { class: 'card', style: { marginBottom: '14px', display: 'flex', gap: '10px', flexWrap: 'wrap' } },
    h('div', { class: 'seg' },
      h('button', { 'aria-pressed': 'true', text: 'Anglais', onclick: (e) => { lang = 'en'; [...e.currentTarget.parentNode.children].forEach(b => b.setAttribute('aria-pressed', 'false')); e.currentTarget.setAttribute('aria-pressed', 'true'); render(); } }),
      h('button', { 'aria-pressed': 'false', text: 'Chinois', onclick: (e) => { lang = 'zh'; [...e.currentTarget.parentNode.children].forEach(b => b.setAttribute('aria-pressed', 'false')); e.currentTarget.setAttribute('aria-pressed', 'true'); render(); } })),
    q));
  wrap.appendChild(out);
  render();
  return wrap;
}
function speakZh(t) {
  try {
    if (!('speechSynthesis' in window)) return toast('Synthèse vocale indisponible', 'warn');
    const u = new SpeechSynthesisUtterance(t); u.lang = 'zh-CN'; u.rate = 0.85;
    speechSynthesis.cancel(); speechSynthesis.speak(u);
  } catch { }
}

/* ============================ TABLEAU PÉRIODIQUE ============================ */
function periodicView() {
  const wrap = h('div', {});
  let filter = null;
  const grid = h('div', { class: 'pt-grid' });
  const detail = h('div', { class: 'card', style: { marginTop: '14px' } });
  const showDetail = (el) => {
    const [Z, sym, name, mass, fam, per, grp] = el;
    const cfg = electronConfig(Z);
    clear(detail);
    detail.append(
      h('div', { style: { display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' } },
        h('div', { style: { width: '68px', height: '68px', borderRadius: '16px', display: 'grid', placeItems: 'center', background: `color-mix(in srgb, ${FAMILY_COLORS[fam]} 18%, transparent)`, color: FAMILY_COLORS[fam], fontSize: '26px', fontWeight: '700' }, text: sym }),
        h('div', { style: { flex: 1, minWidth: '180px' } },
          h('h3', { style: { margin: 0, fontSize: '18px' }, text: name }),
          h('div', { class: 'tiny muted', text: `Z = ${Z} · masse atomique ${nf(mass, 3)} u · période ${per} · groupe ${grp} · ${CAT_LABEL[fam]}` }),
          h('div', { class: 'tiny', style: { marginTop: '6px' }, text: `Configuration : ${cfg.subs} — couches ${cfg.couches}` })),
        h('button', { class: 'btn sm', html: `${ico('book-open')}<span>Leçon</span>`, onclick: () => location.hash = '#/lecon/pc-01' })));
  };
  const build = () => {
    clear(grid);
    for (const el of ELEMENTS) {
      const [Z, sym, name, mass, fam, per, grp] = el;
      if (filter && fam !== filter) continue;
      const cell = h('button', {
        class: 'pt-el', style: { background: `color-mix(in srgb, ${FAMILY_COLORS[fam]} 14%, transparent)`, color: FAMILY_COLORS[fam], borderColor: `color-mix(in srgb, ${FAMILY_COLORS[fam]} 28%, transparent)` },
        onclick: () => showDetail(el), title: `${name} — ${CAT_LABEL[fam]}`,
      }, h('small', { text: String(Z) }), h('b', { text: sym }), h('span', { text: nf(mass, 1) }));
      cell.style.gridColumn = String(grp);
      if (fam === 'ln' || fam === 'an') { cell.style.gridRow = fam === 'ln' ? '9' : '10'; cell.style.gridColumn = String(Z - (fam === 'ln' ? 56 : 88) + 3); }
      else cell.style.gridRow = String(per + 1);
      grid.appendChild(cell);
    }
  };
  const fams = Object.keys(CAT_LABEL);
  wrap.appendChild(pageHeader({ title: 'Tableau périodique', iconName: 'flask', subtitle: '118 éléments : masse atomique, famille, période, groupe et configuration électronique calculée. Les lanthanides et actinides sont placés en lignes séparées.' }));
  wrap.appendChild(h('div', { class: 'chips', style: { marginBottom: '12px' } },
    h('button', { class: 'chip', text: 'Tous', onclick: (e) => { filter = null; [...e.currentTarget.parentNode.children].forEach(b => b.classList.remove('acc')); e.currentTarget.classList.add('acc'); build(); } }),
    ...fams.map(f => h('button', { class: 'chip', text: CAT_LABEL[f], style: { color: FAMILY_COLORS[f] }, onclick: (e) => { filter = f; [...e.currentTarget.parentNode.children].forEach(b => b.classList.remove('acc')); e.currentTarget.classList.add('acc'); build(); } }))));
  wrap.appendChild(h('div', { style: { overflowX: 'auto', paddingBottom: '8px' } }, grid));
  wrap.appendChild(detail);
  detail.appendChild(h('div', { class: 'tiny muted', text: 'Sélectionne un élément pour afficher sa configuration électronique et sa fiche.' }));
  build();
  return wrap;
}
