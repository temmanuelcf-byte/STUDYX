/* STUDYX — matières, bibliothèque, leçon (cours · fiche · express · carte · flashcards · QCM · exercices) */
import { h, ico, clear, esc, toast, popover, download, fmtMin, timeAgo, debounce } from '../core/ui.js';
import { icon } from '../core/icons.js';
import { store } from '../core/store.js';
import {
  LESSONS, LESSON_MAP, SUBJECTS, SUBJECT_MAP, LESSONS_BY_SUBJECT, THEMES,
  mapsOfLesson, getMap, subColor, subShort, subName, FC_BY_LESSON, contentStats,
} from '../data/index.js';
import { tex } from '../core/mathx.js';
import { lessonBank, bankStats, isCorrect } from '../gen/quiz.js';
import { thumbnail } from '../core/mindmap.js';
import { pageHeader, subBadge, emptyState, lessonRow, ring, sectionTitle } from './common.js';
import { navigate } from '../main.js';

/* =======================================================================
   MATIÈRES
   ======================================================================= */
export function subjectsView() {
  const root = h('div', { class: 'view' });
  root.dataset.title = 'Matières';
  root.appendChild(pageHeader({
    title: 'Matières',
    iconName: 'layers',
    subtitle: `${SUBJECTS.length} matières · ${LESSONS.length} leçons · ${contentStats().maps} cartes mentales. Chaque leçon réunit cours, fiches, cartes, flashcards, QCM et exercices corrigés.`,
  }));
  const grid = h('div', { class: 'grid-auto lg' });
  for (const s of SUBJECTS) {
    const lessons = LESSONS_BY_SUBJECT[s.id] || [];
    const read = lessons.filter(l => store.state.progress[l.id]?.read).length;
    const cards = getMap ? 0 : 0;
    const pct = Math.round((read / Math.max(1, lessons.length)) * 100);
    grid.appendChild(h('a', {
      class: 'card hover', href: `#/bibliotheque?sub=${s.id}`, dataset: { sub: s.id },
      style: { display: 'block', padding: '18px', overflow: 'hidden' }
    },
      h('div', {
        style: {
          position: 'absolute', inset: '0 0 auto 0', height: '4px',
          background: `linear-gradient(90deg, ${s.color}, color-mix(in srgb, ${s.color} 30%, transparent))`
        }
      }),
      h('div', { style: { display: 'flex', alignItems: 'center', gap: '11px', marginBottom: '12px' } },
        h('span', { class: 'sub-ico', style: { width: '40px', height: '40px', borderRadius: '11px', background: `color-mix(in srgb, ${s.color} 14%, transparent)`, color: s.color }, html: icon(s.icon) }),
        h('div', { style: { flex: 1, minWidth: 0 } },
          h('div', { style: { fontWeight: '700', fontSize: '16px', letterSpacing: '-.02em' }, text: s.name }),
          h('div', { class: 'tiny muted', text: `${lessons.length} leçons · ${(THEMES[s.id] || []).length} thèmes` })),
        ring(pct, 42)),
      h('div', { class: 'chips' },
        ...((THEMES[s.id] || []).slice(0, 3).map(t => h('span', { class: 'chip', style: { height: '24px', fontSize: '11px' }, text: t }))),
        (THEMES[s.id] || []).length > 3 ? h('span', { class: 'chip', style: { height: '24px', fontSize: '11px' }, text: `+${THEMES[s.id].length - 3}` }) : null)));
  }
  root.appendChild(grid);
  return root;
}

/* =======================================================================
   BIBLIOTHÈQUE
   ======================================================================= */
