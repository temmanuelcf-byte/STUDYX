/** STUDYX Studio — modèles de départ : huit types de supports pédagogiques
 * + compositions réutilisables (snippets) + métadonnées de galerie.
 * Chaque modèle est un vrai document éditable, jamais une image figée. */

import type { StudioDoc, StudioDocType, StudioElement, StudioPage } from './types.ts';
import { IDENTITY, makeElement, uid } from './model.ts';

export interface DocTypeInfo {
  type: StudioDocType;
  label: string;
  desc: string;
  pages: number;
}

export const DOC_TYPES: DocTypeInfo[] = [
  { type: 'fiche', label: 'Fiche de révision', desc: 'Structure A4 : notions, exemple, à retenir.', pages: 1 },
  { type: 'infographie', label: 'Infographie', desc: 'Chiffres clés, graphique et sources.', pages: 1 },
  { type: 'schema', label: 'Schéma scientifique', desc: 'Formes, flèches et équations LaTeX.', pages: 1 },
  { type: 'carte', label: 'Carte mentale', desc: 'Nœud central et branches reliées.', pages: 1 },
  { type: 'presentation', label: 'Présentation', desc: 'Trois diapositives au format 16:9.', pages: 3 },
  { type: 'frise', label: 'Frise chronologique', desc: 'Axe, dates et cartes d’événements.', pages: 1 },
  { type: 'expose', label: 'Support d’exposé', desc: 'Problématique, plan, points clés.', pages: 1 },
  { type: 'quiz', label: 'Quiz interactif', desc: 'Questions à jouer en aperçu.', pages: 1 },
  { type: 'vierge', label: 'Page vierge', desc: 'Canvas libre, à tes couleurs.', pages: 1 },
];

export const DOC_TYPE_LABEL: Record<StudioDocType, string> = DOC_TYPES.reduce(
  (acc, t) => ({ ...acc, [t.type]: t.label }),
  {} as Record<StudioDocType, string>,
);

function text(patch: Record<string, unknown>): StudioElement {
  return makeElement('text', patch as never);
}
function shape(patch: Record<string, unknown>): StudioElement {
  return makeElement('shape', patch as never);
}
function latex(patch: Record<string, unknown>): StudioElement {
  return makeElement('latex', patch as never);
}
function connector(patch: Record<string, unknown>): StudioElement {
  return makeElement('connector', patch as never);
}
function quiz(patch: Record<string, unknown>): StudioElement {
  return makeElement('quiz', patch as never);
}

function page(name: string, elements: StudioElement[], background?: string): StudioPage {
  return { id: uid('page'), name, ...(background ? { background } : {}), elements };
}

/* --------------------------------------------------------------- modèles */

