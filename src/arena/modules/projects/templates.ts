import type { ProjectTemplateId, Priority } from '../../core/types';

export interface ProjectTemplate {
  id: ProjectTemplateId;
  name: string;
  description: string;
  tasks: Array<{ title: string; offsetDays: number; priority: Priority }>;
  defaultDays: number;
  suggestions: string[];
}

export const PROJECT_TEMPLATES: ProjectTemplate[] = [
  {
    id: 'expose-oral',
    name: 'Exposé oral',
    description: 'Recherche, plan, support visuel et entraînement chronométré.',
    defaultDays: 14,
    tasks: [
      { title: 'Définir la problématique', offsetDays: 1, priority: 'haute' },
      { title: 'Rechercher trois sources fiables', offsetDays: 3, priority: 'haute' },
      { title: 'Rédiger le plan détaillé', offsetDays: 6, priority: 'normale' },
      { title: 'Préparer le support visuel', offsetDays: 9, priority: 'normale' },
      { title: 'S’entraîner à l’oral (2 passages)', offsetDays: 12, priority: 'haute' },
    ],
    suggestions: ['Toujours une introduction avec accroche et annonce du plan.', 'Prévoir 10 % de marge sur le temps.'],
  },
  {
    id: 'dissertation',
    name: 'Dissertation',
    description: 'Analyse du sujet, problématisation, plan dialectique, rédaction.',
    defaultDays: 12,
    tasks: [
      { title: 'Analyser les termes du sujet', offsetDays: 1, priority: 'haute' },
      { title: 'Construire la problématique', offsetDays: 2, priority: 'haute' },
      { title: 'Bâtir le plan en trois parties', offsetDays: 4, priority: 'normale' },
      { title: 'Rédiger l’introduction et la conclusion', offsetDays: 7, priority: 'normale' },
      { title: 'Rédiger le développement', offsetDays: 10, priority: 'haute' },
      { title: 'Relecture orthographe et transitions', offsetDays: 11, priority: 'normale' },
    ],
    suggestions: ['Une seule idée par paragraphe.', 'Transitions obligatoires entre les parties.'],
  },
  {
    id: 'commentaire-texte',
    name: 'Commentaire de texte',
    description: 'Lecture analytique, repérage des procédés, axes de lecture.',
    defaultDays: 9,
    tasks: [
      { title: 'Lire le texte deux fois', offsetDays: 1, priority: 'haute' },
      { title: 'Repérer les procédés stylistiques', offsetDays: 2, priority: 'haute' },
      { title: 'Formuler deux ou trois axes', offsetDays: 4, priority: 'normale' },
      { title: 'Rédiger l’analyse', offsetDays: 7, priority: 'haute' },
      { title: 'Relecture et citations exactes', offsetDays: 8, priority: 'normale' },
    ],
    suggestions: ['Citer le texte avec précision (ligne, mot).', 'Ne pas paraphraser : chaque citation est analysée.'],
  },
  {
    id: 'presentation',
    name: 'Présentation PowerPoint',
    description: 'Message, structure, visuels, répétition.',
    defaultDays: 10,
    tasks: [
      { title: 'Écrire le message principal en une phrase', offsetDays: 1, priority: 'haute' },
      { title: 'Construire le plan de 8 à 10 diapositives', offsetDays: 3, priority: 'normale' },
      { title: 'Créer les visuels', offsetDays: 6, priority: 'normale' },
      { title: 'Vérifier lisibilité et contrastes', offsetDays: 8, priority: 'basse' },
      { title: 'Répéter avec chronomètre', offsetDays: 9, priority: 'haute' },
    ],
    suggestions: ['Maximum 6 lignes par diapositive.', 'Jamais de paragraphe entier projeté.'],
  },
  {
    id: 'projet-scientifique',
    name: 'Projet scientifique',
    description: 'Problème, hypothèses, protocole, résultats, conclusion.',
    defaultDays: 21,
    tasks: [
      { title: 'Formuler la question de recherche', offsetDays: 2, priority: 'haute' },
      { title: 'Écrire les hypothèses', offsetDays: 4, priority: 'haute' },
      { title: 'Rédiger le protocole expérimental', offsetDays: 7, priority: 'normale' },
      { title: 'Réaliser les mesures', offsetDays: 12, priority: 'haute' },
      { title: 'Analyser les résultats', offsetDays: 16, priority: 'haute' },
      { title: 'Rédiger la conclusion', offsetDays: 19, priority: 'normale' },
    ],
    suggestions: ['Toujours noter les unités et incertitudes.', 'Un graphique doit être lisible sans explication orale.'],
  },
  {
    id: 'travail-groupe',
    name: 'Travail de groupe',
    description: 'Répartition locale des tâches, jalons, livrable commun.',
    defaultDays: 15,
    tasks: [
      { title: 'Définir l’objectif commun', offsetDays: 1, priority: 'haute' },
      { title: 'Répartir les tâches', offsetDays: 2, priority: 'haute' },
      { title: 'Point d’étape 1', offsetDays: 7, priority: 'normale' },
      { title: 'Point d’étape 2', offsetDays: 11, priority: 'normale' },
      { title: 'Assembler le livrable final', offsetDays: 14, priority: 'haute' },
    ],
    suggestions: [
      'La répartition se fait localement : aucune collaboration temps réel sans serveur.',
      'Chaque participant est un nom sur cet appareil, pas un compte.',
    ],
  },
  {
    id: 'carnet-lecture',
    name: 'Carnet de lecture',
    description: 'Fiches de lecture, citations, impressions de lecture.',
    defaultDays: 25,
    tasks: [
      { title: 'Fiche de lecture 1 — incipit', offsetDays: 5, priority: 'normale' },
      { title: 'Fiche de lecture 2 — milieu du livre', offsetDays: 12, priority: 'normale' },
      { title: 'Fiche de lecture 3 — fin', offsetDays: 20, priority: 'normale' },
      { title: 'Rédiger la mise en perspective', offsetDays: 24, priority: 'haute' },
    ],
    suggestions: ['Noter les pages pour retrouver les citations.', 'Trois citations maximum par fiche, bien choisies.'],
  },
  {
    id: 'libre',
    name: 'Projet libre',
    description: 'Un espace vierge pour tout projet personnel.',
    defaultDays: 14,
    tasks: [{ title: 'Première étape', offsetDays: 2, priority: 'normale' }],
    suggestions: ['Découper en tâches de 30 à 60 minutes.'],
  },
];

export function getTemplate(id: ProjectTemplateId): ProjectTemplate {
  return PROJECT_TEMPLATES.find((t) => t.id === id) ?? PROJECT_TEMPLATES[PROJECT_TEMPLATES.length - 1];
}
