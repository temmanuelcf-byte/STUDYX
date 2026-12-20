import {createPortal} from 'react-dom';
import {sections,names} from '../nexus/sections';
import { allRoutes } from './navigation';
import { NexusShell } from '../nexus/NexusShell';
import { registry } from '../nexus/registry';
import { Button, Feedback, Skeleton } from '../design/ui';
import{ReminderService}from'../modules/Reminders';
import RevisionKitAutomation from '../school/RevisionKitAutomation';
import TahitiClock from '../reference/TahitiClock';
import MyDay from '../school/MyDay';
import {Weekly,Exams} from '../reference/Today';
const Duo=React.lazy(()=>import('../reference/Duo'));
const Trash=React.lazy(()=>import('../library/Trash'));
import ReferenceHome from '../reference/ReferenceHome';
import {PronoteProvider} from '../pronote/PronoteProvider';
import {PronoteDashboard,PronoteTimetable} from '../pronote/PronoteOverview';
import SearchPalette from '../search/SearchPalette';
import {widgetOrder,moveWidget,widgetWidth,WIDGET_LABELS} from '../dashboard/model.mjs';
import SubjectEmblem from '../library/SubjectEmblem';
import InstallApp from '../pwa/InstallApp';
import {appearanceSettings,presets} from '../appearance/presets.mjs';
import React, { useState, useEffect, Suspense, useRef, Component } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, Navigate, useLocation, useNavigate, Link } from 'react-router-dom';
import { motion, MotionConfig } from 'motion/react';
import { BookOpen, Layers, Sparkles, PenTool, FlaskConical, CalendarDays, Wrench, Library, Settings, ChevronRight, ArrowLeft, ArrowUpRight, Command, Plus, Clock3, Zap, Target, Timer, FileText, Globe2 } from 'lucide-react';
import { store } from '../legacy/core/store.js';
import { LESSONS, SUBJECTS, getMaps, getFlashcards, subName, contentStats } from '../legacy/data/index.js';
import { dayKey, tahitiNow, toast } from '../legacy/core/ui.js';
import '../styles/legacy.css';
import '../styles/app.css';
import '../appearance/appearance.css';
import '../dashboard/dashboard.css';
import '../reference/reference.css';
import '../school/revision-workbook.css';
import '../styles/ui-refresh.css';
import '../branding/theme.css';
import '../nexus/nexus.css';
import '../styles/alignment.css';
import Landing from '../public/Landing';
import AuthPages,{AccountInformation} from '../account/AuthPages';
import {AuthProvider,useAccount} from '../account/AuthContext';
import GettingStarted from './GettingStarted';
const NoteCards=React.lazy(()=>import('../modules/NoteCards'));
const Scanner=React.lazy(()=>import('../modules/Scanner'));
const FormulaEditor=React.lazy(()=>import('../modules/FormulaEditor'));
const SearchPage=React.lazy(()=>import('../modules/SearchPage'));
const Reminders=React.lazy(()=>import('../modules/Reminders'));
const GradeSimulator=React.lazy(()=>import('../modules/GradeSimulator'));
const Arena=React.lazy(()=>import('../arena/Arena'));
const ModuleHub=React.lazy(()=>import('../modules/ModuleHub'));
const FreeCanvas=React.lazy(()=>import('../modules/Canvas'));
const Exam=React.lazy(()=>import('../modules/Exam'));
const WritingStyle=React.lazy(()=>import('../modules/WritingStyle'));
const Association=React.lazy(()=>import('../school/AssociationGame'));
const SubjectsPage=React.lazy(()=>import('../school/SubjectsPage'));
const RevisionLibrary=React.lazy(()=>import('../school/RevisionLibrary'));
const RevisionWorkbook=React.lazy(()=>import('../school/RevisionWorkbook'));
const Homework=React.lazy(()=>import('../reference/Homework'));
const Rewards=React.lazy(()=>import('../reference/Rewards'));
const SubjectDetail=React.lazy(()=>import('../reference/SubjectDetail'));
const Account = React.lazy(()=>import('../account/Account'));
const FavoritesPage = React.lazy(()=>import('../search/Favorites'));
const RevisionPlanner = React.lazy(()=>import('../school/RevisionPlanner'));
const ErrorNotebook = React.lazy(()=>import('../school/ErrorNotebook'));
const Exercises = React.lazy(()=>import('../learning/Exercises'));
const MathLaboratories = React.lazy(()=>import('../modules/math-labs/MathLaboratories'));
const Learning = React.lazy(()=>import('../learning/Learning'));

