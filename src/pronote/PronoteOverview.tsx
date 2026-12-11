import CourseDetails from './CourseDetails';
import {TimetableCanvas,TimetablePanels} from './TimetableCanvas';
import {moveMonth,daysCourseMinutes,formatCourseMinutes} from './timeline.mjs';
import './timeline.css';
import React,{useState,useEffect,useRef} from 'react';
import {Link} from 'react-router-dom';
import {CalendarDays,Clock3,ChevronRight,RefreshCw,PlugZap,ChevronLeft,ChevronRight as NextWeek,MapPin,UserRound,SlidersHorizontal} from 'lucide-react';
import {usePronote,usePronoteData} from './PronoteProvider';
import {store} from '../legacy/core/store.js';
import {datedLessons,subjectId,tahitiDate as lessonDate} from './model.mjs';
import {calendarWeek,moveCalendarDate,initialCalendarDate,calendarSources} from './calendar.mjs';
export const tahitiDate=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Pacific/Tahiti'}).format(new Date());
export function tahitiTime(value:any){if(!value)return '';const d=new Date(value);return Number.isNaN(d.getTime())?'':new Intl.DateTimeFormat('fr-FR',{timeZone:'Pacific/Tahiti',hour:'2-digit',minute:'2-digit'}).format(d);}
export function syncLabel(value:any){if(!value)return 'Aucune synchronisation';const d=new Date(value);return Number.isNaN(d.getTime())?'Date indisponible':new Intl.DateTimeFormat('fr-FR',{timeZone:'Pacific/Tahiti',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}).format(d);}
export function PronoteSyncStatus() {
 const p = usePronote();
 const [, tick] = useState(0);
 useEffect(() => {
  const timer = setInterval(() => tick(n => n + 1), 15000);
  return () => clearInterval(timer);
 }, []);
 const remaining = Math.max(0, Math.ceil((p.nextSyncAt - Date.now()) / 60000));
 const canSync = p.service === 'ready' && p.status?.connected && !p.config.unlinkPending;
 const remembered = p.status?.linkState === 'remembered' && !p.config.unlinkPending;
 let label = p.busy;
 if (!label) {
  if (p.config.unlinkPending) label = 'Retrait de la liaison PRONOTE en attente';
  else if (p.service === 'checking') label = 'Vérification de PRONOTE…';
  else if (!navigator.onLine) label = 'Synchronisation en pause · hors connexion';
  else if (p.service === 'offline') label = 'Synchronisation en pause · connecteur indisponible';
  else if (p.service === 'auth') label = 'Synchronisation en pause · compte STUDYX à vérifier';
  else if (!canSync) label = remembered ? 'Liaison PRONOTE enregistrée · reprise en attente' : 'Synchronisation en pause · PRONOTE à reconnecter';
  else if (!p.config.autoSync) label = 'Synchronisation automatique désactivée';
  else label = remaining ? `Synchronisation automatique · prochain passage dans ${remaining} min` : 'Synchronisation automatique · mise à jour imminente';
 }
 return <div className="pronote-sync-status" data-sync={canSync && p.config.autoSync && !p.error ? 'active' : 'paused'} role="status">
  <div><b>{label}</b><small>Dernière mise à jour reçue : {syncLabel(p.data?.lastSync)} · Tahiti</small>{p.error && <p>{p.error}</p>}</div>
  <div className="toolbar">
   {canSync && !p.config.autoSync && <button className="secondary" onClick={() => p.configure({autoSync: true})}>Activer toutes les 5 minutes</button>}
   {canSync ? <button className="secondary" disabled={!!p.busy} onClick={p.sync}><RefreshCw size={15}/>Synchroniser</button> :
    <Link to="/pronote" className="secondary">{remembered ? 'Ouvrir la liaison PRONOTE' : 'Reconnecter PRONOTE'}</Link>}
  </div>
 </div>;
}
export function PronoteDashboard(){const p=usePronote(),data=usePronoteData();if(!data?.lastSync)return <Link to="/pronote" className="pronote-invite"><PlugZap size={19}/><span>Relier PRONOTE <small>Devoirs, notes et calendrier</small></span><ChevronRight size={17}/></Link>;const changes=(store.state.settings as any).pronoteLastChanges;return <section className="panel pronote-dashboard" aria-label="Synchronisation scolaire"><div><span className="eyebrow">{data.mode==='demo'?'DÉMONSTRATION PRONOTE':data.mode==='ics'?'CALENDRIER ICS':'PRONOTE · TON ÉTABLISSEMENT'}</span><h2>Tes repères scolaires</h2><p>Dernier import : {syncLabel(data.lastSync)} · heure de Tahiti</p>{changes&&!changes.firstSync&&<small>{changes.homework} nouveau(x) devoir(s) · {changes.grades} nouvelle(s) note(s) · {changes.evaluations} nouvelle(s) évaluation(s) au dernier passage.</small>}</div><div className="toolbar"><Link className="secondary" to="/pronote">Ouvrir PRONOTE<ChevronRight size={15}/></Link>{p.status?.connected&&<button className="secondary" disabled={!!p.busy} onClick={p.sync}><RefreshCw size={16}/>Synchroniser</button>}</div></section>}
export function PronoteTimetable(){
 const data=usePronoteData(),p=usePronote();const[view,setView]=useState('imported'),[chosen,setChosen]=useState(''),[date,setDate]=useState(tahitiDate());const moved=useRef(false);const[calendarMode,setCalendarMode]=useState('week'),[weekendChoice,setWeekendChoice]=useState<boolean|null>(null),[selected,setSelected]=useState<any>(null);
 const sources=calendarSources(data),namespace=sources.some(([key])=>key===chosen)?chosen:sources[0]?.[0];
 const source:any=sources.find(([key])=>key===namespace)?.[1];
 const all=namespace?datedLessons(store.state,{namespace,includeCanceled:true}):[];
 useEffect(()=>{if(!moved.current)setDate(initialCalendarDate(all,tahitiDate(),source?.mode));},[data?.lastSync,namespace]);
 const changeDate=(value:string)=>{moved.current=true;setDate(value)};const days=calendarWeek(date);
 const grouped=days.map(day=>({day,lessons:all.filter((l:any)=>lessonDate(l.start)===day)}));const count=grouped.reduce((n,d)=>n+d.lessons.length,0);
 const showWeekend=weekendChoice??grouped.slice(5).some(g=>g.lessons.length>0);const visibleGroups=showWeekend?grouped:grouped.slice(0,5);
 const dayLoads=daysCourseMinutes(all,days),weekMinutes=dayLoads.reduce((sum,day)=>sum+day.minutes,0);
 const future=all.find((l:any)=>!l.canceled&&lessonDate(l.start)>=tahitiDate()),jump=future||all.at(-1);
 const dayLabel=(day:string,short=false)=>new Intl.DateTimeFormat('fr-FR',{timeZone:'Pacific/Tahiti',weekday:short?'short':'long',day:'numeric',month:'short'}).format(new Date(day+'T12:00:00Z'));
 return <section className="panel pronote-calendar timetable-reference" data-view={view} aria-labelledby="pronote-calendar-title"><div className="section-head"><div><span className="eyebrow">{source?.mode==='demo'?'DÉMONSTRATION · ':source?.mode==='ics'?'FICHIER ICS · ':'PRONOTE · '}PACIFIC/TAHITI</span><h1 id="pronote-calendar-title"><span className="timeline-title-mark"><CalendarDays size={25}/></span>Emploi du temps</h1></div><Link to="/pronote" className="secondary pronote-settings-link"><SlidersHorizontal size={16}/>Paramètres PRONOTE</Link></div>
 <div className="pronote-calendar-tabs" role="group" aria-label="Source de l’emploi du temps"><button className={view==='imported'?'primary':'secondary'} aria-pressed={view==='imported'} onClick={()=>setView('imported')}>Semaine synchronisée</button><button className={view==='manual'?'primary':'secondary'} aria-pressed={view==='manual'} onClick={()=>setView('manual')}>Planning manuel Q1/Q2</button></div>
 {view==='manual'?<p className="engine-disclosure">Tes créneaux personnels Q1/Q2 sont affichés ci-dessous. La synchronisation conserve ce planning.</p>:<><PronoteSyncStatus/>
 {sources.length>1&&<label className="settings-field">Calendrier à afficher<select className="form-control" value={namespace||''} onChange={e=>{moved.current=false;setChosen(e.target.value)}}>{sources.map(([key,s]:any)=><option key={key} value={key}>{s.mode==='school'?'Mon établissement PRONOTE':s.mode==='demo'?'Démonstration PRONOTE':'Calendrier ICS'} · {syncLabel(s.lastSync)}</option>)}</select></label>}
 <div className="pronote-week-toolbar"><button className="secondary" aria-label={calendarMode==='month'?'Mois précédent':'Semaine précédente'} disabled={!date} onClick={()=>changeDate(calendarMode==='month'?moveMonth(date,-1):moveCalendarDate(date,-7))}><ChevronLeft size={18}/></button><label className="pronote-date-field"><span>{calendarMode==='month'?'Mois à consulter':'Semaine à consulter'}</span><input className="form-control" type="date" aria-label="Jour à consulter" value={date} onChange={e=>changeDate(e.target.value)}/></label><button className="secondary" aria-label={calendarMode==='month'?'Mois suivant':'Semaine suivante'} disabled={!date} onClick={()=>changeDate(calendarMode==='month'?moveMonth(date,1):moveCalendarDate(date,7))}><NextWeek size={18}/></button><button className="secondary" onClick={()=>{moved.current=false;setDate(initialCalendarDate(all,tahitiDate(),source?.mode))}}>Cette semaine</button>{jump&&<button className="secondary" onClick={()=>changeDate(lessonDate(jump.start))}>{future?'Prochain cours':'Derniers cours reçus'}</button>}<div className="timeline-mode-switch" role="group" aria-label="Affichage du calendrier"><button aria-pressed={calendarMode==='week'} onClick={()=>setCalendarMode('week')}>Semaine</button><button aria-pressed={calendarMode==='month'} onClick={()=>setCalendarMode('month')}>Mois</button></div><label className="timeline-weekend-toggle"><input type="checkbox" checked={showWeekend} onChange={e=>setWeekendChoice(e.target.checked)}/>Week-end</label></div>
 {days.length>0&&<h2 className="pronote-week-range">{calendarMode==='month'?new Intl.DateTimeFormat('fr-FR',{timeZone:'Pacific/Tahiti',month:'long',year:'numeric'}).format(new Date(date+'T12:00:00Z')):<>Du {dayLabel(days[0],true)} au {dayLabel(days[showWeekend?6:4],true)}</>}</h2>}
 <p className="pronote-calendar-count">{calendarMode==='month'?all.filter(l=>lessonDate(l.start).slice(0,7)===date.slice(0,7)).length:count} cours {calendarMode==='month'?'ce mois':'cette semaine'} · {all.length} cours enregistrés{source?.lastSync?' · import du '+syncLabel(source.lastSync):''}</p>
 {!all.length&&<div className="pronote-message"><p>{data?.lastSync?'Aucun cours reçu pour ce calendrier. La connexion seule ne garantit pas que PRONOTE a retourné des cours.':'Aucun emploi du temps importé pour le moment.'} {source?.window?.start&&<>Période reçue : {source.window.start} → {source.window.end}. </>} {p.status?.connected?'Utilise Synchroniser pour vérifier les données disponibles.':'Connecte ton compte dans les paramètres PRONOTE.'}</p></div>}
 {calendarMode==='week'&&all.length>0&&count===0&&<p className="pronote-message">Aucun cours reçu pour cette semaine. Utilise les flèches ou « Voir le prochain cours » pour consulter une semaine contenant des cours.</p>}
 {calendarMode==='week'&&<section className="course-hours-summary" aria-label="Heures de cours de la semaine"><div className="course-hours-total"><Clock3 size={21}/><div><span>Total de la semaine</span><strong>{formatCourseMinutes(weekMinutes)}</strong></div></div><div className="course-hours-days">{dayLoads.filter((d,i)=>showWeekend||i<5||d.minutes>0).map(d=><div key={d.date}><span>{new Intl.DateTimeFormat('fr-FR',{timeZone:'Pacific/Tahiti',weekday:'short'}).format(new Date(d.date+'T12:00:00Z'))}</span><b>{formatCourseMinutes(d.minutes)}</b></div>)}</div><p>Calculé sur les cours reçus. Cours annulés exclus, pauses non comptées et chevauchements comptés une seule fois.</p></section>}
 <div className="timetable-reference-layout"><div className="timetable-reference-main">{days.length>0?<TimetableCanvas groups={visibleGroups} mode={calendarMode} date={date} all={all} onSelect={setSelected} onDate={value=>{changeDate(value);setCalendarMode('week')}}/>:<p>Choisis une date pour afficher le calendrier.</p>}</div><TimetablePanels all={all} onSelect={setSelected}/></div>

 <p className="engine-disclosure">Les cours datés reçus de PRONOTE sont affichés ici et mis à jour par la synchronisation. Les fichiers ICS nécessitent une nouvelle importation. Le planning manuel Q1/Q2 reste accessible dans l’onglet dédié.</p></>}
 {selected&&<CourseDetails course={all.find(l=>l.id===selected.id)||selected} outdated={!all.some(l=>l.id===selected.id)} source={source} close={()=>setSelected(null)}/>}
 </section>;
}
