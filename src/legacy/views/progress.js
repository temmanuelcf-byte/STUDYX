import '../../school/notes.css';
import {GRADE_TERMS,noteTerm,notesForTerm,gradeAverage,filterGradeRows,validateGradeInput} from '../../school/grades.mjs';
/* STUDYX — notes, statistiques, carnet d'erreurs, révisions, atlas, sport */
import { h, ico, clear, esc, toast, modal, popover, confirmDialog, promptDialog, fmtMin, download, pad, todayKey, DAYS_S } from '../core/ui.js';
import { icon } from '../core/icons.js';
import { store } from '../core/store.js';
import { LESSONS, LESSON_MAP, SUBJECTS, SUBJECT_MAP, LESSONS_BY_SUBJECT, getMaps, getMap, subColor, subShort, subName, contentStats } from '../data/index.js';
import { dueCards } from '../core/srs.js';
import { getFlashcards } from '../data/index.js';
import { globalStats } from '../gen/quiz.js';
import { pageHeader, emptyState, ring, progressDashboard } from './common.js';
import { navigate } from '../main.js';

export function progressView(mode = 'stats') {
  const root = h('div', { class: 'view' });
  const titles = { notes: 'Notes', stats: 'Statistiques', erreurs: 'Carnet d’erreurs', revisions: 'Révisions intelligentes', atlas: 'Atlas des connaissances', sport: 'STUDYX SPORT' };
  root.dataset.title = titles[mode];
  if (mode === 'notes') root.appendChild(notesView());
  else if (mode === 'stats') root.appendChild(statsView());
  else if (mode === 'erreurs') root.appendChild(errorsView());
  else if (mode === 'revisions') root.appendChild(revisionsView());
  else if (mode === 'atlas') root.appendChild(atlasView());
  else if (mode === 'sport') root.appendChild(sportView());
  return root;
}

/* =======================================================================
   NOTES
   ======================================================================= */
function averageFor(sub = null, rows = store.state.notes) {
  return gradeAverage(rows.filter(n => !sub || n.subject === sub));
}

