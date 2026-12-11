/* STUDYX — galerie et visualiseur des 200 cartes mentales */
import { h, ico, clear, esc, toast, modal, sheet, popover, download, fmtDateFr, timeAgo, confirmDialog, promptDialog, debounce } from '../core/ui.js';
import { icon } from '../core/icons.js';
import { store } from '../core/store.js';
import { getMaps, getMap, LESSONS, SUBJECT_MAP, subColor, subShort, subName, LESSONS_BY_SUBJECT } from '../data/index.js';
import { buildSVG, thumbnail, layoutMap, LAYOUT_LIST, PASTELS } from '../core/mindmap.js';
import { tex } from '../core/mathx.js';
import { pageHeader, emptyState, subBadge } from './common.js';
import { navigate, openAiPanel } from '../main.js';

/* ---------- état d'apprentissage des cartes (local) ---------- */
function mapState(id) {
  const st = store.state;
  st.mapMeta ||= {};
  st.mapMeta[id] ||= { mastery: 0, lastSeen: 0, fav: false, streak: 0 };
  return st.mapMeta[id];
}
function customMap(id) { return (store.state.customMaps || []).find(m => m.id === id) || null; }
function editedMap(id) {
  const e = store.state.mindmapEdits?.[id];
  const base = getMap(id) || customMap(id);
  if (!e) return base ? structuredClone(base) : null;
  return structuredClone(e);
}
function saveEdit(id, map) {
  store.state.mindmapEdits ||= {};
  store.state.mindmapEdits[id] = structuredClone(map);
  store.save();
}

/* =======================================================================
   GALERIE
   ======================================================================= */