function fiche(): StudioPage[] {
  return [
    page('Fiche', [
      shape({ x: 48, y: 48, w: 698, h: 96, shape: 'round', fill: IDENTITY.violetDeep, stroke: IDENTITY.violetDeep, strokeWidth: 0, radius: 16 }),
      text({ x: 72, y: 66, w: 650, h: 60, text: 'Titre de la fiche', fontSize: 34, fontWeight: 700, color: '#FFFFFF' }),
      text({ x: 72, y: 162, w: 650, h: 30, text: 'Matière · Chapitre · Date', fontSize: 16, fontWeight: 500, color: IDENTITY.cyanDeep }),
      text({ x: 48, y: 216, w: 698, h: 34, text: '1 · Notions essentielles', fontSize: 22, fontWeight: 700, color: IDENTITY.violetDeep }),
      text({
        x: 48,
        y: 256,
        w: 698,
        h: 170,
        text: 'Résume le cours en quelques lignes : les définitions, les formules et les mots-clés du chapitre.',
        fontSize: 16,
        fontWeight: 400,
        color: IDENTITY.dark,
        lineHeight: 1.55,
      }),
      text({ x: 48, y: 446, w: 698, h: 34, text: '2 · Exemple', fontSize: 22, fontWeight: 700, color: IDENTITY.violetDeep }),
      text({
        x: 48,
        y: 486,
        w: 698,
        h: 140,
        text: 'Ajoute un exemple résolu pas à pas, avec le résultat attendu.',
        fontSize: 16,
        fontWeight: 400,
        color: IDENTITY.dark,
        lineHeight: 1.55,
      }),
      latex({ x: 48, y: 646, w: 420, h: 80, source: 'f(x) = ax + b', fontSize: 38, color: IDENTITY.violetDeep }),
      shape({ x: 48, y: 754, w: 698, h: 190, shape: 'round', fill: '#FFFFFF', stroke: IDENTITY.cyan, strokeWidth: 2, radius: 14 }),
      text({ x: 76, y: 778, w: 640, h: 30, text: 'À retenir', fontSize: 19, fontWeight: 700, color: IDENTITY.cyanDeep }),
      text({
        x: 76,
        y: 816,
        w: 640,
        h: 110,
        text: '• Point clé n° 1\n• Point clé n° 2\n• Point clé n° 3',
        fontSize: 16,
        fontWeight: 400,
        color: IDENTITY.dark,
        lineHeight: 1.6,
      }),
      text({
        x: 48,
        y: 1044,
        w: 698,
        h: 26,
        text: 'STUDYX · Fiche de révision',
        fontSize: 12,
        fontWeight: 500,
        color: '#6B7A80',
        align: 'right',
      }),
    ]),
  ];
}

function infographie(): StudioPage[] {
  const cards: StudioElement[] = [
    { x: 60, fill: IDENTITY.violetDeep, big: '70 %', small: 'de mémorisation\nactive' },
    { x: 328, fill: IDENTITY.cyanDeep, big: '3 ×', small: 'répétitions\nespacées' },
    { x: 596, fill: IDENTITY.violet, big: '15′', small: 'sessions\ncourtes' },
  ].flatMap((c, i) => [
    shape({ x: c.x, y: 190, w: 244, h: 200, shape: 'round', fill: c.fill, stroke: c.fill, strokeWidth: 0, radius: 20, name: `Chiffre ${i + 1}` }),
    text({ x: c.x + 24, y: 228, w: 196, h: 64, text: c.big, fontSize: 46, fontWeight: 700, color: '#FFFFFF', align: 'center', name: `Valeur ${i + 1}` }),
    text({
      x: c.x + 24,
      y: 306,
      w: 196,
      h: 64,
      text: c.small,
      fontSize: 15,
      fontWeight: 500,
      color: '#FFFFFF',
      align: 'center',
      lineHeight: 1.4,
      name: `Légende ${i + 1}`,
    }),
  ]);
  const bars = [
    { h: 120, fill: IDENTITY.cyan },
    { h: 210, fill: IDENTITY.violet },
    { h: 165, fill: IDENTITY.cyanDeep },
    { h: 265, fill: IDENTITY.violetDeep },
  ].map((b, i) =>
    shape({
      x: 60 + i * 120,
      y: 980 - b.h,
      w: 96,
      h: b.h,
      shape: 'round',
      fill: b.fill,
      stroke: b.fill,
      strokeWidth: 0,
      radius: 8,
      name: `Barre ${i + 1}`,
    }),
  );
  return [
    page('Infographie', [
      text({ x: 60, y: 60, w: 780, h: 58, text: 'Les chiffres clés', fontSize: 42, fontWeight: 700, color: '#FFFFFF' }),
      text({ x: 60, y: 128, w: 780, h: 30, text: 'Infographie · à personnaliser', fontSize: 16, fontWeight: 500, color: IDENTITY.cyan }),
      ...cards,
      shape({ x: 60, y: 980, w: 456, h: 4, shape: 'rect', fill: '#4A5168', stroke: '#4A5168', strokeWidth: 0, name: 'Axe du graphique' }),
      ...bars,
      text({
        x: 570,
        y: 780,
        w: 270,
        h: 180,
        text: 'Titre du graphique\n\nDécris la tendance en une phrase et donne la source des données.',
        fontSize: 16,
        fontWeight: 500,
        color: IDENTITY.light,
        lineHeight: 1.55,
        name: 'Commentaire',
      }),
      text({ x: 60, y: 1122, w: 780, h: 30, text: 'Sources : à préciser', fontSize: 13, fontWeight: 400, color: '#8A93A6' }),
    ]),
  ];
}

