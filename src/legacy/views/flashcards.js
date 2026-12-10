/* STUDYX — flashcards : paquets, session, répétition espacée */
import { h, ico, clear, esc, toast, fmtMin } from '../core/ui.js';
import { icon } from '../core/icons.js';
import { store } from '../core/store.js';
import { getFlashcards, LESSONS, LESSON_MAP, SUBJECTS, SUBJECT_MAP, subColor, subShort, subName, FC_BY_LESSON, LESSONS_BY_SUBJECT } from '../data/index.js';
import { review, dueCards, deckState, srsLabel } from '../core/srs.js';
import { tex } from '../core/mathx.js';
import { pageHeader, emptyState, subBadge } from './common.js';
import { navigate, mountView } from '../main.js';

export function flashcardsView(deckId) {
  const root = h('div', { class: 'view' });
  root.dataset.title = 'Flashcards';

  const customs = (store.state.customCards || []).map(c => ({ ...c, custom: true }));
  const all = [...getFlashcards(), ...customs];
  const sourceFilter=deckId?.startsWith('source-')?deckId.slice(7):null;
  const subFilter = deckId && SUBJECT_MAP[deckId] ? deckId : null;
  const lessonFilter = deckId && LESSON_MAP[deckId] ? deckId : null;

  if (!deckId) {
    root.appendChild(pageHeader({
      title: 'Flashcards',
      iconName: 'cards',
      subtitle: `${all.length} cartes issues des cours et de tes ajouts personnels. Répétition espacée locale.`,
      actions: [
        h('button', { class: 'btn pri', html: `${ico('play')}<span>Réviser les cartes dues</span>`, onclick: () => startSession(dueCards(all)) }),
      ],
    }));

    const sourceIds=[...new Set(customs.map(c=>c.sourceDocId).filter(Boolean))];
    if(sourceIds.length){root.appendChild(h('h2',{text:'Depuis mes notes'}));root.appendChild(h('div',{class:'grid-auto'},...sourceIds.map(id=>{const cards=customs.filter(c=>c.sourceDocId===id),source=(store.state.ai.documents||[]).find(d=>d.id===id);return h('a',{class:'card hover',href:'#/flashcards/source-'+encodeURIComponent(id)},h('b',{text:source?.name||cards[0].source?.title||'Note personnelle'}),h('p',{text:cards.length+' carte(s) · révisions espacées'}))})));}
    const global = deckState(all);
    root.appendChild(h('div', { class: 'bento', style: { marginBottom: '16px' } },
      h('div', { class: 'card s4' }, stat('Nouvelles', global.fresh, 'sparkles', 'var(--accent)')),
      h('div', { class: 'card s4' }, stat('À revoir', global.due, 'refresh', 'var(--warn)')),
      h('div', { class: 'card s4' }, stat('Maîtrisées', global.mastered, 'check-circle', 'var(--ok)'))));

    root.appendChild(h('div', { class: 'sec-h' }, h('h2', { text: 'Par matière' })));
    const grid = h('div', { class: 'grid-auto' });
    for (const s of SUBJECTS) {
      const cards = all.filter(c => c.sub === s.id);
      if (!cards.length) continue;
      const d = deckState(cards);
      grid.appendChild(h('button', { class: 'card hover', dataset: { sub: s.id }, style: { textAlign: 'left' }, onclick: () => startSession(dueCards(cards).length ? dueCards(cards) : cards, s.name) },
        h('div', { style: { display: 'flex', alignItems: 'center', gap: '9px', marginBottom: '9px' } },
          h('span', { class: 'sub-ico', style: { background: `color-mix(in srgb, ${s.color} 14%, transparent)`, color: s.color }, html: icon(s.icon) }),
          h('div', { style: { flex: 1 } },
            h('div', { style: { fontWeight: '650', fontSize: '14px' }, text: s.name }),
            h('div', { class: 'tiny muted', text: `${cards.length} cartes · ${d.seen} vues` }))),
        h('div', { class: 'bar' }, h('i', { style: { width: `${(d.seen / cards.length) * 100}%`, background: s.color } })),
        h('div', { style: { display: 'flex', justifyContent: 'space-between', marginTop: '7px' } },
          h('span', { class: 'tiny muted', text: `${d.due} à revoir` }),
          h('span', { class: 'tiny', style: { fontWeight: '600', color: s.color }, text: 'Réviser →' }))));
    }
    root.appendChild(grid);

    root.appendChild(h('div', { class: 'sec-h' }, h('h2', { text: 'Par leçon' })));
    const list = h('div', { class: 'grid-auto' });
    for (const l of LESSONS) {
      const cards = [...(FC_BY_LESSON[l.id] || []), ...customs.filter(c => c.lessonId === l.id)];
      if (!cards.length) continue;
      const d = deckState(cards);
      list.appendChild(h('button', { class: 'row', style: { marginBottom: '0' }, dataset: { sub: l.sub }, onclick: () => startSession(cards, l.title) },
        h('span', { class: 'sub-ico', style: { background: `color-mix(in srgb, ${subColor(l.sub)} 14%, transparent)`, color: subColor(l.sub) }, html: icon('cards') }),
        h('div', { class: 'grow' }, h('div', { class: 't', text: l.title }), h('div', { class: 's', text: `${cards.length} cartes · ${d.due} dues` })),
        h('span', { class: 'pill', text: `${d.seen}/${cards.length}` })));
    }
    root.appendChild(list);
    return root;
  }

  /* deck ciblé */
  let cards = sourceFilter?customs.filter(c=>c.sourceDocId===sourceFilter):lessonFilter ? [...(FC_BY_LESSON[lessonFilter] || []),...customs.filter(c=>c.lessonId===lessonFilter)] : all.filter(c => c.sub === subFilter);
  const title = sourceFilter?((store.state.ai.documents||[]).find(d=>d.id===sourceFilter)?.name||'Note personnelle'):lessonFilter ? LESSON_MAP[lessonFilter].title : subName(subFilter);
  root.appendChild(pageHeader({
    title: `Flashcards · ${title}`,
    subtitle: `${cards.length} cartes disponibles`,
    actions: [
      h('button', { class: 'btn pri', html: `${ico('play')}<span>Réviser</span>`, onclick: () => startSession(cards, title) }),
      h('a', { class: 'btn', href: '#/flashcards', text: 'Tous les paquets' }),
    ],
  }));
  if (!cards.length) { root.appendChild(emptyState({ icon: 'cards', title: 'Aucune carte' })); return root; }
  root.appendChild(h('div', { class: 'list' }, ...cards.slice(0, 40).map(c => {
    const s = srsLabel(c.id);
    return h('div', { class: 'row', style: { alignItems: 'flex-start' } },
      h('div', { class: 'grow' },
        h('div', { class: 't', html: c.formula ? tex(c.front) : esc(c.front) }),
        h('div', { class: 's', style: { whiteSpace: 'normal' }, text: c.back })),
      h('span', { class: `pill ${s.tone === 'ok' ? 'ok' : s.tone === 'warn' ? 'warn' : ''}`, text: s.label }));
  })));
  return root;
}

