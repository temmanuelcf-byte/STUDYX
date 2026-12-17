import { Bell, BookOpen, CalendarDays, ChartNoAxesCombined, Check, Clock3, Download, FileText, FlaskConical, Gamepad2, Globe2, GraduationCap, Home, Layers, Library, Network, NotebookPen, PenTool, PlugZap, ScanLine, Search, Settings, ShieldCheck, Sparkles, Star, Sun, Target, Timer, Trash2, Users, Wrench, type LucideIcon } from 'lucide-react';

export type NavigationItem = [path: string, label: string, icon: LucideIcon];

export type NavigationGroupId = 'workspace' | 'intelligence' | 'learning' | 'tools' | 'personal';
type NavigationGroup = { id: NavigationGroupId; label: string; links: NavigationItem[] };

export const navigationGroups: NavigationGroup[] = [
  { id: 'workspace', label: 'Espace de travail', links: [
    ['/', 'Accueil', Home],
    ['/emploi-du-temps', 'Emploi du temps', Clock3],
    ['/matieres', 'Matières', GraduationCap],
    ['/devoirs', 'Devoirs', Check],
    ['/projects', 'Projets scolaires', Layers],
    ['/documents', 'Documents', FileText],
    ['/agenda', 'Agenda', CalendarDays],
    ['/bibliotheque', 'Bibliothèque', Library],
    ['/pronote', 'PRONOTE', PlugZap],
  ] },
  { id: 'intelligence', label: 'Intelligence', links: [
    ['/brain', 'Brain · connaissances', Network],
    ['/brain/universe', 'Brain Universe · 3D', Network],
    ['/ia', 'Professeur IA', Sparkles],
    ['/mastery', 'Mastery · maîtrise', Target],
    ['/mistakes', 'Mistakes · erreurs', NotebookPen],
    ['/erreurs', 'Cahier d’erreurs', NotebookPen],
  ] },
  { id: 'learning', label: 'Apprentissage', links: [
    ['/cours', 'Cours', BookOpen],
    ['/sessions', 'Séances de révision', BookOpen],
    ['/memoire', 'Mémoire · Répétition espacée', Layers],
    ['/qcm', 'Révisions', Layers],
    ['/parcours', 'Mon parcours', Target],
    ['/flashcards', 'Flashcards', Layers],
    ['/cartes', 'Cartes mentales', Network],
    ['/preparer', 'Préparer un contrôle', Target],
    ['/mes-revisions', 'Dossiers de révision', BookOpen],
    ['/exam', 'Contrôle blanc', GraduationCap],
    ['/echeances', 'Mes contrôles', CalendarDays],
    ['/laboratoires', 'Laboratoires', FlaskConical],
    ['/laboratoires/maths', 'Laboratoires de mathématiques', FlaskConical],
    ['/languages', 'Langues', Globe2],
    ['/duo', 'Réviser à deux', Users],
  ] },
  { id: 'tools', label: 'Outils', links: [
    ['/math', 'Math · laboratoire', Wrench],
    ['/scanner', 'Scanner', ScanLine],
    ['/cahiers', 'Cahiers', NotebookPen],
    ['/studio-visuel', 'Studio visuel', PenTool],
    ['/studio', 'Studio', PenTool],
    ['/canvas', 'Canvas', PenTool],
    ['/arcade', 'Arcade', Gamepad2],
    ['/focus', 'Concentration', Timer],
    ['/outils', 'Outils', Wrench],
    ['/infinity', 'STUDYX Infinity', Layers],
    ['/espaces', 'Tous mes espaces', Layers],
  ] },
  { id: 'personal', label: 'Personnel', links: [
    ['/briefing', 'Briefing', Sun],
    ['/objectifs', 'Objectifs', Target],
    ['/timeline', 'Timeline · activité', Clock3],
    ['/statistiques', 'Progression', ChartNoAxesCombined],
    ['/bilan', 'Bilan de la semaine', ChartNoAxesCombined],
    ['/notes', 'Notes & moyennes', ChartNoAxesCombined],
    ['/recompenses', 'Récompenses', Star],
    ['/favoris', 'Mes favoris', Star],
    ['/corbeille', 'Corbeille', Trash2],
    ['/parametres', 'Paramètres', Settings],
  ] },
];

const searchOnly: NavigationItem[] = [
  ['/atlas-monde', 'Atlas · monde', Globe2],
  ['/space', 'Space · système solaire', Globe2],
  ['/code', 'Code · SNT', Wrench],
  ['/command', 'Command · actions', Search],
  ['/creer-cartes', 'Cartes depuis mes notes', Layers],
  ['/formules', 'Éditeur de formules', Wrench],
  ['/recherche', 'Recherche globale', Search],
  ['/rappels', 'Rappels', Bell],
  ['/simuler-notes', 'Simulateur de moyenne', ChartNoAxesCombined],
  ['/style', 'Style rédactionnel', PenTool],
  ['/daily', 'Briefing quotidien', Sun],
  ['/atlas', 'Knowledge Map', Network],
  ['/associations', 'Associations', Layers],
  ['/compte', 'Mon compte', ShieldCheck],
  ['/diagnostic', 'Diagnostic', Target],
  ['/entrainement', 'Exercices interactifs', PenTool],
  ['/historique', 'Historique', Clock3],
  ['/sauvegardes', 'Sauvegardes', Download],
  ['/controles', 'Contrôles', CalendarDays],
  ['/design-system', 'Design system', Wrench],
];

export const allRoutes = [...navigationGroups.flatMap(group => group.links), ...searchOnly];

export const mobileRoutes: NavigationItem[] = [
  ['/', 'Accueil', Home],
  ['/emploi-du-temps', 'Planning', CalendarDays],
  ['/devoirs', 'Devoirs', Check],
  ['/qcm', 'Réviser', Layers],
];

export function isNavigationMatch(pathname: string, route: string) {
  return pathname === route || (route !== '/' && pathname.startsWith(route + '/'));
}
