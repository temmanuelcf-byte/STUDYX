import { Sparkles, Landmark, Presentation, BookOpen, Box, FlaskConical, GitBranch, Globe2, Home, Library, Orbit, PenTool, UserRound, Wind, type LucideIcon } from 'lucide-react';
import { allRoutes } from '../app/navigation';
import { LESSON_MAP } from '../legacy/data/index.js';
import { spaces, spacePath, type Space } from './model';

export interface ModuleDefinition { route:string;label:string;icon:LucideIcon;space:Space;status:'available';version:1;split?:true }
const categories: Record<Exclude<Space,'home'>, string[]> = {
  learn: ['/professor','/learn','/matieres','/cours','/brain','/brain/universe','/ia','/mastery','/mistakes','/erreurs','/sessions','/memoire','/qcm','/parcours','/flashcards','/preparer','/mes-revisions','/exam','/entrainement','/diagnostic','/languages','/duo','/associations','/atlas'],
  explore: ['/atlas-monde','/space','/infinity','/infinity/anatomy','/infinity/quantum','/infinity/genesis','/infinity/chronos'],
  create: ['/studio-visuel','/studio','/canvas','/math','/code','/outils','/laboratoires','/laboratoires/maths','/arcade','/infinity/dimension','/infinity/sandbox','/infinity/flow','/formules','/style'],
  library: ['/bibliotheque','/infinity/library','/cahiers','/documents','/scanner','/cartes','/creer-cartes','/favoris'],
  personal: ['/compte','/parametres','/notes','/simuler-notes','/focus','/objectifs','/statistiques','/recompenses','/pronote','/sauvegardes','/corbeille','/historique'],
};
const additions: ReadonlyArray<readonly [string,string,LucideIcon]> = [
  ['/professor','Professor',Presentation],
  ['/ia-suite','STUDYX AI Suite · PDF, quiz et flashcards',Sparkles],
  ['/finance','FINANCEX · Éducation financière',Landmark],
  ['/learn','STUDYX Learn',BookOpen],
  ['/infinity/anatomy','Anatomy',Wind],['/infinity/quantum','Quantum',Orbit],['/infinity/genesis','Genesis',FlaskConical],
  ['/infinity/chronos','Chronos',Globe2],['/infinity/dimension','Dimension',Box],['/infinity/sandbox','Sandbox',FlaskConical],
  ['/infinity/flow','Flow',GitBranch],['/infinity/library','Library · Importer un PDF',BookOpen],
  ['/nexus/workspaces','Espaces de travail',Box],['/nexus/settings','Réglages Nexus',UserRound],['/nexus/classic','Tableau de bord détaillé',Home],
];
const lookup = new Map<string,Space>();
for(const [space,routes] of Object.entries(categories))for(const route of routes)lookup.set(route,space as Space);
export const registry: ModuleDefinition[] = [...new Map([...allRoutes,...additions].map(([route,label,icon])=>[route,{route,label,icon,
  version:1 as const,status:'available' as const,space:lookup.get(route)??'home',...(route==='/simuler-notes'||route==='/formules'?{split:true as const}:{})}])).values()];
export const byRoute = new Map(registry.map(item=>[item.route,item]));
export const registered = new Set([...byRoute.keys(),...spaces.map(spacePath),...['vocab','compta','inflation','interets','histoire','risques','defi'].map(id=>'/finance/'+id)]);
export const spaceInfo: Record<Space,{label:string;icon:LucideIcon}> = {
  home:{label:'Accueil',icon:Home},learn:{label:'Apprendre',icon:BookOpen},explore:{label:'Explorer',icon:Globe2},
  create:{label:'Créer',icon:PenTool},library:{label:'Bibliothèque',icon:Library},personal:{label:'Personnel',icon:UserRound},
};
export function resolveModule(route:string):ModuleDefinition | undefined {
  const pathname=route.split('?')[0];
  return byRoute.get(pathname)??registry.filter(item=>item.route!=='/'&&pathname.startsWith(item.route+'/')).sort((a,b)=>b.route.length-a.route.length)[0];
}
export function routeLabel(route:string) {
  const pathname=route.split('?')[0];
  const lesson=pathname.startsWith('/lecon/')?LESSON_MAP[pathname.slice(7)]?.title:undefined;
  const space=spaces.find(item=>spacePath(item)===pathname);
  return lesson??(space?spaceInfo[space].label:resolveModule(route)?.label??'Espace STUDYX');
}
export function routeSpace(path:string):Space {
  if(path.startsWith('/lecon/')||path.startsWith('/matiere/'))return 'learn';
  if(path.startsWith('/carte/'))return 'library';
  return spaces.find(space=>spacePath(space)===path)??resolveModule(path)?.space??'home';
}