function stat(label, value, ic, color) {
  return h('div', {},
    h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px' } },
      h('span', { class: 'ico', style: { width: '26px', height: '26px', borderRadius: '8px', display: 'grid', placeItems: 'center', background: `color-mix(in srgb, ${color} 14%, transparent)`, color }, html: icon(ic) }),
      h('span', { class: 'tiny muted', text: label })),
    h('div', { style: { fontSize: '26px', fontWeight: '700', letterSpacing: '-.03em', marginTop: '4px' }, text: String(value) }));
}

/* ---------- session de révision ---------- */
export function startSession(cards, label = 'Flashcards') {
  const queue = cards.length ? [...cards] : [];
  if (!queue.length) return toast('Aucune carte à réviser dans ce paquet', 'warn');
  const root = h('div', { style: { display: 'flex', flexDirection: 'column', height: '100dvh' } });
  root.dataset.full = '1';
  root.dataset.title = 'Flashcards';
  let i = 0, flipped = false, correct = 0, seen = 0, startedAt = Date.now();
  const grad = [];

  const top = h('div', { class: 'topbar', style: { position: 'static' } });
  const stage = h('div', { class: 'fc-stage' });
  const grades = h('div', { class: 'fc-grades' });
  root.append(top, stage, grades);

  function drawTop() {
    clear(top);
    top.append(
      h('button', { class: 'icon-btn', html: ico('x'), 'aria-label': 'Quitter', onclick: () => navigate('/flashcards') }),
      h('div', { class: 'quiz-prog', style: { flex: 1 } }, h('i', { style: { width: `${(i / queue.length) * 100}%` } })),
      h('span', { class: 'tiny num', style: { fontWeight: '650' }, text: `${Math.min(i + 1, queue.length)} / ${queue.length}` }));
  }

  function drawCard() {
    clear(stage); clear(grades); drawTop();
    if (i >= queue.length) return drawEnd();
    const c = queue[i];
    flipped = false;
    const card = h('div', { class: 'fc-card', role: 'button', tabindex: '0', 'aria-label': 'Retourner la carte', onclick: () => flip() , onkeydown: (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); flip(); } } },
      h('div', { class: 'fc-face' },
        c.formula ? h('div', { style: { fontSize: '24px' }, html: tex(c.front) }) : h('div', { html: esc(c.front) }),
        h('div', { class: 'tiny muted', style: { marginTop: '14px', fontWeight: 400 }, text: 'Toucher pour retourner' })),
      h('div', { class: 'fc-face back' },
        h('div', { html: c.formula ? tex(c.back) : esc(c.back) }),
        h('div', { style: { display: 'flex', gap: '8px', marginTop: '16px', flexWrap: 'wrap' } },
          c.sourceDocId&&(store.state.ai.documents||[]).some(d=>d.id===c.sourceDocId)?h('a',{class:'chip',href:(store.state.ai.documents||[]).find(d=>d.id===c.sourceDocId)?.origin==='drive-sync'?'#/bibliotheque/'+(store.state.ai.documents||[]).find(d=>d.id===c.sourceDocId).bookId:'#/scanner?note='+encodeURIComponent(c.sourceDocId),text:'Relire ma note',onclick:e=>e.stopPropagation()}):null,
          c.lessonId ? h('a', { class: 'chip', href: `#/lecon/${c.lessonId}`, onclick: (e) => e.stopPropagation(), text: 'Ouvrir la leçon' }) : null,
          h('span', { class: 'chip', text: c.type }))));
    stage.appendChild(card);
    grades.appendChild(h('div', { class: 'tiny muted', style: { width: '100%', textAlign: 'center', marginBottom: '4px' }, text: 'Évalue ta maîtrise pour planifier la prochaine révision' }));
    const gs = [
      { g: 0, l: 'À revoir', c: 'g0' }, { g: 1, l: 'Difficile', c: 'g1' }, { g: 2, l: 'Bien', c: 'g2' }, { g: 3, l: 'Facile', c: 'g3' },
    ];
    for (const g of gs) {
      grades.appendChild(h('button', {
        class: g.c, disabled: !flipped ? true : null,
        onclick: () => { if (!flipped) return; review(c.id, g.g); seen++; if (g.g >= 2) correct++; grad.push(g.g); if(c.lessonId){const p = store.lessonProg(c.lessonId); p.cardsSeen = (p.cardsSeen || 0) + 1;} store.save(); store.emit('srs'); i++; drawCard(); }
      }, h('span', { text: g.l }), h('small', { text: g.g === 0 ? '10 min' : g.g === 1 ? '≈ 1 j' : g.g === 2 ? '≈ quelques jours' : '≈ 1 semaine+' })));
    }
    grades.appendChild(h('button', {
      class: 'btn ghost', style: { maxWidth: '120px' }, text: 'Passer', onclick: () => { i++; drawCard(); }
    }));
  }
  function flip() { flipped = !flipped; stage.querySelector('.fc-card')?.classList.toggle('flip', flipped); [...grades.querySelectorAll('button')].forEach(b => { if (!b.classList.contains('ghost')) b.disabled = !flipped; }); }

  function drawEnd() {
    const time = Math.round((Date.now() - startedAt) / 1000);
    clear(stage); clear(grades); clear(top);
    stage.style.display = 'block';
    stage.appendChild(h('div', { class: 'qcard', style: { maxWidth: '520px', margin: '30px auto', textAlign: 'center' } },
      h('div', { style: { fontSize: '15px', fontWeight: '650', color: 'var(--text-2)' }, text: 'Révision terminée' }),
      h('div', { style: { fontSize: '42px', fontWeight: '700', letterSpacing: '-.04em', margin: '6px 0' }, text: `${seen} / ${queue.length}` }),
      h('div', { class: 'muted', text: `${correct} carte(s) bien sue(s) · ${fmtMin(Math.round(time / 60))}` }),
      h('div', { class: 'chips', style: { justifyContent: 'center', marginTop: '14px' } },
        h('span', { class: 'chip', html: `${ico('sparkles')}<span>+${seen * 3} XP</span>` }),
        h('span', { class: 'chip', html: `${ico('brain')}<span>${queue.length - seen} restantes</span>` })),
      h('div', { style: { display: 'flex', gap: '8px', justifyContent: 'center', marginTop: '18px' } },
        h('a', { class: 'btn', href: '#/flashcards', text: 'Retour' }),
        h('button', { class: 'btn pri', text: 'Nouvelle série', onclick: () => {const pool=[...getFlashcards(),...(store.state.customCards||[])];startSession(dueCards(pool));} }))));
    store.addXP(seen * 3, 'flashcards');
    store.save();
  }

  drawCard();
  mountView(root);
  return root;
}
