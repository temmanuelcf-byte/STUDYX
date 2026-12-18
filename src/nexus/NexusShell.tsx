import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Presentation, GraduationCap, ArrowDown, ArrowUp, Bell, ChevronRight, LayoutGrid, PanelLeftClose, PanelLeftOpen, Pin, Search, Settings, ShieldCheck, Star, X } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import BrandMark, {BrandWordmark} from '../branding/BrandMark';
import InstallApp from '../pwa/InstallApp';
import { store } from '../legacy/core/store.js';
import { fold } from '../search/model.mjs';
import { byRoute, registered, registry, routeLabel, routeSpace, spaceInfo } from './registry';
import { moveItem, safeRoute, spaces, spacePath, tabVisit, type NexusPreferences, type Space } from './model';
import { nexusPrefs, updateNexus } from './preferences';

function Launcher({close}: {close:()=>void}) {
  const ref=useRef<HTMLDialogElement>(null);
  const [query,setQuery]=useState('');
  const [space,setSpace]=useState<Space|''>('');
  const dock=nexusPrefs().dock;
  const items=registry.filter(item=>(!space||item.space===space)&&fold(item.label+' '+item.route).includes(fold(query.trim())));
  useEffect(()=>{
    const dialog=ref.current;
    const previous=document.activeElement instanceof HTMLElement?document.activeElement:null;
    dialog?.showModal();
    dialog?.querySelector('input')?.focus();
    return()=>{dialog?.close();previous?.focus();};
  },[]);
  return <dialog ref={ref} className="nexus-launcher" aria-label="Lanceur STUDYX" onCancel={event=>{event.preventDefault();close();}}
    onClick={event=>{if(event.target===event.currentTarget)close();}}>
    <div className="nexus-launcher-inner">
      <header><h2>Lanceur d’applications</h2><button type="button" className="nx-icon" aria-label="Fermer le lanceur" onClick={close}><X size={20}/></button></header>
      <label className="nx-search-big"><Search size={18}/><input aria-label="Rechercher un module" type="search" value={query} onChange={event=>setQuery(event.target.value)} placeholder="Rechercher un module"/></label>
      <label className="nx-inline-field">Espace<select aria-label="Filtrer les modules par espace" value={space} onChange={event=>setSpace(event.target.value as Space|'')}>
        <option value="">Tous les espaces</option>{spaces.map(id=><option value={id} key={id}>{spaceInfo[id].label}</option>)}
      </select></label>
      <ul className="nx-apps">
        {items.map(({route,label,icon:Icon})=><li key={route}>
          <Link to={route} onClick={close}><Icon size={21}/><span>{label}</span></Link>
          <button type="button" className="nx-icon" aria-label={`Épingler ${label}`} aria-pressed={dock.includes(route)} title={dock.includes(route)?'Retirer du Dock':'Épingler au Dock'}
            disabled={!dock.includes(route)&&dock.length>=10}
            onClick={()=>updateNexus(p=>({...p,dock:p.dock.includes(route)?p.dock.filter(item=>item!==route):[...p.dock,route]}))}><Star size={16} fill={dock.includes(route)?'currentColor':'none'}/></button>
        </li>)}
      </ul>
      {items.length===0&&<p role="status">Aucun module trouvé.</p>}
    </div>
  </dialog>;
}

