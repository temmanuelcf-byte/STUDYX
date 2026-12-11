/* STUDYX — cahiers numériques : pages texte + écriture manuscrite (Pencil / doigt), export PNG/JSON */
import { h, ico, clear, esc, toast, modal, sheet, promptDialog, confirmDialog, download, pad, todayKey } from '../core/ui.js';
import { icon } from '../core/icons.js';
import { store } from '../core/store.js';
import { LESSONS, LESSON_MAP, SUBJECTS, SUBJECT_MAP, subName, subColor, subShort } from '../data/index.js';
import { pageHeader, emptyState } from './common.js';

export function notebooksView() {
  const wrap = h('div', { class: 'view' });
  wrap.dataset.title = 'Cahiers';
  wrap.appendChild(pageHeader({
    title: 'Cahiers', iconName: 'notebook',
    subtitle: 'Un cahier par matière, des pages libres ou rattachées à une leçon. Écriture au doigt ou au Pencil, texte, export.',
    actions: [h('button', { class: 'btn pri', html: `${ico('plus')}<span>Nouveau cahier</span>`, onclick: createNotebook })],
  }));
  const books = store.state.notebooks;
  if (!books.length) {
    wrap.appendChild(emptyState({
      icon: 'notebook', title: 'Aucun cahier', text: 'Crée un cahier pour prendre des notes en cours : écriture, texte, schémas, puis export en image.',
      action: h('button', { class: 'btn pri', text: 'Créer un cahier', onclick: createNotebook }),
    }));
    return wrap;
  }
  const grid = h('div', { class: 'grid-auto lg' });
  for (const nb of books) {
    const last = nb.pages[nb.pages.length - 1];
    grid.appendChild(h('div', { class: 'card', style: { display: 'flex', flexDirection: 'column', gap: '8px' } },
      h('div', { style: { display: 'flex', alignItems: 'center', gap: '10px' } },
        h('span', { class: 'sub-ico', dataset: { sub: nb.subject }, style: { background: `color-mix(in srgb, ${subColor(nb.subject)} 14%, transparent)`, color: subColor(nb.subject) }, html: icon(SUBJECT_MAP[nb.subject]?.icon || 'notebook') }),
        h('div', { style: { minWidth: 0 } }, h('div', { style: { fontWeight: '650', fontSize: '14px' }, text: nb.title }), h('div', { class: 'tiny muted', text: `${nb.pages.length} page(s)${nb.lessonId ? ' · ' + (LESSON_MAP[nb.lessonId]?.title || '') : ''}` }))),
      last?.data ? h('img', { src: last.data, style: { width: '100%', height: '110px', objectFit: 'cover', borderRadius: '9px', border: '1px solid var(--border)', background: '#fff' } }) : h('div', { class: 'tiny muted', style: { height: '110px', display: 'grid', placeItems: 'center', border: '1px dashed var(--border)', borderRadius: '9px' }, text: 'Page vide' }),
      h('div', { style: { display: 'flex', gap: '6px', marginTop: 'auto' } },
        h('button', { class: 'btn sm pri', text: 'Ouvrir', onclick: () => openNotebook(nb.id) }),
        h('button', { class: 'btn sm', text: 'Renommer', onclick: async () => { const v = await promptDialog({ title: 'Renommer le cahier', value: nb.title }); if (v) { nb.title = v; store.save(); window.dispatchEvent(new Event('studyx:refresh')); } } }),
        h('button', { class: 'btn sm danger', text: 'Supprimer', onclick: async () => { if (await confirmDialog({ title: 'Supprimer le cahier', message: `« ${nb.title} » et ses ${nb.pages.length} page(s) seront supprimés.`, ok: 'Supprimer', danger: true })) { store.state.notebooks = store.state.notebooks.filter(x => x.id !== nb.id); store.save(); window.dispatchEvent(new Event('studyx:refresh')); } } }))));
  }
  wrap.appendChild(grid);
  return wrap;
}

