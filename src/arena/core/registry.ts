/**
 * Registre central des modules — activation/désactivation indépendante.
 * Le registre ne contient aucune logique : il décrit les modules pour la
 * navigation, la palette de commandes et les préférences.
 */
import type { LucideIcon } from 'lucide-react';
import {
  Activity,
  AlertTriangle,
  BookOpen,
  BookOpenCheck,
  Brain,
  CalendarDays,
  Code2,
  Command,
  Compass,
  FolderKanban,
  Globe2,
  Layers,
  Repeat,
  ShieldCheck,
  Sparkles,
  SquareFunction,
  Sun,
} from 'lucide-react';

export type ModulePhase = 1 | 2 | 3 | 4 | 5;

export interface ModuleDefinition {
  id: string;
  number: string;
  name: string;
  short: string;
  tagline: string;
  description: string;
  route: string;
  icon: LucideIcon;
  phase: ModulePhase;
  group: 'Intelligence' | 'Organisation' | 'Outils' | 'Système';
  /** Clé de capacité réellement implémentée (affichée dans MODULES.md). */
  requiresBrowser?: string[];
  enabledByDefault: boolean;
}

export const MODULES: ModuleDefinition[] = [
  {
    id: 'briefing', number: '05', name: 'STUDYX Briefing', short: 'Briefing',
    tagline: 'Votre journée, en un écran.',
    description:
      'Emploi du temps avec alternance des semaines, devoirs, contrôles, révisions recommandées et priorités calculées localement.',
    route: '/briefing', icon: Sun, phase: 3, group: 'Organisation', enabledByDefault: true,
  },
  {
    id: 'brain', number: '01', name: 'STUDYX Brain', short: 'Brain',
    tagline: 'La carte de vos connaissances.',
    description:
      'Graphe interactif des notions, prérequis, lacunes détectées, parcours d’apprentissage et liens vers vos ressources.',
    route: '/brain', icon: Brain, phase: 2, group: 'Intelligence', enabledByDefault: true,
    requiresBrowser: ['React Flow'],
  },
  {
    id: 'mastery', number: '02', name: 'STUDYX Mastery', short: 'Mastery',
    tagline: 'Une estimation explicable de votre maîtrise.',
    description:
      'Scores par notion, chapitre et matière, carte thermique, répétition espacée et composantes du score affichées.',
    route: '/mastery', icon: Activity, phase: 2, group: 'Intelligence', enabledByDefault: true,
  },
  {
    id: 'mistakes', number: '03', name: 'STUDYX Mistakes', short: 'Mistakes',
    tagline: 'Apprendre de chaque erreur.',
    description:
      'Carnet d’erreurs classées, corrections détaillées, exercices similaires générés, flashcards et révision espacée.',
    route: '/mistakes', icon: AlertTriangle, phase: 2, group: 'Intelligence', enabledByDefault: true,
  },
  {
    id: 'projects', number: '06', name: 'STUDYX Projects', short: 'Projects',
    tagline: 'Des projets qui avancent.',
    description:
      'Kanban, calendrier, listes et chronologie, sous-tâches, attributions locales en groupe, modèles scolaires complets.',
    route: '/projects', icon: FolderKanban, phase: 3, group: 'Organisation', enabledByDefault: true,
  },
  {
    id: 'command', number: '07', name: 'STUDYX Command', short: 'Command',
    tagline: 'Tout atteindre en deux touches.',
    description:
      'Palette universelle Cmd/Ctrl + K : recherche locale approximative, navigation, actions rapides, favoris et historique.',
    route: '/command', icon: Command, phase: 3, group: 'Organisation', enabledByDefault: true,
  },
  {
    id: 'timeline', number: '08', name: 'STUDYX Timeline', short: 'Timeline',
    tagline: 'La mémoire de votre activité.',
    description:
      'Frise de toute l’activité locale : révisions, exercices, erreurs, projets, documents, avec vues jour à année.',
    route: '/timeline', icon: CalendarDays, phase: 3, group: 'Organisation', enabledByDefault: true,
  },
  {
    id: 'math', number: '09', name: 'STUDYX Math', short: 'Math',
    tagline: 'Un laboratoire, pas une calculatrice.',
    description:
      'Calculatrice symbolique, graphiques interactifs, géométrie, vecteurs, visualisation 3D et exercices corrigés.',
    route: '/math', icon: SquareFunction, phase: 4, group: 'Outils', enabledByDefault: true,
    requiresBrowser: ['Math.js', 'JSXGraph', 'Three.js'],
  },
  {
    id: 'languages', number: '10', name: 'STUDYX Languages', short: 'Languages',
    tagline: 'Quatre langues, un seul atelier.',
    description:
      'Flashcards SRS, traduction, conjugaison, espace chinois avec tracé des caractères.',
    route: '/languages', icon: Layers, phase: 4, group: 'Outils', enabledByDefault: true,
    requiresBrowser: ['Hanzi Writer'],
  },
  {
    id: 'atlas', number: '11', name: 'STUDYX Atlas', short: 'Atlas',
    tagline: 'Géographie et histoire, côte à côte.',
    description:
      'Cartes interactives avec fond vectoriel local, frises historiques, quiz de localisation et de chronologie.',
    route: '/atlas-monde', icon: Globe2, phase: 4, group: 'Outils', enabledByDefault: true,
    requiresBrowser: ['Leaflet'],
  },
  {
    id: 'space', number: '15', name: 'STUDYX Space', short: 'Space',
    tagline: 'Le système solaire à explorer.',
    description: 'Scène 3D, orbites approximatives JPL, comparaison des tailles et horloge de simulation.',
    route: '/space', icon: Compass, phase: 4, group: 'Outils', enabledByDefault: true,
  },
  {
    id: 'code', number: '12', name: 'STUDYX Code', short: 'Code',
    tagline: 'Python et web, exécutés chez vous.',
    description:
      'Éditeur multi-fichiers, Python via Pyodide dans un Web Worker, prévisualisation HTML/CSS/JS isolée, exercices corrigés.',
    route: '/code', icon: Code2, phase: 4, group: 'Outils', enabledByDefault: true,
    requiresBrowser: ['Pyodide (téléchargement unique, optionnel)', 'CodeMirror'],
  },
  {
    id: 'sessions', number: '13', name: 'STUDYX Sessions', short: 'Sessions',
    tagline: 'Une séance, un parcours complet.',
    description:
      'Cent séances déclaratives pour la seconde : cours, définitions, schémas, laboratoires interactifs, exercices progressifs, quiz, indices et bilan par compétence.',
    route: '/sessions', icon: BookOpenCheck, phase: 4, group: 'Outils', enabledByDefault: true,
    requiresBrowser: ['JSON déclaratif', 'React'],
  },
  {
    id: 'memoire', number: '14', name: 'STUDYX Mémoire', short: 'Mémoire',
    tagline: 'La répétition espacée, expliquée.',
    description: 'Moteur FSRS-6 avec file du jour, historique des réponses, prévision des échéances, gestion des difficultés, 100 cartes de seconde embarquées et ponts vers Mastery, Brain et Mistakes.',
    route: '/memoire', icon: Repeat, phase: 4, group: 'Intelligence', enabledByDefault: true,
    requiresBrowser: ['IndexedDB'],
  },
];

export const SYSTEM_PAGES = [
  { id: 'settings', name: 'Paramètres', route: '/parametres', icon: ShieldCheck },
  { id: 'intelligence', name: 'Intelligence locale', route: '/intelligence', icon: Sparkles },
  { id: 'welcome', name: 'Bienvenue', route: '/', icon: Compass },
  { id: 'docs', name: 'Documentation', route: '/docs', icon: BookOpen },
];

export const MODULE_GROUPS: ModuleDefinition['group'][] = ['Organisation', 'Intelligence', 'Outils'];

export function getModule(id: string): ModuleDefinition | undefined {
  return MODULES.find((m) => m.id === id);
}

export function isModuleEnabled(
  id: string,
  enabledModules: Record<string, boolean>,
): boolean {
  const def = getModule(id);
  if (!def) return false;
  const explicit = enabledModules[id];
  return explicit === undefined ? def.enabledByDefault : explicit;
}