const PronoteSettings = React.lazy(()=>import('../pronote/PronoteSettings'));
const Preferences = React.lazy(()=>import('../features/Settings'));
const Professor = React.lazy(()=>import('../professor/Professor'));
const Learn = React.lazy(()=>import('../learn/Learn'));
const FlashDeck = React.lazy(()=>import('../features/Flashcards'));
const Models = React.lazy(()=>import('../features/Models'));
const Reader = React.lazy(()=>import('../features/Reader'));
const Intelligence = React.lazy(()=>import('../features/Intelligence'));
const Arcade = React.lazy(()=>import('../features/Arcade'));
const Science = React.lazy(()=>import('../features/Science'));
const DigitalLibrary = React.lazy(()=>import('../library/DigitalLibrary'));
const Documents = React.lazy(()=>import('../features/Documents'));
const VisualStudio = React.lazy(() => import('../studio/StudioApp'));
const Studio = React.lazy(()=>import('../features/Studio'));
const Gallery = React.lazy(() => import('../design/Gallery'));
const MindEditor = React.lazy(()=>import('../features/MindEditor'));
export function useStore(){const[,set]=useState(0);useEffect(()=>{const off=store.on(()=>set(x=>x+1));const day=()=>set(x=>x+1);window.addEventListener('studyx:daychange',day);return()=>{off();window.removeEventListener('studyx:daychange',day);};},[]);return store.state;}
function Loading(){return <Skeleton/>}
class Boundary extends Component<any,any>{state={error:null};static getDerivedStateFromError(error:any){return{error}};render(){return this.state.error?<Feedback kind="error" title="Cette vue n’a pas pu s’ouvrir" detail="Recharge STUDYX pour réessayer." action={<Button onClick={()=>location.reload()}>Recharger</Button>}/>:this.props.children;}}
const AiSuite = React.lazy(() => import("../ai-suite/AiSuite"));
const Finance = React.lazy(() => import("../finance/App"));
const NexusPage = React.lazy(() => import('../nexus/NexusPages').then(module => ({default: module.NexusPage})));
const commandRoutes: typeof allRoutes = [...sections.slice(1).map(({path,label,icon})=>[path,label,icon] as typeof allRoutes[number]),...registry.map(({route,label,icon}) => [route,names[route]||label,icon] as typeof allRoutes[number])];