function schema(): StudioPage[] {
  const sun = shape({ x: 60, y: 96, w: 140, h: 140, shape: 'ellipse', fill: '#FFD166', stroke: '#E8A838', strokeWidth: 2, label: 'Lumière\nsolaire', labelSize: 16, labelColor: '#5A4210', name: 'Soleil' });
  const leaf = shape({ x: 420, y: 260, w: 240, h: 160, shape: 'round', fill: '#2FA36B', stroke: '#1F7A4E', strokeWidth: 2, label: 'Feuille', labelSize: 22, labelColor: '#FFFFFF', labelWeight: 700, name: 'Feuille' });
  const co2 = shape({ x: 120, y: 440, w: 170, h: 120, shape: 'diamond', fill: IDENTITY.light, stroke: IDENTITY.cyanDeep, strokeWidth: 2, label: 'CO₂', labelSize: 20, labelColor: '#067A96', labelWeight: 700, name: 'CO2' });
  const o2 = shape({ x: 740, y: 440, w: 170, h: 120, shape: 'diamond', fill: IDENTITY.light, stroke: IDENTITY.cyan, strokeWidth: 2, label: 'O₂', labelSize: 20, labelColor: '#067A96', labelWeight: 700, name: 'O2' });
  const water = shape({ x: 440, y: 560, w: 200, h: 90, shape: 'round', fill: '#D7F1F8', stroke: IDENTITY.cyanDeep, strokeWidth: 2, label: 'H₂O', labelSize: 20, labelColor: '#067A96', labelWeight: 700, name: 'Eau' });
  const glucose = shape({ x: 740, y: 110, w: 180, h: 100, shape: 'round', fill: IDENTITY.violet, stroke: IDENTITY.violetDeep, strokeWidth: 2, label: 'Glucose', labelSize: 18, labelColor: '#FFFFFF', labelWeight: 700, name: 'Glucose' });
  return [
    page('Schéma', [
      text({ x: 40, y: 28, w: 920, h: 40, text: 'Schéma · Photosynthèse', fontSize: 26, fontWeight: 700, color: IDENTITY.dark }),
      latex({
        x: 470,
        y: 78,
        w: 490,
        h: 76,
        source: '6\\,CO_2 + 6\\,H_2O \\rightarrow C_6H_{12}O_6 + 6\\,O_2',
        fontSize: 24,
        color: IDENTITY.violetDeep,
        name: 'Équation',
      }),
      sun,
      leaf,
      co2,
      o2,
      water,
      glucose,
      connector({ from: sun.id, to: leaf.id, stroke: '#E8A838', strokeWidth: 3, arrowEnd: true, curve: false, name: 'Lumière → feuille' }),
      connector({ from: co2.id, to: leaf.id, stroke: IDENTITY.violetDeep, strokeWidth: 3, arrowEnd: true, name: 'CO2 → feuille' }),
      connector({ from: water.id, to: leaf.id, stroke: IDENTITY.cyanDeep, strokeWidth: 3, arrowEnd: true, name: 'H2O → feuille' }),
      connector({ from: leaf.id, to: o2.id, stroke: '#2FA36B', strokeWidth: 3, arrowEnd: true, name: 'feuille → O2' }),
      connector({ from: leaf.id, to: glucose.id, stroke: IDENTITY.violet, strokeWidth: 3, arrowEnd: true, name: 'feuille → glucose' }),
      text({ x: 40, y: 648, w: 920, h: 28, text: 'Double-clique une forme pour modifier son libellé.', fontSize: 13, fontWeight: 400, color: '#6B7A80' }),
    ]),
  ];
}