export function libraryView({ mode = 'all' } = {}) {
  const root = h('div', { class: 'view' });
  const params = new URLSearchParams((location.hash.split('?')[1] || ''));
  let sub = params.get('sub') || '';
  let view = 'shelf';
  let query = '';

  const titles = { all: 'Bibliothèque', cours: 'Cours', fiches: 'Fiches de révision', exercices: 'Exercices corrigés', examens: 'Examens blancs' };
  root.dataset.title = titles[mode];

  root.appendChild(pageHeader({
    title: titles[mode],
    iconName: 'library',
    subtitle: 'Chaque matière est une étagère ; chaque leçon un ouvrage complet.',
    actions: [
      h('a', { class: 'btn', href: '#/matieres', html: `${ico('layers')}<span>Par matière</span>` }),
    ],
  }));

  const search = h('input', { class: 'input', placeholder: 'Filtrer les leçons…', style: { maxWidth: '280px' } });
  const bar = h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center', marginBottom: '16px' } },
    search,
    h('div', { class: 'seg' },
      h('button', { 'aria-pressed': 'true', title: 'Étagère', html: ico('library'), onclick: (e) => setView(e, 'shelf') }),
      h('button', { title: 'Grille', html: ico('grid'), onclick: (e) => setView(e, 'grid') }),
      h('button', { title: 'Liste', html: ico('list'), onclick: (e) => setView(e, 'list') }),
      h('button', { title: 'Compact', html: ico('columns'), onclick: (e) => setView(e, 'compact') })),
    h('div', { class: 'chips' },
      h('button', { class: `chip${!sub ? ' on' : ''}`, text: 'Toutes', onclick: (e) => { sub = ''; markChips(e); draw(); } }),
      ...SUBJECTS.map(s => h('button', {
        class: `chip${sub === s.id ? ' on' : ''}`, dataset: { sub: s.id }, text: s.short,
        onclick: (e) => { sub = s.id; markChips(e); draw(); }
      }))));
  root.appendChild(bar);

  const content = h('div', {});
  root.appendChild(content);

  function markChips(e) {
    [...e.currentTarget.parentNode.children].forEach(c => c.classList.remove('on'));
    e.currentTarget.classList.add('on');
  }
  function setView(e, v) {
    view = v;
    [...e.currentTarget.parentNode.children].forEach(b => b.setAttribute('aria-pressed', 'false'));
    e.currentTarget.setAttribute('aria-pressed', 'true');
    draw();
  }

  function draw() {
    clear(content);
    const q = query.toLowerCase();
    if(mode==='all'&&(!sub||sub==='svt')&&(!q||'svt seconde 2de bordas baude jusserand 2019 manuel'.includes(q))){
      content.appendChild(h('section',{class:'card',style:{padding:'20px',marginBottom:'24px'},'aria-label':'Manuel de SVT'},
        h('span',{class:'tiny muted',text:'MANUEL SCOLAIRE · SVT'}),h('h2',{text:'SVT 2de — Bordas, édition 2019'}),
        h('p',{class:'muted',text:'Collection Baude et Jusserand. Retrouve la présentation et le feuilletage officiels. Les pages complètes ne sont pas encore importées dans STUDYX.'}),
        h('div',{class:'chips'},h('a',{class:'btn',href:'https://www.editions-bordas.fr/ouvrage/baudejusserand-svt-2de-manuel-de-leleve-ed-2019-9782047336762.html',target:'_blank',rel:'noopener noreferrer',text:'Consulter chez Bordas'}),
          h('a',{class:'btn',href:'https://svtlycee.editions-bordas.fr/',target:'_blank',rel:'noopener noreferrer',text:'Ressources officielles'}),
          h('a',{class:'btn',href:'#/ia/documents',text:'Importer mon PDF'}))));
    }

    const list = LESSONS.filter(l => (!sub || l.sub === sub) && (!q || l.title.toLowerCase().includes(q) || l.theme.toLowerCase().includes(q)));

    if (view === 'shelf' && !q) {
      /* étagère par matière */
      for (const s of SUBJECTS) {
        if (sub && s.id !== sub) continue;
        const lessons = list.filter(l => l.sub === s.id);
        if (!lessons.length) continue;
        const shelf = h('div', { style: { marginBottom: '26px' } });
        shelf.appendChild(h('div', { style: { display: 'flex', alignItems: 'center', gap: '9px', marginBottom: '10px' } },
          h('span', { class: 'sub-ico', style: { background: `color-mix(in srgb, ${s.color} 14%, transparent)`, color: s.color }, html: icon(s.icon) }),
          h('h2', { style: { fontSize: '17px', fontWeight: '700', letterSpacing: '-.02em' }, text: s.name }),
          h('span', { class: 'tiny muted', text: `${lessons.length} leçons` }),
          h('a', { href: `#/cartes?sub=${s.id}`, class: 'tiny', style: { marginLeft: 'auto', fontWeight: '600' }, text: 'Cartes mentales →' })));
        const row = h('div', { style: { display: 'flex', gap: '12px', overflowX: 'auto', paddingBottom: '10px', scrollbarWidth: 'thin' } });
        for (const l of lessons) row.appendChild(bookCover(l, s));
        shelf.appendChild(row);
        /* étagère */
        shelf.appendChild(h('div', { style: { height: '6px', borderRadius: '3px', background: 'linear-gradient(180deg, var(--border-strong), transparent)', marginTop: '-2px' } }));
        content.appendChild(shelf);
      }
    } else if (view === 'list' || view === 'compact') {
      content.appendChild(h('div', { class: 'list' }, ...list.map(l => lessonRow(l))));
    } else {
      content.appendChild(h('div', { class: 'grid-auto' }, ...list.map(l => {
        const s = SUBJECT_MAP[l.sub];
        return h('a', { class: 'card hover', href: `#/lecon/${l.id}`, dataset: { sub: l.sub } },
          h('div', { style: { display: 'flex', gap: '10px', alignItems: 'flex-start', marginBottom: '8px' } },
            h('span', { class: 'sub-ico', style: { background: `color-mix(in srgb, ${s.color} 14%, transparent)`, color: s.color }, html: icon(s.icon) }),
            h('div', { style: { flex: 1, minWidth: 0 } },
              h('div', { style: { fontWeight: '650', fontSize: '13.5px', lineHeight: 1.3 }, text: l.title }),
              h('div', { class: 'tiny muted', text: `${s.short} · ${l.theme}` }))),
          h('div', { class: 'bar' }, h('i', { style: { width: `${store.lessonPercent(l.id)}%`, background: s.color } })),
          h('div', { style: { display: 'flex', justifyContent: 'space-between', marginTop: '7px' } },
            h('span', { class: 'tiny muted', text: `${l.notions.length} notions` }),
            h('span', { class: 'tiny muted', text: `${bankStats(l.id).total} QCM` })));
      })));
    }
    if (!content.children.length) content.appendChild(emptyState({ icon: 'library', title: 'Aucune leçon', text: 'Modifie le filtre ou la recherche.' }));
  }
  search.addEventListener('input', debounce(() => { query = search.value; draw(); }, 120));
  draw();
  return root;
}

