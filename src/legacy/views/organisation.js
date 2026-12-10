import{agendaDay}from'../../school/agenda-day.mjs';
import{clockText}from'../../school/day.mjs';
import{analyseTask,taskKind}from'../../school/task-analysis.mjs';
/* STUDYX — organisation : emploi du temps, agenda, devoirs, contrôles, objectifs, planificateur */
import { h, ico, clear, esc, toast, modal, sheet, popover, confirmDialog, promptDialog, download, dayKey, pad, DAYS, DAYS_S, MONTHS, fmtDateLong, addDays, todayKey, fromKey, fmtMin } from '../core/ui.js';
import { icon } from '../core/icons.js';
import { store } from '../core/store.js';
import {activeTimetable,coursePeriod,timetablePeriod} from '../core/timetable.mjs';
import { SUBJECTS, SUBJECT_MAP, subColor, subShort, subName, LESSONS, LESSONS_BY_SUBJECT } from '../data/index.js';
import { pageHeader, emptyState } from './common.js';
import { navigate } from '../main.js';

const TYPES = {
  devoir: { label: 'Devoir', color: 'var(--accent)' },
  controle: { label: 'Contrôle', color: 'var(--err)' },
  revision: { label: 'Révision', color: 'var(--ok)' },
  perso: { label: 'Personnel', color: 'var(--text-2)' },
  sport: { label: 'Sport', color: '#00A97F' },
  vacances: { label: 'Vacances', color: 'var(--violet)' },
};

export function organisationView(mode = 'timetable') {
  const root = h('div', { class: mode==='agenda'?'view agenda-view':'view' });
  const titles = { timetable: 'Emploi du temps', agenda: 'Agenda', devoirs: 'Devoirs', controles: 'Contrôles', objectifs: 'Objectifs', planificateur: 'Planificateur intelligent' };
  root.dataset.title = titles[mode];
  root.appendChild(pageHeader({
    title: titles[mode],
    iconName: mode === 'timetable' ? 'calendar' : mode === 'agenda' ? 'calendar-days' : mode === 'objectifs' ? 'target' : mode === 'planificateur' ? 'brain' : 'clipboard-list',
    subtitle: mode === 'timetable'
      ? 'Horaires réels de la classe : STUDYX n’invente aucun cours. Ajoute les créneaux ou importe un fichier ICS.'
      : mode === 'planificateur'
        ? 'Propositions calculées à partir de ton emploi du temps réel, de tes contrôles, de tes erreurs et de tes révisions dues.'
        : null,
    actions: mode === 'timetable' ? [
      h('button', { class: 'btn', html: `${ico('upload')}<span>Importer ICS</span>`, onclick: importICS }),
      h('button', { class: 'btn', html: `${ico('download')}<span>Exporter ICS</span>`, onclick: exportICS }),
      h('button', { class: 'btn pri', html: `${ico('plus')}<span>Ajouter un cours</span>`, onclick: () => courseDialog() }),
    ] : mode === 'agenda' || mode === 'devoirs' || mode === 'controles' ? [
      h('button', { class: 'btn pri', html: `${ico('plus')}<span>Nouvel événement</span>`, onclick: () => eventDialog(mode === 'controles' ? 'controle' : 'devoir') }),
    ] : mode === 'objectifs' ? [
      h('button', { class: 'btn pri', html: `${ico('plus')}<span>Nouvel objectif</span>`, onclick: () => objectiveDialog() }),
    ] : [],
  }));
  const body = h('div', {});
  root.appendChild(body);

  if (mode === 'timetable') body.appendChild(timetableView());
  else if (mode === 'agenda') body.appendChild(agendaView());
  else if (mode === 'devoirs' || mode === 'controles') body.appendChild(eventsListView(mode === 'controles' ? 'controle' : 'devoir'));
  else if (mode === 'objectifs') body.appendChild(objectivesView());
  else if (mode === 'planificateur') body.appendChild(plannerView());
  return root;
}

/* =======================================================================
   EMPLOI DU TEMPS
   ======================================================================= */
let ttView = 'week';
function timetableView() {
  const wrap = h('div', {});
  const count=h('div',{class:'tiny muted'});
  const bar = h('div', { style: { display: 'flex', gap: '8px', marginBottom: '14px', flexWrap: 'wrap', alignItems: 'center' } },
    h('span',{class:'tiny muted',text:'Période'}),
    h('div',{class:'seg',role:'group','aria-label':'Période de l’emploi du temps'},...['Q1','Q2'].map(period=>h('button',{type:'button',text:period,'aria-pressed':String(timetablePeriod(store.state)===period),onclick:async()=>{store.state.settings.timetablePeriod=period;store.save();if(await store.flush()===false)return toast('La période n’a pas pu être enregistrée.','err');window.dispatchEvent(new Event('studyx:refresh'));}}))),
    h('div', { class: 'seg' },
      ...[['day', 'Jour'], ['week', 'Semaine'], ['list', 'Liste'], ['exams', 'Contrôles']].map(([k, l]) =>
        h('button', { 'aria-pressed': String(ttView === k), text: l, onclick: (e) => { ttView = k; [...e.currentTarget.parentNode.children].forEach(b => b.setAttribute('aria-pressed', 'false')); e.currentTarget.setAttribute('aria-pressed', 'true'); redraw(); } }))),
    count,
    h('button', { class: 'chip', style: { marginLeft: 'auto' }, html: `${ico('sliders')}<span>Horaires affichés</span>`, onclick: hoursDialog }),
    h('button', { class: 'chip', html: `${ico('trash')}<span>Vider</span>`, onclick: async () => { if (await confirmDialog({ title: 'Vider l’emploi du temps', message: 'Supprimer tous les créneaux des deux périodes Q1 et Q2 ? Cette action est irréversible.', danger: true, ok: 'Supprimer' })) { store.state.timetable = []; store.save(); redraw(); } } }));
  wrap.appendChild(bar);
  const zone = h('div', {});
  wrap.appendChild(zone);

  function redraw() {
    count.textContent=`${activeTimetable(store.state).length} créneaux enregistrés`;
    clear(zone);
    if (ttView === 'list') zone.appendChild(ttList());
    else if (ttView === 'exams') zone.appendChild(ttList('controle'));
    else if (ttView === 'day') zone.appendChild(ttDay());
    else zone.appendChild(ttWeek());
  }
  redraw();
  return wrap;
}