function carte(): StudioPage[] {
  const center = shape({
    x: 420,
    y: 315,
    w: 260,
    h: 120,
    shape: 'round',
    fill: IDENTITY.violetDeep,
    stroke: IDENTITY.violetDeep,
    strokeWidth: 0,
    label: 'Thème central',
    labelSize: 24,
    labelColor: '#FFFFFF',
    labelWeight: 700,
    name: 'Thème central',
  });
  const sats = [
    { x: 90, y: 100, label: 'Idée 1', stroke: IDENTITY.cyanDeep },
    { x: 790, y: 100, label: 'Idée 2', stroke: IDENTITY.cyan },
    { x: 90, y: 560, label: 'Idée 3', stroke: IDENTITY.violet },
    { x: 790, y: 560, label: 'Idée 4', stroke: IDENTITY.violetDeep },
  ].map((s, i) =>
    shape({
      x: s.x,
      y: s.y,
      w: 220,
      h: 90,
      shape: 'round',
      fill: '#FFFFFF',
      stroke: s.stroke,
      strokeWidth: 2,
      label: s.label,
      labelSize: 18,
      labelColor: IDENTITY.violetDeep,
      labelWeight: 600,
      name: s.label,
    }),
  );
  const details = sats.map((s, i) =>
    text({
      x: s.x,
      y: s.y + 104,
      w: 220,
      h: 60,
      text: 'Détail à compléter…',
      fontSize: 14,
      fontWeight: 400,
      color: '#4A5168',
      align: 'center',
      name: `Détail ${i + 1}`,
    }),
  );
  return [
    page('Carte', [
      ...sats,
      ...details,
      center,
      ...sats.map((s, i) =>
        connector({
          from: center.id,
          to: s.id,
          curve: true,
          arrowEnd: true,
          stroke: IDENTITY.violet,
          strokeWidth: 3,
          name: `Branche ${i + 1}`,
        }),
      ),
      text({
        x: 350,
        y: 702,
        w: 400,
        h: 26,
        text: 'Ajoute une branche avec l’outil Lien.',
        fontSize: 13,
        fontWeight: 400,
        color: '#6B7A80',
        align: 'center',
      }),
    ]),
  ];
}

function presentation(): StudioPage[] {
  return [
    page('Diapo 1', [
      shape({ x: 80, y: 250, w: 120, h: 6, shape: 'rect', fill: IDENTITY.cyan, stroke: IDENTITY.cyan, strokeWidth: 0, name: 'Accent' }),
      text({ x: 80, y: 282, w: 1120, h: 100, text: 'Titre de la présentation', fontSize: 54, fontWeight: 700, color: '#FFFFFF' }),
      text({ x: 80, y: 410, w: 900, h: 46, text: 'Prénom Nom · Classe · Date', fontSize: 22, fontWeight: 500, color: IDENTITY.cyan }),
    ]),
    page('Diapo 2', [
      text({ x: 80, y: 80, w: 1120, h: 60, text: 'Plan de l’exposé', fontSize: 38, fontWeight: 700, color: '#FFFFFF' }),
      text({
        x: 80,
        y: 190,
        w: 1040,
        h: 420,
        text: '1. Introduction\n2. Problématique\n3. Développement\n4. Conclusion',
        fontSize: 27,
        fontWeight: 500,
        color: IDENTITY.light,
        lineHeight: 1.9,
      }),
    ]),
    page('Diapo 3', [
      text({ x: 80, y: 140, w: 1120, h: 60, text: 'Conclusion', fontSize: 42, fontWeight: 700, color: '#FFFFFF' }),
      text({
        x: 80,
        y: 250,
        w: 1000,
        h: 170,
        text: 'L’idée principale à retenir, reformulée en une phrase claire.',
        fontSize: 24,
        fontWeight: 400,
        color: '#C7CEDB',
        lineHeight: 1.6,
      }),
      text({ x: 80, y: 480, w: 1000, h: 70, text: 'Merci de votre attention', fontSize: 34, fontWeight: 700, color: IDENTITY.cyan }),
    ]),
  ];
}