function bookCover(l, s) {
  const pct = store.lessonPercent(l.id);
  const maps = mapsOfLesson(l.id).length;
  return h('a', {
    href: `#/lecon/${l.id}`,
    style: { flex: '0 0 132px', width: '132px', textDecoration: 'none', color: 'inherit' },
  },
    h('div', {
      style: {
        height: '172px', borderRadius: '10px', position: 'relative', overflow: 'hidden',
        background: `linear-gradient(155deg, ${s.color} 0%, color-mix(in srgb, ${s.color} 62%, #000) 100%)`,
        boxShadow: '0 8px 20px -10px rgba(0,0,0,.5), inset 1px 0 0 rgba(255,255,255,.18)',
        padding: '12px 11px', display: 'flex', flexDirection: 'column', color: '#fff',
      }
    },
      h('div', { style: { fontSize: '9px', fontWeight: '700', letterSpacing: '.06em', textTransform: 'uppercase', opacity: .8 }, text: s.short }),
      h('div', { style: { marginTop: '6px', fontSize: '13px', fontWeight: '700', lineHeight: 1.25, letterSpacing: '-.01em', display: '-webkit-box', WebkitLineClamp: '4', WebkitBoxOrient: 'vertical', overflow: 'hidden' }, text: l.title }),
      h('div', { style: { marginTop: 'auto', display: 'flex', alignItems: 'center', gap: '5px', fontSize: '9px', opacity: .9 } },
        h('span', { html: icon('mindmap') }), h('span', { text: `${maps} carte${maps > 1 ? 's' : ''}` })),
      h('div', { style: { height: '3px', borderRadius: '2px', background: 'rgba(255,255,255,.25)', marginTop: '7px' } },
        h('i', { style: { display: 'block', height: '100%', width: `${pct}%`, borderRadius: '2px', background: '#fff' } }))),
    h('div', { style: { fontSize: '11.5px', fontWeight: '600', marginTop: '6px', color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }, text: l.title }));
}

/* =======================================================================
   LEÇON
   ======================================================================= */