function ttWeek() {
  const t = store.state.prefs;
  const first = t.timetableFirstHour ?? 7, last = t.timetableLastHour ?? 17;
  const today = (new Date().getDay() + 6) % 7 + 1;
  if (!activeTimetable(store.state).length) {
    return emptyState({
      icon: 'calendar', title: 'Emploi du temps vide',
      text: 'STUDYX ne peut pas deviner tes horaires. Ajoute tes créneaux (matière, jour, heure) ou importe un fichier ICS depuis ton ENT / Pronote.',
      action: h('div', { style: { display: 'flex', gap: '8px', justifyContent: 'center' } },
        h('button', { class: 'btn pri', text: 'Ajouter un cours', onclick: () => courseDialog() }),
        h('button', { class: 'btn', text: 'Importer un ICS', onclick: importICS })),
    });
  }
  const days = activeTimetable(store.state).some(c => c.day >= 6) ? [1,2,3,4,5,6,7] : [1,2,3,4,5];
  const hourHeight = 78, total = (last-first)*60;
  const grid = h('div', { class: 'tt', style: { '--tt-days': days.length, '--tt-height': `${(last-first)*hourHeight}px`, '--tt-hour': `${hourHeight}px` } });
  grid.appendChild(h('div', { class: 'tt-h', text: 'Heure' }));
  for (const d of days) grid.appendChild(h('div', { class: `tt-h${d === today ? ' today' : ''}`, text: d === 7 ? DAYS[0] : DAYS[d] }));
  const axis = h('div', { class: 'tt-axis', 'aria-hidden': 'true' });
  for(let hh=first;hh<=last;hh++)axis.appendChild(h('span',{class:'tt-t',style:{top:`${(hh-first)*hourHeight}px`},text:`${pad(hh)}:00`}));
  grid.appendChild(axis);
  let dragOffset=0;
  for (const d of days) {
    const column=h('div',{class:'tt-day', 'aria-label':d===7?DAYS[0]:DAYS[d], dataset:{day:String(d)},
      ondragover:e=>e.preventDefault(),
      ondrop:async e=>{
        e.preventDefault();const c=store.state.timetable.find(x=>x.id===e.dataTransfer.getData('text/plain'));if(!c)return;
        const duration=toMin(c.end)-toMin(c.start);
        if(duration>total)return toast('Ce cours dépasse la plage affichée. Élargis les horaires.','warn');
        const offset=(e.clientY-column.getBoundingClientRect().top-dragOffset)/hourHeight*60;
        const start=Math.max(first*60,Math.min(last*60-duration,Math.round((first*60+offset)/5)*5));
        c.day=d;c.start=minToH(start);c.end=minToH(start+duration);store.save();if(await store.flush()===false)return toast('Le déplacement n’a pas pu être enregistré.','err');timetableViewReload();
      }
    });
    const entries=activeTimetable(store.state).filter(c=>c.day===d).map(c=>({c,start:Math.max(first*60,toMin(c.start)),end:Math.min(last*60,toMin(c.end))})).filter(x=>Number.isFinite(x.start)&&Number.isFinite(x.end)&&x.end>x.start).sort((a,b)=>a.start-b.start||a.end-b.end);
    // Share the column for simultaneous courses, without hiding either course.
    let group=[],lanes=[],groupEnd=-1;
    const finish=()=>{for(const x of group)x.lanes=lanes.length;group=[];lanes=[];};
    for(const x of entries){if(x.start>=groupEnd){finish();groupEnd=x.end;}else groupEnd=Math.max(groupEnd,x.end);let lane=lanes.findIndex(end=>end<=x.start);if(lane<0)lane=lanes.length;lanes[lane]=x.end;x.lane=lane;group.push(x);}finish();
    for(const {c,start,end,lane,lanes:count} of entries){
      const title=c.title||subName(c.subject), detail=`${c.start}–${c.end}${c.room?' · '+c.room:''}`;
      column.appendChild(h('button',{type:'button',class:'tt-ev',dataset:{sub:c.subject,courseId:c.id},draggable:'true',title:`${title} · ${detail}${c.teacher?' · '+c.teacher:''}`,'aria-label':`${title}, ${detail}${c.teacher?', '+c.teacher:''}. Modifier le cours`,
        style:{top:`${(start-first*60)/60*hourHeight}px`,height:`${(end-start)/60*hourHeight-2}px`,left:`calc(${lane/count*100}% + 3px)`,width:`calc(${100/count}% - 6px)`,borderLeftColor:subColor(c.subject),background:`color-mix(in srgb, ${subColor(c.subject)} 16%, var(--card))`,color:'var(--text)'},
        ondragstart:e=>{dragOffset=e.clientY-e.currentTarget.getBoundingClientRect().top;e.dataTransfer.setData('text/plain',c.id);e.dataTransfer.effectAllowed='move';},onclick:()=>courseDialog(c)
      },h('b',{text:title}),h('span',{text:detail})));
    }
    grid.appendChild(column);
  }
  return h('div', { class: 'tt-wrap' }, grid);
}
function timetableViewReload() { navigate('/emploi-du-temps'); window.dispatchEvent(new Event('studyx:refresh')); }

function ttDay() {
  const t = store.state.prefs;
  const first = t.timetableFirstHour ?? 7, last = t.timetableLastHour ?? 17;
  const day = (new Date().getDay() + 6) % 7 + 1;
  const courses = activeTimetable(store.state).filter(c => c.day === day).sort((a, b) => a.start.localeCompare(b.start));
  const list = h('div', { class: 'list' });
  if (!courses.length) return emptyState({ icon: 'calendar', title: 'Aucun cours aujourd’hui', text: 'Ajoute un créneau ou consulte la vue semaine.' });
  let cursor = first * 60;
  for (const c of courses) {
    const s = toMin(c.start);
    if (s - cursor >= 30) list.appendChild(h('div', { class: 'row', style: { background: 'transparent', border: 'none', opacity: .6 } },
      h('span', { class: 'pill', text: `${pad(Math.floor(cursor / 60))}:${pad(cursor % 60)}` }), h('span', { class: 'tiny muted', text: s - cursor >= 60 ? 'Pause / temps libre' : 'Intercours' })));
    list.appendChild(h('div', { class: 'row', dataset: { sub: c.subject }, onclick: () => courseDialog(c) },
      h('span', { style: { width: '4px', alignSelf: 'stretch', borderRadius: '2px', background: subColor(c.subject) } }),
      h('div', { class: 'grow' }, h('div', { class: 't', text: c.title || subName(c.subject) }), h('div', { class: 's', text: `${c.start} – ${c.end}${c.room ? ' · ' + c.room : ''}` })),
      h('span', { class: 'pill', dataset: { sub: c.subject }, text: subShort(c.subject) })));
    cursor = toMin(c.end);
  }
  return list;
}

