/**
 * Catalogue de commandes — actions réellement exécutables.
 * Chaque commande déclare si elle est destructive (confirmation obligatoire).
 */
import type { LucideIcon } from 'lucide-react';
import {
  Activity,
  AlertTriangle,
  Brain,
  CalendarDays,
  CheckSquare,
  Code2,
  Download,
  FolderKanban,
  Globe2,
  Layers,
  Mic,
  BookOpenCheck,
  Moon,
  Plus,
  Search,
  SquareFunction,
  Sun,
  Timer,
  Upload,
  Wand2,
} from 'lucide-react';
import { MODULES } from '../../core/registry';

export type CommandGroup = 'Navigation' | 'Actions' | 'Révision' | 'Système';

export interface CommandContext {
  navigate: (to: string) => void;
  openBriefingAddHomework: () => void;
  openProjectsCreate: () => void;
  startRevision: () => void;
  toggleTheme: () => void;
  openImport: () => void;
  openExport: () => void;
  openFlashcardCreate: () => void;
  openSettings: () => void;
}

export interface CommandDefinition {
  id: string;
  title: string;
  subtitle: string;
  group: CommandGroup;
  icon: LucideIcon;
  keywords: string[];
  shortcut?: string;
  destructive?: boolean;
  run: (ctx: CommandContext) => void;
}

const MODULE_ICONS: Record<string, LucideIcon> = {
  brain: Brain, mastery: Activity, mistakes: AlertTriangle, oral: Mic, briefing: Sun,
  projects: FolderKanban, command: Search, timeline: CalendarDays, math: SquareFunction,
  languages: Layers, atlas: Globe2, code: Code2, sessions: BookOpenCheck,
};

export const navigationCommands: CommandDefinition[] = MODULES.map((m) => ({
  id: `open-${m.id}`,
  title: `Ouvrir ${m.name}`,
  subtitle: m.tagline,
  group: 'Navigation' as const,
  icon: MODULE_ICONS[m.id] ?? Search,
  keywords: [m.short, m.name, m.group, 'ouvrir', 'module', m.number],
  run: (ctx) => ctx.navigate(m.route),
}));

