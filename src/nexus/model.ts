export const spaces = ['home','learn','explore','create','library','personal'] as const;
export type Space = typeof spaces[number];
export type Look = 'immersive' | 'focus' | 'light';
export type SidebarMode = 'expanded' | 'compact' | 'hidden';
export const panelRoutes = ['/formules','/simuler-notes'] as const;
export type PanelRoute = typeof panelRoutes[number];
export interface NexusTab { route:string; pinned:boolean; at:number }
export interface Workspace { id:string; name:string; panels:[PanelRoute,PanelRoute]; split:boolean; divider:number }
export interface NexusPreferences {
  version:1;
  look:Look;
  sidebar:SidebarMode;
  dock:string[];
  tabs:NexusTab[];
  active:string;
  workspaces:Workspace[];
  widgetOrder:string[];
  hiddenWidgets:string[];
}
export const widgets = ['continue','objectives','grades','quick','planning','brain','explore'] as const;
export const defaultDock = ['/matieres','/bibliotheque','/emploi-du-temps','/notes'];
export const defaultNexus: NexusPreferences = {
  version:1, look:'immersive', sidebar:'expanded', dock:defaultDock, tabs:[], active:'/', workspaces:[],
  widgetOrder:[...widgets],hiddenWidgets:[],
};

const isObject = (value:unknown):value is Record<string,unknown> => !!value && typeof value==='object' && !Array.isArray(value);
const itemList = (value:unknown): unknown[] => Array.isArray(value) ? value : [];
const choice = <T extends string>(value:unknown, values:readonly T[], fallback:T):T =>
  typeof value==='string' && values.includes(value as T) ? value as T : fallback;

export function safeRoute(route:unknown, registered:ReadonlySet<string>):route is string {
  if(typeof route!=='string'||route.length>512||!route.startsWith('/')||/[\\#\u0000-\u0020]/u.test(route))return false;
  const pathname=route.split('?')[0];
  return registered.has(pathname) || /^\/(?:lecon|matiere|bibliotheque|carte|projects|sessions|flashcards|studio-visuel)\/[a-z\d][a-z\d_.:%-]{0,150}$/iu.test(pathname)
    || /^\/nexus\/workspaces\/[a-z\d-]{1,60}$/iu.test(pathname);
}
function listOfRoutes(raw:unknown, registered:ReadonlySet<string>) {
  return [...new Set(itemList(raw).filter((value):value is string=>typeof value==='string'&&registered.has(value)))].slice(0,10);
}

export function readNexus(raw:unknown,registered:ReadonlySet<string>):NexusPreferences {
  if(!isObject(raw)||raw.version!==1)return {...defaultNexus};
  const knownTabs=new Set<string>();
  const tabs=itemList(raw.tabs).flatMap(value=>{
    if(!isObject(value)||!safeRoute(value.route,registered)||knownTabs.has(value.route))return [];
    knownTabs.add(value.route);
    return [{route:value.route,pinned:value.pinned===true,at:typeof value.at==='number'&&Number.isFinite(value.at)?value.at:0}];
  }).slice(0,16);
  const knownSpaces=new Set<string>();
  const workspaces=itemList(raw.workspaces).flatMap(value=>{
    if(!isObject(value)||typeof value.id!=='string'||!/^[-a-z0-9]{1,60}$/i.test(value.id)||knownSpaces.has(value.id)||typeof value.name!=='string'||!value.name.trim())return [];
    knownSpaces.add(value.id);
    const requested=itemList(value.panels);
    const first=choice(requested[0],panelRoutes,panelRoutes[0]);
    const second=choice(requested[1],panelRoutes,panelRoutes[1]);
    return [{id:value.id,name:value.name.trim().slice(0,64),panels:[first,first===second?panelRoutes.find(route=>route!==first)!:second] as Workspace['panels'],
      split:value.split!==false,divider:typeof value.divider==='number'&&Number.isFinite(value.divider)?Math.min(70,Math.max(30,value.divider)):50}];
  }).slice(0,20);
  const knownWidgets = new Set<string>(widgets);
  const savedWidgets = itemList(raw.widgetOrder).filter((id):id is string=>typeof id==='string'&&knownWidgets.has(id));
  return {version:1,look:choice(raw.look,['immersive','focus','light'],'immersive'),sidebar:choice(raw.sidebar,['expanded','compact','hidden'],'expanded'),
    dock:Array.isArray(raw.dock)?listOfRoutes(raw.dock,registered).filter(path=>path!=='/'):defaultDock,tabs,
    active:safeRoute(raw.active,registered)?raw.active:'/',workspaces,widgetOrder:[...new Set([...savedWidgets,...widgets])],
    hiddenWidgets:[...new Set(itemList(raw.hiddenWidgets).filter((id):id is string=>typeof id==='string'&&knownWidgets.has(id)))]};
}

export function tabVisit(prefs:NexusPreferences,route:string,at:number):NexusPreferences {
  const same=(tab:NexusTab)=>tab.route===route||(/^\/(learn|professor)(\?|$)/.test(route)&&tab.route.split('?')[0]===route.split('?')[0]&&!tab.pinned)
  const match=prefs.tabs.find(t=>t.route===route)??prefs.tabs.find(same);
  if(match&&prefs.active===route)return prefs;
  const tabs=match?prefs.tabs.map(tab=>tab===match?{...tab,route,at}:tab):[...prefs.tabs,{route,pinned:false,at}];
  if(tabs.length>16){
    let victim=-1;
    tabs.forEach((tab,i)=>{if(!tab.pinned&&tab.route!==route&&(victim<0||tabs[victim].at>tab.at))victim=i;});
    if(victim<0)return {...prefs,active:route};
    tabs.splice(victim,1);
  }
  return {...prefs,active:route,tabs};
}

export function moveItem<T>(source:readonly T[],index:number,delta:number) {
  const target=index+delta;
  if(index<0||index>=source.length||target<0||target>=source.length)return [...source];
  const next=[...source];[next[index],next[target]]=[next[target],next[index]];return next;
}

export function spacePath(id:Space){return id==='home'?'/':'/nexus/'+id;}