function ttList(type = null) {
  const list = h('div', { class: 'list' });
  const days = [1, 2, 3, 4, 5, 6];
  for (const d of days) {
    const courses = activeTimetable(store.state).filter(c => c.day === d).sort((a, b) => a.start.localeCompare(b.start));
    if (!courses.length) continue;
    list.appendChild(h('div', { class: 'sec-h', style: { margin: '10px 0 6px' } }, h('h2', { style: { fontSize: '15px' }, text: DAYS[d] })));
    for (const c of courses) list.appendChild(h('div', { class: 'row', dataset: { sub: c.subject }, onclick: () => courseDialog(c) },
      h('span', { class: 'sub-ico', style: { background: `color-mix(in srgb, ${subColor(c.subject)} 14%, transparent)`, color: subColor(c.subject) }, html: icon(SUBJECT_MAP[c.subject]?.icon) }),
      h('div', { class: 'grow' }, h('div', { class: 't', text: c.title || subName(c.subject) }), h('div', { class: 's', text: `${c.start} – ${c.end}${c.room ? ' · ' + c.room : ''}${c.teacher ? ' · ' + c.teacher : ''}` })),
      h('a', { class: 'chip', href: `#/matieres`, text: 'Cours' })));
  }
  if (!list.children.length) return emptyState({ icon: 'calendar', title: 'Aucun créneau', text: 'Ajoute tes cours pour activer le suivi du cours actuel et le planificateur.' });
  return list;
}

function courseDialog(course = null) {
  const c = course ? { ...course } : { day: 1, start: '08:00', end: '09:00', subject: 'math', title: '', room: '', teacher: '' };
  const f = {};
  f.period=h('select',{class:'input','aria-label':'Période du cours'},...[["all","Q1 et Q2"],["Q1","Q1 seulement"],["Q2","Q2 seulement"]].map(([value,text])=>h('option',{value,text,selected:(course?coursePeriod(course):timetablePeriod(store.state))===value?true:null})));
  const body = h('div', {});
  const field = (label, node) => { node.setAttribute('aria-label',label); body.appendChild(h('div', { class: 'field' }, h('label', { text: label }), node)); };
  f.subject = h('select', { class: 'input' }, ...SUBJECTS.map(s => h('option', { value: s.id, text: s.name, selected: c.subject === s.id ? true : null })));
  f.title = h('input', { class: 'input', value: c.title || '', placeholder: 'Intitulé (facultatif)' });
  f.day = h('select', { 'aria-label':'Jour', class: 'input' }, ...[1, 2, 3, 4, 5, 6, 7].map(d => h('option', { value: String(d), text: d === 7 ? 'Dimanche' : DAYS[d], selected: c.day === d ? true : null })));
  f.start = h('input', { class: 'input', type: 'time', 'aria-label':'Début', value: c.start });
  f.end = h('input', { class: 'input', type: 'time', 'aria-label':'Fin', value: c.end });
  f.room = h('input', { 'aria-label':'Salle', class: 'input', value: c.room || '', placeholder: 'Salle' });
  f.teacher = h('input', { 'aria-label':'Professeur', class: 'input', value: c.teacher || '', placeholder: 'Professeur' });
  field('Matière', f.subject); field('Intitulé', f.title);field('Période du cours',f.period);
  body.appendChild(h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' } },
    h('div', { class: 'field' }, h('label', { text: 'Jour' }), f.day),
    h('div', { class: 'field' }, h('label', { text: 'Début' }), f.start),
    h('div', { class: 'field' }, h('label', { text: 'Fin' }), f.end)));
  body.appendChild(h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' } },
    h('div', { class: 'field' }, h('label', { text: 'Salle' }), f.room),
    h('div', { class: 'field' }, h('label', { text: 'Professeur' }), f.teacher)));
  const m = modal({
    title: course ? 'Modifier le cours' : 'Ajouter un cours', body, iconName: 'calendar',
    footer: [
      course ? h('button', { class: 'btn danger', text: 'Supprimer', onclick: () => { store.state.timetable = store.state.timetable.filter(x => x.id !== course.id); store.save(); m.close(); window.dispatchEvent(new Event('studyx:refresh')); } }) : null,
      h('button', { class: 'btn ghost', text: 'Annuler', onclick: () => m.close() }),
      h('button', {
        class: 'btn pri', text: 'Enregistrer', onclick: async (ev) => {
          const entry = { period:f.period.value, id: course?.id || `c${Date.now()}`, day: +f.day.value, start: f.start.value, end: f.end.value, subject: f.subject.value, title: f.title.value.trim(), room: f.room.value.trim(), teacher: f.teacher.value.trim() };
          if (!entry.start || !entry.end || entry.end <= entry.start) return toast('Horaires invalides', 'err');
          const existing = store.state.timetable.findIndex(x => x.id === entry.id);
          existing >= 0 ? store.state.timetable[existing] = entry : store.state.timetable.push(entry);
          store.save(); m.close(); window.dispatchEvent(new Event('studyx:refresh'));
        }
      }),
    ].filter(Boolean),
  });
}

function hoursDialog() {
  const t = store.state.prefs;
  const a = h('input', { class: 'input', type: 'number', min: '0', max: '23', value: t.timetableFirstHour });
  const b = h('input', { class: 'input', type: 'number', min: '1', max: '24', value: t.timetableLastHour });
  a.setAttribute('aria-label','Première heure');b.setAttribute('aria-label','Dernière heure');
  const m = modal({
    title: 'Horaires affichés', iconName: 'clock',
    body: h('div', {}, h('div', { class: 'field' }, h('label', { text: 'Première heure' }), a), h('div', { class: 'field' }, h('label', { text: 'Dernière heure' }), b)),
    footer: [h('button', { class: 'btn ghost', text: 'Annuler', onclick: () => m.close() }), h('button', { class: 'btn pri', text: 'Appliquer', onclick: () => { if(!Number.isInteger(+a.value)||!Number.isInteger(+b.value)||+a.value<0||+b.value>24||+a.value>=+b.value)return toast('Choisis une heure de fin après l’heure de début, entre 0 et 24 h.','err'); t.timetableFirstHour = +a.value; t.timetableLastHour = +b.value; store.save(); m.close(); window.dispatchEvent(new Event('studyx:refresh')); } })],
  });
}