function frise(): StudioPage[] {
  const axis = shape({ x: 80, y: 290, w: 1240, h: 28, shape: 'arrow', fill: IDENTITY.violet, stroke: IDENTITY.violetDeep, strokeWidth: 0, name: 'Axe' });
  const events = [
    { x: 140, y: 170, label: '1789\nRévolution française' },
    { x: 440, y: 362, label: '1804\nCode civil' },
    { x: 740, y: 170, label: '1848\nRépublique' },
    { x: 1040, y: 362, label: '1958\nVe République' },
  ].map((e, i) =>
    shape({
      x: e.x,
      y: e.y,
      w: 220,
      h: 84,
      shape: 'round',
      fill: '#FFFFFF',
      stroke: IDENTITY.violetDeep,
      strokeWidth: 2,
      label: e.label,
      labelSize: 16,
      labelColor: IDENTITY.dark,
      labelWeight: 600,
      name: `Événement ${i + 1}`,
    }),
  );
  return [
    page('Frise', [
      text({ x: 60, y: 36, w: 900, h: 44, text: 'Frise chronologique', fontSize: 30, fontWeight: 700, color: IDENTITY.violetDeep }),
      axis,
      ...events,
      ...events.map((e, i) =>
        connector({ from: e.id, to: axis.id, stroke: IDENTITY.cyanDeep, strokeWidth: 2, name: `Repère ${i + 1}` }),
      ),
      text({
        x: 60,
        y: 520,
        w: 1280,
        h: 30,
        text: 'Glisse les cartes pour les déplacer · double-clique pour les modifier',
        fontSize: 14,
        fontWeight: 400,
        color: '#6B7A80',
        align: 'center',
      }),
    ]),
  ];
}

function expose(): StudioPage[] {
  return [
    page('Exposé', [
      shape({ x: 0, y: 0, w: 1000, h: 10, shape: 'rect', fill: IDENTITY.violetDeep, stroke: IDENTITY.violetDeep, strokeWidth: 0, name: 'Bandeau' }),
      text({ x: 60, y: 56, w: 880, h: 56, text: 'Support d’exposé', fontSize: 34, fontWeight: 700, color: IDENTITY.violetDeep }),
      text({ x: 60, y: 124, w: 880, h: 28, text: 'Prénom Nom · Classe', fontSize: 16, fontWeight: 500, color: IDENTITY.cyanDeep }),
      shape({ x: 60, y: 180, w: 880, h: 120, shape: 'round', fill: IDENTITY.light, stroke: IDENTITY.violet, strokeWidth: 2, radius: 14, name: 'Problématique' }),
      text({ x: 88, y: 200, w: 400, h: 26, text: 'Problématique', fontSize: 16, fontWeight: 700, color: IDENTITY.violetDeep }),
      text({
        x: 88,
        y: 234,
        w: 824,
        h: 52,
        text: 'En quoi … ? (ta question de recherche)',
        fontSize: 18,
        fontWeight: 400,
        color: IDENTITY.dark,
      }),
      text({ x: 60, y: 340, w: 420, h: 30, text: 'Plan', fontSize: 20, fontWeight: 700, color: IDENTITY.dark }),
      text({
        x: 60,
        y: 382,
        w: 420,
        h: 230,
        text: 'I. Introduction\nII. Développement\nIII. Conclusion',
        fontSize: 17,
        fontWeight: 400,
        color: IDENTITY.dark,
        lineHeight: 1.85,
      }),
      text({ x: 540, y: 340, w: 400, h: 30, text: 'Points clés', fontSize: 20, fontWeight: 700, color: IDENTITY.dark }),
      text({
        x: 540,
        y: 382,
        w: 400,
        h: 230,
        text: '• Argument 1\n• Argument 2\n• Argument 3\n• Source à citer',
        fontSize: 16,
        fontWeight: 400,
        color: IDENTITY.dark,
        lineHeight: 1.8,
      }),
      shape({
        x: 60,
        y: 640,
        w: 880,
        h: 72,
        shape: 'round',
        fill: IDENTITY.violetDeep,
        stroke: IDENTITY.violetDeep,
        strokeWidth: 0,
        radius: 14,
        label: 'Conclusion : une phrase pour finir.',
        labelSize: 17,
        labelColor: '#FFFFFF',
        labelWeight: 600,
        name: 'Conclusion',
      }),
    ]),
  ];
}

