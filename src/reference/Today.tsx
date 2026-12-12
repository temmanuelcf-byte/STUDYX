import React,{useState,useEffect} from 'react'
import {Link} from 'react-router-dom'
import {BookOpen,CalendarDays,CheckCheck,ChartNoAxesCombined,Timer,SlidersHorizontal,GripVertical,Users,ScanLine} from 'lucide-react'
import {store} from '../legacy/core/store.js'
import {useSchoolState} from './useSchoolState'
import {dayOverview,tahitiMinute} from '../school/day.mjs'
import {controlTasks,daysUntil} from '../school/task-analysis.mjs'
import {gradeAverage} from '../school/grades.mjs'
import {calendarWeek,moveCalendarDate} from '../pronote/calendar.mjs'
import {tahitiDate} from '../pronote/model.mjs'
import {LESSONS,SUBJECTS,subName} from '../legacy/data/index.js'
import './today-tools.css'

const dateLabel=(d:string)=>new Date(d+'T12:00Z').toLocaleDateString('fr-FR',{day:'numeric',month:'short',timeZone:'UTC'})
function countdown(d:string){
 const n=daysUntil(d)
 return n===0?'Aujourd’hui':n===1?'Demain':'J−'+n
}
export function Today(){
 const s=useSchoolState(),today=tahitiDate(),[edit,setEdit]=useState(false)
 const [,refresh]=useState(0)
 useEffect(()=>{const t=setInterval(()=>refresh(n=>n+1),60000);return()=>clearInterval(t)},[])
 const day=dayOverview(s,today,tahitiMinute()),next=day.courses.sort((a,b)=>a.startMinute-b.startMinute)[0]
 const exams=controlTasks(s,today),avg=gradeAverage(s.notes||[])
 const due=s.events.filter(e=>e.type==='devoir'&&!e.done&&e.date>=today&&e.date<=moveCalendarDate(today,1)&&!exams.includes(e))
 const tiles={
   lesson:[BookOpen,'Prochain cours',next?.title||(next?.subject?subName(next.subject):'Aucun autre cours'),next?String(Math.floor(next.startMinute/60)).padStart(2,'0')+' h '+String(next.startMinute%60).padStart(2,'0'):'Aujourd’hui','/emploi-du-temps'],
   tasks:[CheckCheck,'Devoirs urgents',due.length+' à rendre',due[0]?.title||'Aujourd’hui et demain','/devoirs'],
   exams:[CalendarDays,'Contrôles',exams.length?countdown(exams[0].date):'À planifier',exams[0]?.title||'Ajouter une date','/echeances'],
   grades:[ChartNoAxesCombined,'Moyenne pondérée',avg===null?'Aucune note':avg.toFixed(2).replace('.',',')+' / 20','Toutes les notes saisies','/notes'],
   review:[Timer,'Révisions',day.revisions.length+' prévue(s)',day.revisions[0]?.title||'Choisir une séance','/parcours'],
   recap:[ChartNoAxesCombined,'Bilan de la semaine',calendarWeek(today).reduce((n,d)=>n+(s.xp.days[d]||0),0)+' XP','Voir mes progrès','/bilan']
 }
 const keys=Object.keys(tiles),prefs=s.prefs as any
 const order:string[]=Array.from(new Set<string>([...(prefs.quickOrder||[]),...keys])).filter(k=>keys.includes(k))
 const hidden:string[]=prefs.quickHidden||[]
 function move(k:string,to:number){
   const list=order.filter(v=>v!==k)
   list.splice(to,0,k)
   store.set('prefs.quickOrder',list)
 }
 return <section className="sx-today">
   <div className="sx-line"><h2>Ma journée</h2><button className="secondary" aria-expanded={edit} onClick={()=>setEdit(!edit)}><SlidersHorizontal size={16}/>{edit?'Terminer':'Personnaliser'}</button></div>
   <div className="sx-tiles">{order.map((k,i)=>{
     const [Icon,title,value,note,path]=tiles[k]
     if(edit)return <div key={k} className="sx-edit" draggable onDragStart={e=>e.dataTransfer.setData('text/plain',k)} onDragOver={e=>e.preventDefault()} onDrop={e=>{const from=e.dataTransfer.getData('text/plain');if(keys.includes(from))move(from,i)}}>
      <GripVertical size={16}/><label><input type="checkbox" checked={!hidden.includes(k)} onChange={()=>store.set('prefs.quickHidden',hidden.includes(k)?hidden.filter(v=>v!==k):[...hidden,k])}/> {title}</label>
      <button disabled={!i} onClick={()=>move(k,i-1)} aria-label={'Monter '+title}>Monter</button><button disabled={i===order.length-1} onClick={()=>move(k,i+1)} aria-label={'Descendre '+title}>Descendre</button>
     </div>
     return hidden.includes(k)?null:<Link key={k} to={path}><span><Icon size={18}/>{title}</span><strong>{value}</strong><small>{note}</small></Link>
   })}</div>
   <div className="sx-line"><Link className="secondary" to="/duo"><Users size={17}/>Réviser à deux</Link><Link className="secondary" to="/scanner"><ScanLine size={17}/>Photo en fiche</Link>{edit&&<Wallpaper/>}</div>
 </section>
}
export function Wallpaper(){
 const s=useSchoolState(),bg=(s.prefs as any).customBg
 return <fieldset className="sx-wall"><legend>Fond personnalisé</legend>
 {['Début','Fin'].map((name,i)=><label key={name}>{name} <input type="color" value={bg?.[i]||['#5579dc','#24a7a1'][i]} onChange={e=>{const colors=[...(bg||['#5579dc','#24a7a1'])];colors[i]=e.target.value;store.set('prefs.customBg',colors)}}/></label>)}
 <button className="secondary" onClick={()=>store.set('prefs.customBg',null)}>Fond du thème</button></fieldset>
}
export function Exams(){
 const s=useSchoolState(),today=tahitiDate(),events=controlTasks(s,today)
 const [subject,pick]=useState(SUBJECTS[0].id)
 function add(e:React.FormEvent<HTMLFormElement>){
  e.preventDefault()
  const form=e.currentTarget,data=new FormData(form),title=String(data.get('title')).trim(),date=String(data.get('date'))
  if(!title||date<today)return
  const item={id:crypto.randomUUID(),type:'controle',subject,title,date,lessonId:String(data.get('lesson')),done:false}
  store.update(st=>st.events.push(item))
  form.reset()
 }
 return <div className="sx-page"><h1>Calendrier des contrôles</h1><p>Dates et comptes à rebours à l’heure de Tahiti.</p>
 <form className="panel sx-line" onSubmit={add}>
 <label>Titre<input name="title" className="form-control" required maxLength={100} pattern=".*\S.*" placeholder="Ex. Les fonctions"/></label>
 <label>Date<input name="date" className="form-control" required type="date" min={today}/></label>
 <label>Matière<select className="form-control" value={subject} onChange={e=>pick(e.target.value)}>{SUBJECTS.map(v=><option key={v.id} value={v.id}>{v.name}</option>)}</select></label>
 <label>Chapitre<select key={subject} name="lesson" className="form-control"><option value="">À choisir plus tard</option>{LESSONS.filter(l=>l.sub===subject).map(l=><option key={l.id} value={l.id}>{l.title}</option>)}</select></label>
 <button className="primary">Ajouter</button></form>
 {!events.length&&<p>Aucun contrôle à venir. Ajoute une date pour commencer.</p>}
 {events.map(ev=><article key={ev.id} className="panel sx-line"><strong>{countdown(ev.date)}</strong><div><b>{ev.title}</b><p>{dateLabel(ev.date)} · {s.events.filter(t=>t.sourceEventId===ev.id&&!t.done).length} séance(s) restante(s)</p></div>
 <Link className="primary" to={ev.date===today?'/exam':'/preparer?event='+encodeURIComponent(ev.id)+'&auto=1'}>{ev.date===today?'Contrôle blanc':'Proposer un planning'}</Link>
 <Link className="secondary" to="/agenda">Agenda</Link></article>)}</div>
}
export function Weekly(){
 const s=useSchoolState(),[offset,set]=useState(0),dates=calendarWeek(moveCalendarDate(tahitiDate(),offset*7))
 const sessions=s.quizSessions.filter(q=>dates.includes(tahitiDate(q.at)))
 const total=sessions.reduce((n,q)=>n+q.total,0),good=sessions.reduce((n,q)=>n+q.good,0)
 const xp=dates.map(d=>s.xp.days[d]||0),focus=s.focus.sessions.filter(x=>dates.includes(tahitiDate(x.at))).reduce((n,x)=>n+x.min,0)
 return <div className="sx-page"><h1>Bilan de la semaine</h1>
 <div className="sx-line"><button className="secondary" onClick={()=>set(offset-1)}>Semaine précédente</button><b>{dateLabel(dates[0])} – {dateLabel(dates[6])}</b><button className="secondary" disabled={!offset} onClick={()=>set(offset+1)}>Suivante</button></div>
 <section className="panel"><h2>{xp.reduce((a,b)=>a+b,0)} XP · {xp.filter(Boolean).length} jours actifs</h2>
 <div className="sx-chart">{dates.map((d,i)=><div key={d}><b>{xp[i]}</b><i style={{height:Math.max(3,110*xp[i]/Math.max(1,...xp))}}/><small>{['Lun','Mar','Mer','Jeu','Ven','Sam','Dim'][i]}</small></div>)}</div>
 <p>{focus} min de concentration · {sessions.length} quiz · {total?good+' / '+total+' bonnes réponses':'aucune réponse enregistrée'}</p>
 <small>Les résultats de quiz couvrent les 40 dernières sessions conservées.</small></section>
 <DailyGoal/><Link className="secondary" to="/erreurs">Revoir mes erreurs</Link></div>
}
export function DailyGoal(){
 const s=useSchoolState(),today=tahitiDate(),xp=s.xp.days[today]||0
 const goal=10+5*(new Date(today).getUTCDay()%3)
 const wins=Object.entries(s.xp.days).filter(([d,n])=>Number(n)>=10+5*(new Date(d).getUTCDay()%3)).length
 return <section className="panel sx-goal"><div className="sx-line"><h2>{xp>=goal?'Défi réussi':'Défi du jour'} · {xp} / {goal} XP</h2><Link className="secondary" to="/qcm">Faire un quiz</Link></div>
 <progress max={goal} value={Math.min(xp,goal)}/><p>{wins} défi(s) réussi(s) · {wins>=10?'Badge Expert':wins>=3?'Badge Régulier':wins?'Badge Découverte':'Premier badge au prochain défi réussi'}</p></section>
}