/* ICS */
function importICS() {
  const input = h('input', { type: 'file', accept: '.ics,text/calendar' });
  const area = h('textarea', { class: 'input', placeholder: 'Ou colle ici le contenu d’un fichier ICS…', style: { minHeight: '120px', fontFamily: 'var(--font-mono)', fontSize: '11.5px' } });
  const m = modal({
    title: 'Importer un emploi du temps (ICS)', iconName: 'upload',
    body: h('div', {},
      h('p', { class: 'tiny muted', style: { marginBottom: '10px' }, text: 'Formats acceptés : fichier .ics exporté depuis un ENT, Pronote, Google Agenda ou Apple Calendrier. Les cours récurrents hebdomadaires sont convertis en créneaux.' }),
      input, h('div', { class: 'hr' }), area),
    footer: [
      h('button', { class: 'btn ghost', text: 'Annuler', onclick: () => m.close() }),
      h('button', {
        class: 'btn pri', text: 'Importer', onclick: async () => {
          const text = input.files?.[0] ? await input.files[0].text() : area.value;
          if (!text) return toast('Aucun contenu ICS', 'err');
          const parsed = parseICS(text);
          if (!parsed.length) return toast('Aucun cours récurrent détecté', 'warn');
          const signature=c=>JSON.stringify([c.day,c.start,c.end,(c.title||'').trim().toLowerCase(),(c.room||'').trim().toLowerCase(),coursePeriod(c)]);
          const seen=new Set(store.state.timetable.map(signature));
          const added=parsed.filter(c=>{const key=signature(c);if(seen.has(key))return false;seen.add(key);return true;});
          if(!added.length){m.close();return toast('Ces cours sont déjà présents. Aucun doublon ajouté.');}
          store.state.timetable = [...store.state.timetable, ...added];
          store.state.settings.icsImported = true;
          store.save(); m.close();
          toast(`${added.length} créneaux importés`);
          window.dispatchEvent(new Event('studyx:refresh'));
        }
      }),
    ],
  });
}
function parseICS(text) {
  const lines = text.replace(/\r\n[ \t]/g, '').split(/\r?\n/);
  const out = [];
  let ev = null;
  const un = (s) => s.replace(/\\,/g, ',').replace(/\\n/g, ' ').replace(/\\/g, '');
  for (const line of lines) {
    if (line.startsWith('BEGIN:VEVENT')) ev = {};
    else if (line.startsWith('END:VEVENT') && ev) {
      if (ev.dtstart && ev.dtend && ev.dtend > ev.dtstart && ev.dtend.toDateString() === ev.dtstart.toDateString()) {
        const day = ev.dtstart.getDay();
        const dayNum = day === 0 ? 7 : day;
        const start = `${pad(ev.dtstart.getHours())}:${pad(ev.dtstart.getMinutes())}`;
        const end = ev.dtend ? `${pad(ev.dtend.getHours())}:${pad(ev.dtend.getMinutes())}` : `${pad(ev.dtstart.getHours() + 1)}:00`;
        const name = ev.summary || 'Cours';
        const subject = guessSubject(name);
        out.push({ id: `ics${Date.now()}${out.length}`, day: dayNum, start, end, subject, title: name, room: ev.location || '', teacher: ev.teacher || '',period:['Q1','Q2','all'].includes(ev.period)?ev.period:coursePeriod({title:name}) });
      }
      ev = null;
    }
    else if (ev) {
      const i = line.indexOf(':');
      if (i < 0) continue;
      const key = line.slice(0, i).split(';')[0].toUpperCase();
      const val = line.slice(i + 1);
      if (key === 'SUMMARY') ev.summary = un(val);
      else if (key === 'LOCATION') ev.location = un(val);
      else if (key === 'X-STUDYX-TEACHER') ev.teacher = un(val);
      else if (key === 'X-STUDYX-PERIOD') ev.period = val;
      else if (key === 'DTSTART') ev.dtstart = parseICSDate(val);
      else if (key === 'DTEND') ev.dtend = parseICSDate(val);
    }
  }
  return out;
}
function parseICSDate(v) {
  const m = v.match(/(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})/);
  if (!m || +m[4]>23 || +m[5]>59) return null;
  const date=new Date(+m[1],+m[2]-1,+m[3],+m[4],+m[5]);
  return date.getFullYear()===+m[1]&&date.getMonth()===+m[2]-1&&date.getDate()===+m[3]?date:null;
}
function guessSubject(name) {
  const n = name.toLowerCase();
  if (/dnl/.test(n)) return 'dnl';
  if (/emc|moral.*civi/.test(n)) return 'emc';
  if (/accomp|^ap$/.test(n)) return 'ap';
  if (/math/.test(n)) return 'math';
  if (/fran/.test(n)) return 'fr';
  if (/hist|géo|geo/.test(n)) return 'hg';
  if (/phys|chim/.test(n)) return 'pc';
  if (/svt|bio/.test(n)) return 'svt';
  if (/ses|éco|eco/.test(n)) return 'ses';
  if (/angl/.test(n)) return 'en';
  if (/chin/.test(n)) return 'zh';
  if (/snt|num/.test(n)) return 'snt';
  if (/eps|sport/.test(n)) return 'eps';
  return 'math';
}
function exportICS() {
  const now = new Date();
  const d = (dayNum, hhmm) => {
    const target = addDays(now, ((dayNum - ((now.getDay() + 6) % 7 + 1)) + 7) % 7);
    const [hh, mm] = hhmm.split(':');
    return `${target.getFullYear()}${pad(target.getMonth() + 1)}${pad(target.getDate())}T${hh}${mm}00`;
  };
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//STUDYX//Emploi du temps//FR', 'CALSCALE:GREGORIAN'];
  for (const c of activeTimetable(store.state)) {
    lines.push('BEGIN:VEVENT', `UID:${c.id}@studyx`, `SUMMARY:${(c.title || subName(c.subject)).replace(/,/g, '\\,')}`,
      `DTSTART:${d(c.day, c.start)}`, `DTEND:${d(c.day, c.end)}`, 'RRULE:FREQ=WEEKLY',
      `LOCATION:${(c.room || '').replace(/,/g, '\\,')}`,`X-STUDYX-PERIOD:${coursePeriod(c)}`,`X-STUDYX-TEACHER:${(c.teacher||'').replace(/,/g,'\\,')}`, 'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  download(`studyx-emploi-du-temps-${timetablePeriod(store.state)}.ics`, lines.join('\r\n'), 'text/calendar');
  toast('Fichier ICS exporté');
}

/* =======================================================================
   AGENDA / ÉVÉNEMENTS
   ======================================================================= */
let calMonth = new Date();
function agendaView() {
  const wrap = h('div', {class:'agenda-page'});
  const bar = h('div', { class:'agenda-toolbar', style: { display: 'flex', flexWrap:'wrap', alignItems: 'center', gap: '8px', marginBottom: '14px' } },
    h('button', { class: 'icon-btn', html: ico('chevron-left'), 'aria-label':'Mois précédent', onclick: () => { calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() - 1, 1); redraw(); } }),
    h('div', { style: { fontWeight: '650', fontSize: '15px', minWidth: '170px', textAlign: 'center' }, text: `${MONTHS[calMonth.getMonth()]} ${calMonth.getFullYear()}` }),
    h('button', { class: 'icon-btn', html: ico('chevron-right'), 'aria-label':'Mois suivant', onclick: () => { calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() + 1, 1); redraw(); } }),
    h('button', { class: 'chip', text: 'Aujourd’hui', onclick: () => { calMonth = new Date(); redraw(); } }),
    h('div', { style: { flex: 1 } }),
    h('button', { class: 'chip', html: `${ico('download')}<span>Exporter les événements</span>`, onclick: () => download('studyx-evenements.json', JSON.stringify(store.state.events, null, 2)) }));
  const zone = h('div', {});
  wrap.append(bar, zone);

  function openDay(date){
    const day=agendaDay(store.state,date);
    const body=h('div',{class:'agenda-day-details'});
    let dialog;
    const go=path=>{dialog.close();navigate(path)};
    const eventCard=e=>{
      const analysis=analyseTask(e,{meta:store.state.settings.homeworkMeta?.[e.id]});
      return h('article',{class:'agenda-day-event'},h('button',{class:'agenda-day-event-title',text:(e.time?e.time+' · ':'')+e.title,onclick:()=>{dialog.close();eventDialog(e.type,e.date,e)}}),h('p',{class:'tiny muted',text:[e.subjectName||subName(e.subject)||'',e.done?'Terminé':'À faire',e.minutes?e.minutes+' min':''].filter(Boolean).join(' · ')}),e.notes?h('details',{},h('summary',{text:'Consignes et détails'}),h('p',{class:'agenda-day-notes',text:e.notes})):null,h('div',{class:'agenda-day-actions'},e.lessonId?h('button',{class:'btn ghost',text:'Ouvrir le cours',onclick:()=>go('/lecon/'+encodeURIComponent(e.lessonId))}):null,['devoir','controle','revision'].includes(e.type)?h('button',{class:'btn ghost',text:'Mes révisions',onclick:()=>go('/revisions-travail?event='+encodeURIComponent(e.sourceEventId||e.id))}):null,analysis.kind==='control'&&!e.done?h('button',{class:'btn pri',text:'Préparer ce contrôle',onclick:()=>go('/preparer?event='+encodeURIComponent(e.id))}):null));
    };
    const courses=h('section',{class:'agenda-day-section','aria-label':'Cours du jour'},h('h4',{text:`Cours (${day.courses.length})`}),h('p',{class:'tiny muted',text:day.source+(day.source.startsWith('Planning manuel')?' · période sélectionnée, sans déduire l’alternance de cette date.':' · horaires reçus pour cette date.')}));
    for(const c of day.courses)courses.appendChild(h('article',{class:'agenda-day-course'},h('time',{text:clockText(c.startMinute)+' – '+clockText(c.endMinute)}),h('b',{text:c.title||subName(c.subject)||'Cours'}),h('p',{text:[c.room?'Salle '+c.room:'Salle non renseignée',c.teacher||''].filter(Boolean).join(' · ')}),h('button',{class:'btn ghost',text:'Voir dans mon emploi du temps',onclick:()=>go('/emploi-du-temps')})));
    if(!day.courses.length)courses.appendChild(h('p',{text:'Aucun cours enregistré pour cette date. Vérifie les données importées ou ton planning manuel.'}));
    body.appendChild(courses);
    for(const [label,rows] of [['Devoirs',day.homework],['Contrôles',day.controls],['Révisions',day.revisions],['Autres événements',day.other]]){
      body.appendChild(h('section',{class:'agenda-day-section','aria-label':label+' du jour'},h('h4',{text:`${label} (${rows.length})`}),rows.length?h('div',{},...rows.map(eventCard)):h('p',{class:'tiny muted',text:'Aucun élément enregistré pour ce jour.'})));
    }
    body.appendChild(h('button',{class:'btn pri',text:'Ajouter un événement ce jour',onclick:()=>{dialog.close();eventDialog('devoir',date)}}));
    dialog=modal({title:'Ma journée du '+date.split('-').reverse().join('/'),iconName:'calendar-days',body,wide:true});dialog.el.classList.add('agenda-day-modal');
  }
  function redraw() {
    clear(zone);
    const y = calMonth.getFullYear(), m = calMonth.getMonth();
    const first = new Date(y, m, 1);
    const startOffset = (first.getDay() + 6) % 7;
    const days = new Date(y, m + 1, 0).getDate();
    const cal = h('div', { class: 'cal' });
    for (let i = 0; i < 7; i++) cal.appendChild(h('div', { class: 'cal-h', text: DAYS_S[(i + 1) % 7] }));
    const today = todayKey();
    for (let i = 0; i < startOffset; i++) cal.appendChild(h('div', { class: 'cal-d out' }));
    for (let d = 1; d <= days; d++) {
      const key = dayKey(new Date(y, m, d));
      const evs = store.state.events.filter(e => e.date === key);
      cal.appendChild(h('div', { class: `cal-d${key === today ? ' today' : ''}`, onclick: () => openDay(key) },
        h('button', {class:'n agenda-day-number',text:String(d),'aria-label':'Voir les événements du '+key,onclick:ev=>{ev.stopPropagation();openDay(key,evs)}}),
        ...evs.slice(0, 3).map(e => h('button', {type:'button',class: 'cal-ev', title:e.title,'aria-label':e.title, dataset: { sub: e.subject }, text: e.title, onclick: (ev) => { ev.stopPropagation(); eventDialog(e.type, e.date, e); } })),
        evs.length > 3 ? h('button',{class:'agenda-day-more',text:`+${evs.length-3}`,'aria-label':`Voir les ${evs.length} événements du ${key}`,onclick:ev=>{ev.stopPropagation();openDay(key,evs)}}) : null));
    }
    zone.appendChild(cal);
    zone.appendChild(h('div', { class: 'sec-h' }, h('h2', { text: 'À venir' })));
    const upcoming = store.state.events.filter(e => e.date >= today).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 8);
    zone.appendChild(upcoming.length ? h('div', { class: 'list' }, ...upcoming.map(e => eventRow(e))) : emptyState({ icon: 'calendar-days', title: 'Aucun événement à venir', action: h('button', { class: 'btn pri', text: 'Ajouter un devoir', onclick: () => eventDialog('devoir') }) }));
  }
  redraw();
  return wrap;
}