function quizPage(): StudioPage[] {
  return [
    page('Quiz', [
      text({ x: 50, y: 36, w: 800, h: 46, text: 'Quiz interactif', fontSize: 32, fontWeight: 700, color: IDENTITY.violetDeep }),
      text({ x: 50, y: 90, w: 800, h: 24, text: 'Bascule en Aperçu pour répondre.', fontSize: 14, fontWeight: 500, color: '#6B7A80' }),
      quiz({
        x: 50,
        y: 140,
        w: 800,
        h: 300,
        question: 'Quelle est la capitale de la France ?',
        answers: ['Lyon', 'Paris', 'Marseille', 'Nice'],
        correct: 1,
        accent: IDENTITY.violetDeep,
        name: 'Question 1',
      }),
      quiz({
        x: 50,
        y: 470,
        w: 800,
        h: 300,
        question: 'Combien font 2 + 2 × 3 ?',
        answers: ['8', '10', '12', '6'],
        correct: 0,
        accent: IDENTITY.cyanDeep,
        name: 'Question 2',
      }),
      quiz({
        x: 50,
        y: 800,
        w: 800,
        h: 230,
        question: 'Quel est le symbole chimique de l’eau ?',
        answers: ['CO₂', 'O₂', 'H₂O'],
        correct: 2,
        accent: IDENTITY.violet,
        name: 'Question 3',
      }),
    ]),
  ];
}

function vierge(): StudioPage[] {
  return [page('Page 1', [])];
}

const BUILDERS: Record<StudioDocType, () => StudioPage[]> = {
  fiche,
  infographie,
  schema,
  carte,
  presentation,
  frise,
  expose,
  quiz: quizPage,
  vierge,
};

export const PAGE_SIZE: Record<StudioDocType, { width: number; height: number; background: string; accent: string }> = {
  fiche: { width: 794, height: 1123, background: IDENTITY.light, accent: IDENTITY.violetDeep },
  infographie: { width: 900, height: 1200, background: IDENTITY.dark, accent: IDENTITY.cyan },
  schema: { width: 1000, height: 700, background: '#FFFFFF', accent: IDENTITY.cyanDeep },
  carte: { width: 1100, height: 750, background: IDENTITY.light, accent: IDENTITY.violet },
  presentation: { width: 1280, height: 720, background: IDENTITY.dark, accent: IDENTITY.cyan },
  frise: { width: 1400, height: 600, background: IDENTITY.light, accent: IDENTITY.violet },
  expose: { width: 1000, height: 750, background: '#FFFFFF', accent: IDENTITY.violetDeep },
  quiz: { width: 900, height: 1050, background: IDENTITY.light, accent: IDENTITY.violetDeep },
  vierge: { width: 1000, height: 700, background: '#FFFFFF', accent: IDENTITY.violet },
};