function notesView() {
  const wrap = h('div', {class:'notes-page'});
  const term = GRADE_TERMS.some(([id])=>id===store.state.settings.notesTerm) ? store.state.settings.notesTerm : 'all';
  const selectedNotes = notesForTerm(store.state,term);
  const avg = averageFor(null,selectedNotes);
  const chooseTerm = async value=>{store.set('settings.notesTerm',value);await store.flush();window.dispatchEvent(new Event('studyx:refresh'));};
  wrap.appendChild(pageHeader({
    title: 'Notes', iconName: 'chart',
    subtitle: 'Saisis tes notes réelles, avec barème et coefficient. Toutes les moyennes sont recalculées à partir de ces données — aucune estimation.',
    actions: [h('button', { class: 'btn pri', html: `${ico('plus')}<span>Ajouter une note</span>`, onclick: () => noteDialog(term) })],
  }));

  wrap.appendChild(h('div', {class:'toolbar notes-term-tabs',style:{display:'flex',gap:'8px',flexWrap:'wrap',marginBottom:'18px'},role:'group','aria-label':'Filtrer les notes par trimestre'}, ...GRADE_TERMS.map(([id,label])=>h('button',{class:`btn ${term===id?'pri':'ghost'}`,'aria-pressed':String(term===id),text:label,onclick:()=>chooseTerm(id)}))));
  wrap.appendChild(h('div',{class:'notes-term-cards',style:{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))',gap:'14px',marginBottom:'20px'}}, ...GRADE_TERMS.filter(([id])=>/^T[123]$/.test(id)).map(([id,label])=>{const rows=notesForTerm(store.state,id),average=gradeAverage(rows);return h('button',{class:'card notes-term-card','data-active':String(term===id),style:{textAlign:'left',color:'var(--text)',cursor:'pointer'},'aria-label':`Voir ${label}`,onclick:()=>chooseTerm(id)},h('div',{class:'tiny muted',text:label}),h('div',{style:{fontSize:'28px',fontWeight:'700',margin:'8px 0'},text:average===null?'—':average.toFixed(2).replace('.',',')+' / 20'}),h('div',{class:'tiny muted',text:`${rows.length} note(s)`}));})));
  wrap.appendChild(h('p',{class:'tiny muted',style:{marginBottom:'18px'},text:'Moyennes calculées sur les notes disponibles, avec leurs barèmes et coefficients ; elles peuvent différer du bulletin officiel. Les périodes PRONOTE sont utilisées sans déduire le trimestre de la date.'}));
  if (!selectedNotes.length) {
    wrap.appendChild(emptyState({
      icon: 'chart', title: term==='all'?'Aucune note saisie':'Aucune note pour cette période',
      text: 'Ajoute une note ou synchronise PRONOTE. Les notes sans période sont conservées dans « Sans trimestre ».',
      action: h('button', { class: 'btn pri', text: 'Saisir une note', onclick: () => noteDialog(term) }),
    }));
    return wrap;
  }

  wrap.appendChild(h('div', { class: 'bento', style: { marginBottom: '16px' } },
    h('div', { class: 'card s4' }, h('div', { class: 'card-h' }, h('span', { class: 'ico', html: ico('chart') }), h('span', { class: 't', text: 'Moyenne des notes de la période' })),
      h('div', { style: { fontSize: '34px', fontWeight: '700', letterSpacing: '-.04em' }, text: avg===null?'—':avg.toFixed(2).replace('.', ',') }),
      h('div', { class: 'tiny muted', text: `sur ${selectedNotes.length} note(s), pondérée par coefficients` })),
    h('div', { class: 'card s8' }, h('div', { class: 'card-h' }, h('span', { class: 'ico', html: ico('chart-line') }), h('span', { class: 't', text: 'Évolution' })),
      evolutionChart(selectedNotes))));

  /* par matière */
  const bySub = h('div', { class: 'card' }, h('div', { class: 'card-h' }, h('span', { class: 'ico', html: ico('layers') }), h('span', { class: 't', text: 'Moyennes par matière' })));
  const bars = h('div', { class: 'bars' });
  for (const s of SUBJECTS) {
    const a = averageFor(s.id,selectedNotes);
    if (a == null) continue;
    bars.appendChild(h('div', { class: 'br' },
      h('span', { class: 'nm', text: s.short }),
      h('span', { class: 'tr' }, h('i', { style: { width: `${(a / 20) * 100}%`, background: s.color } })),
      h('span', { class: 'vv', text: a.toFixed(1).replace('.', ',') })));
  }
  bySub.appendChild(bars);
  wrap.appendChild(bySub);

  /* simulation */
  const target = h('input', { 'aria-label':'Moyenne visée', class: 'input', type: 'number', min: '0', max: '20', step: '0.1', value: '15', style: { width: '90px' } });
  const coef = h('input', { 'aria-label':'Coefficient de la prochaine note', class: 'input', type: 'number', min: '1', max: '10', value: '1', style: { width: '80px' } });
  const simRes = h('div', { class: 'tiny', style: { marginTop: '10px', lineHeight: 1.6 } });
  const simulate = () => {
    const notes = selectedNotes;
    let s = 0, c = 0;
    for (const n of notes) { const normalized=gradeAverage([n]),weight=n.coef??1;if(normalized===null)continue;s+=normalized*weight;c+=weight; }
    const t = +target.value, k = +coef.value;
    if(!target.value||!coef.value||!Number.isFinite(t)||!Number.isFinite(k)||t<0||t>20||k<=0){simRes.textContent='Choisis un objectif entre 0 et 20 et un coefficient supérieur à zéro.';return;}
    const need = (t * (c + k) - s) / k;
    simRes.innerHTML = need <= 0
      ? `Avec une note de coefficient ${k}, l’objectif de ${t}/20 est déjà assuré (même avec 0/20).`
      : need > 20
        ? `Il faudrait <b>${need.toFixed(1)}/20</b> : l’objectif de ${t}/20 n’est pas atteignable avec une seule note de coefficient ${k}.`
        : `Il faut obtenir au moins <b>${need.toFixed(2).replace('.', ',')}/20</b> à la prochaine note de coefficient ${k} pour atteindre ${t}/20.`;
  };
  target.addEventListener('input', simulate); coef.addEventListener('input', simulate);
  setTimeout(simulate, 0);
  wrap.appendChild(h('div', { class: 'card', style: { marginTop: '14px' } },
    h('div', { class: 'card-h' }, h('span', { class: 'ico', html: ico('target') }), h('span', { class: 't', text: 'Simulation d’objectif' })),
    h('div', { style: { display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' } },
      h('span', { class: 'tiny muted', text: 'Moyenne visée' }), target,
      h('span', { class: 'tiny muted', text: 'coefficient de la prochaine note' }), coef),
    simRes));

  /* Search filters affect the list and export, keeping period statistics stable. */
  const filter={query:'',subject:'',sort:'recent',...(store.state.settings.notesListFilter||{})};
  const search=h('input',{class:'input',type:'search','aria-label':'Rechercher une note',placeholder:'Rechercher un contrôle, une matière…',value:filter.query});
  const subjects=[...new Set(selectedNotes.map(n=>n.subject))];
  const subject=h('select',{class:'input','aria-label':'Filtrer les notes par matière'},h('option',{value:'',text:'Toutes les matières',selected:!filter.subject}),...subjects.map(id=>h('option',{value:id,text:selectedNotes.find(n=>n.subject===id)?.subjectName||subName(id),selected:filter.subject===id})));
  const order=h('select',{class:'input','aria-label':'Trier les notes'},...[["recent","Plus récentes"],["oldest","Plus anciennes"],["highest","Notes les plus élevées"],["lowest","Notes les plus basses"]].map(([value,label])=>h('option',{value,text:label,selected:filter.sort===value})));
  const list=h('div',{class:'list notes-results'}),counter=h('span',{class:'notes-result-count',role:'status'});
  const filtered=()=>filterGradeRows(selectedNotes,{query:search.value,subject:subject.value,sort:order.value},id=>subName(id));
  const reset=()=>{search.value='';subject.value='';order.value='recent';renderRows()};
  function details(n){const normalized=gradeAverage([n]);modal({title:n.title||subName(n.subject),iconName:'chart',body:h('div',{class:'note-details'},...[["Matière",n.subjectName||subName(n.subject)],["Date",n.date||'Non renseignée'],["Note",`${n.value} / ${n.bareme}`],["Coefficient",String(n.coef??1)],["Équivalent sur 20",normalized===null?'Non calculable':normalized.toFixed(2).replace('.',',')+' / 20'],["Trimestre",GRADE_TERMS.find(([id])=>id===noteTerm(n,store.state))?.[1]||'Sans trimestre'],["Origine",n.source==='pronote'?'PRONOTE':'Saisie personnelle']].map(([label,value])=>h('div',{},h('span',{text:label}),h('strong',{text:value}))))})}
  function renderRows(){const rows=filtered();store.set('settings.notesListFilter',{query:search.value,subject:subject.value,sort:order.value},{silent:true});counter.textContent=`${rows.length} note(s) affichée(s) sur ${selectedNotes.length}`;list.replaceChildren();
   if(!rows.length){list.appendChild(emptyState({icon:'search',title:'Aucune note ne correspond',text:'Essaie un autre mot-clé ou une autre matière.',action:h('button',{class:'btn ghost',text:'Effacer les filtres',onclick:reset})}));return;}
   for(const n of rows)list.appendChild(h('div',{class:'row notes-row'},
    h('span',{class:'sub-ico',style:{background:`color-mix(in srgb, ${subColor(n.subject)} 12%, transparent)`,color:subColor(n.subject)},html:icon(SUBJECT_MAP[n.subject]?.icon)}),
    h('div',{class:'grow notes-row-copy'},h('button',{class:'notes-title-button',text:n.title||subName(n.subject),'aria-label':`Détails de ${n.title||subName(n.subject)}`,onclick:()=>details(n)}),h('div',{class:'s',text:`${n.subjectName||subName(n.subject)} · ${n.date||'—'} · coef. ${n.coef??1}`}),h('small',{class:'notes-source',text:n.source==='pronote'?'PRONOTE':'Saisie personnelle'})),
    h('select',{class:'input notes-row-term','aria-label':`Trimestre de ${n.title||subName(n.subject)}`,onchange:async e=>{n.trimester=e.target.value;store.save();await store.flush();window.dispatchEvent(new Event('studyx:refresh'));}},...GRADE_TERMS.filter(([id])=>id!=='all').map(([id,label])=>h('option',{value:id,text:label,selected:noteTerm(n,store.state)===id}))),
    h('span',{class:'pill notes-score',text:`${n.value}/${n.bareme}`}),
    h('button',{class:'icon-btn notes-delete','aria-label':`Supprimer la note ${n.title||subName(n.subject)}`,html:ico('trash'),onclick:async()=>{store.state.notes=store.state.notes.filter(x=>x.id!==n.id);store.save();await store.flush();window.dispatchEvent(new Event('studyx:refresh'));}})));
  }
  wrap.appendChild(h('div',{class:'sec-h notes-list-heading'},h('h2',{text:GRADE_TERMS.find(([id])=>id===term)?.[1]||'Notes'}),h('button',{class:'more',html:`${ico('download')}<span>Exporter la sélection</span>`,onclick:()=>download('studyx-notes.json',JSON.stringify(filtered(),null,2))})));
  wrap.append(h('div',{class:'notes-filters'},search,subject,order),h('div',{class:'notes-list-context'},counter,h('p',{text:'Recherche et tri concernent la liste. Les moyennes ci-dessus portent sur la période sélectionnée.'})),list);
  let searchTimer;search.addEventListener('input',()=>{clearTimeout(searchTimer);searchTimer=setTimeout(renderRows,120)});subject.addEventListener('change',renderRows);order.addEventListener('change',renderRows);window.addEventListener('studyx:dispose',()=>clearTimeout(searchTimer),{once:true});renderRows();

  return wrap;
}

function evolutionChart(rows = store.state.notes) {
  const notes = rows.slice().sort((a, b) => (a.date || '').localeCompare(b.date || ''));
  if (notes.length < 2) return h('div', { class: 'tiny muted', text: 'Ajoute au moins deux notes pour voir l’évolution.' });
  const vals = notes.map(n => (n.value / n.bareme) * 20);
  const max = 20;
  return h('div', { class: 'spark', style: { height: '80px' } },
    ...vals.map((v, i) => h('div', { class: 'b on', style: { height: `${(v / max) * 100}%` }, title: `${v.toFixed(1)}/20` })));
}

function noteDialog(term = 'unassigned') {
  const f = {
    trimester: h('select', {class:'input','aria-label':'Trimestre de la nouvelle note'},...GRADE_TERMS.filter(([id])=>id!=='all').map(([id,label])=>h('option',{value:id,text:label,selected:id===(/^T[123]$/.test(term)?term:'unassigned')}))),
    title: h('input', { class: 'input', 'aria-label':'Intitulé de la note', placeholder: 'Ex. Contrôle n°2 — fonctions' }),
    subject: h('select', { class: 'input','aria-label':'Matière de la note' }, ...SUBJECTS.map(s => h('option', { value: s.id, text: s.name }))),
    value: h('input', { class: 'input','aria-label':'Valeur de la note', type: 'number', step: '0.25', min: '0', value: '15' }),
    bareme: h('input', { class: 'input','aria-label':'Barème de la note', type: 'number', min: '1', value: '20' }),
    coef: h('input', { class: 'input','aria-label':'Coefficient de la note', type: 'number', step: '0.5', min: '0.5', value: '1' }),
    date: h('input', { class: 'input','aria-label':'Date de la note', type: 'date', value: todayKey() }),
  };
  const formError=h('p',{class:'note-form-error',role:'alert'});let saving=false;const noteId='n'+crypto.randomUUID();
  const m = modal({
    title: 'Nouvelle note', iconName: 'chart',
    body: h('div', {},
      h('div', { class: 'field' }, h('label', { text: 'Intitulé' }), f.title),
      h('div', { class: 'field' }, h('label', { text: 'Matière' }), f.subject),
      h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' } },
        h('div', { class: 'field' }, h('label', { text: 'Note' }), f.value),
        h('div', { class: 'field' }, h('label', { text: 'Barème' }), f.bareme),
        h('div', { class: 'field' }, h('label', { text: 'Coefficient' }), f.coef)),
      h('div', { class: 'field' }, h('label', { text: 'Date' }), f.date),
      h('div',{class:'field'},h('label',{text:'Trimestre'}),f.trimester),formError),
    footer: [h('button', { class: 'btn ghost', text: 'Annuler', onclick: () => m.close() }), h('button', {
      class: 'btn pri', text: 'Enregistrer', onclick: async () => {
        if(saving)return;formError.textContent='';let parsed;try{parsed=validateGradeInput({value:f.value.value,bareme:f.bareme.value,coef:f.coef.value,date:f.date.value})}catch(e){formError.textContent=e.message;return;}saving=true;
        const note={id:noteId,title:f.title.value.trim().slice(0,250),subject:f.subject.value,...parsed,trimester:f.trimester.value};const existing=store.state.notes.find(n=>n.id===noteId);if(existing)Object.assign(existing,note);else store.state.notes.push(note);
        store.save();if(await store.flush()===false){formError.textContent='La sauvegarde locale a échoué. Réessaie avant de fermer cette fenêtre.';saving=false;return;}store.addXP(2,'note');m.close();window.dispatchEvent(new Event('studyx:refresh'));
      }
    })],
  });
}

/* =======================================================================
   STATISTIQUES
   ======================================================================= */
function statsView() {
  const wrap = h('div', {});
  const p = progressDashboard();
  const g = globalStats();
  const cards = getMaps();
  const mastered = Object.values(store.state.mapMeta || {}).filter(m => m.mastery >= 100).length;
  const due = dueCards(getFlashcards()).length;
  const focusDays = last7Focus();

  wrap.appendChild(pageHeader({
    title: 'Statistiques', iconName: 'chart-line',
    subtitle: 'Toutes les valeurs proviennent de tes actions réelles dans STUDYX : aucune statistique n’est simulée.',
  }));

  wrap.appendChild(h('div', { class: 'bento', style: { marginBottom: '16px' } },
    statCard('Leçons lues', `${p.read} / ${contentStats().lessons}`, 'book-open', 'var(--accent)'),
    statCard('Questions répondues', String(p.quizCount), 'check-circle', 'var(--ok)'),
    statCard('Cartes révisées', String(p.cardsSeen), 'cards', 'var(--violet)'),
    statCard('Temps de travail', fmtMin(p.minutes), 'timer', 'var(--warn)')));

  wrap.appendChild(h('div', { class: 'bento' },
    h('div', { class: 'card s8' },
      h('div', { class: 'card-h' }, h('span', { class: 'ico', html: ico('trending-up') }), h('span', { class: 't', text: 'Temps de concentration — 7 derniers jours' })),
      h('div', { class: 'spark', style: { height: '90px' } }, ...focusDays.map(d => h('div', { class: `b${d.min ? ' on' : ''}`, style: { height: `${Math.max(2, (d.min / Math.max(1, Math.max(...focusDays.map(x => x.min)))) * 100)}%` }, title: `${d.label} : ${d.min} min` }))),
      h('div', { style: { display: 'flex', justifyContent: 'space-between', marginTop: '6px' } }, ...focusDays.map(d => h('span', { class: 'tiny muted', text: d.label })))),
    h('div', { class: 'card s4' },
      h('div', { class: 'card-h' }, h('span', { class: 'ico', html: ico('brain') }), h('span', { class: 't', text: 'Maîtrise' })),
      h('div', { style: { display: 'flex', gap: '12px', alignItems: 'center' } },
        ring(Math.round((mastered / Math.max(1, cards.length)) * 100), 62),
        h('div', {},
          h('div', { class: 'kv' }, h('span', { class: 'k', text: 'Cartes maîtrisées' }), h('span', { class: 'v', text: `${mastered} / ${cards.length}` })),
          h('div', { class: 'kv' }, h('span', { class: 'k', text: 'Cartes dues' }), h('span', { class: 'v', text: String(due) })),
          h('div', { class: 'kv' }, h('span', { class: 'k', text: 'Erreurs ouvertes' }), h('span', { class: 'v', text: String(store.state.errors.filter(e=>!e.reviewedAt).length) })))))));

  wrap.appendChild(h('div', { class: 'sec-h' }, h('h2', { text: 'Progression par matière' })));
  const bars = h('div', { class: 'bars' });
  for (const s of SUBJECTS) {
    const lessons = LESSONS_BY_SUBJECT[s.id] || [];
    const read = lessons.filter(l => store.state.progress[l.id]?.read).length;
    bars.appendChild(h('div', { class: 'br' },
      h('span', { class: 'nm', text: s.short }),
      h('span', { class: 'tr' }, h('i', { style: { width: `${(read / Math.max(1, lessons.length)) * 100}%`, background: s.color } })),
      h('span', { class: 'vv', text: `${read}/${lessons.length}` })));
  }
  wrap.appendChild(h('div', { class: 'card' }, bars));

  wrap.appendChild(h('div', { class: 'sec-h' }, h('h2', { text: 'Couverture du programme' })));
  wrap.appendChild(h('div', { class: 'grid-auto' },
    statCard('Leçons', String(contentStats().lessons), 'book-open', '#007AFF'),
    statCard('Cartes mentales', String(contentStats().maps), 'mindmap', '#8E5CE6'),
    statCard('Nœuds pédagogiques', String(contentStats().mapNodes), 'layers', '#00B8C4'),
    statCard('Questions disponibles', g.total.toLocaleString('fr-FR'), 'check-circle', '#34C759'),
    statCard('Flashcards', String(contentStats().flashcards), 'cards', '#FF2D55'),
    statCard('Formules', String(contentStats().formulas), 'sigma', '#D4A017')));

  const sessions = store.state.quizSessions.slice(0, 10);
  if (sessions.length) {
    wrap.appendChild(h('div', { class: 'sec-h' }, h('h2', { text: 'Scores des dernières sessions' })));
    const t = h('table', { class: 'table' },
      h('thead', {}, h('tr', {}, h('th', { text: 'Date' }), h('th', { text: 'Session' }), h('th', { text: 'Score' }), h('th', { text: 'Durée' }))),
      h('tbody', {}, ...sessions.map(s => h('tr', {},
        h('td', { text: new Date(s.at).toLocaleDateString('fr-FR') }),
        h('td', { text: s.label }),
        h('td', { html: `<b>${s.good}/${s.total}</b> (${Math.round(s.score * 100)} %)` }),
        h('td', { text: s.time ? fmtMin(Math.round(s.time / 60)) : '—' })))));
    wrap.appendChild(h('div', { class: 'card' }, t));
  }
  return wrap;
}
function statCard(label, value, ic, color) {
  return h('div', { class: 'card' },
    h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px' } },
      h('span', { class: 'ico', style: { width: '26px', height: '26px', borderRadius: '8px', display: 'grid', placeItems: 'center', background: `color-mix(in srgb, ${color} 14%, transparent)`, color }, html: icon(ic) }),
      h('span', { class: 'tiny muted', text: label })),
    h('div', { style: { fontSize: '24px', fontWeight: '700', letterSpacing: '-.03em', marginTop: '4px' }, text: value }));
}
function last7Focus() {
  const out = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const key = d.toDateString();
    const min = store.state.focus.sessions.filter(s => new Date(s.at).toDateString() === key).reduce((a, s) => a + s.min, 0);
    out.push({ label: DAYS_S[d.getDay()], min });
  }
  return out;
}

/* =======================================================================
   CARNET D'ERREURS
   ======================================================================= */
function errorsView() {
  const wrap = h('div', {});
  const errors = store.state.errors.filter(e=>!e.reviewedAt);
  wrap.appendChild(pageHeader({
    title: 'Carnet d’erreurs', iconName: 'alert',
    subtitle: `${errors.length} erreur(s) enregistrée(s) automatiquement à partir de tes réponses réelles. Chaque erreur renvoie à la notion et à la leçon concernées.`,
    actions: errors.length ? [
      h('button', { class: 'btn pri', html: `${ico('play')}<span>Séance ciblée</span>`, onclick: () => { sessionStorage.setItem('studyx.quiz.opts', JSON.stringify({ count: Math.min(20, errors.length), fromErrors: errors.map(e => e.qid) })); navigate('/session-qcm'); } }),
      h('button', { class: 'btn', html: `${ico('download')}<span>Exporter</span>`, onclick: () => download('studyx-erreurs.json', JSON.stringify(errors, null, 2)) }),
    ] : [],
  }));
  if (!errors.length) {
    wrap.appendChild(emptyState({ icon: 'check-circle', title: 'Aucune erreur enregistrée', text: 'Fais quelques QCM : chaque réponse fausse entre ici avec sa correction, sa notion et un lien vers la branche de carte mentale correspondante.' }));
    return wrap;
  }
  const byNotion = {};
  for (const e of errors) { const k = `${e.lessonId}|${e.notion}`; (byNotion[k] ||= []).push(e); }
  const hot = Object.entries(byNotion).sort((a, b) => b[1].length - a[1].length).slice(0, 4);
  wrap.appendChild(h('div', { class: 'card', style: { marginBottom: '14px' } },
    h('div', { class: 'card-h' }, h('span', { class: 'ico', html: ico('flame') }), h('span', { class: 't', text: 'Notions les plus fragiles' })),
    h('div', { class: 'list' }, ...hot.map(([k, arr]) => {
      const [lessonId, notion] = k.split('|');
      return h('div', { class: 'row', style: { padding: '8px 10px' } },
        h('div', { class: 'grow' }, h('div', { class: 't', style: { fontSize: '12.5px' }, text: notion }), h('div', { class: 's', text: LESSON_MAP[lessonId]?.title || '' })),
        h('span', { class: 'pill err', text: `${arr.length}×` }),
        h('a', { class: 'chip', href: `#/lecon/${lessonId}`, text: 'Revoir' }));
    }))));

  wrap.appendChild(h('div', { class: 'list' }, ...errors.map(e => h('div', { class: 'row', style: { alignItems: 'flex-start', flexWrap: 'wrap' } },
    h('span', { class: 'sub-ico', style: { background: 'color-mix(in srgb, var(--err) 12%, transparent)', color: 'var(--err)' }, html: icon('x-circle') }),
    h('div', { class: 'grow', style: { minWidth: '200px' } },
      h('div', { class: 't', style: { fontSize: '12.5px', lineHeight: 1.45 }, text: e.text || e.notion }),
      h('div', { class: 's', style: { whiteSpace: 'normal' }, html: `Ta réponse : <b style="color:var(--err)">${esc(String(e.given))}</b> · Attendu : <b style="color:var(--ok)">${esc(String(e.right))}</b>` }),
      h('div', { class: 's', text: `${LESSON_MAP[e.lessonId]?.title || ''} · ${e.count}× · ${new Date(e.at).toLocaleDateString('fr-FR')}` })),
    h('div', { style: { display: 'flex', gap: '5px', alignItems: 'center' } },
      e.mapId ? h('a', { class: 'chip', href: `#/carte/${e.mapId}`, text: 'Carte' }) : null,
      h('a', { class: 'chip', href: `#/lecon/${e.lessonId}`, text: 'Leçon' }),
      h('button', { class: 'chip', text: 'Maîtrisé', onclick: () => { store.resolveError(e.id); window.dispatchEvent(new Event('studyx:refresh')); } }))))));
  return wrap;
}

/* =======================================================================
   RÉVISIONS INTELLIGENTES
   ======================================================================= */
function revisionsView() {
  const wrap = h('div', {});
  const all = getFlashcards();
  const due = dueCards(all);
  const errors = store.state.errors.filter(e=>!e.reviewedAt);
  const today = todayKey();
  const controls = store.state.events.filter(e => e.type === 'controle' && !e.done && e.date >= today).sort((a, b) => a.date.localeCompare(b.date));
  wrap.appendChild(pageHeader({
    title: 'Révisions intelligentes', iconName: 'brain',
    subtitle: 'Trois sources réelles : cartes arrivées à échéance (répétition espacée), erreurs du carnet, contrôles à venir.',
  }));

  const list = h('div', { class: 'grid-auto lg' });
  list.appendChild(h('div', { class: 'card' },
    h('div', { class: 'card-h' }, h('span', { class: 'ico', html: ico('cards') }), h('span', { class: 't', text: 'Répétition espacée' })),
    h('div', { style: { fontSize: '28px', fontWeight: '700', letterSpacing: '-.03em' }, text: String(due.length) }),
    h('div', { class: 'tiny muted', text: 'cartes à revoir aujourd’hui' }),
    h('button', { class: 'btn sm block pri', style: { marginTop: '10px' }, text: `Réviser ${Math.min(due.length, 20)} cartes`, disabled: due.length ? null : true, onclick: () => navigate('/flashcards') })));
  list.appendChild(h('div', { class: 'card' },
    h('div', { class: 'card-h' }, h('span', { class: 'ico', html: ico('alert') }), h('span', { class: 't', text: 'Erreurs à consolider' })),
    h('div', { style: { fontSize: '28px', fontWeight: '700', letterSpacing: '-.03em' }, text: String(errors.length) }),
    h('div', { class: 'tiny muted', text: 'questions échouées non maîtrisées' }),
    h('button', { class: 'btn sm block', style: { marginTop: '10px' }, text: 'Séance ciblée', disabled: errors.length ? null : true, onclick: () => { sessionStorage.setItem('studyx.quiz.opts', JSON.stringify({ count: Math.min(20, errors.length), fromErrors: errors.map(e => e.qid) })); navigate('/session-qcm'); } })));
  list.appendChild(h('div', { class: 'card' },
    h('div', { class: 'card-h' }, h('span', { class: 'ico', html: ico('exam') }), h('span', { class: 't', text: 'Contrôles proches' })),
    h('div', { style: { fontSize: '28px', fontWeight: '700', letterSpacing: '-.03em' }, text: String(controls.length) }),
    h('div', { class: 'tiny muted', text: controls[0] ? `prochain le ${controls[0].date}` : 'aucun contrôle enregistré' }),
    h('a', { class: 'btn sm block', style: { marginTop: '10px' }, href: '#/controles', text: 'Gérer les contrôles' })));
  wrap.appendChild(list);

  if (controls.length) {
    wrap.appendChild(h('div', { class: 'sec-h' }, h('h2', { text: 'Plan de révision par contrôle' })));
    for (const c of controls.slice(0, 3)) {
      const lessons = (LESSONS_BY_SUBJECT[c.subject] || []).slice(0, 3);
      wrap.appendChild(h('div', { class: 'card', style: { marginBottom: '10px' } },
        h('div', { style: { display: 'flex', alignItems: 'center', gap: '9px', marginBottom: '8px' } },
          h('span', { class: 'sub-ico', dataset: { sub: c.subject }, html: icon(SUBJECT_MAP[c.subject]?.icon) }),
          h('div', { style: { flex: 1 } }, h('div', { style: { fontWeight: '650', fontSize: '13.5px' }, text: c.title }), h('div', { class: 'tiny muted', text: `${c.date}${c.subject ? ' · ' + subName(c.subject) : ''}` }))),
        h('div', { class: 'chips' }, ...lessons.map(l => h('a', { class: 'chip', href: `#/lecon/${l.id}`, text: l.title })),
          h('a', { class: 'chip acc', href: `#/qcm/${lessons[0]?.id || ''}`, text: 'S’entraîner' }))));
    }
  }
  return wrap;
}

/* =======================================================================
   ATLAS DES CONNAISSANCES
   ======================================================================= */
const CROSS_LINKS = [
  ['mm-015', 'mm-058', 'Fonctions affines → vitesse (proportionnalité)'],
  ['mm-033', 'mm-152', 'Pourcentages → croissance et PIB'],
  ['mm-070', 'mm-080', 'ADN → sélection naturelle'],
  ['mm-199', 'mm-191', 'Python → Internet (SNT)'],
  ['mm-112', 'mm-146', 'Argumentation → SES'],
  ['mm-063', 'mm-064', 'Fréquence → lumière et spectres'],
  ['mm-030', 'mm-139', 'Statistiques → transition démographique'],
  ['mm-050', 'mm-048', 'Mole → concentration'],
  ['mm-058', 'mm-060', 'Vitesse → poids et gravitation'],
  ['mm-009', 'mm-113', 'Identités remarquables → logique argumentative'],
  ['mm-032', 'mm-194', 'Probabilités → réseaux sociaux (graphes)'],
  ['mm-075', 'mm-089', 'Photosynthèse → agrosystèmes'],
];

function atlasView() {
  const wrap = h('div', {});
  wrap.appendChild(pageHeader({
    title: 'Atlas des connaissances', iconName: 'globe',
    subtitle: `${getMaps().length} cartes reliées : prérequis par matière, ponts interdisciplinaires réels et parcours recommandés. Molette / pincement pour zoomer, glisser pour explorer.`,
    actions: [h('button', { class: 'btn', html: `${ico('refresh')}<span>Réinitialiser la vue</span>`, onclick: () => { cam = { x: 0, y: 0, z: 1 }; draw(); } })],
  }));
  const canvas = h('canvas', { style: { width: '100%', height: 'min(72vh, 620px)', borderRadius: 'var(--r-xl)', background: 'var(--card)', border: '1px solid var(--border)', touchAction: 'none', cursor: 'grab' } });
  wrap.appendChild(canvas);
  const info = h('div', { class: 'tiny muted', style: { marginTop: '8px' } , text: 'Clique un point pour ouvrir la carte correspondante.' });
  wrap.appendChild(info);

  const maps = getMaps();
  const nodes = [];
  const clusters = {};
  const subs = Object.keys(SUBJECT_MAP);
  subs.forEach((s, i) => {
    const ang = (i / subs.length) * Math.PI * 2;
    clusters[s] = { x: Math.cos(ang) * 330, y: Math.sin(ang) * 250, color: subColor(s) };
  });
  maps.forEach((m, i) => {
    const c = clusters[m.sub];
    const inSub = maps.filter(x => x.sub === m.sub);
    const idx = inSub.indexOf(m);
    const ang = (idx / inSub.length) * Math.PI * 2 + (subs.indexOf(m.sub) * 0.7);
    const r = 40 + (idx % 3) * 32;
    nodes.push({ id: m.id, title: m.title, sub: m.sub, x: c.x + Math.cos(ang) * r, y: c.y + Math.sin(ang) * r * 0.8, r: 4 + Math.min(4, m.nBranches / 2) });
  });
  const nodeById = Object.fromEntries(nodes.map(n => [n.id, n]));
  const edges = [];
  for (const m of maps) {
    const same = maps.filter(x => x.sub === m.sub);
    const i = same.indexOf(m);
    if (i > 0) edges.push([same[i - 1].id, m.id, 'seq']);
  }
  for (const [a, b, label] of CROSS_LINKS) if (nodeById[a] && nodeById[b]) edges.push([a, b, label]);

  let cam = { x: 0, y: 0, z: 1 };
  let hover = null;
  const ctx2 = canvas.getContext('2d');
  let W = 0, H = 0;

  function resize() {
    const dpr = Math.min(2, devicePixelRatio || 1);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx2.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }
  function project(n) { return { x: W / 2 + (n.x + cam.x) * cam.z, y: H / 2 + (n.y + cam.y) * cam.z }; }

  function draw() {
    if (!W) return;
    ctx2.clearRect(0, 0, W, H);
    /* clusters */
    for (const [s, c] of Object.entries(clusters)) {
      const p = { x: W / 2 + (c.x + cam.x) * cam.z, y: H / 2 + (c.y + cam.y) * cam.z };
      const g = ctx2.createRadialGradient(p.x, p.y, 0, p.x, p.y, 150 * cam.z);
      g.addColorStop(0, `color-mix(in srgb, ${c.color} 16%, transparent)`);
      g.addColorStop(1, 'transparent');
      ctx2.fillStyle = g;
      ctx2.beginPath(); ctx2.arc(p.x, p.y, 150 * cam.z, 0, Math.PI * 2); ctx2.fill();
      ctx2.fillStyle = c.color;
      ctx2.font = `600 ${Math.max(9, 11 * cam.z)}px -apple-system, sans-serif`;
      ctx2.textAlign = 'center';
      ctx2.fillText(subShort(s), p.x, p.y - 158 * cam.z);
    }
    for (const [a, b, kind] of edges) {
      const na = nodeById[a], nb = nodeById[b]; if (!na || !nb) continue;
      const pa = project(na), pb = project(nb);
      ctx2.beginPath(); ctx2.moveTo(pa.x, pa.y); ctx2.lineTo(pb.x, pb.y);
      ctx2.strokeStyle = kind === 'seq' ? 'color-mix(in srgb, var(--text-3) 30%, transparent)' : 'color-mix(in srgb, var(--accent) 55%, transparent)';
      ctx2.lineWidth = kind === 'seq' ? 0.7 : 1.4;
      ctx2.stroke();
    }
    for (const n of nodes) {
      const p = project(n);
      ctx2.beginPath(); ctx2.arc(p.x, p.y, n.r * cam.z, 0, Math.PI * 2);
      ctx2.fillStyle = subColor(n.sub);
      ctx2.globalAlpha = hover === n.id ? 1 : .85;
      ctx2.fill(); ctx2.globalAlpha = 1;
      if (hover === n.id) {
        ctx2.fillStyle = 'var(--text)';
        ctx2.font = '600 12px -apple-system, sans-serif';
        ctx2.textAlign = 'left';
        ctx2.fillText(n.title, p.x + 10, p.y - 4);
      }
    }
  }

  canvas.addEventListener('pointermove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left, my = e.clientY - rect.top;
    hover = null;
    for (const n of nodes) {
      const p = project(n);
      if (Math.hypot(p.x - mx, p.y - my) < Math.max(9, n.r * cam.z + 5)) { hover = n.id; break; }
    }
    canvas.style.cursor = hover ? 'pointer' : 'grab';
    draw();
  });
  canvas.addEventListener('click', () => { if (hover) navigate(`/carte/${hover}`); });
  let drag = null;
  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    drag = { x: e.clientX - rect.left - cam.x * cam.z, y: e.clientY - rect.top - cam.y * cam.z, cx: cam.x, cy: cam.y };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const rect = canvas.getBoundingClientRect();
    cam.x = (e.clientX - rect.left - drag.x) / cam.z;
    cam.y = (e.clientY - rect.top - drag.y) / cam.z;
    draw();
  });
  canvas.addEventListener('pointerup', () => { drag = null; });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    cam.z = Math.max(0.35, Math.min(2.5, cam.z * (e.deltaY < 0 ? 1.1 : 1 / 1.1)));
    draw();
  }, { passive: false });
  setTimeout(resize, 30);
  window.addEventListener('resize', resize);

  /* ponts interdisciplinaires listés */
  wrap.appendChild(h('div', { class: 'sec-h' }, h('h2', { text: 'Ponts entre les matières' })));
  wrap.appendChild(h('div', { class: 'grid-auto' }, ...CROSS_LINKS.slice(0, 8).map(([a, b, label]) => h('div', { class: 'card', style: { padding: '12px' } },
    h('div', { class: 'tiny', style: { fontWeight: '650' }, text: label }),
    h('div', { style: { display: 'flex', gap: '6px', marginTop: '8px' } },
      h('a', { class: 'chip', style: { fontSize: '11px' }, href: `#/carte/${a}`, text: getMap(a)?.title || a }),
      h('a', { class: 'chip', style: { fontSize: '11px' }, href: `#/carte/${b}`, text: getMap(b)?.title || b }))))));
  return wrap;
}