function createNotebook() {
  const title = h('input', { class: 'input', placeholder: 'Ex. Cahier de maths' });
  const subject = h('select', { class: 'input' }, ...SUBJECTS.map(s => h('option', { value: s.id, text: s.name })));
  const lesson = h('select', { class: 'input' }, h('option', { value: '', text: '— aucun —' }), ...LESSONS.map(l => h('option', { value: l.id, text: `${subShort(l.sub)} · ${l.title}` })));
  const m = modal({
    title: 'Nouveau cahier', iconName: 'notebook',
    body: h('div', {}, h('div', { class: 'field' }, h('label', { text: 'Titre' }), title), h('div', { class: 'field' }, h('label', { text: 'Matière' }), subject), h('div', { class: 'field' }, h('label', { text: 'Rattacher à une leçon (facultatif)' }), lesson)),
    footer: [h('button', { class: 'btn ghost', text: 'Annuler', onclick: () => m.close() }), h('button', {
      class: 'btn pri', text: 'Créer', onclick: () => {
        const nb = { id: `nb${Date.now()}`, title: title.value.trim() || 'Cahier', subject: subject.value, lessonId: lesson.value || null, at: Date.now(), pages: [{ id: 'p1', text: '', data: '', bg: 'lines' }] };
        store.state.notebooks.push(nb); store.save(); m.close(); openNotebook(nb.id);
      }
    })],
  });
}