export function mindmapsView() {
  const root = h('div', { class: 'view' });
  root.dataset.title = 'Cartes mentales';
  let query = '', filterSub = '', sort = 'subject', onlyFav = false, onlyReview = false, layoutPreview = 'radial';

  root.appendChild(pageHeader({
    title: 'Cartes mentales',
    iconName: 'mindmap',
    subtitle: `${getMaps().length} cartes interactives préremplies — recherche instantanée sur l’ensemble des branches, sans ouvrir les cartes.`,
    actions: [h('span', { class: 'chip', html: `${ico('layers')}<span>${getMaps().reduce((n, m) => n + m.nNodes, 0)} nœuds</span>` })],
  }));

  const searchInput = h('input', { class: 'input', placeholder: 'Rechercher un titre, une branche, une notion…', 'aria-label': 'Rechercher dans les cartes' });
  const toolbar = h('div', { class: 'card', style: { marginBottom: '16px' } },
    h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' } },
      h('div', { style: { flex: '1 1 240px', position: 'relative' } },
        h('span', { style: { position: 'absolute', left: '9px', top: '9px', color: 'var(--text-3)' }, html: ico('search') }),
        Object.assign(searchInput, { style: { paddingLeft: '32px' } })),
      h('div', { class: 'seg' },
        h('button', { 'aria-pressed': 'true', onclick: (e) => setView(e, 'grid'), html: ico('grid') }),
        h('button', { onclick: (e) => setView(e, 'list'), html: ico('list') })),
      h('button', { class: 'chip', html: `${ico('star')}<span>Favoris</span>`, onclick: (e) => { onlyFav = !onlyFav; e.currentTarget.classList.toggle('on', onlyFav); draw(); } }),
      h('button', { class: 'chip', html: `${ico('brain')}<span>À réviser</span>`, onclick: (e) => { onlyReview = !onlyReview; e.currentTarget.classList.toggle('on', onlyReview); draw(); } }),
      selectSort(), selectLayout()),
    h('div', { class: 'chips', style: { marginTop: '10px' } },
      h('button', { class: 'chip acc', onclick: (e) => { filterSub = ''; [...e.currentTarget.parentNode.children].forEach(c => c.classList.remove('on')); e.currentTarget.classList.add('on'); draw(); }, text: 'Toutes' }),
      ...Object.values(SUBJECT_MAP).map(s => h('button', {
        class: 'chip', dataset: { sub: s.id }, text: s.short,
        onclick: (e) => { filterSub = s.id; [...e.currentTarget.parentNode.children].forEach(c => c.classList.remove('on')); e.currentTarget.classList.add('on'); draw(); }
      }))));

  const grid = h('div', { class: 'grid-auto', id: 'mmGrid' });
  root.append(toolbar, grid);

  function selectSort() {
    const sel = h('select', { class: 'input', style: { width: 'auto' }, 'aria-label': 'Trier' },
      h('option', { value: 'subject', text: 'Par matière' }),
      h('option', { value: 'title', text: 'Par titre' }),
      h('option', { value: 'branches', text: 'Par nombre de branches' }),
      h('option', { value: 'seen', text: 'Dernière consultation' }),
      h('option', { value: 'review', text: 'Prochaine révision' }));
    sel.addEventListener('change', () => { sort = sel.value; draw(); });
    return sel;
  }
  function selectLayout() {
    const sel = h('select', { class: 'input', style: { width: 'auto' }, 'aria-label': 'Modèle d’aperçu' },
      ...Object.entries(LAYOUT_LIST).map(([k, v]) => h('option', { value: k, text: `Aperçu ${v.name.toLowerCase()}` })));
    sel.addEventListener('change', () => { layoutPreview = sel.value; draw(); });
    return sel;
  }
  let viewMode = 'grid';
  function setView(e, m) {
    viewMode = m;
    [...e.target.closest('.seg').children].forEach(b => b.setAttribute('aria-pressed', 'false'));
    e.target.closest('button').setAttribute('aria-pressed', 'true');
    draw();
  }

  const draw = () => {
    const q = query.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    let list = [...getMaps(), ...((store.state.customMaps || []).map(m => ({ ...m, custom: true })))];
    if (filterSub) list = list.filter(m => m.sub === filterSub);
    if (onlyFav) list = list.filter(m => mapState(m.id).fav);
    if (onlyReview) list = list.filter(m => mapState(m.id).mastery < 100);
    if (q) list = list.filter(m =>
      m.title.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(q) ||
      m.branches.some(b => (b.name + ' ' + b.def + ' ' + b.children.map(c => c.raw).join(' ')).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(q)));
    if (sort === 'title') list.sort((a, b) => a.title.localeCompare(b.title, 'fr'));
    else if (sort === 'branches') list.sort((a, b) => b.nBranches - a.nBranches);
    else if (sort === 'seen') list.sort((a, b) => mapState(b.id).lastSeen - mapState(a.id).lastSeen);
    else if (sort === 'review') list.sort((a, b) => mapState(a.id).mastery - mapState(b.id).mastery);
    else list.sort((a, b) => a.id.localeCompare(b.id));

    clear(grid);
    grid.className = viewMode === 'list' ? 'list' : 'grid-auto';
    const count = h('div', { class: 'tiny muted', style: { gridColumn: '1/-1', marginBottom: '-4px' }, text: `${list.length} carte(s)` });
    grid.appendChild(count);
    if (!list.length) { grid.appendChild(emptyState({ icon: 'mindmap', title: 'Aucune carte trouvée', text: 'Modifie la recherche ou les filtres.' })); return; }
    for (const m of list) {
      const meta = mapState(m.id);
      const card = h('a', {
        class: 'card hover', href: `#/carte/${m.id}`, dataset: { sub: m.sub },
        style: { display: 'flex', flexDirection: 'column', gap: '9px', padding: '12px' },
      },
        viewMode === 'list' ? null : thumbnail(editedMap(m.id), layoutPreview),
        h('div', { style: { display: 'flex', alignItems: 'flex-start', gap: '7px' } },
          h('div', { style: { minWidth: 0, flex: 1 } },
            h('div', { style: { fontWeight: '650', fontSize: '13.5px', letterSpacing: '-.01em', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }, text: m.title }),
            h('div', { class: 'tiny muted', style: { marginTop: '1px' }, text: `${m.sub ? subShort(m.sub) : 'STUDIO'} · ${m.nBranches} branches · ${m.nNodes} nœuds` })),
          h('button', {
            class: 'icon-btn', style: { width: '24px', height: '24px', color: meta.fav ? 'var(--warn)' : 'var(--text-3)' },
            'aria-label': meta.fav ? 'Retirer des favoris' : 'Ajouter aux favoris',
            html: icon('star'),
            onclick: (e) => { e.preventDefault(); e.stopPropagation(); const on = store.toggleFav(`map:${m.id}`); meta.fav = on; e.currentTarget.style.color = on ? 'var(--warn)' : 'var(--text-3)'; },
          })),
        h('div', { style: { display: 'flex', alignItems: 'center', gap: '6px', justifyContent: 'space-between' } },
          h('div', { class: 'dots' }, ...[0, 1, 2, 3, 4].map(i => h('i', { class: meta.mastery >= (i + 1) * 20 ? 'on' : '' }))),
          h('span', { class: 'tiny muted', text: meta.lastSeen ? timeAgo(meta.lastSeen) : 'jamais ouverte' })));
      grid.appendChild(card);
    }
  };
  searchInput.addEventListener('input', debounce(() => { query = searchInput.value; draw(); }, 120));
  draw();
  return root;
}