export const actionCommands: CommandDefinition[] = [
  {
    id: 'open-briefing',
    title: 'Ouvrir le briefing du jour',
    subtitle: 'Emploi du temps, devoirs, priorités',
    group: 'Actions',
    icon: Sun,
    keywords: ['briefing', 'jour', 'aujourd', 'matin'],
    run: (ctx) => ctx.navigate('/briefing'),
  },
  {
    id: 'add-homework',
    title: 'Ajouter un devoir',
    subtitle: 'Ouvre le formulaire de devoir du briefing',
    group: 'Actions',
    icon: Plus,
    keywords: ['devoir', 'travail', 'ajouter', 'homework'],
    run: (ctx) => ctx.openBriefingAddHomework(),
  },
  {
    id: 'create-project',
    title: 'Créer un projet',
    subtitle: 'Exposé, dissertation, travail de groupe…',
    group: 'Actions',
    icon: FolderKanban,
    keywords: ['projet', 'créer', 'exposé', 'kanban'],
    run: (ctx) => ctx.openProjectsCreate(),
  },
  {
    id: 'create-flashcard',
    title: 'Créer une flashcard',
    subtitle: 'Ajout manuel dans Languages',
    group: 'Actions',
    icon: Layers,
    keywords: ['flashcard', 'carte', 'révision', 'vocabulaire'],
    run: (ctx) => ctx.openFlashcardCreate(),
  },
  {
    id: 'start-revision',
    title: 'Lancer une révision',
    subtitle: 'Exercices prioritaires calculés localement',
    group: 'Révision',
    icon: Timer,
    keywords: ['réviser', 'révision', 'session', 'entraînement'],
    shortcut: 'R',
    run: (ctx) => ctx.startRevision(),
  },
  {
    id: 'show-assessments',
    title: 'Afficher les contrôles',
    subtitle: 'Évaluations à venir et niveaux de préparation',
    group: 'Révision',
    icon: CalendarDays,
    keywords: ['contrôle', 'ds', 'évaluation', 'contrôles'],
    run: (ctx) => ctx.navigate('/briefing?focus=evaluations'),
  },
  {
    id: 'run-python',
    title: 'Lancer un exercice Python',
    subtitle: 'Environnement isolé dans STUDYX Code',
    group: 'Révision',
    icon: Code2,
    keywords: ['python', 'code', 'programmation', 'exécuter'],
    run: (ctx) => ctx.navigate('/code?tab=exercices'),
  },
  {
    id: 'open-concept',
    title: 'Ouvrir une notion dans Brain',
    subtitle: 'Carte des connaissances',
    group: 'Actions',
    icon: Brain,
    keywords: ['notion', 'concept', 'brain', 'carte'],
    run: (ctx) => ctx.navigate('/brain'),
  },
  {
    id: 'open-mistakes-review',
    title: 'Réviser mes erreurs dues',
    subtitle: 'Carnet d’erreurs — répétition espacée',
    group: 'Révision',
    icon: AlertTriangle,
    keywords: ['erreur', 'mistakes', 'revoir'],
    run: (ctx) => ctx.navigate('/mistakes?tab=revision'),
  },
  {
    id: 'open-math-lab',
    title: 'Ouvrir le laboratoire mathématique',
    subtitle: 'Calculatrice, graphiques, géométrie, 3D',
    group: 'Actions',
    icon: SquareFunction,
    keywords: ['maths', 'calculatrice', 'graphique'],
    run: (ctx) => ctx.navigate('/math'),
  },
  {
    id: 'open-oral-trainer',
    title: 'Préparer un oral',
    subtitle: 'Plan, téléprompteur, chronomètre',
    group: 'Actions',
    icon: Mic,
    keywords: ['oral', 'exposé', 'téléprompteur'],
    run: (ctx) => ctx.navigate('/oral'),
  },
  {
    id: 'open-atlas-history',
    title: 'Ouvrir les frises historiques',
    subtitle: 'Atlas — histoire',
    group: 'Actions',
    icon: Globe2,
    keywords: ['histoire', 'frise', 'atlas', 'chronologie'],
    run: (ctx) => ctx.navigate('/atlas-monde?tab=histoire'),
  },
  {
    id: 'toggle-theme',
    title: 'Basculer clair / sombre',
    subtitle: 'Apparence de l’interface',
    group: 'Système',
    icon: Moon,
    keywords: ['thème', 'sombre', 'clair', 'apparence', 'dark'],
    run: (ctx) => ctx.toggleTheme(),
  },
  {
    id: 'export-data',
    title: 'Exporter mes données',
    subtitle: 'Fichier JSON local, sans serveur',
    group: 'Système',
    icon: Download,
    keywords: ['export', 'sauvegarde', 'json'],
    run: (ctx) => ctx.openExport(),
  },
  {
    id: 'import-data',
    title: 'Importer des données',
    subtitle: 'Fusion ou remplacement, après confirmation',
    group: 'Système',
    icon: Upload,
    keywords: ['import', 'restaurer', 'json'],
    destructive: true,
    run: (ctx) => ctx.openImport(),
  },
  {
    id: 'open-settings',
    title: 'Ouvrir les paramètres',
    subtitle: 'Modules, apparence, données, IA locale',
    group: 'Système',
    icon: Wand2,
    keywords: ['paramètres', 'réglages', 'settings'],
    run: (ctx) => ctx.openSettings(),
  },
  {
    id: 'check-ready',
    title: 'Vérifier les échéances de la semaine',
    subtitle: 'Timeline — vue hebdomadaire',
    group: 'Actions',
    icon: CheckSquare,
    keywords: ['semaine', 'échéance', 'timeline', 'bilan'],
    run: (ctx) => ctx.navigate('/timeline?view=semaine'),
  },
  {
    id: 'toggle-theme-sun',
    title: 'Mode clair',
    subtitle: 'Forcer l’apparence claire',
    group: 'Système',
    icon: Sun,
    keywords: ['clair', 'lumineux', 'light'],
    run: (ctx) => ctx.toggleTheme(),
  },
];

export const allCommands: CommandDefinition[] = [...navigationCommands, ...actionCommands];

export function findCommand(id: string): CommandDefinition | undefined {
  return allCommands.find((c) => c.id === id);
}