function openNotebook(id) {
  const nb = store.state.notebooks.find(x => x.id === id);
  if (!nb) return toast('Cahier introuvable', 'err');
  let index = 0;
  let tool = 'pen', color = '#1D1D1F', size = 2.5, bg = 'lines';
  const history = [];

  const canvas = h('canvas', { class: 'nb-canvas', style: { touchAction: 'none' } });
  const ctx = canvas.getContext('2d');
  const textArea = h('textarea', { class: 'input nb-text', 'aria-label':'Texte de la page du cahier', placeholder: 'Notes texte, définitions, méthode…', rows: '4' });
  const pageLabel = h('span', { class: 'tiny muted', text: '' });

  const load = () => {
    const p = nb.pages[index];
    textArea.value = p.text || '';
    bg = p.bg || 'lines';
    drawBg();
    if (p.data) { const img = new Image(); img.onload = () => ctx.drawImage(img, 0, 0, canvas.width, canvas.height); img.src = p.data; }
  };
  const drawBg = () => {
    const dpr = Math.min(2, devicePixelRatio || 1);
    const W = canvas.clientWidth, H = canvas.clientHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, W, H);
    if (bg === 'lines') {
      ctx.strokeStyle = 'rgba(10,132,255,.16)'; ctx.lineWidth = 1;
      for (let y = 30; y < H; y += 28) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    } else if (bg === 'grid') {
      ctx.strokeStyle = 'rgba(10,132,255,.12)'; ctx.lineWidth = 1;
      for (let y = 0; y < H; y += 26) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
      for (let x = 0; x < W; x += 26) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    }
    pageLabel.textContent = `Page ${index + 1} / ${nb.pages.length}`;
  };
  const savePage = () => {
    const p = nb.pages[index];
    p.data = canvas.toDataURL('image/png');
    p.text = textArea.value; p.bg = bg;
    store.save();
  };

  let drawing = false, lastPt = null, pressure = 1;
  const pos = (e) => { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left), y: (e.clientY - r.top) }; };
  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    history.push(canvas.toDataURL());
    if (history.length > 12) history.shift();
    drawing = true; pressure=e.pointerType==='pen'?Math.max(.3,e.pressure)*2:1; lastPt = pos(e);
    ctx.beginPath(); ctx.arc(lastPt.x, lastPt.y, size / 2, 0, Math.PI * 2);
    ctx.fillStyle = tool === 'eraser' ? '#FFFFFF' : tool === 'hl' ? hexA(color, .25) : color;
    ctx.fill();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drawing) return;
    const p = pos(e);
    ctx.strokeStyle = tool === 'eraser' ? '#FFFFFF' : tool === 'hl' ? hexA(color, .25) : color;
    pressure=e.pointerType==='pen'?Math.max(.3,e.pressure)*2:1;
    ctx.lineWidth = (tool === 'eraser' ? size * 6 : tool === 'hl' ? size * 5 : size)*pressure;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(lastPt.x, lastPt.y); ctx.lineTo(p.x, p.y); ctx.stroke();
    lastPt = p;
  });
  const finishStroke=()=>{if(drawing){drawing=false;savePage()}};
  canvas.addEventListener('pointerup',finishStroke);
  canvas.addEventListener('pointercancel',finishStroke);

  const undo = () => {
    const prev = history.pop();
    if (!prev) return toast('Rien à annuler', 'warn');
    const img = new Image(); img.onload = () => { ctx.clearRect(0, 0, canvas.width, canvas.height); drawBg(); ctx.drawImage(img, 0, 0, canvas.width, canvas.height); savePage(); }; img.src = prev;
  };

  const toolbar = h('div', { class: 'nb-tools' },
    h('div', { class: 'seg' },
      ...[['pen', 'Stylo'], ['hl', 'Surligneur'], ['eraser', 'Gomme']].map(([k, l]) => h('button', { 'aria-pressed': String(tool === k), text: l, onclick: (e) => { tool = k; [...e.currentTarget.parentNode.children].forEach(b => b.setAttribute('aria-pressed', 'false')); e.currentTarget.setAttribute('aria-pressed', 'true'); } }))),
    h('div', { style: { display: 'flex', gap: '5px' } }, ...['#1D1D1F', '#007AFF', '#FF3B30', '#34C759', '#FF9500'].map(c => h('button', {
      style: { width: '26px', height: '26px', borderRadius: '50%', background: c, border: color === c ? '2px solid var(--text)' : '1px solid var(--border)' }, 'aria-label': c, onclick: (e) => { color = c; [...e.currentTarget.parentNode.children].forEach(b => b.style.border = '1px solid var(--border)'); e.currentTarget.style.border = '2px solid var(--text)'; } }))),
    h('button', { class: 'chip', html: `${ico('undo')}<span>Annuler</span>`, onclick: undo }),
    h('div', { class: 'seg' }, ...[['lines', 'Lignes'], ['grid', 'Quadrillage'], ['blank', 'Libre']].map(([k, l]) => h('button', { 'aria-pressed': String(bg === k), text: l, onclick: (e) => { bg = k; [...e.currentTarget.parentNode.children].forEach(b => b.setAttribute('aria-pressed', 'false')); e.currentTarget.setAttribute('aria-pressed', 'true'); drawBg(); savePage(); } }))),
    h('button', { class: 'chip', html: `${ico('trash')}<span>Effacer la page</span>`, onclick: async () => { if (await confirmDialog({ title: 'Effacer la page', message: 'Le dessin de cette page sera effacé (le texte est conservé).', ok: 'Effacer' })) { nb.pages[index].data = ''; drawBg(); savePage(); } } }));

  const m = modal({
    title: nb.title, iconName: 'notebook', wide: true,
    body: h('div', {},
      toolbar,
      h('div', { style: { marginTop: '10px', position: 'relative' } }, canvas),
      h('div', { style: { marginTop: '10px' } }, textArea)),
    footer: [
      h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', marginRight: 'auto' } },
        h('button', { class: 'icon-btn', html: ico('chevron-left'), onclick: () => { savePage(); if (index > 0) { index--; load(); } } }),
        pageLabel,
        h('button', { class: 'icon-btn', html: ico('chevron-right'), onclick: () => { savePage(); if (index < nb.pages.length - 1) { index++; load(); } } }),
        h('button', { class: 'chip', html: `${ico('plus')}<span>Page</span>`, onclick: () => { savePage(); nb.pages.push({ id: `p${Date.now()}`, text: '', data: '', bg }); index = nb.pages.length - 1; store.save(); drawBg(); textArea.value = ''; } })),
      h('button', { class: 'btn', text: 'Exporter PNG', onclick: () => { savePage(); const a = document.createElement('a'); a.href = canvas.toDataURL('image/png'); a.download = `${nb.title.replace(/\s+/g, '-')}-p${index + 1}.png`; a.click(); } }),
      h('button', { class: 'btn', text: 'Exporter JSON', onclick: () => download(`${nb.title.replace(/\s+/g, '-')}.json`, JSON.stringify(nb, null, 2)) }),
      h('button', { class: 'btn pri', text: 'Terminer', onclick: () => { savePage(); m.close(); window.dispatchEvent(new Event('studyx:refresh')); } }),
    ],
    onClose: ()=>{savePage();window.removeEventListener('resize',resizeNotebook)},
  });
  textArea.addEventListener('input', () => { nb.pages[index].text = textArea.value; store.save(); });
  textArea.addEventListener('blur', savePage);
  setTimeout(() => { if(canvas.isConnected)load(); }, 40);
  function resizeNotebook(){if(document.body.contains(canvas)){const d=nb.pages[index].data;drawBg();if(d){const img=new Image();img.onload=()=>ctx.drawImage(img,0,0,canvas.width,canvas.height);img.src=d}}}
  window.addEventListener('resize',resizeNotebook);
}
function hexA(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}