function eventRow(e) {
  const analysis=['devoir','controle'].includes(e.type)?analyseTask(e,{meta:store.state.settings.homeworkMeta?.[e.id]}):null;
  return h('div', { class: 'row agenda-task-row', onclick: () => eventDialog(e.type, e.date, e) },
    h('button', {
      class: 'icon-btn', style: { color: e.done ? 'var(--ok)' : 'var(--text-3)' }, 'aria-label': 'Marquer comme fait',
      html: icon(e.done ? 'check-circle' : 'circle-dot'),
      onclick: (ev) => { ev.stopPropagation(); e.done = !e.done; store.save(); window.dispatchEvent(new Event('studyx:refresh')); }
    }),
    h('div', { class: 'grow' },
      h('div', { class: 't', style: { textDecoration: e.done ? 'line-through' : 'none', opacity: e.done ? .6 : 1 }, text: e.title }),
      h('div', { class: 's', text: `${e.date}${e.time ? ' · ' + e.time : ''}${e.subject ? ' · ' + subShort(e.subject) : ''}${e.chapters?.length ? ' · ' + e.chapters.length + ' chapitre(s)' : ''}` })),
    e.lessonId&&LESSONS.some(l=>l.id===e.lessonId)?h('a',{class:'btn sm',href:'#/lecon/'+encodeURIComponent(e.lessonId),text:'Ouvrir le chapitre',onclick:ev=>ev.stopPropagation()}):null,
    ['devoir','controle','revision'].includes(e.type)?h('a',{class:'btn sm',href:'#/revisions-travail?event='+encodeURIComponent(e.sourceEventId||e.id),text:'Mes révisions',onclick:ev=>ev.stopPropagation()}):null,
    analysis?.kind==='control'?h('a',{class:'btn sm',href:'#/preparer?event='+encodeURIComponent(e.id),text:'Préparer ce contrôle',onclick:ev=>ev.stopPropagation()}):null,
    analysis&&!e.done?h('span',{class:'pill',title:analysis.reason,text:'Priorité '+(analysis.priority==='high'?'haute':analysis.priority==='low'?'basse':'normale')}):null,
    h('span', { class: 'pill', style: { color: TYPES[e.type]?.color, background: `color-mix(in srgb, ${TYPES[e.type]?.color} 12%, transparent)` }, text: TYPES[e.type]?.label || e.type }));
}

