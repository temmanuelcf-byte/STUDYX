import '../../school/quiz-studio.css';
/* STUDYX — QCM : configuration de session + session immersive */
import { h, ico, clear, esc, toast, modal, popover, fmtMin, pad, sleep } from '../core/ui.js';
import { icon } from '../core/icons.js';
import { store } from '../core/store.js';
import { LESSONS, LESSON_MAP, SUBJECTS, SUBJECT_MAP, subColor, subShort, subName, LESSONS_BY_SUBJECT, contentStats } from '../data/index.js';
import { lessonBank, bankStats, globalStats, buildSession, isCorrect, difficultyLabel } from '../gen/quiz.js';
import { tex } from '../core/mathx.js';
import { pageHeader, emptyState, subBadge } from './common.js';
import { navigate } from '../main.js';

const MODES = [
  { n: 5, l: '5 rapides' }, { n: 10, l: '10 questions' }, { n: 20, l: '20 questions' },
  { n: 50, l: '50 questions' }, { n: 100, l: '100 questions' }, { n: 500, l: '500 questions' },
];

export function quizSetupView() {
  const root = h('div', { class: 'view quiz-studio' });
  root.dataset.title = 'Réviser';
  const g = globalStats();
  const st = store.state;

  root.appendChild(pageHeader({
    title: 'Ton espace de révision',
    iconName: 'check-circle',
    subtitle: 'Choisis ta matière, révise à ton rythme et retrouve les notions à retravailler.',
    actions: [h('a', { class: 'chip', href: '#/erreurs', html: `${ico('alert')}<span>${st.errors.filter(e=>!e.reviewedAt).length} erreurs à revoir</span>` })],
  }));

  const subjectSelect=h('select',{class:'input','aria-label':'Matière à réviser'},h('option',{value:'',text:'Toutes les matières'}),...SUBJECTS.map(s=>h('option',{value:s.id,text:s.name})));
  const countSelect=h('select',{class:'input','aria-label':'Nombre de questions'},...[5,10,20,40].map(n=>h('option',{value:String(n),text:`${n} questions`,selected:n===10})));
  const learn=h('button',{class:'study-mode selected','aria-pressed':'true',onclick:()=>choose('learn')},h('span',{class:'study-mode-icon',html:ico('brain')}),h('strong',{text:'Apprendre'}),h('span',{text:'Une question à la fois, avec une explication après chaque réponse.'}));
  const test=h('button',{class:'study-mode','aria-pressed':'false',onclick:()=>choose('test')},h('span',{class:'study-mode-icon',html:ico('check-circle')}),h('strong',{text:'Test'}),h('span',{text:'Réponds en autonomie. Découvre tes corrections à la fin.'}));
  let studyMode='learn';function choose(mode){studyMode=mode;[learn,test].forEach((el,i)=>{const active=(i===0?'learn':'test')===mode;el.classList.toggle('selected',active);el.setAttribute('aria-pressed',String(active))});launch.textContent=mode==='test'?'Commencer le test':'Commencer à apprendre'}
  const launch=h('button',{class:'btn pri study-launch',text:'Commencer à apprendre',onclick:()=>startSession({subject:subjectSelect.value,count:Number(countSelect.value),studyMode,fresh:true})});
  root.append(h('section',{class:'study-launcher','aria-label':'Configurer une révision'},h('div',{class:'study-eyebrow',text:'UN PEU CHAQUE JOUR, À TON RYTHME'}),h('h2',{text:'Comment veux-tu réviser ?'}),h('div',{class:'study-modes'},learn,test,h('a',{class:'study-mode',href:'#/flashcards'},h('span',{class:'study-mode-icon',html:ico('cards')}),h('strong',{text:'Cartes'}),h('span',{text:'Retourne les cartes et entraîne ta mémoire avec les révisions espacées.'}))),h('div',{class:'study-controls'},h('label',{},h('span',{text:'Matière'}),subjectSelect),h('label',{},h('span',{text:'Taille de la session'}),countSelect),launch),h('p',{class:'tiny muted',text:`${g.total.toLocaleString('fr-FR')} questions disponibles dans la banque STUDYX. Aucun abonnement nécessaire.`})));
  /* modes rapides */
  root.appendChild(h('div',{class:'sec-h'},h('h2',{text:'Pour aller plus loin'})));
  const quickGrid = h('div', { class: 'grid-auto study-extras' });
  const modes = [
    {t:'Associations',s:'Relie les notions à leurs définitions, sans limite de temps',i:'layers',c:'#7357ff',act:()=>navigate('/associations')},
    { t: 'Exercices interactifs', s: 'Associations, textes à trous, problèmes guidés et graphiques', i: 'book-open', c: '#7357ff', act: () => navigate('/entrainement') },
    { t: 'Révision adaptative', s: 'Priorité aux notions fragiles et aux erreurs', i: 'brain', c: '#8E5CE6', act: () => startAdaptive() },
    { t: 'Questions ratées', s: `${st.errors.filter(e=>!e.reviewedAt).length} question(s) dans le carnet d’erreurs`, i: 'alert', c: '#FF3B30', act: () => startErrors() },
    { t: 'Défi chronométré', s: '20 questions, 60 secondes de réflexe', i: 'timer', c: '#FF9500', act: () => startSession({ subject: '', count: 20, timed: true }) },
    { t: 'Examen blanc', s: '40 questions tous programmes confondus', i: 'exam', c: '#007AFF', act: () => startExam() },
  ];
  for (const m of modes) {
    quickGrid.appendChild(h('button', { class: 'card hover', style: { textAlign: 'left' }, onclick: m.act },
      h('div', { style: { display: 'flex', alignItems: 'center', gap: '9px', marginBottom: '6px' } },
        h('span', { class: 'sub-ico', style: { background: `color-mix(in srgb, ${m.c} 14%, transparent)`, color: m.c }, html: icon(m.i) }),
        h('span', { style: { fontWeight: '650', fontSize: '14px' }, text: m.t })),
      h('div', { class: 'tiny muted', text: m.s })));
  }
  root.appendChild(quickGrid);

  /* sélecteur par matière */
  root.appendChild(h('div', { class: 'sec-h' }, h('h2', { text: 'Par matière et par leçon' })));
  const subjGrid = h('div', { class: 'grid-auto' });
  for (const s of SUBJECTS) {
    const lessons = LESSONS_BY_SUBJECT[s.id] || [];
    let total = 0, five = 0;
    for (const l of lessons) { const b = bankStats(l.id); total += b.total; if (b.total >= 500) five++; }
    subjGrid.appendChild(h('div', { class: 'card hover', dataset: { sub: s.id } },
      h('div', { style: { display: 'flex', alignItems: 'center', gap: '9px', marginBottom: '8px' } },
        h('span', { class: 'sub-ico', style: { width: '34px', height: '34px', background: `color-mix(in srgb, ${s.color} 14%, transparent)`, color: s.color }, html: icon(s.icon) }),
        h('div', { style: { flex: 1, minWidth: 0 } },
          h('div', { style: { fontWeight: '650', fontSize: '14px' }, text: s.name }),
          h('div', { class: 'tiny muted', text: `${lessons.length} leçons · ${total.toLocaleString('fr-FR')} questions` })),
        total >= 500 ? h('span', { class: 'pill ok', text: '500+' }) : h('span', { class: 'pill', text: 'éditorial' })),
      h('div', { style: { display: 'flex', gap: '5px', flexWrap: 'wrap' } },
        ...MODES.slice(0, 4).map(m => h('button', {
          class: 'chip', style: { height: '26px', fontSize: '11.5px' }, text: String(m.n),
          onclick: () => startSession({ subject: s.id, count: m.n })
        })),
        h('button', { class: 'chip acc', style: { height: '26px', fontSize: '11.5px' }, text: 'Choisir une leçon', onclick: () => lessonPicker(s.id) }))));
  }
  root.appendChild(subjGrid);

  /* historique */
  const sessions = store.state.quizSessions.slice(0, 5);
  root.appendChild(h('div', { class: 'sec-h' }, h('h2', { text: 'Dernières sessions' })));
  root.appendChild(sessions.length
    ? h('div', { class: 'list' }, ...sessions.map(s => h('div', { class: 'row' },
      h('span', { class: 'sub-ico', html: icon('check-circle') }),
      h('div', { class: 'grow' }, h('div', { class: 't', text: s.label || 'Session' }), h('div', { class: 's', text: `${new Date(s.at).toLocaleString('fr-FR')} · ${s.time ? fmtMin(s.time / 60) : '—'}` })),
      h('span', { class: 'pill', style: { background: s.score >= 0.7 ? 'color-mix(in srgb, var(--ok) 14%, transparent)' : 'color-mix(in srgb, var(--warn) 16%, transparent)', color: s.score >= 0.7 ? 'var(--ok)' : 'var(--warn)' }, text: `${s.good}/${s.total}` }))))
    : emptyState({ icon: 'check-circle', title: 'Aucune session terminée', text: 'Lance une première série : chaque réponse alimente ta progression et le carnet d’erreurs.' }));

  root.appendChild(h('div', { class: 'card', style: { marginTop: '18px' } },
    h('div', { class: 'card-h' }, h('span', { class: 'ico', html: ico('info') }), h('span', { class: 't', text: 'Comment ces questions sont-elles produites ?' })),
    h('div', { class: 'tiny', style: { lineHeight: 1.65, color: 'var(--text-2)' } },
      h('p', { html: `Les leçons de mathématiques et de physique-chimie disposent de <b>générateurs déterministes</b> : chaque énoncé est calculé, la réponse recalculée puis vérifiée, et les distracteurs reproduisent les erreurs classiques.` }),
      h('p', { html: `Les autres leçons utilisent une <b>banque éditoriale</b> construite sur les notions, méthodes, formules et erreurs réellement rédigées du programme (${contentStats().notions} notions). Aucune question n’est fabriquée par assemblage aléatoire de mots.` }),
      h('p', { html: `Couverture actuelle : <b>${g.fiveHundred}</b> leçon(s) atteignent 500 questions distinctes ; les autres proposent une banque plus courte mais entièrement rédigée. Le nombre affiché est toujours le nombre réel.` }))));
  return root;
}

