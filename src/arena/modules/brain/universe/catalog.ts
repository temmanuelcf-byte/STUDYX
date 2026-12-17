import { LESSONS, SUBJECTS } from '../../../../legacy/data/index.js';
import { catalogGraph, edge } from './engine';

export const universeSubjects = SUBJECTS;
export const universeCourses = LESSONS;

const curated = [
  ['math-09', 'pc-08', 'Les vecteurs décrivent un déplacement et permettent de représenter la direction de la vitesse.'],
  ['pc-08', 'pc-09', 'Comparer l’évolution de la vitesse et les forces exercées sur un système.'],
  ['math-17', 'hg-11', 'Les pourcentages et les statistiques servent à interpréter les données démographiques.'],
  ['snt-04', 'hg-12', 'La localisation et les coordonnées aident à lire les cartes de territoires.'],
] as const;

export const baseGraph = catalogGraph(universeSubjects, universeCourses);
const chapterIds = new Set(baseGraph.nodes.map(node => node.id));
for (const [from, to, reason] of curated) {
  if (chapterIds.has('lesson:' + from) && chapterIds.has('lesson:' + to)) {
    baseGraph.edges.push(edge('lesson:' + from, 'lesson:' + to, 'applies', 'curated', reason));
  }
}

export const simulationLinks: Readonly<Record<string, readonly {label: string; to: string}[]>> = {
  'math-09': [{label: 'Laboratoire des vecteurs', to: '/laboratoires/maths?lab=arena%3Alab%3A01-vector'},
    {label: 'Séance sur les vecteurs', to: '/sessions/SX2-MATH-01'}],
  'pc-08': [{label: 'Simulations de mouvement', to: '/laboratoires'}],
  'pc-09': [{label: 'Orbites dans STUDYX Space', to: '/space?objet=earth'}],
  'snt-04': [{label: 'Explore les coordonnées dans Atlas', to: '/atlas-monde?tab=terre'}],
  'hg-12': [{label: 'Explore les territoires dans Atlas', to: '/atlas-monde?tab=terre'}],
};