export function lessonView(lessonId) {
  const lesson = LESSON_MAP[lessonId];
  if (!lesson) return h('div', { class: 'view' }, emptyState({ icon: 'info', title: 'Leçon introuvable', action: h('a', { class: 'btn pri', href: '#/bibliotheque', text: 'Bibliothèque' }) }));
  const s = SUBJECT_MAP[lesson.sub];
  const params = new URLSearchParams((location.hash.split('?')[1] || ''));
  let tab = params.get('tab') || 'cours';
  let ficheModel = store.state.ficheModels?.[lesson.id] || 'apple';
  let hideMode = !!store.state.prefs.hideDefsFiche;

  const root = h('div', { class: 'view', dataset: { sub: lesson.sub } });
  root.dataset.title = lesson.title;
  store.touchLesson(lesson.id);
  store.pushHistory({ route: `/lecon/${lesson.id}`, label: lesson.title });

  /* en-tête */
  const pct = store.lessonPercent(lesson.id);
  const head = h('div', { class: 'hero hero-grad', style: { marginBottom: '16px' } },
    h('div', { style: { display: 'flex', gap: '14px', alignItems: 'flex-start', flexWrap: 'wrap' } },
      h('span', { class: 'sub-ico', style: { width: '48px', height: '48px', borderRadius: '13px', background: `color-mix(in srgb, ${s.color} 16%, transparent)`, color: s.color }, html: icon(s.icon) }),
      h('div', { style: { flex: 1, minWidth: '220px' } },
        h('div', { class: 'tiny', style: { fontWeight: '700', textTransform: 'uppercase', letterSpacing: '.05em', color: s.color }, text: `${s.name} · ${lesson.theme}` }),
        h('h1', { style: { fontFamily: 'var(--font-display)', fontSize: 'clamp(22px,2.6vw,28px)', fontWeight: '700', letterSpacing: '-.025em', margin: '2px 0 4px', lineHeight: 1.15 }, text: lesson.title }),
        h('div', { class: 'tiny muted', text: `${lesson.notions.length} notions · ${lesson.formulas.length} formules · ${lesson.errors.length} erreurs types · ${bankStats(lesson.id).total} questions` })),
      h('div', { style: { display: 'flex', gap: '6px', alignItems: 'center' } },
        h('button', {
          class: 'icon-btn', title: 'Favori', html: icon('star'),
          style: { color: store.isFav(`lesson:${lesson.id}`) ? 'var(--warn)' : 'var(--text-3)' },
          onclick: (e) => { const on = store.toggleFav(`lesson:${lesson.id}`); e.currentTarget.style.color = on ? 'var(--warn)' : 'var(--text-3)'; toast(on ? 'Ajouté aux favoris' : 'Retiré des favoris'); }
        }),
        h('button', { class: 'btn sm', 'data-ai-context': lesson.id, html: `${ico('sparkles')}<span>Demander à STUDYX</span>`, title: 'Ouvrir le panneau STUDYX avec cette leçon en contexte' }),
        h('button', { class: 'btn sm', html: `${ico('check')}<span>Lu</span>`, title: 'Marquer la leçon comme lue', onclick: () => { if(!store.state.progress[lesson.id]?.read){store.markRead(lesson.id);store.addXP(10,'lecture');} toast('Leçon marquée comme lue (+10 XP)'); drawTab(); } }),
        h('button', { class: 'icon-btn', title: 'Plus', html: ico('more-horizontal'), onclick: (e) => popover({
          anchor: e.currentTarget, align: 'end', items: [
            { label: 'Exporter la fiche (impression / PDF)', icon: 'share', action: () => window.print() },
            { label: 'Exporter la leçon (JSON)', icon: 'download', action: () => download(`studyx-${lesson.id}.json`, JSON.stringify(lesson, null, 2)) },
            { label: 'Voir la carte mentale', icon: 'mindmap', action: () => { const m = mapsOfLesson(lesson.id)[0]; if (m) navigate(`/carte/${m.id}`); else toast('Pas de carte associée', 'warn'); } },
          ]
        }) }))),
    h('div', { style: { marginTop: '14px', display: 'flex', alignItems: 'center', gap: '10px' } },
      h('div', { class: 'bar', style: { flex: 1 } }, h('i', { style: { width: `${pct}%`, background: s.color } })),
      h('span', { class: 'tiny num', style: { fontWeight: '650' }, text: `${pct} %` })));
  root.appendChild(head);

  /* onglets */
  const tabsDef = [
    ['cours', 'Cours', 'book-open'], ['fiche', 'Fiche', 'file-text'], ['express', 'Fiche express', 'zap'],
    ['cartes', 'Cartes mentales', 'mindmap'], ['flashcards', 'Flashcards', 'cards'], ['qcm', 'QCM', 'check-circle'], ['exercices', 'Exercices', 'pencil'],
  ];
  const tabs = h('div', { class: 'tabs' });
  for (const [id, label, ic] of tabsDef) {
    tabs.appendChild(h('button', {
      'aria-selected': String(tab === id), onclick: () => {
        tab = id;
        [...tabs.children].forEach(b => b.setAttribute('aria-selected', 'false'));
        tabs.children[tabsDef.findIndex(t => t[0] === id)].setAttribute('aria-selected', 'true');
        drawTab();
      }
    }, h('span', { html: icon(ic) }), h('span', { text: label })));
  }
  root.appendChild(tabs);
  const body = h('div', {});
  root.appendChild(body);

  function drawTab() {
    clear(body);
    if (tab === 'cours') body.appendChild(readCours(lesson, s));
    else if (tab === 'fiche') body.appendChild(readFiche(lesson, s));
    else if (tab === 'express') body.appendChild(readExpress(lesson, s));
    else if (tab === 'cartes') body.appendChild(readCartes(lesson, s));
    else if (tab === 'flashcards') body.appendChild(readFlashcards(lesson, s));
    else if (tab === 'qcm') body.appendChild(readQcm(lesson, s));
    else if (tab === 'exercices') body.appendChild(readExercices(lesson, s));
  }

  /* ---------- cours ---------- */
  function readCours(l, s) {
    const wrap = h('div', { class: 'bento' });
    const main = h('div', { class: 'card s8', style: { padding: '24px 26px' } }, h('div', { class: 'reader' },
      h('div', { class: 'def', html: `<b>Objectif de la leçon</b>${esc(l.intro || `Comprendre et maîtriser ${l.title.toLowerCase()}.`)}` }),
      h('h2', { text: 'Notions essentielles' }),
      ...l.notions.map((n, i) => h('div', { style: { marginBottom: '14px' }, id: `notion-${i}` },
        h('h3', { text: `${i + 1}. ${n.t}` }),
        h('p', { text: n.d }))),
      l.formulas.length ? h('h2', { text: 'Formules à connaître' }) : null,
      ...l.formulas.map(f => h('div', { class: 'formula', html: tex(f) })),
      l.methods.length ? h('h2', { text: 'Méthodes' }) : null,
      h('ul', {}, ...l.methods.map(m => h('li', { text: m }))),
      l.examples.length ? h('h2', { text: 'Exemples' }) : null,
      ...l.examples.map(x => h('div', { class: 'def', style: { background: 'var(--card-2)', borderLeftColor: 'var(--text-3)' }, html: `<b style="color:var(--text-2)">Exemple corrigé</b>${esc(x)}` })),
      l.errors.length ? h('h2', { text: 'Erreurs fréquentes' }) : null,
      h('ul', {}, ...l.errors.map(e => h('li', { html: `<b>${esc(e.e)}</b> → ${esc(e.fix)}` }))),
    ));
    const side = h('div', { class: 's4', style: { display: 'flex', flexDirection: 'column', gap: '14px' } });
    side.append(
      h('div', { class: 'card' },
        h('div', { class: 'card-h' }, h('span', { class: 'ico', html: ico('list') }), h('span', { class: 't', text: 'Sommaire' })),
        h('div', { class: 'list' }, ...l.notions.map((n, i) => h('button', {
          class: 'row', style: { padding: '7px 9px', fontSize: '12.5px' },
          onclick: () => {
            const el = document.getElementById(`notion-${i}`);
            el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            el?.animate([{ background: 'var(--accent-soft)' }, { background: 'transparent' }], { duration: 1200 });
          },
        }, h('span', { class: 'grow', text: n.t }))))),
      h('div', { class: 'card' },
        h('div', { class: 'card-h' }, h('span', { class: 'ico', html: ico('sparkles') }), h('span', { class: 't', text: 'S’entraîner' })),
        h('div', { style: { display: 'flex', flexDirection: 'column', gap: '7px' } },
          h('a', { class: 'btn sm block pri', href: `#/qcm/${l.id}`, html: `${ico('check-circle')}<span>QCM de la leçon</span>` }),
          h('button', { class: 'btn sm block', html: `${ico('cards')}<span>Flashcards</span>`, onclick: () => { tab = 'flashcards'; drawTab(); } }),
          h('button', { class: 'btn sm block', html: `${ico('pencil')}<span>Exercices corrigés</span>`, onclick: () => { tab = 'exercices'; drawTab(); } }))),
      h('div', { class: 'card' },
        h('div', { class: 'card-h' }, h('span', { class: 'ico', html: ico('mindmap') }), h('span', { class: 't', text: 'Cartes liées' })),
        h('div', { class: 'list' }, ...mapsOfLesson(l.id).map(m => h('a', { class: 'row', style: { padding: '7px 9px' }, href: `#/carte/${m.id}` },
          h('span', { class: 'grow' }, h('div', { class: 't', style: { fontSize: '12.5px' }, text: m.title }), h('div', { class: 's', text: `${m.nBranches} branches` })))))),
      h('div', { class: 'card' },
        h('div', { class: 'card-h' }, h('span', { class: 'ico', html: ico('check-circle') }), h('span', { class: 't', text: 'Progression' })),
        h('div', { class: 'kv' }, h('span', { class: 'k', text: 'Lu' }), h('span', { class: 'v', text: store.state.progress[l.id]?.read ? 'Oui' : 'Non' })),
        h('div', { class: 'kv' }, h('span', { class: 'k', text: 'Meilleur score QCM' }), h('span', { class: 'v', text: `${store.state.progress[l.id]?.quizBest || 0} %` })),
        h('div', { class: 'kv' }, h('span', { class: 'k', text: 'Cartes révisées' }), h('span', { class: 'v', text: String(store.state.progress[l.id]?.cardsSeen || 0) }))));

    wrap.append(main, side);
    return wrap;
  }

  /* ---------- fiche ---------- */
  function readFiche(l, s) {
    const bar = h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '14px', alignItems: 'center' } },
      h('div', { class: 'seg' }, ...[['apple', 'Apple'], ['cornell', 'Cornell'], ['science', 'Scientifique'], ['compare', 'Comparatif']].map(([k, lab]) =>
        h('button', { 'aria-pressed': String(ficheModel === k), text: lab, onclick: (e) => { ficheModel = k; store.state.ficheModels ||= {}; store.state.ficheModels[l.id] = k; store.save(); drawTab(); } }))),
      h('button', { class: `chip${hideMode ? ' on' : ''}`, html: `${ico('eye-off')}<span>Mode cache-cache</span>`, onclick: () => { hideMode = !hideMode; store.state.prefs.hideDefsFiche = hideMode; store.save(); drawTab(); } }),
      h('button', { class: 'chip', html: `${ico('share')}<span>Imprimer / PDF</span>`, onclick: () => window.print() }));
    const fiche = h('div', { class: `fiche${hideMode ? ' hide-mode' : ''}${ficheModel === 'cornell' ? ' cornell' : ''}` });
    const sections = (col) => [
      h('h3', {}, h('span', { html: icon('target') }), h('span', { text: 'À retenir' })),
      h('ul', {}, ...l.notions.map(n => h('li', { html: `<span class="kw">${esc(n.t)}</span> — ${esc(n.d)}` }))),
      l.formulas.length ? [h('h3', {}, h('span', { html: icon('sigma') }), h('span', { text: 'Formules' })),
      ...l.formulas.map(f => h('div', { class: 'formula', html: tex(f) }))] : null,
      l.methods.length ? [h('h3', {}, h('span', { html: icon('pencil') }), h('span', { text: 'Méthodes' })), h('ul', {}, ...l.methods.map(m => h('li', { text: m })))] : null,
      l.errors.length ? [h('h3', {}, h('span', { html: icon('alert') }), h('span', { text: 'Erreurs à éviter' })),
      h('ul', {}, ...l.errors.map(e => h('li', { html: `<b>${esc(e.e)}</b><br><span class="muted">${esc(e.fix)}</span>` })))] : null,
      l.keywords.length ? [h('h3', {}, h('span', { html: icon('bookmark') }), h('span', { text: 'Mots-clés' })),
      h('div', { class: 'chips' }, ...l.keywords.map(k => h('span', { class: 'chip', style: { height: '24px', fontSize: '11.5px' }, text: k })))] : null,
    ].flat().filter(Boolean);
    if (ficheModel === 'cornell') {
      fiche.append(
        h('div', { class: 'c1' }, h('div', { style: { fontSize: '12px', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-2)', marginBottom: '8px' }, text: 'Mots-clés / questions' }),
          h('div', { class: 'chips' }, ...l.keywords.map(k => h('span', { class: 'chip', style: { height: '24px', fontSize: '11px' }, text: k }))),
          h('div', { style: { marginTop: '12px', fontSize: '12.5px', lineHeight: 1.6, color: 'var(--text-2)' } }, ...l.notions.map(n => h('div', { style: { marginBottom: '6px' }, text: `• ${n.t} ?` })))),
        h('div', { class: 'c2' }, ...sections(l)));
    } else {
      fiche.append(...sections(l));
    }
    if (hideMode) fiche.addEventListener('click', (e) => {
      const target = e.target.closest('li, .formula, p');
      if (target) target.classList.toggle('revealed');
    });
    return h('div', {}, bar, fiche);
  }

  /* ---------- fiche express ---------- */
  function readExpress(l, s) {
    const fiche = h('div', { class: 'fiche', style: { maxWidth: '760px', margin: '0 auto' } },
      h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', paddingBottom: '10px', borderBottom: '2px solid var(--sub, var(--accent))' } },
        h('div', {},
          h('div', { style: { fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '.06em', color: 'var(--sub)' }, text: 'Fiche express' }),
          h('div', { style: { fontSize: '18px', fontWeight: '700', letterSpacing: '-.02em' }, text: l.title })),
        h('span', { class: 'tiny muted', text: `${s.short} · ${l.theme}` })),
      h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px' } },
        h('div', {}, h('h3', { style: { marginTop: 0 } }, h('span', { html: icon('target') }), h('span', { text: 'Définitions' })),
          h('ul', {}, ...l.notions.slice(0, 6).map(n => h('li', { html: `<b>${esc(n.t)}</b> : ${esc(n.d.length > 90 ? n.d.slice(0, 88) + '…' : n.d)}` })))),
        h('div', {},
          l.formulas.length ? h('h3', { style: { marginTop: 0 } }, h('span', { html: icon('sigma') }), h('span', { text: 'Formules' })) : null,
          ...l.formulas.slice(0, 4).map(f => h('div', { class: 'formula', style: { fontSize: '12.5px', padding: '6px 9px' }, html: tex(f) })),
          l.methods.length ? h('h3', {}, h('span', { html: icon('pencil') }), h('span', { text: 'Réflexe' })) : null,
          h('ul', {}, ...l.methods.slice(0, 2).map(m => h('li', { text: m }))),
          l.errors.length ? h('h3', {}, h('span', { html: icon('alert') }), h('span', { text: 'Piège' })) : null,
          h('ul', {}, ...l.errors.slice(0, 2).map(e => h('li', { text: e.e }))))),
      h('div', { style: { marginTop: '14px', display: 'flex', gap: '8px' } },
        h('button', { class: 'btn sm', html: `${ico('share')}<span>Imprimer</span>`, onclick: () => window.print() }),
        h('a', { class: 'btn sm', href: `#/qcm/${l.id}`, html: `${ico('check-circle')}<span>QCM</span>` })));
    return fiche;
  }

  /* ---------- cartes ---------- */
  function readCartes(l, s) {
    const maps = mapsOfLesson(l.id);
    if (!maps.length) return emptyState({ icon: 'mindmap', title: 'Pas de carte associée', text: 'Cette leçon n’a pas encore de carte mentale dédiée.', action: h('a', { class: 'btn', href: '#/cartes', text: 'Voir toutes les cartes' }) });
    return h('div', { class: 'grid-auto' }, ...maps.map(m => h('a', { class: 'card hover', href: `#/carte/${m.id}`, style: { display: 'block', padding: '12px' } },
      thumbnail(m, 'radial'),
      h('div', { style: { fontWeight: '650', fontSize: '13.5px', marginTop: '8px' }, text: m.title }),
      h('div', { class: 'tiny muted', text: `${m.nBranches} branches · ${m.nNodes} nœuds` }),
      h('div', { class: 'chips', style: { marginTop: '7px' } }, ...m.branches.slice(0, 3).map(b => h('span', { class: 'chip', style: { height: '22px', fontSize: '10.5px' }, text: b.name }))))));
  }

  /* ---------- flashcards ---------- */
  function readFlashcards(l, s) {
    const cards = FC_BY_LESSON[l.id] || [];
    return h('div', {},
      h('div', { style: { display: 'flex', gap: '8px', marginBottom: '14px' } },
        h('a', { class: 'btn pri', href: `#/flashcards/${l.id}`, html: `${ico('play')}<span>Réviser ces ${cards.length} cartes</span>` }),
        h('a', { class: 'btn', href: '#/flashcards', text: 'Tous les paquets' })),
      h('div', { class: 'list' }, ...cards.map(c => h('div', { class: 'row', style: { alignItems: 'flex-start' } },
        h('span', { class: 'pill', text: c.type }),
        h('div', { class: 'grow' },
          h('div', { class: 't', html: c.formula ? tex(c.front) : esc(c.front) }),
          h('div', { class: 's', style: { whiteSpace: 'normal' }, text: c.back }))))));
  }

  /* ---------- QCM ---------- */
  function readQcm(l, s) {
    const st = bankStats(l.id);
    return h('div', {},
      h('div', { class: 'bento', style: { marginBottom: '16px' } },
        h('div', { class: 'card s4' }, h('div', { class: 'tiny muted', text: 'Questions disponibles' }), h('div', { style: { fontSize: '28px', fontWeight: '700', letterSpacing: '-.03em' }, text: String(st.total) })),
        h('div', { class: 'card s4' }, h('div', { class: 'tiny muted', text: 'Générées par calcul' }), h('div', { style: { fontSize: '28px', fontWeight: '700', letterSpacing: '-.03em' }, text: String(st.generated) })),
        h('div', { class: 'card s4' }, h('div', { class: 'tiny muted', text: 'Éditoriales (notions)' }), h('div', { style: { fontSize: '28px', fontWeight: '700', letterSpacing: '-.03em' }, text: String(st.editorial) }))),
      h('div', { class: 'card' },
        h('div', { class: 'card-h' }, h('span', { class: 'ico', html: ico('play') }), h('span', { class: 't', text: 'Lancer une session' })),
        h('div', { class: 'chips' },
          ...[5, 10, 20, 50, 100, 500].map(n => h('button', {
            class: 'chip', text: `${n} questions`, disabled: st.total < n ? true : null,
            onclick: () => { sessionStorage.setItem('studyx.quiz.opts', JSON.stringify({ lessonId: l.id, count: n })); navigate('/session-qcm'); }
          }))),
        h('div', { class: 'hr' }),
        h('div', { class: 'tiny muted', style: { lineHeight: 1.7 } },
          h('p', { html: `Répartition par difficulté : ${st.byDiff.map((n, i) => `${n} ${['faciles', 'intermédiaires', 'difficiles', 'expertes'][i]}`).join(' · ')}.` }),
          st.hasGenerator
            ? h('p', { html: `Cette leçon dispose d’un générateur : chaque énoncé est calculé, la réponse vérifiée et la correction détaillée.` })
            : h('p', { html: `Banque éditoriale construite sur les ${l.notions.length} notions de la leçon. Les questions de niveau 500 ne sont pas disponibles pour cette leçon : aucun chiffre n’est gonflé.` }))),
      h('div', { class: 'sec-h' }, h('h2', { text: 'Aperçu de questions' })),
      h('div', { class: 'list' }, ...lessonBank(l.id).slice(0, 5).map((q, i) => h('div', { class: 'row', style: { alignItems: 'flex-start' } },
        h('span', { class: 'pill', text: q.diff }),
        h('div', { class: 'grow' }, h('div', { class: 't', style: { fontSize: '12.5px' }, text: q.prompt }), h('div', { class: 's', text: q.options[q.answer[0]]?.t || '' }))))));
  }

  /* ---------- exercices ---------- */
  function readExercices(l, s) {
    const bank = lessonBank(l.id);
    const ex = bank.filter(q => q.id.startsWith('g_')).slice(0, 8);
    if (!ex.length) return emptyState({ icon: 'pencil', title: 'Pas d’exercice calculé pour cette leçon', text: 'Les exercices corrigés calculés sont disponibles pour les leçons de mathématiques et de physique-chimie.', action: h('a', { class: 'btn', href: `#/qcm/${l.id}`, text: 'Ouvrir les QCM éditoriaux' }) });
    return h('div', { class: 'list' }, ...ex.map((q, i) => {
      const corr = h('div', { class: 'corr', hidden: true, html: `<b>Réponse :</b> ${esc(q.options[q.answer[0]]?.t || '')}<div class="why">${esc(q.explain)}</div>` });
      return h('div', { class: 'card' },
        h('div', { class: 'card-h' }, h('span', { class: 'pill', text: `Exercice ${i + 1}` }), h('span', { class: 'pill', text: q.notion })),
        h('div', { style: { fontSize: '14.5px', fontWeight: '550', lineHeight: 1.5 }, html: esc(q.prompt).replace(/\n/g, '<br>') }),
        corr,
        h('button', { class: 'btn sm', style: { marginTop: '10px' }, text: 'Voir la correction', onclick: (e) => { corr.hidden = !corr.hidden; e.target.textContent = corr.hidden ? 'Voir la correction' : 'Masquer'; } }));
    }));
  }

  drawTab();
  if (tab === 'express') store.markRead(lesson.id);
  return root;
}