export function NexusShell({children,onSearch,updateBanner,connected}: {children:ReactNode;onSearch:()=>void;updateBanner?:ReactNode;connected:boolean}) {
  const loc=useLocation();
  const nav=useNavigate();
  const state=store.state;
  const pref=nexusPrefs();
  const [launcher,setLauncher]=useState(false);
  const [mobile,setMobile]=useState(false);
  const [online,setOnline]=useState(navigator.onLine);
  const [phone,setPhone]=useState(()=>matchMedia('(max-width:760px)').matches);
  const route=loc.pathname==='/learn'?loc.pathname:loc.pathname+loc.search;
  const activeSpace=routeSpace(loc.pathname);
  const labelFor=(path:string)=>pref.workspaces.find(item=>path==='/nexus/workspaces/'+item.id)?.name??routeLabel(path);
  const name=labelFor(route);
  const focusRoute=loc.pathname==='/focus';
  const compact=pref.sidebar==='compact';
  const actualLook=pref.look==='immersive'&&(loc.pathname.startsWith('/lecon/')||loc.pathname.startsWith('/bibliotheque/'))?'focus':pref.look;

  useEffect(()=>{
    if(loc.pathname!=='/'&&safeRoute(route,registered))updateNexus(value=>tabVisit(value,route,Date.now()));
    setMobile(false);
    document.querySelector('.workspace-main')?.scrollTo(0,0);
    document.title=name+' · STUDYX';
  },[route,name,loc.pathname]);
  useEffect(()=>{
    const query=matchMedia('(max-width:760px)');
    const onSize=()=>setPhone(query.matches);
    const onNet=()=>setOnline(navigator.onLine);
    const key=(event:KeyboardEvent)=>{
      if((event.metaKey||event.ctrlKey)&&event.key==='b'){event.preventDefault();updateNexus(value=>({...value,sidebar:value.sidebar==='expanded'?'compact':'expanded'}));}
      if(event.key==='Escape')setMobile(false);
    };
    query.addEventListener('change',onSize);
    window.addEventListener('online',onNet);window.addEventListener('offline',onNet);window.addEventListener('keydown',key);
    return()=>{query.removeEventListener('change',onSize);window.removeEventListener('online',onNet);window.removeEventListener('offline',onNet);window.removeEventListener('keydown',key);};
  },[]);

  function closeTab(target:string){
    const remain=pref.tabs.filter(tab=>tab.route!==target);
    const last=remain.reduce<NexusPreferences['tabs'][number]|undefined>((best,tab)=>!best||tab.at>best.at?tab:best,undefined);
    const active=pref.active===target?last?.route??'/':pref.active;
    updateNexus(value=>({...value,tabs:remain,active}));
    if(route===target)nav(active);
  }
  function toggleSide(){
    if(phone){setMobile(value=>!value);return;}
    updateNexus(value=>({...value,sidebar:value.sidebar==='expanded'?'compact':'expanded'}));
  }
  const visibleSide=!focusRoute&&(phone?mobile:pref.sidebar!=='hidden');
  const standard=phone?pref.dock.slice(0,3):pref.dock;
  const due=state.events.filter(event=>event.type==='devoir'&&!event.done).length;

  return <div className={`studyx-shell nexus-shell${loc.pathname==='/emploi-du-temps'?' calendar-page':''}`} data-nx-look={actualLook} data-nx-side={visibleSide?(compact&&!phone?'compact':'expanded'):'hidden'} data-nx-home={loc.pathname==='/'}>
    <a className="skip-link" href="#main-content" onClick={event=>{event.preventDefault();document.getElementById('main-content')?.focus();}}>Aller au contenu</a>
    {visibleSide&&<aside className="nx-sidebar" id="workspace-navigation">
      <Link to="/" className="nx-brand" aria-label="STUDYX Nexus · Accueil"><BrandMark/><span><BrandWordmark/><small>Nexus</small></span></Link>
      <nav aria-label="Navigation principale" className="nx-spaces">
        <Link to="/professor" title="Professor" aria-label="Professor" aria-current={loc.pathname==='/professor'?'page':undefined}><Presentation size={19}/><span>Professor</span></Link>
        <Link to="/learn" title="STUDYX Learn" aria-label="STUDYX Learn" aria-current={loc.pathname==='/learn'?'page':undefined}><GraduationCap size={19}/><span>STUDYX Learn</span></Link>
        {spaces.map(id=>{const {label,icon:Icon}=spaceInfo[id];return <Link key={id} to={spacePath(id)} title={label} aria-label={label} aria-current={loc.pathname!=='/professor'&&loc.pathname!=='/learn'&&activeSpace===id?'page':undefined}><Icon size={19}/><span>{label}</span></Link>;})}
      </nav>
      <div className="nx-side-group"><p>Épinglés</p>{pref.dock.filter(p=>p!=='/').slice(0,5).map(path=>{
        const item=byRoute.get(path);
        if(!item)return null;
        const Icon=item.icon;
        return <Link key={path} to={path} aria-label={item.label} title={item.label}><Icon size={17}/><span>{item.label}</span></Link>;
      })}</div>
      <div className="nx-side-bottom">
        <Link to="/nexus/workspaces" aria-label="Espaces de travail" title="Espaces de travail"><LayoutGrid size={18}/><span>Espaces de travail</span></Link>
        <Link to="/nexus/settings" aria-label="Réglages Nexus" title="Réglages Nexus"><Settings size={19}/><span>Réglages Nexus</span></Link>
        <Link className="nx-side-profile" to="/compte" title="Mon compte"><span className="nx-avatar" aria-hidden="true">{Array.from(String(state.profile.name))[0]??'S'}</span><span>{state.profile.name}<small>{connected?'Mon compte':'Espace local'}</small></span></Link>
      </div>
    </aside>}
    {phone&&mobile&&<button className="nx-shadow" type="button" aria-label="Fermer le menu" onClick={()=>setMobile(false)}/>}
    <div className="workspace nx-workspace">
      <header className="nx-topbar">
        <button className="nx-icon" type="button" aria-label={phone?'Ouvrir le menu':visibleSide&&!compact?'Réduire le menu':'Agrandir le menu'} aria-expanded={visibleSide} onClick={toggleSide}>
          {visibleSide&&!compact?<PanelLeftClose size={20}/>:<PanelLeftOpen size={20}/>}</button>
        <nav className="nx-breadcrumbs" aria-label="Fil d’Ariane"><Link to={spacePath(activeSpace)}>{spaceInfo[activeSpace].label}</Link>{name!==spaceInfo[activeSpace].label&&<><ChevronRight size={13}/><span>{name}</span></>}</nav>
        <button className="nx-command" type="button" onClick={onSearch} aria-keyshortcuts="Control+k Meta+k"><Search size={18} aria-hidden="true"/><span>Rechercher dans STUDYX…</span><kbd aria-hidden="true">⌘ K</kbd></button>
        <div className="nx-top-actions">
          <span className="nx-storage" title={online?'Données conservées sur cet appareil':'Réseau indisponible'}><i/>{online?'Local':'Hors connexion'}</span>
          <Link className="nx-icon nx-notice" to="/devoirs" aria-label={due?`Voir les devoirs à venir, ${due} à terminer`:'Voir les devoirs à venir'}><Bell size={19}/>{due>0&&<b aria-hidden="true">{due}</b>}</Link>
          <InstallApp/>
          <Link className="nx-avatar" to="/compte" aria-label="Mon compte">{Array.from(String(state.profile.name))[0]??'S'}</Link>
        </div>
      </header>
      {!focusRoute&&pref.tabs.length>0&&<nav className="nx-tabs" aria-label="Onglets ouverts">
        {pref.tabs.map((tab,index)=><div className="nx-tab" key={tab.route} data-active={tab.route===route}>
          <Link to={tab.route} aria-current={tab.route===route?'page':undefined}>{labelFor(tab.route)}</Link>
          <button type="button" title="Épingler l’onglet" aria-label={`Épingler l’onglet ${labelFor(tab.route)}`} aria-pressed={tab.pinned}
            onClick={()=>updateNexus(p=>({...p,tabs:p.tabs.map(item=>item.route===tab.route?{...item,pinned:!item.pinned}:item)}))}><Pin size={13}/></button>
          <button type="button" title="Fermer l’onglet" aria-label={`Fermer l’onglet ${labelFor(tab.route)}`} onClick={()=>closeTab(tab.route)}><X size={15}/></button>
          <button type="button" className="nx-tab-move" disabled={index===0} aria-label={`Déplacer l’onglet ${labelFor(tab.route)} vers la gauche`} onClick={()=>updateNexus(p=>({...p,tabs:moveItem(p.tabs,index,-1)}))}><ArrowUp size={12}/></button>
          <button type="button" className="nx-tab-move" disabled={index===pref.tabs.length-1} aria-label={`Déplacer l’onglet ${labelFor(tab.route)} vers la droite`} onClick={()=>updateNexus(p=>({...p,tabs:moveItem(p.tabs,index,1)}))}><ArrowDown size={12}/></button>
        </div>)}
      </nav>}
      {updateBanner}
      <main id="main-content" tabIndex={-1} className="workspace-main nx-main">{children}
        <footer className="nx-footer"><span>STUDYX</span><Link to="/sauvegardes"><ShieldCheck size={14}/> Sauvegarder mes données</Link></footer>
      </main>
      {!focusRoute&&<div className="nx-dock-bar"><nav className="nx-dock" aria-label="Dock Nexus">
        <button type="button" className="nx-dock-launch" onClick={()=>setLauncher(true)} aria-label="Ouvrir le lanceur" title="Lanceur"><LayoutGrid size={22}/></button>
        {standard.map(path=>{const item=byRoute.get(path);if(!item)return null;const Icon=item.icon;return <Link key={path} to={path} aria-label={item.label} title={item.label} aria-current={loc.pathname===path?'page':undefined}><Icon size={22}/><span>{path==='/'?'Accueil':item.label.split(' · ')[0]}</span></Link>;})}
        <button type="button" onClick={onSearch} aria-label="Ouvrir la recherche" title="Recherche"><Search size={20}/></button>
      </nav></div>}
    </div>
    {launcher&&<Launcher close={()=>setLauncher(false)}/>}
  </div>;
}