/* =======================================================================
   VISUALISEUR
   ======================================================================= */
export function mindmapViewer(mapId) {
  /* état local */
  const baseMap = editedMap(mapId);
  if (!baseMap) return emptyState({ icon: 'info', title: 'Carte introuvable' });
  const meta = mapState(mapId);
  const prefs = store.state.mapPrefs?.[mapId] || (store.state.mapPrefs ||= {}, store.state.mapPrefs[mapId] = { layout: 'radial' });
  const state = {
    map: baseMap, layout: prefs.layout || 'radial', zoom: 1, tx: 0, ty: 0,
    selected: null, collapsed: new Set(), hideLevel: 0, memMode: false, revealed: new Set(),
    editing: false, undo: [], redo: [], focusBranch: null, theme: 'color',
  };
  /* branche ciblée depuis Spotlight */
  const focus = sessionStorage.getItem('studyx.focusBranch');
  if (focus && focus.startsWith(`${mapId}:`)) { state.selected = focus.split(':')[1]; sessionStorage.removeItem('studyx.focusBranch'); }

  const root = h('div', { style: { height: '100dvh', display: 'flex', flexDirection: 'column', background: 'var(--bg)' } });
  root.dataset.full = '1';
  root.dataset.title = state.map.title;

  const canvasWrap = h('div', { class: 'mm-stagewrap' });
  const stage = h('div', { class: 'mm-stage' });
  const panel = h('aside', { class: 'mm-panel' });
  canvasWrap.append(stage, panel);

  /* ---- barre supérieure ---- */
  const top = h('div', {
    style: {
      height: '54px', flex: '0 0 54px', display: 'flex', alignItems: 'center', gap: '8px', padding: '0 12px',
      borderBottom: '1px solid var(--border)', background: 'var(--sbbg)', backdropFilter: 'blur(20px)', paddingTop: 'env(safe-area-inset-top)', boxSizing: 'content-box'
    }
  });
  root.append(top, canvasWrap);

  function drawTop() {
    clear(top);
    top.append(
      h('button', { class: 'icon-btn', title: 'Retour', html: ico('chevron-left'), onclick: () => history.length > 1 ? history.back() : navigate('/cartes') }),
      h('div', { style: { minWidth: 0, flex: 1 } },
        h('div', { style: { fontWeight: '700', fontSize: '14.5px', letterSpacing: '-.01em', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }, text: state.map.title }),
        h('div', { class: 'tiny muted', text: `${state.map.sub ? subName(state.map.sub) : 'Carte générée par STUDIO'} · ${state.map.nBranches} branches · ${state.map.nNodes} nœuds` })),
      h('div', { class: 'chips no-mobile' },
        h('button', { class: `chip${meta.fav ? ' on' : ''}`, html: `${ico('star')}`, title: 'Favori', onclick: () => { meta.fav = store.toggleFav(`map:${mapId}`); drawTop(); } }),
        h('button', { class: `chip${state.memMode ? ' on' : ''}`, html: `${ico('brain')}<span>Mémorisation</span>`, onclick: () => toggleMemory() }),
        h('button', { class: `chip${state.editing ? ' on' : ''}`, html: `${ico('pen')}<span>Édition</span>`, onclick: () => toggleEdit() }),
        h('button', { class: 'chip', 'data-ai-context': (state.map.lessonId || ''), html: `${ico('sparkles')}<span>STUDYX</span>`, title: 'Demander à STUDYX à propos de cette carte', onclick: () => openAiPanel({ lessonId: state.map.lessonId || null, sub: state.map.sub }) }),
        layoutPicker(),
        h('button', { class: 'chip', html: `${ico('share')}<span>Exporter</span>`, onclick: (e) => exportMenu(e.currentTarget) }),
        h('button', { class: 'icon-btn no-desktop', html: ico('more-horizontal'), onclick: (e) => exportMenu(e.currentTarget) }),
      ));
  }

  function layoutPicker() {
    return h('select', {
      class: 'input', style: { width: 'auto', height: '30px', fontSize: '12.5px' }, 'aria-label': 'Modèle de carte',
      onchange: (e) => { state.layout = e.target.value; prefs.layout = state.layout; store.save(); drawStage(); }
    }, ...Object.entries(LAYOUT_LIST).map(([k, v]) => h('option', { value: k, text: v.name, selected: state.layout === k ? true : null })));
  }

  /* ---- mémoire ---- */
  function toggleMemory() {
    if (state.memMode) { state.hideLevel = 0; state.memMode = false; state.collapsed.clear(); state.revealed.clear(); }
    else { state.memMode = true; state.hideLevel = 2; }
    drawTop(); drawStage(); drawPanel();
  /* première ouverture : on cadre la carte si elle dépasse la zone visible */
  requestAnimationFrame(() => { try { fit(); } catch { /* ignore */ } });
  }
  function setMemLevel(n) {
    state.memMode = true;
    state.hideLevel = n === 1 ? 1 : n === 2 ? 2 : 3;
    state.collapsed = new Set(n === 2 || n === 4 ? state.map.branches.map(b => `${b.id}:kids`) : []);
    state.revealed.clear();
    drawStage(); drawPanel();
  }

  /* ---- édition ---- */
  function toggleEdit() {
    state.editing = !state.editing;
    if (state.editing) toast('Mode édition : clique une branche pour la modifier');
    drawTop(); drawStage(); drawPanel();
  }
  function pushUndo() {
    state.undo.push(JSON.stringify(state.map));
    if (state.undo.length > 40) state.undo.shift();
    state.redo = [];
  }
  function doUndo() {
    if (!state.undo.length) return;
    state.redo.push(JSON.stringify(state.map));
    state.map = JSON.parse(state.undo.pop());
    refresh();
  }
  function doRedo() {
    if (!state.redo.length) return;
    state.undo.push(JSON.stringify(state.map));
    state.map = JSON.parse(state.redo.pop());
    refresh();
  }
  function commit() {
    state.map.nBranches = state.map.branches.length;
    state.map.nNodes = state.map.branches.reduce((n, b) => n + 1 + b.children.length, 0) + 1;
    saveEdit(mapId, state.map);
    refresh();
  }
  function refresh() { drawTop(); drawStage(); drawPanel(); }

  /* ---- scène ---- */
  function drawStage() {
    clear(stage);
    const collapsed = new Set(state.collapsed);
    state.map.branches.forEach(b => { if (state.collapsedBranches?.has(b.id)) collapsed.add(`${b.id}:kids`); });
    const masked = state.hideLevel === 1 ? maskMap(state.map) : state.map;
    const { svg, nodes } = buildSVG(masked, {
      layout: state.layout, collapsed, selected: state.selected, hideLevel: state.hideLevel,
      theme: state.theme,
      onSelect: (n, kind) => {
        if (kind === 'toggle') {
          const key = `${n.branch.id}:kids`;
          state.collapsed.has(key) ? state.collapsed.delete(key) : state.collapsed.add(key);
          drawStage();
          return;
        }
        if (state.memMode && n.level > 0) { state.revealed.add(n.id); drawStage(); drawPanel(); return; }
        if (n.level === 0) { state.selected = null; drawPanel(); drawStage(); return; }
        state.selected = n.id;
        drawPanel(); drawStage();
      },
    });
    /* transformation */
    svg.style.transform = `translate(${state.tx}px, ${state.ty}px) scale(${state.zoom})`;
    stage.appendChild(svg);

    /* mini-carte */
    const mini = h('div', { class: 'mm-mini' });
    const miniSvg = buildSVG(state.map, { layout: state.layout, interactive: false, mini: true }).svg;
    mini.appendChild(miniSvg);
    stage.appendChild(mini);

    /* barre d'outils zoom */
    stage.appendChild(h('div', { class: 'mm-toolbar', style: { position: 'absolute', left: '50%', bottom: '14px', transform: 'translateX(-50%)', zIndex: 6 } },
      h('button', { 'aria-label': 'Zoom arrière', html: ico('zoom-out'), onclick: () => zoomBy(1 / 1.2) }),
      h('span', { class: 'zoom-lvl', text: `${Math.round(state.zoom * 100)} %` }),
      h('button', { 'aria-label': 'Zoom avant', html: ico('zoom-in'), onclick: () => zoomBy(1.2) }),
      h('button', { 'aria-label': 'Recentrer', html: ico('focus'), onclick: () => { state.zoom = 1; state.tx = 0; state.ty = 0; drawStage(); } }),
      h('button', { 'aria-label': 'Ajuster', html: ico('maximize'), onclick: () => fit() }),
      h('button', { 'aria-label': 'Déplier tout', html: ico('chevrons-up-down'), onclick: () => { state.collapsed.clear(); drawStage(); } }),
    ));

    if (state.editing) {
      stage.appendChild(h('div', {
        class: 'mm-toolbar', style: { position: 'absolute', right: '14px', top: '14px', zIndex: 6 },
      },
        h('button', { title: 'Ajouter une branche', html: ico('plus'), onclick: addBranch }),
        h('button', { title: 'Annuler', html: ico('rotate-ccw'), onclick: doUndo }),
        h('button', { title: 'Rétablir', html: ico('rotate-cw'), onclick: doRedo }),
        h('button', { title: 'Enregistrer', html: ico('check'), onclick: () => { commit(); toast('Carte enregistrée'); } }),
        h('button', { title: 'Réinitialiser', html: ico('refresh'), onclick: async () => { if (await confirmDialog({ title: 'Réinitialiser', message: 'Revenir à la version d’origine de cette carte ?', ok: 'Réinitialiser', danger: true })) { delete store.state.mindmapEdits[mapId]; store.save(); state.map = getMap(mapId); refresh(); } } })
      ));
    }

    if (state.memMode) {
      stage.appendChild(h('div', {
        class: 'mm-toolbar', style: { position: 'absolute', left: '14px', top: '14px', zIndex: 6, padding: '6px 10px', gap: '6px', display: 'flex', alignItems: 'center' }
      },
        h('span', { class: 'tiny', style: { fontWeight: '650' }, text: 'Niveau' }),
        ...[1, 2, 3, 4].map(n => h('button', {
          class: 'chip', style: { height: '24px', fontSize: '11.5px', background: (state.hideLevel === (n <= 2 ? n : 3) && (n !== 4 || state.collapsed.size)) ? 'var(--accent)' : '', color: '' },
          text: ['Facile', 'Interm.', 'Difficile', 'Expert'][n - 1],
          onclick: () => setMemLevel(n),
        })),
        h('span', { class: 'tiny muted', text: `${state.revealed.size} révélé(s)` })));
    }

    bindPanZoom(stage, svg);
    if (state.selected) centerOn(state.selected);
  }

  function maskMap(map) {
    const m = structuredClone(map);
    m.branches.forEach(b => b.children.forEach(c => {
      const words = c.d.split(' ');
      c.d = words.map((w, i) => i % 2 === 1 && w.length > 3 ? '▁'.repeat(Math.min(6, w.length)) : w).join(' ');
    }));
    return m;
  }

  function zoomBy(f) { state.zoom = Math.max(0.25, Math.min(2.5, state.zoom * f)); drawStage(); }
  /** Ajuste réellement la carte à la zone visible (ne grossit jamais au-delà de 100 %). */
  function fit({ up = false } = {}) {
    const svg = stage.querySelector('.mm-svg');
    const rect = stage.getBoundingClientRect();
    if (!svg || !rect.width || !rect.height) { state.zoom = 1; state.tx = 0; state.ty = 0; drawStage(); return; }
    const vb = svg.viewBox.baseVal;
    const z = Math.min(2.5, Math.min(rect.width / vb.width, rect.height / vb.height) * 0.96);
    state.zoom = Math.max(0.25, up ? z : Math.min(1, z));
    state.tx = rect.width / 2 - (vb.x + vb.width / 2) * state.zoom;
    state.ty = rect.height / 2 - (vb.y + vb.height / 2) * state.zoom;
    drawStage();
  }
  function centerOn(nodeId) {
    const svg = stage.querySelector('.mm-svg');
    if (!svg) return;
    const g = [...svg.querySelectorAll('.mm-node')].find(n => n.dataset.id === nodeId);
    if (!g) return;
    const box = g.getBBox();
    const rect = stage.getBoundingClientRect();
    state.tx = rect.width / 2 - (box.x + box.width / 2) * state.zoom;
    state.ty = rect.height / 2 - (box.y + box.height / 2) * state.zoom;
    svg.style.transform = `translate(${state.tx}px, ${state.ty}px) scale(${state.zoom})`;
    upMiniViewport(box);
  }
  function upMiniViewport(box) {
    const mini = stage.querySelector('.mm-mini');
    if (!mini) return;
    let vp = mini.querySelector('.vp');
    if (!vp) {
      vp = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      vp.setAttribute('class', 'vp'); vp.setAttribute('fill', 'none'); vp.setAttribute('stroke', 'var(--accent)');
      vp.setAttribute('stroke-width', '2'); vp.setAttribute('vector-effect', 'non-scaling-stroke');
      mini.querySelector('svg')?.appendChild(vp);
    }
    vp.setAttribute('x', box.x); vp.setAttribute('y', box.y);
    vp.setAttribute('width', box.width); vp.setAttribute('height', box.height);
  }

  function bindPanZoom(stage, svg) {
    let dragging = false, sx = 0, sy = 0, ox = 0, oy = 0, pinch = null;
    const pts = new Map();
    stage.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.mm-toolbar') || e.target.closest('.mm-mini')) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 2) {
        const [a, b] = [...pts.values()];
        pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: state.zoom };
        return;
      }
      dragging = true; sx = e.clientX; sy = e.clientY; ox = state.tx; oy = state.ty;
      stage.classList.add('grabbing');
      stage.setPointerCapture?.(e.pointerId);
    });
    stage.addEventListener('pointermove', (e) => {
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 2 && pinch) {
        const [a, b] = [...pts.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        state.zoom = Math.max(0.25, Math.min(2.5, pinch.z * (d / pinch.d)));
        svg.style.transform = `translate(${state.tx}px,${state.ty}px) scale(${state.zoom})`;
        return;
      }
      if (!dragging) return;
      state.tx = ox + (e.clientX - sx); state.ty = oy + (e.clientY - sy);
      svg.style.transform = `translate(${state.tx}px, ${state.ty}px) scale(${state.zoom})`;
    });
    const end = (e) => {
      pts.delete(e.pointerId);
      if (pts.size < 2) pinch = null;
      dragging = false; stage.classList.remove('grabbing');
    };
    stage.addEventListener('pointerup', end);
    stage.addEventListener('pointercancel', end);
    stage.addEventListener('wheel', (e) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      zoomBy(e.deltaY < 0 ? 1.12 : 1 / 1.12);
    }, { passive: false });
    stage.addEventListener('dblclick', () => fit());
  }

  /* ---- panneau latéral ---- */
  function drawPanel() {
    clear(panel);
    const node = state.selected ? findNode(state.selected) : null;
    panel.appendChild(h('div', { class: 'mm-panel-h' },
      h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px' } },
        h('span', { class: 'sub-ico', style: { background: `color-mix(in srgb, ${subColor(state.map.sub)} 14%, transparent)`, color: subColor(state.map.sub) }, html: icon(SUBJECT_MAP[state.map.sub]?.icon) }),
        h('div', { style: { flex: 1, minWidth: 0 } },
          h('div', { style: { fontWeight: '650', fontSize: '13.5px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }, text: node ? (node.name || node.t || 'Sous-branche') : 'Nœud central' }),
          h('div', { class: 'tiny muted', text: node ? `${node.children?.length ?? 0} sous-élément(s)` : state.map.center })),
        h('button', { class: 'icon-btn', 'aria-label': 'Fermer le panneau', html: ico('x'), onclick: () => { state.selected = null; drawPanel(); drawStage(); } }))));

    const body = h('div', { class: 'mm-panel-b' });
    panel.appendChild(body);

    if (!node) {
      body.appendChild(h('p', { class: 'tiny muted', text: 'Sélectionne une branche pour afficher sa définition, ses exemples et les ressources liées. Pince à deux doigts pour zoomer, glisse pour déplacer.' }));
      const lesson = LESSONS.find(l => (Array.isArray(l.map) ? l.map : [l.map]).includes(mapId));
      if (lesson) body.appendChild(h('a', { class: 'btn sm block', style: { marginTop: '10px' }, href: `#/lecon/${lesson.id}`, html: `${ico('book-open')}<span>Leçon : ${esc(lesson.title)}</span>` }));
      body.appendChild(h('div', { class: 'hr' }));
      body.appendChild(field('Branches', state.map.branches.map(b => b.name).join(' · ')));
      body.appendChild(field('Modèle', LAYOUT_LIST[state.layout]?.name || state.layout));
      return;
    }

    body.appendChild(field('Branche', node.name || node.t));
    if (node.def) body.appendChild(field('Définition', node.def));
    if (node.d) body.appendChild(field('Explication', node.d));
    if (node.children?.length) {
      body.appendChild(field('Sous-éléments', null, h('div', { class: 'list' },
        ...node.children.map(c => h('div', { style: { padding: '7px 9px', background: 'var(--card-2)', borderRadius: '8px', fontSize: '12.5px', lineHeight: 1.45 } },
          c.t ? h('b', { text: c.t + ' — ' }) : null, c.d)))));
    }
    if (node.branch?.def && !node.def) body.appendChild(field('Branche parente', node.branch.def));

    /* ressource liée */
    const lesson = LESSONS.find(l => (Array.isArray(l.map) ? l.map : [l.map]).includes(mapId));
    const actions = h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '6px' } },
      h('button', { class: 'btn sm', html: `${ico('volume')}<span>Écouter</span>`, onclick: () => speak(node) }),
      h('button', { class: 'btn sm', html: `${ico('cards')}<span>Flashcard</span>`, onclick: () => quickFlashcard(node) }),
      lesson ? h('a', { class: 'btn sm', href: `#/lecon/${lesson.id}?tab=cours`, html: `${ico('book-open')}<span>Leçon</span>` }) : null,
      lesson ? h('a', { class: 'btn sm', href: `#/qcm/${lesson.id}`, html: `${ico('check-circle')}<span>QCM</span>` }) : null,
      state.editing ? h('button', { class: 'btn sm danger', html: `${ico('trash')}<span>Supprimer</span>`, onclick: () => deleteSelected() }) : null);
    body.appendChild(actions);

    if (state.editing) {
      body.appendChild(h('div', { class: 'hr' }));
      body.appendChild(h('button', { class: 'btn sm block', style: { marginBottom: '6px' }, html: `${ico('pencil')}<span>Renommer</span>`, onclick: () => renameSelected() }));
      if (node && node.id && node.id !== 'center') body.appendChild(h('button', { class: 'btn sm block', style: { marginBottom: '6px' }, html: `${ico('plus')}<span>Ajouter un sous-élément</span>`, onclick: () => addChild(node) }));
    }
    /* maîtrise */
    body.appendChild(h('div', { class: 'hr' }));
    body.appendChild(h('div', { class: 'mm-field' },
      h('div', { class: 'lb', text: 'Maîtrise de la carte' }),
      h('div', { style: { display: 'flex', gap: '4px', marginTop: '4px' } },
        ...[0, 1, 2, 3, 4].map(i => h('button', {
          class: 'chip', style: { flex: 1, height: '28px', justifyContent: 'center', background: meta.mastery >= (i + 1) * 20 ? 'var(--ok)' : '', color: meta.mastery >= (i + 1) * 20 ? '#fff' : '' },
          text: `${(i + 1) * 20}`, onclick: () => { meta.mastery = (i + 1) * 20; meta.lastSeen = Date.now(); store.save(); toast(`Maîtrise : ${meta.mastery} %`); }
        })))));
  }

  function findNode(id) {
    if (id === 'center') return null;
    const [bId, cId] = id.split(':');
    const b = state.map.branches.find(x => x.id === bId);
    if (!b) return null;
    if (!cId) return { ...b, name: b.name, def: b.def, children: b.children, branch: b, id };
    const c = b.children.find(x => x.id === cId);
    return c ? { ...c, branch: b, id } : null;
  }

  function speak(node) {
    const text = [node.name || node.t, node.def, node.d].filter(Boolean).join('. ');
    if (!('speechSynthesis' in window)) return toast('Synthèse vocale indisponible', 'warn');
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'fr-FR'; u.rate = 0.95;
    speechSynthesis.cancel(); speechSynthesis.speak(u);
    store.addXP(1, 'ecoute');
  }
  function quickFlashcard(node) {
    const front = node.name || node.t;
    const back = node.def || node.d;
    const m = modal({
      title: 'Flashcard', iconName: 'cards',
      body: h('div', { style: { textAlign: 'center', padding: '10px 0' } },
        h('div', { class: 'pill acc', text: 'Recto' }),
        h('div', { style: { fontSize: '19px', fontWeight: '650', margin: '12px 0' }, text: front }),
        h('button', { class: 'btn', text: 'Retourner', onclick: (e) => { e.target.replaceWith(h('div', { style: { textAlign: 'left', background: 'var(--card-2)', padding: '14px', borderRadius: '12px', fontSize: '14px', lineHeight: 1.6 }, text: back })); } })),
      footer: [h('button', { class: 'btn pri', text: 'J’ai compris', onclick: () => { m.close(); store.addXP(2, 'carte'); } })],
    });
  }

  /* édition */
  async function addBranch() {
    const name = await promptDialog({ title: 'Nouvelle branche', label: 'Nom de la branche', placeholder: 'Ex. Applications' });
    if (!name) return;
    pushUndo();
    state.map.branches.push({ id: `b${Date.now().toString(36)}`, name, def: '', children: [] });
    commit();
  }
  async function addChild(node) {
    const label = await promptDialog({ title: 'Sous-élément', label: 'Contenu', placeholder: 'Ex. Méthode : multiplier par le coefficient' });
    if (!label) return;
    pushUndo();
    const b = node.branch || node;
    b.children.push({ id: `c${Date.now().toString(36)}`, t: '', d: label, raw: label });
    commit();
  }
  async function renameSelected() {
    const node = findNode(state.selected);
    if (!node) return;
    const val = await promptDialog({ title: 'Renommer', label: 'Nom', value: node.name || node.t || '' });
    if (!val) return;
    pushUndo();
    const [bId, cId] = state.selected.split(':');
    const b = state.map.branches.find(x => x.id === bId);
    if (!b) return;
    if (cId) { const c = b.children.find(x => x.id === cId); if (c) { c.t = val; c.raw = val; } }
    else b.name = val;
    commit();
  }
  async function deleteSelected() {
    const [bId, cId] = String(state.selected).split(':');
    if (!await confirmDialog({ title: 'Supprimer', message: 'Supprimer définitivement cet élément de la carte ?', ok: 'Supprimer', danger: true })) return;
    pushUndo();
    const b = state.map.branches.find(x => x.id === bId);
    if (!b) return;
    if (cId) b.children = b.children.filter(c => c.id !== cId);
    else state.map.branches = state.map.branches.filter(x => x.id !== bId);
    state.selected = null;
    commit();
  }

  /* export */
  function exportMenu(anchor) {
    popover({
      anchor, align: 'end', items: [
        { head: 'Exporter la carte' },
        { label: 'Image SVG', icon: 'image', action: () => exportSVG() },
        { label: 'Image PNG', icon: 'camera', action: () => exportPNG() },
        { label: 'Données JSON', icon: 'file-text', action: () => exportJSON() },
        { sep: true },
        { label: 'Imprimer / PDF', icon: 'share', action: () => exportPNG(true) },
      ]
    });
  }
  function exportSVG() {
    const { svg } = buildSVG(state.map, { layout: state.layout, interactive: false });
    const blob = new Blob([`<?xml version="1.0"?>\n${svg.outerHTML}`], { type: 'image/svg+xml' });
    download(`studyx-${mapId}.svg`, blob, 'image/svg+xml');
    store.addXP(1, 'export');
  }
  function exportPNG(print = false) {
    const { svg, bounds } = buildSVG(state.map, { layout: state.layout, interactive: false });
    const w = Math.max(800, bounds.w + 120), hgt = Math.max(600, bounds.h + 120);
    svg.setAttribute('width', w); svg.setAttribute('height', hgt);
    svg.style.background = getComputedStyle(document.body).backgroundColor;
    const data = new XMLSerializer().serializeToString(svg);
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = w * 2; c.height = hgt * 2;
      const cx = c.getContext('2d');
      cx.fillStyle = getComputedStyle(document.body).getPropertyValue('--card') || '#fff';
      cx.fillRect(0, 0, c.width, c.height);
      cx.drawImage(img, 0, 0, c.width, c.height);
      c.toBlob((blob) => {
        if (print) { const url = URL.createObjectURL(blob); const w2 = window.open(''); w2.document.write(`<img src="${url}" style="max-width:100%">`); setTimeout(() => w2.print(), 400); }
        else download(`studyx-${mapId}.png`, blob, 'image/png');
      });
    };
    img.onerror = () => toast('Export PNG impossible sur ce navigateur', 'warn');
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(data);
  }
  function exportJSON() {
    download(`studyx-${mapId}.json`, JSON.stringify(state.map, null, 2));
  }

  drawTop(); drawStage(); drawPanel();
  meta.lastSeen = Date.now();
  store.save();
  store.addXP(1, 'carte');
  const lesson = LESSONS.find(l => (Array.isArray(l.map) ? l.map : [l.map]).includes(mapId));
  store.pushHistory({ route: `/carte/${mapId}`, label: state.map.title });
  return root;
}

function field(label, value, node) {
  return h('div', { class: 'mm-field' }, h('div', { class: 'lb', text: label }), node || h('div', { class: 'vl', text: value || '' }));
}