function lessonPicker(sub) {
  const body = h('div', {});
  for (const l of LESSONS_BY_SUBJECT[sub] || []) {
    const st = bankStats(l.id);
    body.appendChild(h('button', { class: 'row', style: { marginBottom: '6px' }, onclick: () => { m.close(); navigate(`/qcm/${l.id}`); } },
      h('div', { class: 'grow' }, h('div', { class: 't', text: l.title }), h('div', { class: 's', text: `${l.notions.length} notions · ${st.total} questions` })),
      st.total >= 500 ? h('span', { class: 'pill ok', text: '500+' }) : h('span', { class: 'pill', text: `${st.total}` }),
      h('span', { html: ico('chevron-right') })));
  }
  const m = modal({ title: `Leçons — ${subName(sub)}`, body, wide: true, iconName: 'list' });
}

function startSession(opts) {
  sessionStorage.setItem('studyx.quiz.opts', JSON.stringify(opts));
  navigate('/session-qcm');
}
function startAdaptive() {
  const errors = store.state.errors.filter(e=>!e.reviewedAt).map(e => e.qid).filter(Boolean);
  startSession({ count: 15, adaptive: true, fromErrors: errors });
}
function startErrors() {
  const errors = store.state.errors.filter(e=>!e.reviewedAt&&!String(e.qid).startsWith('practice:')&&!String(e.qid).startsWith('manual:')).map(e => e.qid).filter(Boolean);
  if (!errors.length) {navigate('/erreurs');return;}
  startSession({ count: Math.min(20, errors.length), fromErrors: errors, errorsOnly: true });
}
function startExam() {
  startSession({ count: 40, exam: true, studyMode:'test', fresh:true, label: 'Examen blanc' });
}