function eventsListView(type) {
  const today = todayKey();
  const list = store.state.events.filter(e => type==='controle'?(e.type==='controle'||e.type==='devoir'&&taskKind(e,store.state.settings.homeworkMeta?.[e.id]).kind==='control'):e.type===type).sort((a, b) => a.date.localeCompare(b.date));
  const upcoming = list.filter(e => !e.done);
  const done = list.filter(e => e.done);
  const wrap = h('div', {});
  if (!list.length) return emptyState({
    icon: type === 'controle' ? 'exam' : 'clipboard-list',
    title: type === 'controle' ? 'Aucun contrôle enregistré' : 'Aucun devoir enregistré',
    text: 'Ajoute une échéance : elle apparaîtra sur l’accueil, dans l’agenda et dans le planificateur.',
    action: h('button', { class: 'btn pri', text: 'Ajouter', onclick: () => eventDialog(type) }),
  });
  wrap.appendChild(h('div', { class: 'sec-h' }, h('h2', { text: `À faire (${upcoming.length})` })));
  wrap.appendChild(upcoming.length ? h('div', { class: 'list' }, ...upcoming.map(e => eventRow(e))) : emptyState({ icon: 'check-circle', title: 'Tout est fait', text: 'Rien en attente pour cette catégorie.' }));
  if (done.length) {
    wrap.appendChild(h('div', { class: 'sec-h' }, h('h2', { text: `Terminés (${done.length})` })));
    wrap.appendChild(h('div', { class: 'list' }, ...done.slice(0, 20).map(e => eventRow(e))));
  }
  return wrap;
}