/** Document neuf à partir d’un type. */
export function createDocument(type: StudioDocType, name?: string): StudioDoc {
  const size = PAGE_SIZE[type] || PAGE_SIZE.vierge;
  const now = Date.now();
  return {
    id: uid('doc'),
    type,
    name: name || DOC_TYPE_LABEL[type] || 'Document',
    width: size.width,
    height: size.height,
    background: size.background,
    accent: size.accent,
    createdAt: now,
    updatedAt: now,
    pages: (BUILDERS[type] || vierge)(),
  };
}

/* --------------------------------------------------------------- snippets */

export interface Snippet {
  id: string;
  label: string;
  desc: string;
  /** Construit les éléments centrés sur (cx, cy) de la page courante. */
  build: (cx: number, cy: number) => StudioElement[];
}

function shift(els: StudioElement[], dx: number, dy: number): StudioElement[] {
  for (const el of els) {
    el.x += dx;
    el.y += dy;
  }
  return els;
}

export const SNIPPETS: Snippet[] = [
  {
    id: 'bandeau',
    label: 'Bandeau titre',
    desc: 'Bandeau coloré + titre.',
    build: (cx, cy) =>
      shift(
        [
          shape({ x: 0, y: 0, w: 560, h: 90, shape: 'round', fill: IDENTITY.violetDeep, stroke: IDENTITY.violetDeep, strokeWidth: 0, radius: 16 }),
          text({ x: 24, y: 17, w: 512, h: 56, text: 'Titre de section', fontSize: 32, fontWeight: 700, color: '#FFFFFF' }),
        ],
        cx - 280,
        cy - 45,
      ),
  },
  {
    id: 'retenir',
    label: 'Encadré « À retenir »',
    desc: 'Cadre cyan + liste.',
    build: (cx, cy) =>
      shift(
        [
          shape({ x: 0, y: 0, w: 480, h: 210, shape: 'round', fill: '#FFFFFF', stroke: IDENTITY.cyan, strokeWidth: 2, radius: 14 }),
          text({ x: 26, y: 22, w: 428, h: 30, text: 'À retenir', fontSize: 19, fontWeight: 700, color: IDENTITY.cyanDeep }),
          text({ x: 26, y: 62, w: 428, h: 124, text: '• Point 1\n• Point 2\n• Point 3', fontSize: 16, fontWeight: 400, color: IDENTITY.dark, lineHeight: 1.6 }),
        ],
        cx - 240,
        cy - 105,
      ),
  },
  {
    id: 'colonnes',
    label: 'Trois colonnes',
    desc: 'Trois cartes comparatives.',
    build: (cx, cy) => {
      const cols = [IDENTITY.violetDeep, IDENTITY.cyanDeep, IDENTITY.violet].map((fill, i) =>
        shape({
          x: i * 240,
          y: 44,
          w: 220,
          h: 190,
          shape: 'round',
          fill,
          stroke: fill,
          strokeWidth: 0,
          radius: 16,
          label: `Colonne ${i + 1}\n\nContenu…`,
          labelSize: 16,
          labelColor: '#FFFFFF',
          labelWeight: 600,
          name: `Colonne ${i + 1}`,
        }),
      );
      return shift(
        [
          text({ x: 0, y: 0, w: 700, h: 36, text: 'Comparaison', fontSize: 24, fontWeight: 700, color: IDENTITY.dark }),
          ...cols,
        ],
        cx - 350,
        cy - 120,
      );
    },
  },
  {
    id: 'carte4',
    label: 'Carte mentale 4 branches',
    desc: 'Nœud central + 4 idées reliées.',
    build: (cx, cy) => {
      const center = shape({
        x: -120,
        y: -45,
        w: 240,
        h: 90,
        shape: 'round',
        fill: IDENTITY.violetDeep,
        stroke: IDENTITY.violetDeep,
        strokeWidth: 0,
        label: 'Thème central',
        labelSize: 20,
        labelColor: '#FFFFFF',
        labelWeight: 700,
        name: 'Thème central',
      });
      const sats = [
        { x: -330, y: -170 },
        { x: 110, y: -170 },
        { x: -330, y: 90 },
        { x: 110, y: 90 },
      ].map((p, i) =>
        shape({
          x: p.x,
          y: p.y,
          w: 220,
          h: 80,
          shape: 'round',
          fill: '#FFFFFF',
          stroke: i % 2 ? IDENTITY.cyan : IDENTITY.violet,
          strokeWidth: 2,
          label: `Idée ${i + 1}`,
          labelSize: 17,
          labelColor: IDENTITY.violetDeep,
          labelWeight: 600,
          name: `Idée ${i + 1}`,
        }),
      );
      const links = sats.map((s, i) =>
        connector({ from: center.id, to: s.id, curve: true, arrowEnd: true, stroke: IDENTITY.violet, strokeWidth: 3, name: `Lien ${i + 1}` }),
      );
      return shift([center, ...sats, ...links], cx, cy);
    },
  },
  {
    id: 'frise4',
    label: 'Frise 4 dates',
    desc: 'Axe fléché + 4 cartes.',
    build: (cx, cy) => {
      const axis = shape({ x: -350, y: -10, w: 700, h: 22, shape: 'arrow', fill: IDENTITY.violet, stroke: IDENTITY.violetDeep, strokeWidth: 0, name: 'Axe' });
      const dates = [-300, -110, 80, 270].map((x, i) =>
        shape({
          x,
          y: i % 2 ? 40 : -110,
          w: 170,
          h: 70,
          shape: 'round',
          fill: '#FFFFFF',
          stroke: IDENTITY.violetDeep,
          strokeWidth: 2,
          label: `Date ${i + 1}\nÉvénement`,
          labelSize: 14,
          labelColor: IDENTITY.dark,
          labelWeight: 600,
          name: `Date ${i + 1}`,
        }),
      );
      const links = dates.map((d, i) => connector({ from: d.id, to: axis.id, stroke: IDENTITY.cyanDeep, strokeWidth: 2, name: `Repère ${i + 1}` }));
      return shift([axis, ...dates, ...links], cx, cy);
    },
  },
  {
    id: 'equation',
    label: 'Formule commentée',
    desc: 'Équation LaTeX + légende.',
    build: (cx, cy) =>
      shift(
        [
          latex({ x: 0, y: 0, w: 380, h: 90, source: 'a^{2} + b^{2} = c^{2}', fontSize: 40, color: IDENTITY.violetDeep }),
          text({ x: 0, y: 104, w: 380, h: 50, text: 'Légende de la formule', fontSize: 15, fontWeight: 500, color: '#4A5168', align: 'center' }),
        ],
        cx - 190,
        cy - 77,
      ),
  },
  {
    id: 'quiz-card',
    label: 'Question de quiz',
    desc: 'Carte interactive à jouer en aperçu.',
    build: (cx, cy) =>
      shift(
        [
          quiz({
            x: 0,
            y: 0,
            w: 460,
            h: 290,
            question: 'Ta question ?',
            answers: ['Réponse A', 'Réponse B', 'Réponse C'],
            correct: 0,
            accent: IDENTITY.violetDeep,
          }),
        ],
        cx - 230,
        cy - 145,
      ),
  },
  {
    id: 'image-legende',
    label: 'Image + légende',
    desc: 'Emplacement photo et caption.',
    build: (cx, cy) =>
      shift(
        [
          makeElement('image', { x: 0, y: 0, w: 420, h: 280 } as never),
          text({ x: 0, y: 294, w: 420, h: 44, text: 'Légende : décris l’image.', fontSize: 15, fontWeight: 500, color: '#4A5168', align: 'center' }),
        ],
        cx - 210,
        cy - 169,
      ),
  },
];

export function findSnippet(id: string): Snippet | undefined {
  return SNIPPETS.find((s) => s.id === id);
}
