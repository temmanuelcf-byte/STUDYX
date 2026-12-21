import {Directory} from './Directory'
import {sections,displayName,names} from './sections'
import { lazy, Suspense, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { ArrowDown, ArrowRight, ArrowUp, BookOpen, CalendarDays, ChartNoAxesCombined, ClipboardList, Compass, Layers, LayoutGrid, Network, Play, Plus, Presentation, Sparkles, Star, Target, X } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { store } from '../legacy/core/store.js';
import { LESSON_MAP, subName } from '../legacy/data/index.js';
import { dayOverview, clockText, tahitiMinute } from '../school/day.mjs';
import { gradeAverage } from '../school/grades.mjs';
import { tahitiDate } from '../pronote/model.mjs';
import { objectiveMetric } from '../reference/model.mjs';
import { byRoute, registry, routeLabel, spaceInfo } from './registry';
import { moveItem, defaultDock, defaultNexus, panelRoutes, spaces, type Space, type PanelRoute, type Look, type SidebarMode, type Workspace } from './model';
import { nexusPrefs, updateNexus } from './preferences';

type Review = {conceptId:string;score:number|null;attempts:number;nextReviewAt:number|null;lastPracticedAt:number|null};
const dateFormat = new Intl.DateTimeFormat('fr-FR',{weekday:'long',day:'numeric',month:'long',timeZone:'Pacific/Tahiti'});
const averageFormat = new Intl.NumberFormat('fr-FR',{maximumFractionDigits:2});
const exploration = ['/atlas-monde','/space','/infinity','/infinity/anatomy'] as const;
const widgetIcons={continue:Play,objectives:Target,grades:ChartNoAxesCombined,quick:Star,planning:CalendarDays,brain:Network,explore:Compass};
const widgetNames:Record<string,string> = {continue:'Continuer',objectives:'Objectifs',grades:'Moyenne',quick:'Accès rapide',planning:'Planning',brain:'Brain Universe',explore:'Explorer'};

function BrainPreview(){
  const due=(store.get('studentOS.tables.mastery',[]) as Review[]).filter(row=>row.attempts>0&&row.score!==null).sort((a,b)=>(a.nextReviewAt??Infinity)-(b.nextReviewAt??Infinity));
  const target=due.find(row=>row.nextReviewAt!==null&&row.nextReviewAt<=Date.now());
  const rawId=target?.conceptId??'lesson:math-09';
  const fallback=LESSON_MAP[rawId.replace(/^lesson:/,'')]?.title;
  const title=fallback??(store.get('studentOS.tables.concepts',[]) as {id:string;title:string}[]).find(row=>row.id===rawId)?.title??'Graphe des connaissances';
  return <>
    <svg viewBox="0 0 310 94" className="nx-brain-preview" role="img" aria-label="Relations entre les vecteurs, le mouvement et les forces">
      <path d="M56 45L155 23L255 49" stroke="#a78be2" strokeWidth="1.5" fill="none"/>
      <circle cx="56" cy="45" r="8" fill="#b992ff"/><circle cx="155" cy="23" r="8" fill="#32c4e0"/><circle cx="255" cy="49" r="8" fill="#b992ff"/>
      <text x="56" y="76" textAnchor="middle">Vecteurs</text><text x="155" y="51" textAnchor="middle">Mouvement</text><text x="255" y="79" textAnchor="middle">Forces</text>
    </svg>
    <p>{target?'À revoir · ':'À explorer · '}{title}</p>
    <Link to={'/brain/universe?concept='+encodeURIComponent(rawId)}>Ouvrir Brain Universe <ArrowRight size={15}/></Link>
  </>;
}

export function NexusHome(){
  const state=store.state;
  const prefs=nexusPrefs();
  const [editing,setEditing]=useState(false);
  const now=new Date();
  const minute=tahitiMinute(now.getTime());
  const name=String(state.profile.name??'').trim().split(/\s+/)[0];
  const greeting=(minute>=18*60?'Bonsoir':'Bonjour')+(name&&name!=='Élève'?', '+name:'');
  const today=tahitiDate(now);
  const day=dayOverview(state,today,minute);
  const notes=state.notes.filter(note=>note.source!=='demo'&&note.sourceMode!=='demo');
  const average=gradeAverage(notes);
  const resume=prefs.tabs.filter(tab=>/^\/(professor|learn|lecon|bibliotheque|sessions|carte|projects|entrainement|atlas-monde|space|infinity|matiere|flashcards|qcm|exam|memoire|mes-revisions|cours|cahiers|preparer|parcours|brain|laboratoires|studio-visuel)([/?]|$)/.test(tab.route)).slice()
    .sort((a,b)=>b.at-a.at).slice(0,3);
  const activities=resume.length?resume:state.history.filter(item=>item.route?.startsWith('/lecon/')&&LESSON_MAP[item.route.slice(7)])
    .slice(0,3).map(item=>({route:item.route}));
  const quick=prefs.dock.filter(path=>path!=='/');
  const entries:Record<string,ReactNode> = {
    continue: activities.length?<ul>{activities.map((item,index)=><li key={item.route+index}><Link to={item.route}><BookOpen size={16}/> {displayName(item.route)} <ArrowRight size={14}/></Link></li>)}</ul>:
      <><p>Choisis un cours pour commencer.</p><Link to="/nexus/cours">Parcourir mes cours <ArrowRight size={15}/></Link></>,
    objectives:state.objectives.length?<ul>{state.objectives.slice(0,2).map(goal=>{
      const metric=objectiveMetric(goal,state,today);
      return <li key={goal.id}><span>{goal.label}</span><progress aria-label={goal.label} value={metric.pct} max={100}/></li>;
    })}</ul>:<><p>Aucun objectif enregistré.</p><Link to="/objectifs">Définir un objectif <ArrowRight size={15}/></Link></>,
    grades:<><p className="nx-number">{average===null?'—':averageFormat.format(average)} <small>/ 20</small></p><p>{average===null?'Aucune note enregistrée.':'Moyenne pondérée des notes enregistrées.'}</p><Link to="/notes">Voir mes résultats <ArrowRight size={15}/></Link></>,
    quick:<><div className="nx-shortcuts">{quick.map(path=>{const item=byRoute.get(path);if(!item)return null;const Icon=item.icon;return <Link key={path} to={path}><Icon size={20}/><span>{names[path]||item.label}</span></Link>;})}</div><Link to="/nexus/settings">Personnaliser les raccourcis <ArrowRight size={15}/></Link></>,
    planning:<><p>{day.source}</p><ul>{day.courses.slice(0,2).map((course,index)=><li key={course.id??index}><time>{clockText(course.startMinute)}</time> {course.title??subName(course.subject)}</li>)}
      {day.homework.slice(0,2).map(homework=><li key={homework.id}><Link to="/devoirs">{homework.title}</Link></li>)}
      {day.controls.slice(0,1).map(control=><li key={control.id}><Link to="/echeances">{control.title}</Link></li>)}</ul>
      {day.courses.length===0&&day.homework.length===0&&<p>Aucun cours restant ni devoir enregistré aujourd’hui.</p>}
      <Link to="/emploi-du-temps">Ouvrir le planning <ArrowRight size={15}/></Link></>,
    brain:<BrainPreview/>,
    explore:<><div className="nx-shortcuts">{exploration.map(path=>{const item=byRoute.get(path)!;const Icon=item.icon;return <Link key={path} to={path}><Icon size={20}/><span>{names[path]||item.label}</span></Link>;})}</div><Link to="/nexus/explore">Voir l’espace Explorer <ArrowRight size={15}/></Link></>,
  };
  return <div className="nx-home">
    <section className="nx-hero">
      <div className="nx-horizon" aria-hidden="true"/>
      <div className="nx-hero-copy"><time dateTime={today}>{dateFormat.format(now)}</time><h1>{greeting}</h1>
        <p>{day.courses.length?day.courses.length+' cours prévu'+(day.courses.length>1?'s':'')+' dans le reste de la journée.':'Retrouve tes cours et tes activités.'}</p>
        <Link className="nx-primary" to={activities[0]?.route??'/nexus/cours'}>{activities.length?'Reprendre · '+displayName(activities[0].route):'Ouvrir mes cours'} <ArrowRight size={17}/></Link>
      </div>
    </section>
    <nav className="nx-start" aria-label="Démarrer"><Link to="/ia-suite"><Sparkles aria-hidden="true"/>AI Suite</Link><Link to="/professor"><Presentation aria-hidden="true"/>Comprendre un cours</Link><Link to="/learn"><Layers aria-hidden="true"/>Réviser mes cartes</Link><Link to="/devoirs"><ClipboardList aria-hidden="true"/>Voir mes devoirs</Link></nav>
    <div className="nx-dashboard-top"><h2>Mon espace</h2><button className="nx-button" type="button" aria-pressed={editing} onClick={()=>setEditing(value=>!value)}>{editing?'Terminer':'Personnaliser'}</button></div>
    {editing&&<div className="nx-widget-editor"><button className="nx-button" type="button" onClick={()=>updateNexus(p=>({...p,widgetOrder:defaultNexus.widgetOrder,hiddenWidgets:[]}))}>Rétablir les widgets</button>
      {prefs.widgetOrder.map((id,index)=><div key={id}><label><input type="checkbox" checked={!prefs.hiddenWidgets.includes(id)} onChange={()=>updateNexus(p=>({...p,hiddenWidgets:p.hiddenWidgets.includes(id)?p.hiddenWidgets.filter(item=>item!==id):[...p.hiddenWidgets,id]}))}/>{widgetNames[id]}</label>
        <button type="button" className="nx-icon" aria-label={`Monter ${widgetNames[id]}`} disabled={index===0} onClick={()=>updateNexus(p=>({...p,widgetOrder:moveItem(p.widgetOrder,index,-1)}))}><ArrowUp size={15}/></button>
        <button type="button" className="nx-icon" aria-label={`Descendre ${widgetNames[id]}`} disabled={index===prefs.widgetOrder.length-1} onClick={()=>updateNexus(p=>({...p,widgetOrder:moveItem(p.widgetOrder,index,1)}))}><ArrowDown size={15}/></button>
      </div>)}
    </div>}
    <div className="nx-widget-grid">{prefs.widgetOrder.filter(id=>!prefs.hiddenWidgets.includes(id)).map(id=>{const Icon=widgetIcons[id];return <section className={'nx-widget nx-widget-'+id} key={id}>
      <h3><Icon size={18} aria-hidden="true"/>{widgetNames[id]}</h3>
      {entries[id]}
    </section>;})}</div>
    <Link className="nx-classic-link" to="/nexus/classic">Ouvrir le tableau de bord détaillé <ArrowRight size={15}/></Link>
  </div>;
}

export function NexusSpace({space}:{space:Space}){
  const items=registry.filter(module=>module.space===space&&module.route!=='/');
  return <div className="nx-page"><h1>{spaceInfo[space].label}</h1><div className="nx-space-grid">{items.map(({route,label,icon:Icon})=><Link className="nx-widget" to={route} key={route}><Icon size={24}/><span>{label}</span><ArrowRight size={15}/></Link>)}</div></div>;
}

export function NexusSettings(){
  const pref=nexusPrefs();
  return <div className="nx-page"><h1>Réglages Nexus</h1>
    <div className="nx-settings-grid">
      <section className="nx-widget"><h2>Apparence</h2>
        <label className="nx-inline-field">Mode d’apparence<select aria-label="Mode d’apparence" value={pref.look} onChange={event=>{
          const look=event.target.value as Look;
          updateNexus(p=>({...p,look}));
          store.set('prefs.theme',look==='light'?'apple-light':'apple-dark');
        }}><option value="immersive">Immersive</option><option value="focus">Focus</option><option value="light">Light</option></select></label>
        <label className="nx-inline-field">Barre latérale<select aria-label="Barre latérale" value={pref.sidebar} onChange={event=>updateNexus(p=>({...p,sidebar:event.target.value as SidebarMode}))}>
          <option value="expanded">Étendue</option><option value="compact">Compacte</option><option value="hidden">Masquée</option></select></label>
        <Link to="/parametres">Tous les paramètres STUDYX <ArrowRight size={15}/></Link>
      </section>
      <section className="nx-widget"><h2>Mes raccourcis</h2>
        <ol className="nx-dock-settings">{pref.dock.map((path,index)=><li key={path}><span>{routeLabel(path)}</span>
          <button type="button" className="nx-icon" aria-label={`Monter ${routeLabel(path)}`} disabled={index===0} onClick={()=>updateNexus(p=>({...p,dock:moveItem(p.dock,index,-1)}))}><ArrowUp size={15}/></button>
          <button type="button" className="nx-icon" aria-label={`Descendre ${routeLabel(path)}`} disabled={index===pref.dock.length-1} onClick={()=>updateNexus(p=>({...p,dock:moveItem(p.dock,index,1)}))}><ArrowDown size={15}/></button>
          <button type="button" className="nx-icon" aria-label={`Retirer ${routeLabel(path)} des raccourcis`} onClick={()=>updateNexus(p=>({...p,dock:p.dock.filter(item=>item!==path)}))}><X size={15}/></button>
        </li>)}</ol>
        <label className="nx-inline-field">Ajouter un raccourci<select aria-label="Ajouter un raccourci" value="" disabled={pref.dock.length>=10} onChange={event=>{
          if(event.target.value)updateNexus(p=>({...p,dock:[...p.dock,event.target.value]}));
        }}><option value="">Choisir un module</option>{registry.filter(item=>item.route!=='/'&&!pref.dock.includes(item.route)).map(item=><option key={item.route} value={item.route}>{names[item.route]||item.label}</option>)}</select></label>
        <button className="nx-button" type="button" onClick={()=>updateNexus(p=>({...p,dock:defaultDock}))}>Rétablir les raccourcis</button>
      </section>
    </div>
  </div>;
}

const Formula = lazy(()=>import('../modules/FormulaEditor'));
const Grades = lazy(()=>import('../modules/GradeSimulator'));
const panelComponent = {'/formules':Formula,'/simuler-notes':Grades};

export function NexusWorkspaces({id}: {id?:string}){
  const prefs=nexusPrefs();
  const [name,setName]=useState('');
  const [single,setSingle]=useState(0);
  const [creating,setCreating]=useState(false);
  const [saveMessage,setSaveMessage]=useState('');
  const saveAttempt=useRef(0);
  const nav=useNavigate();
  const active=prefs.workspaces.find(item=>item.id===id);
  async function create(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    const label=name.trim();
    if(creating||!label||prefs.workspaces.length>=20)return;
    setCreating(true);
    const uid=crypto.randomUUID();
    const saved=await updateNexus(p=>({...p,workspaces:[...p.workspaces,{id:uid,name:label,panels:[...panelRoutes],split:true,divider:50}]}));
    setCreating(false);
    if(saved===false){
      updateNexus(p=>({...p,workspaces:p.workspaces.filter(item=>item.id!==uid)}));
      return;
    }
    setName('');
    setSaveMessage('Espace enregistré.');
    nav('/nexus/workspaces/'+uid);
  }
  async function change(update:Partial<Pick<Workspace,'name'|'panels'|'split'|'divider'>>){
    if(!active)return;
    const attempt=++saveAttempt.current;
    setSaveMessage('Enregistrement…');
    const saved=await updateNexus(p=>({...p,workspaces:p.workspaces.map(item=>item.id===id?{...item,...update}:item)}));
    if(attempt===saveAttempt.current)setSaveMessage(saved===false?'Échec de l’enregistrement.':'Disposition enregistrée.');
  }
  return <div className="nx-page nx-workspaces">
    <h1>Espaces de travail</h1>
    <form className="nx-workspace-form" onSubmit={create}><label>Nom du nouvel espace<input aria-label="Nom du nouvel espace" value={name} onChange={event=>setName(event.target.value)} maxLength={64} required/></label>
      <button className="nx-primary" type="submit" disabled={creating||prefs.workspaces.length>=20}><Plus size={16}/>Créer l’espace</button></form>
    <nav aria-label="Mes espaces" className="nx-workspace-list">
      {prefs.workspaces.map(item=><Link key={item.id} className="nx-button" to={`/nexus/workspaces/${item.id}`} aria-current={item.id===id?'page':undefined}><LayoutGrid size={15}/>{item.name}</Link>)}
    </nav>
    {id&&!active&&<p>Cet espace est introuvable dans le profil.</p>}
    {!id&&!prefs.workspaces.length&&<p>Crée un espace pour regrouper deux outils compatibles.</p>}
    {active&&<div key={active.id}>
      <div className="nx-split-bar">
        <h2>{active.name}</h2>
        <label>Disposition<select aria-label="Disposition de l’espace" value={active.split?'split':'single'} onChange={event=>change({split:event.target.value==='split'})}><option value="split">Deux panneaux</option><option value="single">Un panneau</option></select></label>
        <label className="nx-divider">Largeur du premier panneau<input aria-label="Largeur du premier panneau" type="range" min={30} max={70} value={active.divider} disabled={!active.split} onChange={event=>change({divider:Number(event.target.value)})}/></label>
      </div>
      <p className="nx-layout-status" role="status">{saveMessage}</p>
      <div className="nx-panel-switch"><button type="button" className="nx-button" aria-pressed={single===0} onClick={()=>setSingle(0)}>Panneau 1</button>
        <button type="button" className="nx-button" aria-pressed={single===1} onClick={()=>setSingle(1)}>Panneau 2</button></div>
      <div className="nx-split" data-split={active.split} style={{'--nx-left':active.divider+'%'} as React.CSSProperties}>
        {active.panels.map((route,index)=>{const Panel=panelComponent[route];return <section className="nx-split-panel" key={index} data-current={single===index} aria-label={`Panneau ${index+1}`}>
          <label>Module<select aria-label={`Module du panneau ${index+1}`} value={route} onChange={event=>{
            const picked=event.target.value as PanelRoute;
            const modules:[PanelRoute,PanelRoute]=index===0?[picked,active.panels[1]]:[active.panels[0],picked];
            if(modules[0]===modules[1])modules[index===0?1:0]=route;
            change({panels:modules});
          }}>{panelRoutes.map(item=><option key={item} value={item}>{routeLabel(item)}</option>)}</select></label>
          <Suspense fallback={<p role="status">Ouverture du panneau…</p>}><Panel key={route}/></Suspense>
        </section>;})}
      </div>
    </div>}
  </div>;
}

export function NexusPage({path}:{path:string}){
  if(path==='/')return <NexusHome/>;
  const index=sections.findIndex(s=>s.path===path);if(index>0)return <Directory key={path} index={index}/>;
  if(path==='/nexus/settings')return <NexusSettings/>;
  if(path==='/nexus/workspaces'||path.startsWith('/nexus/workspaces/'))return <NexusWorkspaces id={path.split('/')[3]}/>;
  const space=spaces.find(item=>path==='/nexus/'+item);
  return space?<NexusSpace space={space}/>:<p>Cette section est introuvable. <Link to="/">Revenir à l’accueil</Link></p>;
}