export function eventDialog(type = 'devoir', date = todayKey(), existing = null) {
  const e = existing ? { ...existing } : { type, date, title: '', subject: '', time: '', chapters: [], notes: '', done: false };
  const draftId=existing?.id||crypto.randomUUID();
  const f = {
    lesson:h('select',{class:'input','aria-label':'Chapitre associé'},h('option',{value:'',text:'Aucun chapitre associé'}),...LESSONS.map(l=>h('option',{value:l.id,text:subName(l.sub)+' · '+l.title,selected:e.lessonId===l.id?true:null}))),
    title: h('input', { class: 'input', 'aria-label':'Intitulé de l’événement', value: e.title, placeholder: 'Ex. Contrôle chapitre 4 — fonctions affines' }),
    type: h('select', { class: 'input', 'aria-label':'Type de l’événement' }, ...Object.entries(TYPES).map(([k, v]) => h('option', { value: k, text: v.label, selected: e.type === k ? true : null }))),
    subject: h('select', { class: 'input' }, h('option', { value: '', text: '—' }), ...SUBJECTS.map(s => h('option', { value: s.id, text: s.name, selected: e.subject === s.id ? true : null }))),
    date: h('input', { class: 'input', type: 'date', 'aria-label':'Date de l’événement', value: e.date || todayKey() }),
    time: h('input', { class: 'input', type: 'time', value: e.time || '' }),
    notes: h('textarea', { class: 'input', value: e.notes || '', placeholder: 'Détails, pages, chapitres…' }),
  };
  const m = modal({
    title: existing ? 'Modifier l’événement' : 'Nouvel événement', iconName: 'calendar-days',
    body: h('div', {},
      h('div', { class: 'field' }, h('label', { text: 'Intitulé' }), f.title),
      h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' } },
        h('div', { class: 'field' }, h('label', { text: 'Type' }), f.type),
        h('div', { class: 'field' }, h('label', { text: 'Matière' }), f.subject)),
      h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' } },
        h('div', { class: 'field' }, h('label', { text: 'Date' }), f.date),
        h('div', { class: 'field' }, h('label', { text: 'Heure (facultatif)' }), f.time)),
      h('div', { class: 'field' }, h('label', { text: 'Chapitre associé (facultatif)' }), f.lesson),
      h('div', { class: 'field' }, h('label', { text: 'Notes' }), f.notes)),
    footer: [
      existing ? h('button', { class: 'btn danger', text: 'Supprimer', onclick: () => { store.state.events = store.state.events.filter(x => x.id !== existing.id); store.save(); m.close(); window.dispatchEvent(new Event('studyx:refresh')); } }) : null,
      h('button', { class: 'btn ghost', text: 'Annuler', onclick: () => m.close() }),
      h('button', {
        class: 'btn pri', text: 'Enregistrer', onclick: async (ev) => {
          const entry = {
            id:draftId, lessonId:f.lesson.value, title: f.title.value.trim() || (TYPES[f.type.value].label + ' ' + (subShort(f.subject.value) || '')),
            type: f.type.value, subject: (LESSONS.find(l=>l.id===f.lesson.value)?.sub||f.subject.value), date: f.date.value, time: f.time.value, notes: f.notes.value, done: existing?.done || false,
          };
          if (!entry.date) return toast('Choisis une date', 'err');
          const i = store.state.events.findIndex(x => x.id === entry.id);
          i >= 0 ? store.state.events[i] = { ...store.state.events[i], ...entry } : store.state.events.push(entry);
          const saveButton=ev.currentTarget;saveButton.disabled=true;store.save();if(await store.flush()===false){saveButton.disabled=false;return toast('L’enregistrement a échoué. Garde cet onglet ouvert et exporte tes données.','err');}m.close(); window.dispatchEvent(new Event('studyx:refresh'));
        }
      }),
    ].filter(Boolean),
  });
}

/* =======================================================================
   OBJECTIFS
   ======================================================================= */
function objectivesView() {
  const objs = store.state.objectives;
  const wrap = h('div', {});
  if (!objs.length) return emptyState({
    icon: 'target', title: 'Aucun objectif défini',
    text: 'Un objectif peut porter sur une moyenne visée, un nombre de QCM par jour ou un temps de travail hebdomadaire. La progression est calculée à partir de tes données réelles.',
    action: h('button', { class: 'btn pri', text: 'Créer un objectif', onclick: () => objectiveDialog() }),
  });
  for (const o of objs) {
    const cur = objectiveProgress(o);
    wrap.appendChild(h('div', { class: 'card', style: { marginBottom: '10px' } },
      h('div', { style: { display: 'flex', alignItems: 'center', gap: '10px' } },
        h('span', { class: 'sub-ico', html: icon('target') }),
        h('div', { style: { flex: 1 } },
          h('div', { style: { fontWeight: '650', fontSize: '14px' }, text: o.label }),
          h('div', { class: 'tiny muted', text: `${labelObjective(o)} · ${cur.text}` })),
        h('button', { class: 'icon-btn', html: ico('pencil'), onclick: () => objectiveDialog(o) }),
        h('button', { class: 'icon-btn', html: ico('trash'), onclick: () => { store.state.objectives = objs.filter(x => x.id !== o.id); store.save(); window.dispatchEvent(new Event('studyx:refresh')); } })),
      h('div', { class: 'bar', style: { marginTop: '10px' } }, h('i', { style: { width: `${Math.min(100, cur.pct)}%`, background: cur.pct >= 100 ? 'var(--ok)' : 'var(--accent)' } }))));
  }
  return wrap;
}
function labelObjective(o) {
  if (o.kind === 'moyenne') return 'Moyenne visée';
  if (o.kind === 'qcm') return 'Questions par jour';
  if (o.kind === 'temps') return 'Minutes par jour';
  if (o.kind === 'cartes') return 'Cartes mentales maîtrisées';
  return 'Objectif';
}
function objectiveProgress(o) {
  if (o.kind === 'moyenne') {
    const notes = store.state.notes;
    if (!notes.length) return { pct: 0, text: 'aucune note saisie' };
    let s = 0, c = 0;
    for (const n of notes) { s += (n.value / n.bareme) * 20 * n.coef; c += n.coef; }
    const avg = c ? s / c : 0;
    return { pct: (avg / o.target) * 100, text: `${avg.toFixed(2)} / ${o.target}` };
  }
  if (o.kind === 'qcm') {
    const today = store.state.quizSessions.filter(s => new Date(s.at).toDateString() === new Date().toDateString());
    const n = today.reduce((a, s) => a + s.total, 0);
    return { pct: (n / o.target) * 100, text: `${n} / ${o.target} aujourd’hui` };
  }
  if (o.kind === 'temps') {
    const today = store.state.focus.sessions.filter(s => new Date(s.at).toDateString() === new Date().toDateString()).reduce((a, s) => a + s.min, 0);
    return { pct: (today / o.target) * 100, text: `${today} / ${o.target} min aujourd’hui` };
  }
  if (o.kind === 'cartes') {
    const m = Object.values(store.state.mapMeta || {}).filter(x => x.mastery >= 100).length;
    return { pct: (m / o.target) * 100, text: `${m} / ${o.target} maîtrisées` };
  }
  return { pct: 0, text: '—' };
}
function objectiveDialog(existing) {
  const o = existing || { kind: 'moyenne', target: 15, label: 'Atteindre 15 de moyenne générale' };
  const label = h('input', { class: 'input', value: o.label });
  const kind = h('select', { class: 'input' }, ...[['moyenne', 'Moyenne générale visée'], ['qcm', 'Questions par jour'], ['temps', 'Minutes de travail par jour'], ['cartes', 'Cartes mentales maîtrisées']].map(([k, l]) => h('option', { value: k, text: l, selected: o.kind === k ? true : null })));
  const target = h('input', { class: 'input', type: 'number', value: String(o.target), min: '1' });
  const m = modal({
    title: existing ? 'Modifier l’objectif' : 'Nouvel objectif', iconName: 'target',
    body: h('div', {},
      h('div', { class: 'field' }, h('label', { text: 'Intitulé' }), label),
      h('div', { class: 'field' }, h('label', { text: 'Type d’objectif' }), kind),
      h('div', { class: 'field' }, h('label', { text: 'Cible' }), target)),
    footer: [
      h('button', { class: 'btn ghost', text: 'Annuler', onclick: () => m.close() }),
      h('button', {
        class: 'btn pri', text: 'Enregistrer', onclick: async (ev) => {
          const entry = { id: existing?.id || `o${Date.now()}`, label: label.value.trim() || labelObjective({ kind: kind.value }), kind: kind.value, target: +target.value, at: Date.now() };
          const i = store.state.objectives.findIndex(x => x.id === entry.id);
          i >= 0 ? store.state.objectives[i] = entry : store.state.objectives.push(entry);
          store.save(); m.close(); window.dispatchEvent(new Event('studyx:refresh'));
        }
      }),
    ],
  });
}