function App(){
 const {session}=useAccount();
 const st=useStore(),loc=useLocation();
 const [palette,setPalette]=useState(false),[update,setUpdate]=useState<ServiceWorker|null>(null);
 useEffect(()=>{let active=true,off;import('../arena/bootstrap').then(m=>m.initializeArena()).then(()=>import('../arena/hostBridge')).then(m=>{if(active)off=m.observeLearning()}).catch(()=>{});return()=>{active=false;off?.();}},[]);
 useEffect(()=>{
  const open=()=>setPalette(true);
  const shortcut=(event:KeyboardEvent)=>{
   if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='k'){
    event.preventDefault();
    if(!document.querySelector('.nexus-launcher[open]'))setPalette(value=>!value);
   }
  };
  window.addEventListener('studyx:open-search',open);
  window.addEventListener('keydown',shortcut);
  return()=>{window.removeEventListener('studyx:open-search',open);window.removeEventListener('keydown',shortcut);};
 },[]);
 useEffect(()=>{
  const root=document.documentElement, system=matchMedia('(prefers-color-scheme: dark)');
  const apply=()=>{root.dataset.theme=st.prefs.theme==='auto'?(system.matches?'apple-dark':'apple-light'):(st.prefs.theme||'apple-dark');};
  const appearance=appearanceSettings(st.prefs.appearance),preset=presets.find(p=>p.id===appearance.preset);root.dataset.appearance=appearance.preset;root.dataset.wallpaper=String(appearance.wallpaper);root.dataset.opaque=String(!!st.prefs.reduceTransparency);root.style.setProperty('--studio-blur',appearance.glass+'px');root.style.setProperty('--studio-radius',appearance.radius+'px');root.style.setProperty('--wall-start',preset.start);root.style.setProperty('--wall-end',preset.end);
  apply();const accent=st.prefs.accent?.toLowerCase();if(accent&&accent!=='#7357ff')root.style.setProperty('--accent',accent);else root.style.removeProperty('--accent');root.style.setProperty('--scale',String(st.prefs.scale||1));root.classList.toggle('reduce-motion',st.prefs.anim===0);root.dataset.density=st.prefs.density||'confort';
  system.addEventListener('change',apply);return()=>system.removeEventListener('change',apply);
 },[st.prefs.theme,st.prefs.accent,st.prefs.scale,st.prefs.anim,st.prefs.density,st.prefs.appearance,st.prefs.reduceTransparency]);
 useEffect(()=>{if('serviceWorker'in navigator&&import.meta.env.PROD){navigator.serviceWorker.register('/sw.js').then(reg=>{if(reg.waiting)setUpdate(reg.waiting);reg.addEventListener('updatefound',()=>{const w=reg.installing;w?.addEventListener('statechange',()=>{if(w.state==='installed'&&navigator.serviceWorker.controller)setUpdate(w)})})}).catch(()=>toast('Le mode hors connexion n’a pas pu être installé.','warn'));}const unload=()=>{void store.flush()};window.addEventListener('pagehide',unload);return()=>window.removeEventListener('pagehide',unload)},[]);

 return <PronoteProvider key={session?.user.id||'guest'} workspace={session?.user.id||'guest'} accessToken={session?.access_token}>
  <MotionConfig reducedMotion="user">
   <RevisionKitAutomation/><ReminderService/>
   <NexusShell connected={Boolean(session)} onSearch={()=>setPalette(true)} updateBanner={update&&<div className="update-banner">
    Une nouvelle version est prête.<button onClick={()=>{navigator.serviceWorker.addEventListener('controllerchange',()=>location.reload(),{once:true});update.postMessage({type:'SKIP_WAITING'})}}>Mettre à jour</button>
   </div>}>
    <Boundary key={loc.pathname}><Suspense fallback={<Loading/>}><Content path={loc.pathname}/></Suspense></Boundary>
   </NexusShell>
   {palette&&createPortal(<SearchPalette close={()=>setPalette(false)} routes={commandRoutes}/>,document.body)}
  </MotionConfig>
 </PronoteProvider>;
}
function Content({path}:{path:string}){if(path==="/ia-suite")return <AiSuite/>;if(path==="/finance"||path.startsWith("/finance/"))return <Finance/>;if(path==='/professor')return <Professor/>;if(path==='/learn')return <Learn/>;if(path==='/nexus/classic')return <Dashboard/>;if(path==='/'||path.startsWith('/nexus/'))return <NexusPage path={path}/>;if(path==='/design-system')return <Gallery/>;if(path==='/echeances')return <Exams/>;if(path==='/bilan')return <Weekly/>;if(path==='/duo')return <Duo/>;if(path==='/corbeille')return <Trash/>;if(path==='/voice'||path==='/oral')return <Navigate replace to={path==='/voice'?'/languages':'/projects'}/>;if(/^\/(sessions|memoire|brain|mastery|mistakes|projects|briefing|timeline|math|languages|atlas-monde|space|infinity|code|command)(\/|$)/.test(path))return <Arena/>;if(path==='/sync')return <Navigate to="/bibliotheque" replace/>;if(path==='/creer-cartes')return <NoteCards/>;if(path==='/scanner')return <Scanner/>;if(path==='/formules')return <FormulaEditor/>;if(path==='/recherche')return <SearchPage routes={allRoutes}/>;if(path==='/rappels')return <Reminders/>;if(path==='/simuler-notes')return <GradeSimulator/>;if(path==='/espaces')return <ModuleHub/>;if(path==='/canvas')return <FreeCanvas/>;if(path==='/exam')return <Exam/>;if(path==='/style')return <WritingStyle/>;if(path==='/daily')return <MyDay/>;if(path==='/mes-revisions')return <RevisionLibrary/>;if(path==='/revisions-travail')return <RevisionWorkbook key={location.hash}/>;if(path==='/devoirs')return <Homework/>;if(path==='/recompenses')return <Rewards/>;if(path.startsWith('/matiere/'))return <SubjectDetail key={path} id={path.split('/')[2]}/>;if(path==='/matieres')return <SubjectsPage/>;if(path==='/associations')return <Association/>;if(path==='/pronote')return <PronoteSettings/>;if(path==='/favoris')return <FavoritesPage/>;if(path==='/preparer')return <RevisionPlanner/>;if(path==='/erreurs')return <ErrorNotebook/>;if(path==='/bibliotheque'||path.startsWith('/bibliotheque/'))return <DigitalLibrary/>;if(path==='/entrainement')return <Exercises/>;if(path==='/compte')return <Account/>;if(path==='/parcours'||path==='/diagnostic')return <Learning diagnostic={path==='/diagnostic'}/>;if(path==='/parametres'||path==='/sauvegardes')return <Preferences/>;if(path.startsWith('/flashcards'))return <FlashDeck/>;if(path.startsWith('/lecon/'))return <Reader id={path.split('/')[2]}/>;if(path==='/ia')return <Intelligence/>;if(path==='/ia/modeles')return <Models/>;if(path==='/arcade')return <Arcade/>;if(path==='/laboratoires/maths')return <MathLaboratories/>;if(path==='/laboratoires')return <Science/>;if(path==='/documents')return <Documents/>;if(path==='/studio-visuel')return <VisualStudio/>;if(path.startsWith('/studio-visuel/'))return <VisualStudio docId={path.slice('/studio-visuel/'.length)}/>;if(path==='/studio-texte'||path==='/studio')return <Studio/>;if(path==='/editeur-carte')return <MindEditor/>;if(path==='/outils')return <ToolHub/>;return <Legacy path={path}/>}
function Legacy({path}:{path:string}){const ref=useRef<HTMLDivElement>(null);const[error,setError]=useState('');const[version,setVersion]=useState(0);useEffect(()=>{const fn=()=>setVersion(x=>x+1);window.addEventListener('studyx:refresh',fn);window.addEventListener('studyx:daychange',fn);return()=>{window.removeEventListener('studyx:refresh',fn);window.removeEventListener('studyx:daychange',fn)}},[]);useEffect(()=>{let active=true;setError('');async function load(){let node:any;const parts=path.split('/');if(['/matieres','/cours','/bibliotheque','/fiches','/exercices','/examens'].includes(path)){const m=await import('../legacy/views/library.js');node=path==='/matieres'?m.subjectsView():m.libraryView({mode:path==='/bibliotheque'?'all':parts[1]});}else if(path==='/cartes'||parts[1]==='carte'){const m=await import('../legacy/views/mindmaps.js');node=parts[1]==='carte'?m.mindmapViewer(parts[2]):m.mindmapsView();}else if(parts[1]==='qcm'||path==='/session-qcm'){const m=await import('../legacy/views/quiz.js');node=path==='/session-qcm'||parts[2]?m.quizSessionView(parts[2]?{lessonId:parts[2]}:{}):m.quizSetupView();}else if(parts[1]==='flashcards'){node=(await import('../legacy/views/flashcards.js')).flashcardsView(parts[2]);}else if(path==='/cahiers'){node=(await import('../legacy/views/notebooks.js')).notebooksView();}else if(['/agenda','/emploi-du-temps','/devoirs','/controles','/objectifs','/planificateur'].includes(path)){node=(await import('../legacy/views/organisation.js')).organisationView(path==='/emploi-du-temps'?'timetable':parts[1]);}else if(['/statistiques','/notes','/erreurs','/revisions','/atlas'].includes(path)){node=(await import('../legacy/views/progress.js')).progressView(path==='/statistiques'?'stats':parts[1]);}else if(parts[1]==='outils'){node=parts[2]==='labs'?(await import('../legacy/views/labs.js')).labsView():(await import('../legacy/views/tools.js')).toolsView(parts[2]);}else if(parts[1]==='ia'){if(parts[2]==='studio')node=(await import('../legacy/views/ai-studio.js')).aiStudioView();else if(['notebooks','generations','import'].includes(parts[2])){const m=await import('../legacy/views/ai-studio.js');node=parts[2]==='notebooks'?m.aiNotebooksView():parts[2]==='generations'?m.aiGenerationsView():m.aiImportView();}else{const m=await import('../legacy/views/ai-pages.js');node=parts[2]==='modeles'?m.aiModelsView():parts[2]==='memoire'?m.aiMemoryView():parts[2]==='reglages'?m.aiSettingsView():m.aiDocumentsView();}}else if(['/parametres','/sauvegardes','/focus','/voyage','/favoris','/historique'].includes(path)){node=(await import('../legacy/views/system.js')).systemView(parts[1]);}else{node=document.createElement('section');node.className='panel';node.textContent='Cette page n’existe pas. Reviens à l’accueil avec le menu.';}if(active&&ref.current){ref.current.replaceChildren(node);ref.current.querySelectorAll('[data-ai-context]').forEach(el=>el.addEventListener('click',()=>{sessionStorage.setItem('studyx.ai.context',(el as HTMLElement).dataset.aiContext||'');location.hash='/ia'}));}}load().catch(e=>{if(active)setError(e.message)});return()=>{active=false;ref.current?.replaceChildren();window.dispatchEvent(new Event('studyx:dispose'));};},[path,version]);return <><div className="page-back"><button onClick={()=>history.back()}><ArrowLeft size={15}/>Retour</button><Link to="/">Mon espace</Link><ChevronRight size={12}/><span>{allRoutes.find(x=>x[0]===path)?.[1]||'Apprentissage'}</span></div>{error&&<div role="alert" className="panel">{error}</div>}{path==='/emploi-du-temps'&&<><PronoteTimetable/><p className="engine-disclosure pronote-manual-help" style={{marginBottom:16}}>Planning manuel Q1/Q2 : cette grille conserve tes créneaux enregistrés. Les changements reçus de PRONOTE apparaissent dans « Mon calendrier importé » ci-dessus.</p></>}<div id="legacy-stage" ref={ref} className="legacy-content"/></>}
function Dashboard(){return <ReferenceHome><DashboardLegacy/></ReferenceHome>}
function DashboardLegacy(){const st=useStore();const[edit,setEdit]=useState(false);const widgets=widgetOrder(st.prefs.homeWidgets);const[drag,setDrag]=useState('');const today=dayKey(tahitiNow());const xp=st.xp.points||0;const due=Object.values(st.srs).filter((x:any)=>x.due<=Date.now()).length;const reads=Object.values(st.progress).filter((x:any)=>x.read).length;const min=Math.round(Object.values(st.progress).reduce((n:number,x:any)=>n+(x.minutes||0),0) as number)+(st.focus.totalMin||0);const recent=st.history.filter(h=>h.route?.startsWith('/lecon/')).filter((h,i,a)=>a.findIndex(x=>x.route===h.route)===i).slice(0,3);const events=st.events.filter(e=>e.date>=today&&!e.done).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,4);const next=LESSONS.find(l=>l.id===recent[0]?.route?.split('/')[2])||LESSONS[0];const stats=contentStats();const goal=st.prefs.dailyGoal||20;const todayPts=st.xp.days[today]||0;const completion=Math.min(100,Math.round(reads/LESSONS.length*100));const toggle=(id:string)=>{store.state.prefs.hiddenHome||=[];let a=store.state.prefs.hiddenHome;store.state.prefs.hiddenHome=a.includes(id)?a.filter(x=>x!==id):[...a,id];store.save();store.emit('change');};const reorder=(id:string,offset:number)=>store.set('prefs.homeWidgets',moveWidget(widgets,id,offset));const move=(id:string)=>{if(!drag||drag===id||!widgets.includes(drag)||!widgets.includes(id))return;const order=[...widgets];order.splice(order.indexOf(drag),1);order.splice(order.indexOf(id),0,drag);store.set('prefs.homeWidgets',order);setDrag('');};const resize=(id:string)=>store.set('prefs.homeWidgetWidths',{...(st.prefs.homeWidgetWidths||{}),[id]:widgetWidth(st.prefs.homeWidgetWidths,id)==='wide'?'normal':'wide'});const resetLayout=()=>{store.set('prefs.homeWidgets',widgetOrder(null));store.set('prefs.hiddenHome',[]);store.set('prefs.homeWidgetWidths',{});};

 const blocks:any={resume:<section className="panel learning-panel"><div className="section-head"><h2>Ton prochain pas</h2><span className="tag">{reads?'Continuer':'C’est parti'}</span></div><div className="course-feature"><div className="course-art dashboard-subject-art" aria-hidden="true"><SubjectEmblem subject={next.sub}/></div><div><p className="eyebrow">{subName(next.sub)} <span>·</span> {next.theme}</p><h3>{next.title}</h3><p>{next.notions.length} notions essentielles · {next.methods.length} méthode{next.methods.length>1?'s':''}</p><div className="mini-progress"><div><i style={{width:`${store.lessonPercent(next.id)}%`}}/></div><span>{store.lessonPercent(next.id)} %</span></div><Link className="primary" to={`/lecon/${next.id}`}>{recent.length?'Reprendre le cours':'Découvrir le cours'}<ArrowUpRight size={16}/></Link></div></div></section>,
 agenda:<section className="panel agenda-panel"><div className="section-head"><h2>À venir</h2><Link to="/agenda">Tout voir<ChevronRight size={14}/></Link></div>{events.length?events.map(e=><Link key={e.id} className="agenda-item" to="/agenda"><span className="date-tile">{e.date.slice(8)}<small>{e.date.slice(5,7)}</small></span><div><b>{e.title}</b><small>{subName(e.subject||'')} · {e.type||'Événement'}</small></div><ChevronRight size={16}/></Link>):<div className="empty-agenda"><CalendarDays size={30}/><b>Une semaine à organiser</b><p>Ajoute tes devoirs et tes contrôles pour préparer tes prochaines révisions.</p><Link to="/agenda"><Plus size={15}/>Ajouter un événement</Link></div>}</section>,
 activity:<section className="panel activity-panel"><div className="section-head"><h2>Un peu chaque jour</h2><span className="muted">Les 14 derniers jours</span></div><div className="activity-chart">{Array.from({length:14},(_,i)=>{const d=tahitiNow();d.setDate(d.getDate()-13+i);const n=st.xp.days[dayKey(d)]||0;return <div key={i} title={`${dayKey(d)} : ${n} XP`}><i style={{height:`${n?Math.max(5,Math.min(85,n)):3}px`,opacity:n?1:.3}}/><small>{d.toLocaleDateString('fr-FR',{weekday:'narrow'})}</small></div>})}</div><p className="muted">{xp?`${xp} XP gagnés avec tes activités.`:'Ton activité apparaîtra ici après ta première séance.'}</p></section>,
 subjects:<section className="subjects-panel"><div className="section-head"><h2>Explore tes matières</h2><Link to="/matieres">Toutes les matières<ArrowUpRight size={15}/></Link></div><div className="subject-grid">{SUBJECTS.slice(0,8).map((s,i)=><Link key={s.id} to={`/cours?sub=${s.id}`} className="subject-card"><span style={{background:s.color+'20',color:s.color}}>{['∑','Aa','◷','⚗','⌁','↗','En','文'][i]}</span><h3>{s.name}</h3><small>{LESSONS.filter(l=>l.sub===s.id).length} chapitres</small><ChevronRight size={15}/></Link>)}</div></section>,
 recent:<section className="panel recent-panel"><div className="section-head"><h2>Dernièrement dans ton espace</h2><Link to="/historique">Historique<ChevronRight size={14}/></Link></div>{recent.length?recent.map(h=><Link key={h.route} to={h.route} className="recent-row"><BookOpen size={20}/><span>{h.label}<small>Consulté le {new Date(h.at).toLocaleDateString('fr-FR')}</small></span><ChevronRight size={16}/></Link>):<div className="first-steps"><span className="step-no">01</span><div><b>Fais de cet espace le tien.</b><p>Ouvre un cours, crée un cahier ou ajoute ton premier document.</p></div><Link to="/cours" className="secondary">Explorer<BookOpen size={16}/></Link></div>}</section>};
 return <div className="dashboard dashboard-refined"><div className="welcome-line"><div><div className="eyebrow">{tahitiNow().toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'})}<span className="welcome-dot">·</span> SECONDE</div><h1>Bonjour, {st.profile.name==='Élève'?'à toi':st.profile.name}</h1><p>Reprends là où tu en étais. Avance à ton rythme.</p></div><button className={`secondary ${edit?'selected':''}`} aria-expanded={edit} aria-controls="dashboard-customization" onClick={()=>setEdit(!edit)}><Settings size={16}/>{edit?'Terminer':'Personnaliser'}</button></div>
 <PronoteDashboard/><nav className="dash-launchpad" aria-label="Accès rapides scolaires"><Link to="/bibliotheque"><span className="dash-shortcut-icon"><Library size={22}/></span><span><strong>Ma bibliothèque</strong><small>Cours, livres et PDF</small></span><ChevronRight size={17}/></Link><Link to="/emploi-du-temps"><span className="dash-shortcut-icon"><CalendarDays size={22}/></span><span><strong>Emploi du temps</strong><small>Retrouver mes cours</small></span><ChevronRight size={17}/></Link><Link to="/focus"><span className="dash-shortcut-icon"><Timer size={22}/></span><span><strong>Me concentrer</strong><small>Une séance à mon rythme</small></span><ChevronRight size={17}/></Link></nav>
 <section className="dash-brief" aria-label="Repères du jour"><Link to="/flashcards"><Layers size={19}/><span>{due?<><strong>{due}</strong> carte{due>1?'s':''} à revoir</>:'Mes flashcards'}</span><ChevronRight size={16}/></Link><Link to="/agenda"><CalendarDays size={19}/><span>{events.length?<>Prochaine échéance : <strong>{events[0].title}</strong><small>{events[0].date.split('-').reverse().join('/')}</small></>:'Ajouter un devoir ou un contrôle'}</span><ChevronRight size={16}/></Link><div className="dash-goal"><span>Objectif du jour <strong>{Math.min(todayPts,goal)} / {goal} XP</strong></span><progress aria-label="Objectif du jour en XP" max={goal} value={Math.min(todayPts,goal)}/></div></section>
 {edit&&<section id="dashboard-customization" className="widget-options dashboard-customization" aria-label="Personnalisation du tableau de bord"><div><h2>Un accueil qui te ressemble</h2><p>Choisis les sections à afficher. Utilise les flèches pour changer leur ordre, ou déplace-les à la souris.</p></div><div className="dash-visibility">{widgets.map(id=><label key={id}><input type="checkbox" checked={!st.prefs.hiddenHome?.includes(id)} onChange={()=>toggle(id)}/>{WIDGET_LABELS[id]}</label>)}</div><button className="secondary" onClick={resetLayout}>Rétablir la disposition</button></section>}
 <div className="dashboard-grid">{widgets.filter(id=>!st.prefs.hiddenHome?.includes(id)).map((id,index)=><div key={id} className={`widget-wrap widget-${id} ${edit?'editable':''}`} data-width={widgetWidth(st.prefs.homeWidgetWidths,id)} draggable={edit} onDragStart={e=>{setDrag(id);e.dataTransfer.setData('text/plain',id)}} onDragEnd={()=>setDrag('')} onDragOver={e=>{if(edit)e.preventDefault()}} onDrop={e=>{e.preventDefault();if(edit)move(id)}}>{edit&&<div className="dash-widget-controls" role="group" aria-label={`Disposition : ${WIDGET_LABELS[id]}`}><span>{WIDGET_LABELS[id]}</span><button className="secondary" aria-label={`Monter : ${WIDGET_LABELS[id]}`} disabled={widgets.indexOf(id)===0} onClick={()=>reorder(id,-1)}>↑</button><button className="secondary" aria-label={`Descendre : ${WIDGET_LABELS[id]}`} disabled={widgets.indexOf(id)===widgets.length-1} onClick={()=>reorder(id,1)}>↓</button><button className="secondary" aria-label={`Changer la largeur : ${WIDGET_LABELS[id]}`} aria-pressed={widgetWidth(st.prefs.homeWidgetWidths,id)==='wide'} onClick={()=>resize(id)}>{widgetWidth(st.prefs.homeWidgetWidths,id)==='wide'?'Réduire':'Élargir'}</button></div>}{blocks[id]}</div>)}</div>
 {!widgets.some(id=>!st.prefs.hiddenHome?.includes(id))&&<section className="panel dash-empty"><h2>Un peu d’espace.</h2><p>Tes sections sont masquées. Tu peux les réafficher à tout moment.</p><button className="primary" onClick={resetLayout}>Réafficher les sections</button></section>}
 <section className="metric-grid" aria-label="Mon activité d’apprentissage">{[[BookOpen,reads,'Chapitres étudiés',`${stats.lessons} à explorer`],[Clock3,min,'Minutes d’apprentissage','Lecture & concentration'],[Zap,xp,'Points d’expérience',`Niveau ${Math.floor(xp/100)+1}`],[Target,`${completion} %`,'Parcours de lecture',`${reads} chapitre${reads>1?'s':''} lu${reads>1?'s':''}`]].map(([Icon,value,label,note]:any)=><div className="metric" key={label}><span className="metric-icon"><Icon size={19}/></span><span className="metric-label">{label}</span><b>{value}</b><small>{note}</small></div>)}</section>
 <section className="learning-entry panel"><div><span className="eyebrow">POUR CHOISIR LA SUITE</span><h2>Qu’est-ce que je révise aujourd’hui ?</h2><p>Retrouve tes priorités selon les résultats que tu as déjà enregistrés.</p></div><div className="toolbar"><Link to="/parcours" className="primary">Mon parcours</Link><Link to="/diagnostic" className="secondary">Faire un diagnostic</Link><Link to="/preparer" className="secondary">Préparer un contrôle</Link></div></section><GettingStarted/>
 <section className="intelligence-callout"><span className="intel-mark"><Sparkles size={25}/></span><div><h2>Une question sur ton cours ?</h2><p>Ouvre tes sources et les outils pédagogiques de STUDYX.</p></div><Link to="/ia" className="secondary">Ouvrir Intelligence<ArrowUpRight size={16}/></Link></section></div>}