/* =======================================================================
   STUDYX SPORT
   ======================================================================= */
function sportView() {
  const wrap = h('div', {});
  const st = store.state.sport;
  wrap.appendChild(pageHeader({
    title: 'STUDYX SPORT', iconName: 'dumbbell',
    subtitle: 'Journal d’entraînement, records, allure et minuteur d’intervalles. Les calculs d’allure et de vitesse sont réels.',
    actions: [h('button', { class: 'btn pri', html: `${ico('plus')}<span>Nouvelle séance</span>`, onclick: () => sportDialog() })],
  }));

  const totalKm = st.sessions.filter(s => s.type === 'course').reduce((a, s) => a + (s.distance || 0), 0);
  const totalMin = st.sessions.reduce((a, s) => a + (s.duration || 0), 0);
  wrap.appendChild(h('div', { class: 'bento', style: { marginBottom: '16px' } },
    statCard('Séances', String(st.sessions.length), 'activity', 'var(--ok)'),
    statCard('Distance cumulée', `${totalKm.toFixed(2).replace('.', ',')} km`, 'trending-up', 'var(--accent)'),
    statCard('Temps total', fmtMin(totalMin), 'timer', 'var(--warn)'),
    statCard('Records', String((st.records || []).length), 'trophy', 'var(--violet)')));

  const converter = h('div', { class: 'card' });
  const dist = h('input', { class: 'input', type: 'number', value: '10', style: { width: '90px' } });
  const time = h('input', { class: 'input', type: 'time', value: '00:50:00', style: { width: '120px' } });
  const out = h('div', { class: 'tiny', style: { marginTop: '8px', lineHeight: 1.6 } });
  const calc = () => {
    const d = +dist.value; const [hh, mm, ss] = time.value.split(':').map(Number);
    const sec = hh * 3600 + mm * 60 + (ss || 0);
    if (!d || !sec) { out.textContent = '—'; return; }
    const speed = (d / sec) * 3600;
    const paceSec = sec / d;
    out.innerHTML = `Vitesse : <b>${speed.toFixed(2).replace('.', ',')} km/h</b> · Allure : <b>${Math.floor(paceSec / 60)} min ${pad(Math.round(paceSec % 60))} s / km</b>`;
  };
  dist.addEventListener('input', calc); time.addEventListener('input', calc);
  converter.append(
    h('div', { class: 'card-h' }, h('span', { class: 'ico', html: ico('swap') }), h('span', { class: 't', text: 'Calculateur allure ↔ vitesse' })),
    h('div', { style: { display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' } },
      h('span', { class: 'tiny muted', text: 'Distance (km)' }), dist, h('span', { class: 'tiny muted', text: 'Temps' }), time),
    out);
  wrap.appendChild(converter);
  calc();

  /* minuteur d'intervalles */
  const itm = h('div', { class: 'card', style: { marginTop: '14px' } });
  let ivTimer = null, ivLeft = 0, ivPhase = 'préparation', ivRound = 0;
  const ivDisplay = h('div', { style: { fontSize: '34px', fontWeight: '300', letterSpacing: '-.03em', fontVariantNumeric: 'tabular-nums' }, text: '00:30' });
  const ivLabel = h('div', { class: 'tiny muted', text: 'Prêt — 8 × 30 s effort / 30 s récupération' });
  const ivBtn = h('button', { class: 'btn pri', text: 'Démarrer', onclick: () => {
    if (ivTimer) { clearInterval(ivTimer); ivTimer = null; ivBtn.textContent = 'Reprendre'; return; }
    if (!ivLeft) { ivLeft = 30; ivPhase = 'effort'; ivRound = 1; }
    ivBtn.textContent = 'Pause';
    ivTimer = setInterval(() => {
      ivLeft--;
      if (ivLeft <= 0) {
        if (ivPhase === 'effort') { ivPhase = 'récupération'; ivLeft = 30; }
        else { ivPhase = 'effort'; ivRound++; ivLeft = 30; }
        if (ivRound > 8) { clearInterval(ivTimer); ivTimer = null; ivBtn.textContent = 'Démarrer'; ivLeft = 0; ivLabel.textContent = 'Séance terminée'; return; }
        beep();
      }
      ivDisplay.textContent = `00:${pad(ivLeft)}`;
      ivLabel.textContent = `${ivPhase} — round ${ivRound} / 8`;
    }, 1000);
  } });
  itm.append(
    h('div', { class: 'card-h' }, h('span', { class: 'ico', html: ico('timer') }), h('span', { class: 't', text: 'Minuteur d’intervalles' })),
    h('div', { style: { display: 'flex', alignItems: 'center', gap: '14px' } }, ivDisplay, h('div', {}, ivLabel, h('div', { style: { marginTop: '8px', display: 'flex', gap: '6px' } }, ivBtn, h('button', { class: 'btn', text: 'Arrêter', onclick: () => { clearInterval(ivTimer); ivTimer = null; ivLeft = 0; ivDisplay.textContent = '00:30'; ivBtn.textContent = 'Démarrer'; ivLabel.textContent = 'Réinitialisé'; } })))));
  wrap.appendChild(itm);

  wrap.appendChild(h('div', { class: 'sec-h' }, h('h2', { text: 'Journal' })));
  wrap.appendChild(st.sessions.length
    ? h('div', { class: 'list' }, ...st.sessions.slice().reverse().map(s => h('div', { class: 'row' },
      h('span', { class: 'sub-ico', html: icon(s.type === 'course' ? 'activity' : 'dumbbell') }),
      h('div', { class: 'grow' }, h('div', { class: 't', text: s.title || (s.type === 'course' ? 'Course à pied' : 'Séance de musculation') }),
        h('div', { class: 's', text: `${s.date} · ${fmtMin(s.duration || 0)}${s.distance ? ' · ' + s.distance + ' km · ' + ((s.distance / (s.duration / 60))).toFixed(2).replace('.', ',') + ' km/h' : ''}${s.feel ? ' · ressenti ' + s.feel + '/5' : ''}` })),
      h('button', { class: 'icon-btn', html: ico('trash'), onclick: () => { store.state.sport.sessions = st.sessions.filter(x => x.id !== s.id); store.save(); window.dispatchEvent(new Event('studyx:refresh')); } }))))
    : emptyState({ icon: 'dumbbell', title: 'Journal vide', text: 'Ajoute ta première séance : distance, durée, ressenti. Les allures et vitesses sont calculées automatiquement.', action: h('button', { class: 'btn pri', text: 'Ajouter une séance', onclick: () => sportDialog() }) }));
  return wrap;
}
function beep() {
  try {
    const ctx3 = new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx3.createOscillator(), g = ctx3.createGain();
    o.connect(g); g.connect(ctx3.destination);
    o.frequency.value = 880; g.gain.value = 0.05;
    o.start(); setTimeout(() => { o.stop(); ctx3.close(); }, 180);
  } catch { }
}
function sportDialog() {
  const f = {
    type: h('select', { class: 'input' }, h('option', { value: 'course', text: 'Course à pied' }), h('option', { value: 'muscu', text: 'Musculation' }), h('option', { value: 'crossfit', text: 'CrossFit' }), h('option', { value: 'eps', text: 'EPS' }), h('option', { value: 'autre', text: 'Autre' })),
    title: h('input', { class: 'input', placeholder: 'Ex. Footing au bord de mer' }),
    distance: h('input', { class: 'input', type: 'number', step: '0.1', value: '5' }),
    duration: h('input', { class: 'input', type: 'number', value: '30' }),
    date: h('input', { class: 'input','aria-label':'Date de la note', type: 'date', value: todayKey() }),
    feel: h('input', { class: 'input', type: 'number', min: '1', max: '5', value: '3' }),
  };
  const m = modal({
    title: 'Nouvelle séance', iconName: 'dumbbell',
    body: h('div', {},
      h('div', { class: 'field' }, h('label', { text: 'Type' }), f.type),
      h('div', { class: 'field' }, h('label', { text: 'Intitulé' }), f.title),
      h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' } },
        h('div', { class: 'field' }, h('label', { text: 'Distance (km)' }), f.distance),
        h('div', { class: 'field' }, h('label', { text: 'Durée (min)' }), f.duration)),
      h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' } },
        h('div', { class: 'field' }, h('label', { text: 'Date' }), f.date),
        h('div', { class: 'field' }, h('label', { text: 'Ressenti (1-5)' }), f.feel))),
    footer: [h('button', { class: 'btn ghost', text: 'Annuler', onclick: () => m.close() }), h('button', {
      class: 'btn pri', text: 'Enregistrer', onclick: () => {
        store.state.sport.sessions.push({ id: `s${Date.now()}`, type: f.type.value, title: f.title.value.trim(), distance: +f.distance.value, duration: +f.duration.value, date: f.date.value, feel: +f.feel.value });
        store.addXP(5, 'sport'); store.save(); m.close(); window.dispatchEvent(new Event('studyx:refresh'));
      }
    })],
  });
}