/* =======================================================================
   PLANIFICATEUR
   ======================================================================= */
function plannerView() {
  const wrap = h('div', {});
  wrap.appendChild(h('a',{class:'btn pri',href:'#/preparer',text:'Préparer un contrôle avec un planning ajustable'}));
  const proposals = computePlan();
  const intro = h('div', { class: 'card', style: { marginBottom: '14px' } },
    h('div', { class: 'card-h' }, h('span', { class: 'ico', html: ico('brain') }), h('span', { class: 't', text: 'Propositions de révision' })),
    h('p', { class: 'tiny muted', style: { lineHeight: 1.6 } },
      'Le planificateur utilise ton emploi du temps réel, tes échéances, tes erreurs enregistrées et les cartes à revoir. Il ne propose que des créneaux libres et respecte les pauses, les repas (12 h – 13 h) et un coucher avant 21 h.'));
  wrap.appendChild(intro);
  if (!proposals.length) {
    wrap.appendChild(emptyState({ icon: 'calendar', title: 'Rien à planifier', text: store.state.timetable.length ? 'Aucune échéance proche ni carte à revoir : ajoute un contrôle ou révise des cartes.' : 'Commence par renseigner ton emploi du temps pour que les créneaux libres soient calculés.', action: h('a', { class: 'btn', href: '#/emploi-du-temps', text: 'Emploi du temps' }) }));
    return wrap;
  }
  const list = h('div', { class: 'list' });
  proposals.forEach((p) => {
    list.appendChild(h('div', { class: 'row', style: { alignItems: 'flex-start' } },
      h('span', { class: 'pill', style: { background: 'var(--accent-soft)', color: 'var(--accent)', minWidth: '58px', justifyContent: 'center' }, text: `${p.dayLabel}` }),
      h('div', { class: 'grow' },
        h('div', { class: 't', text: `${p.start} – ${p.end} · ${p.title}` }),
        h('div', { class: 's', style: { whiteSpace: 'normal' }, text: p.reason })),
      h('button', { class: 'btn sm', text: 'Planifier', onclick: () => { addProposal(p); window.dispatchEvent(new Event('studyx:refresh')); } }),
      h('button', { class: 'btn sm ghost', text: 'Aller', onclick: () => navigate(p.route) })));
  });
  wrap.appendChild(list);
  wrap.appendChild(h('div', { style: { marginTop: '14px' } },
    h('button', { class: 'btn pri', html: `${ico('plus')}<span>Tout ajouter à l’agenda</span>`, onclick: () => { proposals.forEach(addProposal); toast(`${proposals.length} séances planifiées`); setTimeout(() => window.dispatchEvent(new Event('studyx:refresh')), 400); } })));
  return wrap;
}

function computePlan() {
  const out = [];
  const now = new Date();
  const errors = store.state.errors.filter(e=>!e.reviewedAt).length;
  const due = Object.values(store.state.srs).filter(s => s.due <= Date.now()).length;
  /* échéances */
  const targets = store.state.events.filter(e => !e.done && (e.type === 'controle' || e.type === 'devoir')).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 6);
  for (let d = 0; d < 7 && out.length < 8; d++) {
    const day = addDays(now, d);
    const dayNum = (day.getDay() + 6) % 7 + 1;
    const courses = activeTimetable(store.state).filter(c => c.day === dayNum).sort((a, b) => a.start.localeCompare(b.start));
    const busy = courses.map(c => [toMin(c.start), toMin(c.end)]);
    busy.push([720, 780]); /* pause déjeuner */
    const slots = [];
    let cursor = Math.max(7 * 60, d === 0 ? now.getHours() * 60 + 30 : 7 * 60);
    const limit = 20 * 60;
    while (cursor < limit) {
      const conflict = busy.find(([s, e]) => cursor < e && cursor + 30 > s);
      if (conflict) cursor = conflict[1];
      else { slots.push([cursor, cursor + 30]); cursor += 45; }
    }
    for (const slot of slots) {
      if (out.length >= 8) break;
      const target = targets[d] || targets[0];
      const title = target ? `Réviser ${target.subject ? subShort(target.subject) : ''} — ${target.title}` : 'Révision espacée';
      const reason = target
        ? (d === 0 ? 'Échéance proche : ' : `Échéance le ${target.date} : `) + 'séance courte de consolidation'
        : `Consolidation : ${errors} erreur(s) et ${due} carte(s) à revoir`;
      out.push({
        day: dayKey(day), dayLabel: `${DAYS_S[(dayNum) % 7]} ${pad(day.getDate())}`, start: minToH(slot[0]), end: minToH(slot[1]),
        title, reason, subject: target?.subject || '', route: target ? `/qcm/${LESSONS.find(l=>l.id===target.lessonId)?.id||(LESSONS_BY_SUBJECT[target.subject] || LESSONS)[0]?.id || ''}` : '/flashcards',
      });
      if (out.length && out.length % 3 === 0 && d > 2) break;
    }
  }
  return out;
}
const toMin = (t) => { const [a, b] = t.split(':').map(Number); return a * 60 + b; };
const minToH = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
function addProposal(p) {
  store.state.events.push({ id: `p${Date.now()}${Math.random().toString(36).slice(2, 5)}`, type: 'revision', date: p.day, time: p.start, title: p.title, subject: p.subject, notes: p.reason, done: false });
  store.addXP(1, 'planification');
  store.save();
}