/* =======================================================================
   SESSION
   ======================================================================= */
export function quizSessionView({ lessonId } = {}) {
  let opts = {};
  try { opts = JSON.parse(sessionStorage.getItem('studyx.quiz.opts') || '{}'); } catch { }
  if (lessonId) opts.lessonId = lessonId;
  if (!opts.count) opts.count = 10;

  const testMode=opts.studyMode==='test';
  const lessonsForPool = opts.lessonId ? [LESSON_MAP[opts.lessonId]] : opts.subject ? (LESSONS_BY_SUBJECT[opts.subject] || []) : LESSONS;
  const label = opts.lessonId ? LESSON_MAP[opts.lessonId]?.title : opts.subject ? subName(opts.subject) : opts.label || 'Toutes matières';

  /* reprise éventuelle */
  const resumeKey = `studyx.quiz.resume.${label}.${opts.studyMode||"learn"}.${opts.timed?"timed":"free"}`;
  let resumed = null;
  try { resumed = JSON.parse(sessionStorage.getItem(resumeKey) || 'null'); } catch { }

  if(opts.fresh){resumed=null;delete opts.fresh;sessionStorage.setItem('studyx.quiz.opts',JSON.stringify(opts));}
  const state = resumed && resumed.questions?.length ? resumed : {
    questions: buildSession({ ...opts, seed: Date.now() }),
    index: 0, answers: [], startedAt: Date.now(), label,
  };
  if (!state.questions.length) {
    return h('div', { class: 'view' }, emptyState({
      icon: 'alert', title: 'Aucune question disponible',
      text: 'Cette combinaison de filtres ne renvoie aucune question. Essaie une autre leçon ou un autre niveau.',
      action: h('a', { class: 'btn pri', href: '#/qcm', text: 'Retour aux QCM' }),
    }));
  }

  const root = h('div', { class: 'quiz-wrap' });
  root.dataset.title = label;
  let selected = [];
  let validated = false;
  let timerId = null;
  let finished=false, examTimer,expired=false;
  window.addEventListener('studyx:dispose',()=>{clearInterval(timerId);clearInterval(examTimer)},{once:true});
  const qStart = { at: Date.now() };

  const top = h('div', { class: 'quiz-top' });
  const container = h('div', {});
  const foot = h('div', { class: 'quiz-foot' });
  const clock=h('div',{class:'sx-clock',role:'timer'});
  const limit=opts.exam&&Number(opts.duration)>0 ? Math.min(60,Number(opts.duration))*60000 : 0;
  if(limit)root.append(clock);
  root.append(top, container, foot);

  function persist() {
    try { sessionStorage.setItem(resumeKey, JSON.stringify(state)); } catch { }
  }

  function drawTop() {
    if(finished)return;clear(top);
    const pct = Math.min(100,(state.index / state.questions.length) * 100);
    top.append(...[
      h('button', { class: 'icon-btn', html: ico('x'), title: 'Quitter', 'aria-label':'Quitter la révision', onclick: () => { persist(); navigate('/qcm'); } }),
      h('div', { class: 'quiz-prog',role:'progressbar','aria-label':'Progression du quiz','aria-valuemin':'0','aria-valuemax':String(state.questions.length),'aria-valuenow':String(Math.min(state.index,state.questions.length)) }, h('i', { style: { width: `${pct}%` } })),
      h('span', { class: 'tiny num', style: { fontWeight: '650' }, text: `${Math.min(state.index+1,state.questions.length)} / ${state.questions.length}` }),
      state.streak && !testMode ? h('span', { class: 'streak', html: `${ico('flame')}<span>${state.streak}</span>` }) : null,
      opts.timed ? h('span', { class: 'pill warn', id: 'qTimer', text: '60 s' }) : null].filter(Boolean));
  }

  function current() { return state.questions[state.index]; }

  function drawQuestion() {
    clearInterval(timerId);clear(container); clear(foot);
    const q = current();
    if (!q) return drawSummary();
    selected = []; validated = false;
    root.classList.toggle('test-mode',testMode);
    qStart.at = Date.now();

    const card = h('div', { class: 'qcard',tabindex:'-1' });
    card.appendChild(h('div',{class:'study-question-label',text:`${testMode?'TEST':'APPRENDRE'} · ${state.label}`}));
    card.appendChild(h('div', { class: 'q-meta' },
      q.sub ? subBadge(q.sub, { small: true }) : null,
      h('span', { class: 'pill', text: difficultyLabel(q.diff) }),
      q.notion ? h('span', { class: 'pill', text: q.notion }) : null,
      opts.exam ? h('span', { class: 'pill acc', text: 'Examen blanc' }) : null));
    card.appendChild(h('div', { class: 'q-text',role:'heading','aria-level':'2', html: formatPrompt(q.prompt) }));

    const ansWrap = h('div', { class: 'ans' });
    q.options.forEach((o, i) => {
      ansWrap.appendChild(h('button', {
        dataset: { i: String(i) },'aria-pressed':'false',
        onclick: () => {
          if (validated) return;
          selected = [i];
          [...ansWrap.children].forEach(b => {b.dataset.state = b.dataset.i === String(i) ? 'sel' : '';b.setAttribute('aria-pressed',String(b.dataset.i===String(i)))});
          validateBtn.disabled = false;
        }
      }, h('span', { class: 'k', text: String.fromCharCode(65 + i) }), h('span', { html: formatPrompt(o.t) })));
    });
    card.appendChild(ansWrap);

    const corr = h('div', { class: 'corr',role:'status', hidden: true });
    card.appendChild(corr);

    const validateBtn = h('button', { class: 'btn pri', text: testMode?'Enregistrer la réponse':'Valider', disabled: true, onclick: () => validate(q, ansWrap, corr, validateBtn) });
    foot.append(
      h('span',{class:'study-key-help',text:'A–D : choisir · Entrée : continuer'}),
      h('div', { class: 'grow' }),
      h('button', { class: 'btn ghost', text: 'Passer', onclick: () => { if(validated)return;clearInterval(timerId); state.answers[state.index] = { given: null, ok: false }; state.index++; persist(); drawQuestion(); drawTop(); } }),
      validateBtn);
    container.appendChild(card);
    drawTop();
    if (opts.timed) startTimer();
    const prior=state.answers[state.index];if(prior){selected=prior.given===null?[]:[prior.given];validate(q,ansWrap,corr,validateBtn,false,true)}
    requestAnimationFrame(()=>{if(card.isConnected)card.focus({preventScroll:true})});
    persist();
  }

  function startTimer() {
    clearInterval(timerId);
    let left = 60;
    const el = () => document.getElementById('qTimer');
    timerId = setInterval(() => {
      left--;
      const e = el(); if (e) e.textContent = `${left} s`;
      if (left <= 0) { clearInterval(timerId); const q = current(); if (q && !validated) { const corr = container.querySelector('.corr'); const w = container.querySelector('.ans'); const b = foot.querySelector('.btn.pri'); validate(q, w, corr, b, true); } }
    }, 1000);
  }

  async function validate(q, ansWrap, corr, btn, timeout = false, restoring = false) {
    if (validated) return;
    validated = true;
    clearInterval(timerId);
    btn.disabled = true;
    const ok = isCorrect(q, selected[0]);
    [...ansWrap.children].forEach(b => {
      const i = +b.dataset.i;
      b.disabled=true;
      if (testMode) {b.dataset.state=selected.includes(i)?'sel':'';return;}
      if (q.answer.includes(i)) b.dataset.state = 'ok';
      else if (selected.includes(i)) b.dataset.state = 'ko';
    });
    const lesson = LESSON_MAP[q.lessonId];
    if(!restoring){
    state.answers[state.index] = { given: selected[0] ?? null, ok, at: Date.now() };
    store.state.learning ||= {answers:[],diagnostics:[]};
    store.state.learning.answers ||= [];
    store.state.learning.answers.push({qid:q.id,lessonId:q.lessonId,ok,given:q.options[selected[0]]?.t||'',at:Date.now(),kind:'qcm'});
    store.state.learning.answers=store.state.learning.answers.slice(-1000);
    state.streak = ok ? (state.streak || 0) + 1 : 0;
    const attempts = store.lessonProg(q.lessonId);
    attempts.quizAttempts = (attempts.quizAttempts || 0) + 1;
    attempts.quizCorrect = (attempts.quizCorrect || 0) + (ok ? 1 : 0);
    attempts.quizCount = attempts.quizAttempts;
    store.save();
    if (ok) {
      store.addXP(opts.exam ? 3 : 2, 'qcm');
      const p = store.lessonProg(q.lessonId);

      const total = state.answers.filter(a => a).length;
      const good = state.answers.filter(a => a?.ok).length;
      p.quizBest = Math.max(p.quizBest || 0, Math.round((good / Math.max(1, total)) * 100));
      store.save();
    } else {
      store.logError({
        qid: q.id, lessonId: q.lessonId, subject: q.sub, notion: q.notion,
        given: q.options[selected[0]]?.t ?? '—', right: q.options[q.answer[0]]?.t ?? '—',
        mapId: q.mapId, text: q.prompt.slice(0, 120),
      });
    }
    }
    corr.hidden = testMode;
    corr.innerHTML = `<b>${ok ? 'Correct' : 'Réponse incorrecte'}</b> — bonne réponse : ${esc(q.options[q.answer[0]]?.t || '')}
      <div class="why">${esc(q.explain || '')}</div>
      ${lesson ? `<div class="why" style="margin-top:8px"><a href="#/lecon/${lesson.id}" style="font-weight:600">Revoir la leçon « ${esc(lesson.title)} »</a></div>` : ''}`;
    if(!restoring)await store.flush();
    btn.replaceWith(h('button', { class: 'btn pri', text: state.index + 1 >= state.questions.length ? 'Voir le bilan' : 'Question suivante', onclick: () => { state.index++; persist(); drawQuestion(); } }));
    if(!testMode)corr.scrollIntoView({block:'nearest',behavior:'auto'});
    drawTop(); persist();
    store.emit('progress');
  }

  function drawSummary() {
    if(finished)return;finished=true;validated=true;clearInterval(examTimer);clock.remove();clearInterval(timerId);clear(container); clear(foot); clear(top);
    const good = state.answers.filter(a => a?.ok).length;
    const total = state.questions.length;
    const answered = state.answers.filter(a => a).length;
    const score = total ? good / total : 0;
    const time = Math.round(Math.min(limit||Infinity,Date.now() - state.startedAt) / 1000);
    sessionStorage.removeItem(resumeKey);

    store.state.quizSessions.unshift({
      at: Date.now(), label, total, good, time, score,
      subject: opts.subject || null, lessonId: opts.lessonId || null,
    });
    store.state.quizSessions = store.state.quizSessions.slice(0, 40);
    if (opts.lessonId) {
      const p = store.lessonProg(opts.lessonId);
      p.quizBest = Math.max(p.quizBest || 0, Math.round(score * 100));
      p.quizCount = p.quizAttempts || p.quizCount || answered;
      store.save();
    }
    store.addXP(Math.round(score * 20) + 5, 'session');
    store.save();

    const wrong = state.questions.filter((q, i) => !state.answers[i]?.ok);
    container.appendChild(h('div', { class: 'qcard', style: { textAlign: 'center' } },
      h('div', { style: { fontSize: '15px', fontWeight: '650', color: 'var(--text-2)' }, text: expired?'Temps écoulé':'Session terminée' }),
      h('div', { style: { fontSize: '46px', fontWeight: '700', letterSpacing: '-.04em', margin: '6px 0' }, text: `${good}/${total}` }),
      h('div', { class: 'muted', style: { fontSize: '14px' }, text: `${Math.round(score * 100)} % de réussite · ${fmtMin(Math.round(time / 60))}` }),
      h('div', { class: 'bar', style: { marginTop: '14px' } }, h('i', { style: { width: `${score * 100}%`, background: score >= 0.7 ? 'var(--ok)' : 'var(--warn)' } })),
      h('div', { class: 'chips', style: { justifyContent: 'center', marginTop: '16px' } },
        h('span', { class: 'chip', html: `${ico('check-circle')}<span>${good} justes</span>` }),
        h('span', { class: 'chip', html: `${ico('x-circle')}<span>${total - good} erreurs</span>` }),
        h('span', { class: 'chip', html: `${ico('sparkles')}<span>+${Math.round(score * 20) + 5} XP</span>` }))));

    if (wrong.length || opts.exam) {
      const list = h('div', { class: 'list', style: { marginTop: '16px' } });
      (opts.exam?state.questions:wrong).forEach(q => {
        const answer=state.answers[state.questions.indexOf(q)];
        list.appendChild(h('div', { class: 'row', style: { alignItems: 'flex-start' } },
          h('span', { class: 'sub-ico', html: icon(answer?.ok?'check-circle':'x-circle'),style:{color:answer?.ok?'var(--ok)':'var(--err)'} }),
          h('div', { class: 'grow' }, h('div', { class: 't', style: { fontSize: '12.5px' }, html: formatPrompt(q.prompt) }),
            h('div', { class: 's', style: { whiteSpace: 'normal' }, text: `Ta réponse : ${q.options[answer?.given]?.t||'Sans réponse'} · Correction : ${q.answer.map(i=>q.options[i]?.t).join(' / ')}. ${q.explain||''}` }))));
      });
      container.appendChild(h('div', { class: 'sec-h' }, h('h2', { text: opts.exam?'Correction détaillée':'À revoir' })), list);
    }
    foot.append(...[
      h('a', { class: 'btn', href: '#/erreurs', html: `${ico('alert')}<span>Carnet d’erreurs</span>` }),
      h('div', { class: 'grow' }),
      wrong.length?h('button',{class:'btn pri',text:'Réviser mes erreurs',onclick:()=>{sessionStorage.setItem(resumeKey,JSON.stringify({questions:wrong,index:0,answers:[],startedAt:Date.now(),label}));sessionStorage.setItem('studyx.quiz.opts',JSON.stringify({...opts,studyMode:opts.studyMode}));window.dispatchEvent(new Event('studyx:refresh'))}}):null,
      h('button', { class: 'btn', text: 'Recommencer', onclick: () => { sessionStorage.setItem('studyx.quiz.opts', JSON.stringify(opts)); window.dispatchEvent(new Event('studyx:refresh')); } }),
      h('button', { class: 'btn pri', text: 'Nouvelle session', onclick: () => navigate('/qcm') })].filter(Boolean));
  }

  function keys(e) {
    if (!root.isConnected) { document.removeEventListener('keydown', keys); return; }
    if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.target.closest('input,textarea,select,a'))return;
    if(finished)return;
    if(e.key==='Enter'&&e.target.closest('button'))return;
    if (validated) { if (e.key === 'Enter') { const b = foot.querySelector('.btn.pri'); if (b) b.click(); } return; }
    const n = 'abcdefgh'.indexOf(e.key.toLowerCase());
    if (n >= 0) { const btn = container.querySelector(`.ans button[data-i="${n}"]`); if (btn) btn.click(); }
    if (e.key === 'Enter') { const b = foot.querySelector('.btn.pri'); if (b&&!b.disabled) {e.preventDefault();b.click();} }
  }
  document.addEventListener('keydown',keys);window.addEventListener('studyx:dispose',()=>document.removeEventListener('keydown',keys),{once:true});

  drawQuestion();
  if(limit&&!finished){
    persist();
    const tick=()=>{
      const left=Math.max(0,Math.ceil((state.startedAt+limit-Date.now())/1000));
      clock.textContent='Temps restant · '+Math.floor(left/60)+' min '+String(left%60).padStart(2,'0')+' s';
      if(!left){expired=true;drawSummary()}
    };
    examTimer=setInterval(tick,500);tick();
  }
  return root;
}

function formatPrompt(text) {
  let s = String(text);
  /* met en forme les notations mathématiques courantes */
  s = s.replace(/\^([\-−]?\d+)/g, '<sup>$1</sup>');
  s = s.replace(/√(\d+)/g, '√$1');
  s = s.replace(/\n/g, '<br>');
  return esc(s).replace(/&lt;sup&gt;/g, '<sup>').replace(/&lt;\/sup&gt;/g, '</sup>').replace(/&lt;br&gt;/g, '<br>');
}