function ToolHub(){const items=[['/outils/calc','Calculatrice & fonctions','Calculs, équations, courbes et statistiques.',Wrench],['/outils/periodique','Tableau périodique','Explore les éléments et leurs propriétés.',FlaskConical],['/outils/dico','Dictionnaire de notions','Définitions du programme et formules.',BookOpen],['/outils/conj','Conjugaison','Retrouve des conjugaisons françaises.',PenTool],['/outils/lexiques','Lexiques','Vocabulaire anglais et chinois.',Globe2],['/documents','Atelier PDF','Fusionner, extraire et tourner des pages.',FileText],['/studio','Studio visuel','Fiches, infographies, schémas, présentations et quiz.',PenTool],['/studio-texte','Documents texte & code','Sections éditables, Markdown, impression PDF et atelier de code.',Command],['/focus','Concentration','Sessions Pomodoro et temps réellement travaillé.',Timer]];return <div className="feature-page"><div className="eyebrow">LA BOÎTE À OUTILS</div><h1>Les bons outils, à portée de main.</h1><p>Calculer, expérimenter, transformer. Tout commence ici.</p><div className="tool-grid">{items.map(([path,title,desc,Icon]:any)=><Link key={path} to={path} className="panel"><Icon size={26}/><h2>{title}</h2><p>{desc}</p><ArrowUpRight size={17}/></Link>)}</div></div>}
function Entry(){const loc=useLocation(),entered=useRef(false),{session}=useAccount(),st=useStore();const[,refresh]=useState(0);useEffect(()=>{const fn=()=>refresh(n=>n+1);window.addEventListener('studyx:guest',fn);return()=>window.removeEventListener('studyx:guest',fn)},[]);
 if(!['/','/bienvenue','/connexion','/inscription','/confidentialite','/mot-de-passe-oublie','/nouveau-mot-de-passe','/configuration-comptes'].includes(loc.pathname))entered.current=true;
 const publicPage=loc.pathname==='/bienvenue';const hasExisting=Boolean((st.prefs as any).nexus?.tabs?.length)||st.history.length>0||st.notes.length>0||st.notebooks.length>0||st.xp.points>0||st.profile.name!=='Élève';
 if(publicPage||(loc.pathname==='/'&&!entered.current&&!session&&!localStorage.getItem('studyx.guest')&&!hasExisting))return <Landing/>;
 if(['/connexion','/inscription','/mot-de-passe-oublie','/nouveau-mot-de-passe'].includes(loc.pathname))return <AuthPages/>;
 if(loc.pathname==='/confidentialite'||loc.pathname==='/configuration-comptes')return <AccountInformation setup={loc.pathname==='/configuration-comptes'}/>;
 return <App key={session?.user.id||'guest'}/>;
}
async function boot(){await store.load();if(!store.state.prefs.ultimateInitialized){store.state.prefs.theme='apple-dark';store.state.prefs.ultimateInitialized=true;store.save();}createRoot(document.getElementById('root')!).render(<HashRouter><AuthProvider><Entry/></AuthProvider></HashRouter>);}
window.addEventListener('pagehide',()=>{void store.flush()});
store.on((event,message)=>{if(event==='storage-error')toast(message,'err')});
void boot();
