import React,{lazy,Suspense,useEffect,useState} from 'react';
import {Link,useLocation,Routes,Route} from 'react-router-dom';
import {initializeArena} from './bootstrap';
import {store} from '../legacy/core/store.js';
import {ConfirmProvider} from './shared/components/ui';
import {Toasts} from './shared/components/Toasts';
import {MODULES} from './core/registry';
import {useUI} from './core/store';
import './arena.generated.css';
import './arena.css';
const Infinity=lazy(()=>import('../modules/advanced/AdvancedPage'));
const Universe=lazy(()=>import('./modules/brain/universe/UniversePage'));
const Brain=lazy(()=>import('./modules/brain/BrainPage').then(m=>({default:m.BrainPage})));
const Mastery=lazy(()=>import('./modules/mastery/MasteryPage').then(m=>({default:m.MasteryPage})));
const Mistakes=lazy(()=>import('./modules/mistakes/MistakesPage').then(m=>({default:m.MistakesPage})));
const Projects=lazy(()=>import('./modules/projects/ProjectsPage').then(m=>({default:m.ProjectsPage})));
const Briefing=lazy(()=>import('./modules/briefing/BriefingPage').then(m=>({default:m.BriefingPage})));
const Timeline=lazy(()=>import('./modules/timeline/TimelinePage').then(m=>({default:m.TimelinePage})));
const MathPage=lazy(()=>import('./modules/math/MathPage').then(m=>({default:m.MathPage})));
const Languages=lazy(()=>import('./modules/languages/LanguagesPage').then(m=>({default:m.LanguagesPage})));
const Memoire=lazy(()=>import('./modules/flashcards/MemoirePage').then(m=>({default:m.MemoirePage})));
const Space=lazy(()=>import('../modules/space/SpacePage'));
const Atlas=lazy(()=>import('./modules/atlas/AtlasPage').then(m=>({default:m.AtlasPage})));
const Code=lazy(()=>import('./modules/code/CodePage').then(m=>({default:m.CodePage})));
const Sessions=lazy(()=>import('./modules/sessions/SessionsPage').then(m=>({default:m.SessionsPage})));
function CommandPage(){return <section className="panel"><h1>STUDYX Command</h1><p>Retrouve un cours, un document ou une action dans tous tes espaces.</p><button className="primary" onClick={()=>window.dispatchEvent(new Event('studyx:open-search'))}>Ouvrir la palette de commandes</button></section>}
export default function Arena(){
 const[ready,setReady]=useState(false),[error,setError]=useState(''),[dark,setDark]=useState(document.documentElement.dataset.theme==='apple-dark');
 const loc=useLocation();
 useEffect(()=>{let active=true;initializeArena().then(()=>{if(active)setReady(true)}).catch(e=>{if(active)setError(e.message)});const obs=new MutationObserver(()=>setDark(document.documentElement.dataset.theme==='apple-dark'));obs.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});return()=>{active=false;obs.disconnect();useUI.getState().setCommandOpen(false)}},[]);
 return <div className={'arena-scope '+(dark?'dark':'')}><div className="arena-page"><div id="arena-portals"/>{error?<section className="panel" role="alert"><h1>Le module n’a pas pu démarrer</h1><p>{error}</p><button className="secondary" onClick={()=>location.reload()}>Réessayer</button></section>:!ready?<p role="status">Préparation de tes espaces…</p>:<ConfirmProvider><nav className="arena-navigation" aria-label="Espaces connectés">{MODULES.filter(m=>m.group!=='Système').map(m=><Link key={m.id} to={m.route} aria-current={loc.pathname.startsWith(m.route)?'page':undefined}><m.icon size={16}/>{m.short}</Link>)}</nav><Suspense fallback={<p role="status">Chargement du module…</p>}><Routes><Route path="/sessions/:sessionId?" element={<Sessions/>}/><Route path="/memoire" element={<Memoire/>}/><Route path="/brain/universe" element={<Universe/>}/><Route path="/brain" element={<Brain/>}/><Route path="/mastery" element={<Mastery/>}/><Route path="/mistakes" element={<Mistakes/>}/><Route path="/projects/:id?" element={<Projects/>}/><Route path="/briefing" element={<Briefing/>}/><Route path="/timeline" element={<Timeline/>}/><Route path="/math" element={<MathPage/>}/><Route path="/languages" element={<Languages/>}/><Route path="/infinity/:module?" element={<Infinity/>}/><Route path="/space" element={<Space/>}/><Route path="/atlas-monde" element={<Atlas/>}/><Route path="/code" element={<Code/>}/><Route path="/command" element={<CommandPage/>}/></Routes></Suspense><Toasts/></ConfirmProvider>}</div></div>
}
