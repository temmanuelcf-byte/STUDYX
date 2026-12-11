/**
 * Données de démonstration — 100 % fictives, intégralement locales.
 * Chargées uniquement à la première ouverture (ou via Paramètres → Réinitialiser).
 * Aucune donnée n'est présentée comme réelle : le bandeau « Mode démonstration »
 * est visible tant que les données de démo sont présentes.
 */
import { DAY_MS, uid, dayKey, startOfDay, isoWeek } from '../ids';
import type {
  AnnotatedMap,
  Assessment,
  Chapter,
  CodeProject,
  Concept,
  ConceptLink,
  Deck,
  Exercise,
  Flashcard,
  HistoryEvent,
  HistoryPeriod,
  Homework,
  Project,
  Subject,
  TimetableSlot,
  VocabularyList,
} from '../types';

export const SUBJECTS: Subject[] = [
  { id: 'math', name: 'Mathématiques', short: 'Maths', icon: 'Sigma', color: 'primary', order: 1 },
  { id: 'fr', name: 'Français', short: 'Français', icon: 'BookText', color: 'violet', order: 2 },
  { id: 'hg', name: 'Histoire-Géographie', short: 'H.-Géo', icon: 'Globe2', color: 'warn', order: 3 },
  { id: 'en', name: 'Anglais', short: 'Anglais', icon: 'Languages', color: 'ok', order: 4 },
  { id: 'zh', name: 'Chinois', short: 'Chinois', icon: 'PenLine', color: 'danger', order: 5 },
  { id: 'snt', name: 'Sciences numériques (SNT)', short: 'SNT', icon: 'Terminal', color: 'primary', order: 6 },
];

export const CHAPTERS: Chapter[] = [
  { id: 'ch_math_1', subjectId: 'math', name: 'Second degré', description: 'Formes, discriminant, paraboles.', order: 1 },
  { id: 'ch_math_2', subjectId: 'math', name: 'Suites numériques', description: 'Arithmétiques, géométriques, limites intuitives.', order: 2 },
  { id: 'ch_math_3', subjectId: 'math', name: 'Probabilités', description: 'Conditionnement, indépendance, arbres.', order: 3 },
  { id: 'ch_math_4', subjectId: 'math', name: 'Géométrie repérée', description: 'Vecteurs, droites, produits scalaires.', order: 4 },
  { id: 'ch_fr_1', subjectId: 'fr', name: 'Le commentaire de texte', description: 'Méthode, axes de lecture, rédaction.', order: 1 },
  { id: 'ch_fr_2', subjectId: 'fr', name: 'La dissertation', description: 'Problématique, plan dialectique, transitions.', order: 2 },
  { id: 'ch_fr_3', subjectId: 'fr', name: 'L’oral du bac', description: 'Lecture expressive, explication linéaire, entretien.', order: 3 },
  { id: 'ch_hg_1', subjectId: 'hg', name: 'La Révolution française', description: '1789–1799 : ruptures et héritages.', order: 1 },
  { id: 'ch_hg_2', subjectId: 'hg', name: 'Guerres mondiales', description: '1914–1945 : violences de masse et sorties de guerre.', order: 2 },
  { id: 'ch_hg_3', subjectId: 'hg', name: 'Mondialisation', description: 'Acteurs, flux, territoires.', order: 3 },
  { id: 'ch_en_1', subjectId: 'en', name: 'Present perfect', description: 'Emplois, marqueurs temporels.', order: 1 },
  { id: 'ch_en_2', subjectId: 'en', name: 'Debating society', description: 'Argumenter, nuancer, convaincre.', order: 2 },
  { id: 'ch_zh_1', subjectId: 'zh', name: 'Les tons', description: 'Quatre tons et ton neutre.', order: 1 },
  { id: 'ch_zh_2', subjectId: 'zh', name: 'Caractères usuels', description: 'Ordre des traits, reconnaissance.', order: 2 },
  { id: 'ch_snt_1', subjectId: 'snt', name: 'Programmation Python', description: 'Variables, conditions, boucles, fonctions.', order: 1 },
  { id: 'ch_snt_2', subjectId: 'snt', name: 'Données structurées', description: 'CSV, tableaux, traitement de données.', order: 2 },
];

interface ConceptSeed extends Omit<Concept, 'createdAt' | 'updatedAt' | 'resources'> {
  resources?: Concept['resources'];
}

const rawConcepts: ConceptSeed[] = [
  // Mathématiques
  {
    id: 'c_forme_canonique', subjectId: 'math', chapterId: 'ch_math_1',
    title: 'Forme canonique', description: 'Écrire ax²+bx+c sous la forme a(x−α)²+β pour lire sommet et variations.',
    prerequisiteIds: ['c_identites'], resources: [{ type: 'flashcard', label: 'Fiche forme canonique' }],
    position: { x: 60, y: 80 },
  },
  {
    id: 'c_identites', subjectId: 'math', chapterId: 'ch_math_1',
    title: 'Identités remarquables', description: 'Développer et factoriser (a±b)², (a−b)(a+b).',
    prerequisiteIds: [], position: { x: 60, y: 220 },
  },
  {
    id: 'c_discriminant', subjectId: 'math', chapterId: 'ch_math_1',
    title: 'Discriminant', description: 'Δ = b²−4ac : nombre de solutions et signe.',
    prerequisiteIds: ['c_forme_canonique'], position: { x: 300, y: 140 },
  },
  {
    id: 'c_parabole', subjectId: 'math', chapterId: 'ch_math_1',
    title: 'Parabole et variations', description: 'Sens de variation, axe de symétrie, extremum.',
    prerequisiteIds: ['c_forme_canonique'], position: { x: 300, y: 20 },
  },
  {
    id: 'c_suite_arith', subjectId: 'math', chapterId: 'ch_math_2',
    title: 'Suite arithmétique', description: 'uₙ₊₁ = uₙ + r, terme général, somme.',
    prerequisiteIds: ['c_identites'], position: { x: 540, y: 60 },
  },
  {
    id: 'c_suite_geo', subjectId: 'math', chapterId: 'ch_math_2',
    title: 'Suite géométrique', description: 'uₙ₊₁ = q·uₙ, terme général, somme.',
    prerequisiteIds: ['c_suite_arith'], position: { x: 780, y: 60 },
  },
  {
    id: 'c_proba_arbre', subjectId: 'math', chapterId: 'ch_math_3',
    title: 'Arbre pondéré', description: 'Modéliser une expérience à deux épreuves, probabilités totales.',
    prerequisiteIds: [], position: { x: 540, y: 240 },
  },
  {
    id: 'c_proba_cond', subjectId: 'math', chapterId: 'ch_math_3',
    title: 'Probabilité conditionnelle', description: 'P(A|B) = P(A∩B)/P(B), indépendance.',
    prerequisiteIds: ['c_proba_arbre'], position: { x: 780, y: 240 },
  },
  {
    id: 'c_vecteurs', subjectId: 'math', chapterId: 'ch_math_4',
    title: 'Vecteurs du plan', description: 'Coordonnées, norme, colinéarité, milieu.',
    prerequisiteIds: ['c_identites'], position: { x: 540, y: 420 },
  },
  {
    id: 'c_produit_scalaire', subjectId: 'math', chapterId: 'ch_math_4',
    title: 'Produit scalaire', description: 'u·v, orthogonalité, projection.',
    prerequisiteIds: ['c_vecteurs'], position: { x: 780, y: 420 },
  },
  // Français
  {
    id: 'c_lecture_lineaire', subjectId: 'fr', chapterId: 'ch_fr_1',
    title: 'Lecture linéaire', description: 'Repérer procédés et mouvements d’un texte, construire une explication.',
    prerequisiteIds: [], position: { x: 60, y: 620 },
  },
  {
    id: 'c_figures', subjectId: 'fr', chapterId: 'ch_fr_1',
    title: 'Figures de style', description: 'Comparaison, métaphore, anaphore, hyperbole…',
    prerequisiteIds: ['c_lecture_lineaire'], position: { x: 300, y: 620 },
  },
  {
    id: 'c_axes', subjectId: 'fr', chapterId: 'ch_fr_1',
    title: 'Axes de lecture', description: 'Organiser deux ou trois axes interprétatifs.',
    prerequisiteIds: ['c_figures'], position: { x: 540, y: 620 },
  },
  {
    id: 'c_problematique', subjectId: 'fr', chapterId: 'ch_fr_2',
    title: 'Problématique', description: 'Transformer un sujet en question problématisée.',
    prerequisiteIds: ['c_lecture_lineaire'], position: { x: 300, y: 760 },
  },
  {
    id: 'c_plan_dialectique', subjectId: 'fr', chapterId: 'ch_fr_2',
    title: 'Plan dialectique', description: 'Thèse, antithèse, dépassement.',
    prerequisiteIds: ['c_problematique'], position: { x: 540, y: 760 },
  },
  {
    id: 'c_oral_bac', subjectId: 'fr', chapterId: 'ch_fr_3',
    title: 'Entretien du bac', description: 'Répondre aux questions du jury sur l’œuvre choisie.',
    prerequisiteIds: ['c_lecture_lineaire'], position: { x: 300, y: 900 },
  },
  // Histoire-Géo
  {
    id: 'c_revolution', subjectId: 'hg', chapterId: 'ch_hg_1', title: '1789 : ruptures',
    description: 'États généraux, prise de la Bastille, Déclaration des droits.',
    prerequisiteIds: [], position: { x: 60, y: 1040 },
  },
  {
    id: 'c_empire', subjectId: 'hg', chapterId: 'ch_hg_1', title: 'Empire napoléonien',
    description: 'Consolidation, Code civil, limites et défaites.',
    prerequisiteIds: ['c_revolution'], position: { x: 300, y: 1040 },
  },
  {
    id: 'c_gg1', subjectId: 'hg', chapterId: 'ch_hg_2', title: 'Première Guerre mondiale',
    description: 'Guerre totale, vie dans les tranchées, sortie de guerre.',
    prerequisiteIds: ['c_revolution'], position: { x: 60, y: 1180 },
  },
  {
    id: 'c_gg2', subjectId: 'hg', chapterId: 'ch_hg_2', title: 'Seconde Guerre mondiale',
    description: 'Violences de masse, génocide, Libération.',
    prerequisiteIds: ['c_gg1'], position: { x: 300, y: 1180 },
  },
  {
    id: 'c_mondialisation', subjectId: 'hg', chapterId: 'ch_hg_3', title: 'Mondialisation',
    description: 'Acteurs, flux, inégalités territoriales.',
    prerequisiteIds: [], position: { x: 540, y: 1040 },
  },
  // Anglais
  {
    id: 'c_present_perfect', subjectId: 'en', chapterId: 'ch_en_1', title: 'Present perfect',
    description: 'Have/has + participe passé, bilan, expérience, durée.',
    prerequisiteIds: [], position: { x: 60, y: 1320 },
  },
  {
    id: 'c_irreguliers', subjectId: 'en', chapterId: 'ch_en_1', title: 'Verbes irréguliers',
    description: 'Les 60 verbes irréguliers les plus fréquents.',
    prerequisiteIds: [], position: { x: 60, y: 1460 },
  },
  {
    id: 'c_debat_en', subjectId: 'en', chapterId: 'ch_en_2', title: 'Argumentation en anglais',
    description: 'Connecteurs, concession, reformulation.',
    prerequisiteIds: ['c_present_perfect'], position: { x: 300, y: 1320 },
  },
  // Chinois
  {
    id: 'c_tons', subjectId: 'zh', chapterId: 'ch_zh_1', title: 'Les quatre tons',
    description: 'Hauteur et contour mélodique : mā má mǎ mà.',
    prerequisiteIds: [], position: { x: 60, y: 1600 },
  },
  {
    id: 'c_pinyin', subjectId: 'zh', chapterId: 'ch_zh_1', title: 'Pinyin et syllabes',
    description: 'Initiales, finales, transcription.',
    prerequisiteIds: ['c_tons'], position: { x: 300, y: 1600 },
  },
  {
    id: 'c_traits', subjectId: 'zh', chapterId: 'ch_zh_2', title: 'Ordre des traits',
    description: 'Règles d’écriture et sens des traits.',
    prerequisiteIds: ['c_pinyin'], position: { x: 540, y: 1600 },
  },
  // SNT
  {
    id: 'c_variables', subjectId: 'snt', chapterId: 'ch_snt_1', title: 'Variables',
    description: 'Affectation, types de base, affichage.',
    prerequisiteIds: [], position: { x: 60, y: 1740 },
  },
  {
    id: 'c_conditions', subjectId: 'snt', chapterId: 'ch_snt_1', title: 'Conditions',
    description: 'if / elif / else, comparaisons et booléens.',
    prerequisiteIds: ['c_variables'], position: { x: 300, y: 1740 },
  },
  {
    id: 'c_boucles', subjectId: 'snt', chapterId: 'ch_snt_1', title: 'Boucles',
    description: 'for, while, compteurs, accumulateurs.',
    prerequisiteIds: ['c_conditions'], position: { x: 540, y: 1740 },
  },
  {
    id: 'c_fonctions', subjectId: 'snt', chapterId: 'ch_snt_1', title: 'Fonctions',
    description: 'def, paramètres, valeur de retour, portée.',
    prerequisiteIds: ['c_boucles'], position: { x: 780, y: 1740 },
  },
  {
    id: 'c_csv', subjectId: 'snt', chapterId: 'ch_snt_2', title: 'Données CSV',
    description: 'Lire un tableau, trier, calculer une moyenne.',
    prerequisiteIds: ['c_fonctions'], position: { x: 1020, y: 1740 },
  },
];

export const CONCEPTS: Concept[] = rawConcepts.map((c) => ({
  ...c,
  resources: c.resources ?? [],
  createdAt: 0,
  updatedAt: 0,
}));

export const CONCEPT_LINKS: ConceptLink[] = CONCEPTS.flatMap((c) =>
  c.prerequisiteIds.map((pre) => ({
    id: `lnk_${pre}__${c.id}`,
    sourceId: pre,
    targetId: c.id,
    kind: 'prerequis' as const,
    verified: true,
    createdAt: 0,
  })),
);

/* -------------------------------- Exercices ------------------------------- */

export const EXERCISES: Exercise[] = [
  {
    id: 'ex_math_disc', subjectId: 'math', chapterId: 'ch_math_1', conceptId: 'c_discriminant',
    title: 'Discriminant d’un trinôme', prompt: 'Quel est le discriminant de x² − 5x + 6 ?',
    kind: 'saisie', answer: '1', solution: ['Δ = b² − 4ac', 'Δ = (−5)² − 4×1×6', 'Δ = 25 − 24 = 1'],
    hints: [{ text: 'Ici a = 1, b = −5, c = 6.' }, { text: 'Attention au signe de b : (−5)² = 25.' }],
    difficulty: 2, generator: 'discriminant',
  },
  {
    id: 'ex_math_racines', subjectId: 'math', chapterId: 'ch_math_1', conceptId: 'c_discriminant',
    title: 'Racines d’un trinôme', prompt: 'Les solutions de x² − 5x + 6 = 0 sont 2 et … ? (donner la plus grande)',
    kind: 'saisie', answer: '3', solution: ['Δ = 1 > 0, deux racines', 'x = (5 ± 1)/2', 'x₁ = 2 et x₂ = 3'],
    hints: [{ text: 'La somme des racines vaut −b/a = 5.' }], difficulty: 2, generator: 'roots',
  },
  {
    id: 'ex_math_canon', subjectId: 'math', chapterId: 'ch_math_1', conceptId: 'c_forme_canonique',
    title: 'Forme canonique', prompt: 'α dans la forme canonique de x² − 4x + 7 vaut :',
    kind: 'qcm', choices: ['1', '2', '4', '−2'], answer: '2',
    solution: ['α = −b/(2a) = 4/2 = 2', 'β = f(2) = 3', 'f(x) = (x−2)² + 3'],
    hints: [{ text: 'α = −b/(2a).' }], difficulty: 2,
  },
  {
    id: 'ex_math_arith', subjectId: 'math', chapterId: 'ch_math_2', conceptId: 'c_suite_arith',
    title: 'Terme général', prompt: 'Suite arithmétique u₀ = 3, r = 4. Combien vaut u₅ ?',
    kind: 'saisie', answer: '23', solution: ['uₙ = u₀ + n·r', 'u₅ = 3 + 5×4 = 23'],
    hints: [{ text: 'uₙ = u₀ + n×r.' }], difficulty: 1, generator: 'arithmetic-term',
  },
  {
    id: 'ex_math_geo', subjectId: 'math', chapterId: 'ch_math_2', conceptId: 'c_suite_geo',
    title: 'Suite géométrique', prompt: 'Suite géométrique u₀ = 2, q = 3. Combien vaut u₄ ?',
    kind: 'saisie', answer: '162', solution: ['uₙ = u₀ × qⁿ', 'u₄ = 2 × 3⁴ = 162'],
    hints: [{ text: 'uₙ = u₀ × qⁿ.' }], difficulty: 2, generator: 'geometric-term',
  },
  {
    id: 'ex_math_proba', subjectId: 'math', chapterId: 'ch_math_3', conceptId: 'c_proba_cond',
    title: 'Probabilité conditionnelle', prompt: 'P(A)=0,5 ; P(B)=0,4 ; P(A∩B)=0,2. Combien vaut P(A|B) ?',
    kind: 'saisie', answer: '0.5', solution: ['P(A|B) = P(A∩B)/P(B)', '= 0,2/0,4 = 0,5'],
    hints: [{ text: 'Divise l’intersection par P(B).' }], difficulty: 3,
  },
  {
    id: 'ex_math_vect', subjectId: 'math', chapterId: 'ch_math_4', conceptId: 'c_vecteurs',
    title: 'Norme d’un vecteur', prompt: 'Norme du vecteur (3 ; −4) ?',
    kind: 'saisie', answer: '5', solution: ['‖u‖ = √(x²+y²)', '= √(9+16) = 5'],
    hints: [{ text: 'Théorème de Pythagore.' }], difficulty: 1,
  },
  {
    id: 'ex_math_scalaire', subjectId: 'math', chapterId: 'ch_math_4', conceptId: 'c_produit_scalaire',
    title: 'Orthogonalité', prompt: 'Les vecteurs (2 ; 3) et (x ; 4) sont orthogonaux. x vaut :',
    kind: 'saisie', answer: '-6', solution: ['u·v = 2x + 12 = 0', 'x = −6'],
    hints: [{ text: 'Le produit scalaire doit être nul.' }], difficulty: 3,
  },
  {
    id: 'ex_fr_fig', subjectId: 'fr', chapterId: 'ch_fr_1', conceptId: 'c_figures',
    title: 'Identifier une figure', prompt: '« Je meurs de soif auprès de la fontaine » : quelle figure ?',
    kind: 'qcm', choices: ['Oxymore', 'Anaphore', 'Hyperbole', 'Métaphore'], answer: 'Oxymore',
    solution: ['Deux termes contradictoires juxtaposés : soif / fontaine.', 'On parle d’oxymore.'],
    hints: [{ text: 'Deux idées opposées dans la même expression.' }], difficulty: 2,
  },
  {
    id: 'ex_fr_prob', subjectId: 'fr', chapterId: 'ch_fr_2', conceptId: 'c_problematique',
    title: 'Repérer une problématique', prompt: 'Quelle formulation est une problématique valide ?',
    kind: 'qcm',
    choices: ['Le théâtre', 'En quoi le théâtre révèle-t-il les tensions du pouvoir ?', 'Le théâtre et le pouvoir', 'Ionesco'],
    answer: 'En quoi le théâtre révèle-t-il les tensions du pouvoir ?',
    solution: ['Une problématique est une question qui met en tension deux idées.'],
    hints: [{ text: 'Cherchez la forme interrogative et l’angle critique.' }], difficulty: 2,
  },
  {
    id: 'ex_hg_89', subjectId: 'hg', chapterId: 'ch_hg_1', conceptId: 'c_revolution',
    title: 'Date de la prise de la Bastille', prompt: 'La prise de la Bastille a lieu le 14 juillet … (année)',
    kind: 'saisie', answer: '1789', solution: ['États généraux en mai 1789.', 'Prise de la Bastille le 14 juillet 1789.'],
    hints: [{ text: 'Trois ans avant la proclamation de la République.' }], difficulty: 1,
  },
  {
    id: 'ex_hg_gg1', subjectId: 'hg', chapterId: 'ch_hg_2', conceptId: 'c_gg1',
    title: 'Armistice de 1918', prompt: 'L’armistice de la Première Guerre mondiale est signé le 11 novembre … (année)',
    kind: 'saisie', answer: '1918', solution: ['11 novembre 1918, clairière de Rethondes.'],
    hints: [{ text: 'La guerre dure quatre ans à partir de 1914.' }], difficulty: 1,
  },
  {
    id: 'ex_en_pp', subjectId: 'en', chapterId: 'ch_en_1', conceptId: 'c_present_perfect',
    title: 'Present perfect', prompt: 'Choisir la forme correcte : « I ___ my homework. » (déjà fini)',
    kind: 'qcm', choices: ['have finished', 'finished', 'am finishing', 'finish'], answer: 'have finished',
    solution: ['Avec « already » et un bilan présent → present perfect.'],
    hints: [{ text: 'Le résultat compte encore au présent.' }], difficulty: 2,
  },
  {
    id: 'ex_en_irr', subjectId: 'en', chapterId: 'ch_en_1', conceptId: 'c_irreguliers',
    title: 'Verbe irrégulier', prompt: 'Prétérit de « to teach » ?',
    kind: 'saisie', answer: 'taught', solution: ['teach – taught – taught'],
    hints: [{ text: 'Le participe passé est identique au prétérit.' }], difficulty: 2,
  },
  {
    id: 'ex_zh_ton', subjectId: 'zh', chapterId: 'ch_zh_1', conceptId: 'c_tons',
    title: 'Identifier le ton', prompt: 'Dans « 妈妈 » (māma), le premier ton de « mā » est :',
    kind: 'qcm', choices: ['1er ton (haut et plat)', '2e ton (montant)', '3e ton (descendant-montant)', '4e ton (descendant)'],
    answer: '1er ton (haut et plat)', solution: ['Le 1er ton est haut et stable : mā.'],
    hints: [{ text: 'Le trait au-dessus de la voyelle indique le ton 1.' }], difficulty: 2,
  },
  {
    id: 'ex_snt_var', subjectId: 'snt', chapterId: 'ch_snt_1', conceptId: 'c_variables',
    title: 'Affectation Python', prompt: 'Que vaut x après : x = 3 ; x = x + 2 ?',
    kind: 'saisie', answer: '5', solution: ['x vaut 3 puis 3+2 = 5.'],
    hints: [{ text: 'On réaffecte la valeur de droite à la variable.' }], difficulty: 1,
  },
  {
    id: 'ex_snt_cond', subjectId: 'snt', chapterId: 'ch_snt_1', conceptId: 'c_conditions',
    title: 'Condition', prompt: 'if x >= 10 and x < 20: … Pour x = 20, la condition est :',
    kind: 'qcm', choices: ['Vraie', 'Fausse'], answer: 'Fausse',
    solution: ['x < 20 est faux, donc le « and » est faux.'], hints: [{ text: 'Un seul test faux rend le « and » faux.' }],
    difficulty: 1,
  },
  {
    id: 'ex_snt_boucle', subjectId: 'snt', chapterId: 'ch_snt_1', conceptId: 'c_boucles',
    title: 'Boucle bornée', prompt: 'Combien de fois s’exécute : for i in range(0, 5) ?',
    kind: 'saisie', answer: '5', solution: ['range(0,5) → 0,1,2,3,4 : cinq itérations.'],
    hints: [{ text: 'La borne de fin est exclue.' }], difficulty: 1,
  },
  {
    id: 'ex_snt_fonc', subjectId: 'snt', chapterId: 'ch_snt_1', conceptId: 'c_fonctions',
    title: 'Valeur de retour', prompt: 'Que renvoie return ?',
    kind: 'qcm', choices: ['Une valeur renvoyée par la fonction', 'Affiche à l’écran', 'Interrompt le programme', 'Crée une variable globale'],
    answer: 'Une valeur renvoyée par la fonction', solution: ['print affiche, return renvoie.'],
    hints: [{ text: 'À ne pas confondre avec print.' }], difficulty: 2,
  },
  {
    id: 'ex_snt_csv', subjectId: 'snt', chapterId: 'ch_snt_2', conceptId: 'c_csv',
    title: 'Moyenne d’une colonne', prompt: 'Notes : 12, 15, 9. Quelle est la moyenne ?',
    kind: 'saisie', answer: '12', solution: ['(12+15+9)/3 = 36/3 = 12.'],
    hints: [{ text: 'Somme divisée par l’effectif.' }], difficulty: 2,
  },
  {
    id: 'ex_math_canon2', subjectId: 'math', chapterId: 'ch_math_1', conceptId: 'c_forme_canonique',
    title: 'Sommet d’une parabole', prompt: 'Le sommet de f(x) = x² − 4x + 7 a pour abscisse :',
    kind: 'qcm', choices: ['0', '2', '4', '7'], answer: '2',
    solution: ['α = −b/(2a) = 4/2 = 2.'], hints: [{ text: 'Formule α = −b/2a.' }], difficulty: 2,
  },
  {
    id: 'ex_math_arith2', subjectId: 'math', chapterId: 'ch_math_2', conceptId: 'c_suite_arith',
    title: 'Raison d’une suite', prompt: 'Suite arithmétique : u₁ = 7, u₄ = 19. Combien vaut la raison r ?',
    kind: 'saisie', answer: '4', solution: ['u₄ = u₁ + 3r → 19 = 7 + 3r → r = 4.'],
    hints: [{ text: '3 écarts entre u₁ et u₄.' }], difficulty: 2,
  },
  {
    id: 'ex_fr_fig2', subjectId: 'fr', chapterId: 'ch_fr_1', conceptId: 'c_figures',
    title: 'Procédé d’insistance', prompt: '« Paris ! Paris outragé ! Paris brisé ! Paris martyrisé ! » : quelle figure domine ?',
    kind: 'qcm', choices: ['Anaphore', 'Litote', 'Euphémisme', 'Métonymie'], answer: 'Anaphore',
    solution: ['Répétition du même mot en tête de groupes successifs.'], hints: [{ text: 'Repérez la répétition en début de groupe.' }],
    difficulty: 2,
  },
  {
    id: 'ex_hg_gg2', subjectId: 'hg', chapterId: 'ch_hg_2', conceptId: 'c_gg2',
    title: 'Mémoire de la Shoah', prompt: 'Le procès de Nuremberg s’ouvre en … (année)',
    kind: 'saisie', answer: '1945', solution: ['Novembre 1945, jugement des dirigeants nazis.'], hints: [{ text: 'Même année que la fin de la guerre.' }],
    difficulty: 3,
  },
  {
    id: 'ex_en_debat', subjectId: 'en', chapterId: 'ch_en_2', conceptId: 'c_debat_en',
    title: 'Connector', prompt: 'Quel connecteur introduit une concession en anglais ?',
    kind: 'qcm', choices: ['Although', 'Therefore', 'Moreover', 'Thus'], answer: 'Although',
    solution: ['Although = bien que : concession.'], hints: [{ text: 'Équivalent de « cependant / bien que ».' }],
    difficulty: 2,
  },
];

/* -------------------------------- Flashcards ------------------------------ */

export const DECKS: Deck[] = [
  { id: 'deck_math', name: 'Maths — Second degré', subjectId: 'math', createdAt: 0 },
  { id: 'deck_en', name: 'Anglais — Verbes irréguliers', lang: 'en', createdAt: 0 },
  { id: 'deck_en2', name: 'Anglais — Vocabulaire du débat', lang: 'en', createdAt: 0 },
  { id: 'deck_zh', name: 'Chinois — Caractères usuels', lang: 'zh', createdAt: 0 },
  { id: 'deck_es', name: 'Espagnol — Vie quotidienne', lang: 'es', createdAt: 0 },
  { id: 'deck_fr', name: 'Français — Figures de style', lang: 'fr', createdAt: 0 },
];

const inDays = (d: number) => Date.now() + d * DAY_MS;

export const FLASHCARDS: Flashcard[] = [
  {
    id: 'fc_1', deckId: 'deck_math', front: 'Que vaut Δ pour ax² + bx + c = 0 ?', back: 'Δ = b² − 4ac',
    tags: ['maths', 'discriminant'], subjectId: 'math', conceptId: 'c_discriminant',
    createdAt: 0, due: inDays(-1), intervalDays: 3, ease: 2.4, reps: 2, lapses: 0,
  },
  {
    id: 'fc_2', deckId: 'deck_math', front: 'Formule canonique d’un trinôme', back: 'f(x) = a(x − α)² + β avec α = −b/2a et β = f(α)',
    tags: ['maths', 'canonique'], subjectId: 'math', conceptId: 'c_forme_canonique',
    createdAt: 0, due: inDays(0), intervalDays: 1, ease: 2.3, reps: 1, lapses: 1,
  },
  {
    id: 'fc_3', deckId: 'deck_en', front: 'teach → prétérit → participe', back: 'teach – taught – taught',
    tags: ['anglais', 'irrégulier'], subjectId: 'en', conceptId: 'c_irreguliers',
    createdAt: 0, due: inDays(0), intervalDays: 2, ease: 2.5, reps: 1, lapses: 0, extra: 'He taught English for ten years.',
  },
  {
    id: 'fc_4', deckId: 'deck_en', front: 'aller → … en anglais', back: 'go → went → gone',
    tags: ['anglais', 'irrégulier'], subjectId: 'en', conceptId: 'c_irreguliers',
    createdAt: 0, due: inDays(-2), intervalDays: 4, ease: 2.6, reps: 3, lapses: 0,
  },
  {
    id: 'fc_5', deckId: 'deck_en2', front: 'however', back: 'cependant / toutefois', extra: 'However, this is not the whole story.',
    tags: ['anglais', 'débat'], subjectId: 'en', conceptId: 'c_debat_en',
    createdAt: 0, due: inDays(0), intervalDays: 3, ease: 2.4, reps: 2, lapses: 0,
  },
  {
    id: 'fc_6', deckId: 'deck_zh', front: '你好', back: 'nǐ hǎo — bonjour', tags: ['chinois'], lang: undefined,
    createdAt: 0, due: inDays(0), intervalDays: 1, ease: 2.3, reps: 1, lapses: 0, extra: 'Deux caractères, 3e ton puis 3e ton (nǐ hǎo → ní hǎo).',
  } as Flashcard,
  {
    id: 'fc_7', deckId: 'deck_zh', front: '谢谢', back: 'xièxie — merci', tags: ['chinois'],
    createdAt: 0, due: inDays(-1), intervalDays: 2, ease: 2.4, reps: 2, lapses: 0,
  },
  {
    id: 'fc_8', deckId: 'deck_es', front: 'el hogar', back: 'le foyer / la maison', tags: ['espagnol'],
    createdAt: 0, due: inDays(0), intervalDays: 2, ease: 2.5, reps: 1, lapses: 0,
  },
  {
    id: 'fc_9', deckId: 'deck_es', front: 'aprovechar', back: 'profiter de / saisir l’occasion', tags: ['espagnol'],
    createdAt: 0, due: inDays(1), intervalDays: 3, ease: 2.5, reps: 1, lapses: 0,
  },
  {
    id: 'fc_10', deckId: 'deck_fr', front: 'Litote', back: 'Dire moins pour suggérer plus : « Va, je ne te hais point. »',
    tags: ['français', 'figure'], subjectId: 'fr', conceptId: 'c_figures',
    createdAt: 0, due: inDays(0), intervalDays: 3, ease: 2.4, reps: 2, lapses: 0,
  },
  {
    id: 'fc_11', deckId: 'deck_fr', front: 'Anaphore', back: 'Répétition d’un mot ou groupe en tête de phrase ou de vers.',
    tags: ['français', 'figure'], subjectId: 'fr', conceptId: 'c_figures',
    createdAt: 0, due: inDays(2), intervalDays: 5, ease: 2.6, reps: 3, lapses: 0,
  },
  {
    id: 'fc_12', deckId: 'deck_math', front: 'Sens de variation d’une suite arithmétique de raison r', back: 'Croissante si r > 0, décroissante si r < 0, constante si r = 0.',
    tags: ['maths', 'suites'], subjectId: 'math', conceptId: 'c_suite_arith',
    createdAt: 0, due: inDays(0), intervalDays: 2, ease: 2.4, reps: 1, lapses: 0,
  },
];

/* -------------------------------- Emploi du temps ------------------------- */

export const TIMETABLE: TimetableSlot[] = [
  { id: 'tt_1', week: 'ALL', day: 1, start: '08:00', end: '09:00', subjectId: 'math', room: 'B12', teacher: 'Mme Ravel' },
  { id: 'tt_2', week: 'ALL', day: 1, start: '09:00', end: '10:00', subjectId: 'fr', room: 'A04', teacher: 'M. Doré' },
  { id: 'tt_3', week: 'Q1', day: 1, start: '10:15', end: '11:15', subjectId: 'hg', room: 'C21' },
  { id: 'tt_4', week: 'Q2', day: 1, start: '10:15', end: '11:15', subjectId: 'en', room: 'D08' },
  { id: 'tt_5', week: 'ALL', day: 1, start: '13:30', end: '15:30', subjectId: 'snt', room: 'Labo info' },
  { id: 'tt_6', week: 'ALL', day: 2, start: '08:00', end: '09:00', subjectId: 'en', room: 'D08' },
  { id: 'tt_7', week: 'ALL', day: 2, start: '09:00', end: '10:00', subjectId: 'math', room: 'B12' },
  { id: 'tt_8', week: 'Q1', day: 2, start: '10:15', end: '11:15', subjectId: 'zh', room: 'D02' },
  { id: 'tt_9', week: 'Q2', day: 2, start: '10:15', end: '11:15', subjectId: 'hg', room: 'C21' },
  { id: 'tt_10', week: 'ALL', day: 3, start: '08:00', end: '10:00', subjectId: 'math', room: 'B12' },
  { id: 'tt_11', week: 'ALL', day: 3, start: '10:15', end: '11:15', subjectId: 'fr', room: 'A04' },
  { id: 'tt_12', week: 'ALL', day: 3, start: '13:30', end: '14:30', subjectId: 'zh', room: 'D02' },
  { id: 'tt_13', week: 'ALL', day: 4, start: '08:00', end: '09:00', subjectId: 'hg', room: 'C21' },
  { id: 'tt_14', week: 'ALL', day: 4, start: '09:00', end: '10:00', subjectId: 'en', room: 'D08' },
  { id: 'tt_15', week: 'ALL', day: 4, start: '10:15', end: '11:15', subjectId: 'snt', room: 'Labo info' },
  { id: 'tt_16', week: 'ALL', day: 5, start: '08:00', end: '09:00', subjectId: 'fr', room: 'A04' },
  { id: 'tt_17', week: 'ALL', day: 5, start: '09:00', end: '10:00', subjectId: 'math', room: 'B12' },
  { id: 'tt_18', week: 'ALL', day: 5, start: '10:15', end: '11:15', subjectId: 'zh', room: 'D02' },
  { id: 'tt_19', week: 'ALL', day: 5, start: '13:30', end: '15:30', subjectId: 'fr', room: 'A04' },
];

/* ------------------------------ Devoirs & contrôles ----------------------- */

const tomorrow = (h: number) => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(h, 0, 0, 0);
  return d.getTime();
};

export const HOMEWORK: Homework[] = [
  {
    id: 'hw_1', subjectId: 'math', chapterId: 'ch_math_1', title: 'Exercices 12 à 16 p. 84',
    details: 'Second degré — utiliser la forme canonique.', dueAt: tomorrow(8), done: false,
    estimatedMinutes: 40, priority: 'haute', createdAt: Date.now() - 2 * DAY_MS,
  },
  {
    id: 'hw_2', subjectId: 'fr', chapterId: 'ch_fr_1', title: 'Lire le chapitre 4 et annoter',
    details: 'Repérer trois procédés de style.', dueAt: tomorrow(8), done: false,
    estimatedMinutes: 30, priority: 'normale', createdAt: Date.now() - 3 * DAY_MS,
  },
  {
    id: 'hw_3', subjectId: 'en', chapterId: 'ch_en_1', title: 'Apprendre les verbes irréguliers (liste 3)',
    dueAt: Date.now() + 3 * DAY_MS, done: false, estimatedMinutes: 20, priority: 'normale',
    createdAt: Date.now() - DAY_MS,
  },
  {
    id: 'hw_4', subjectId: 'zh', chapterId: 'ch_zh_2', title: 'Écrire 10 caractères trois fois',
    dueAt: Date.now() + 2 * DAY_MS, done: false, estimatedMinutes: 25, priority: 'basse',
    createdAt: Date.now() - DAY_MS,
  },
  {
    id: 'hw_5', subjectId: 'snt', chapterId: 'ch_snt_1', title: 'Terminer l’exercice Python sur les boucles',
    dueAt: Date.now() - DAY_MS, done: true, doneAt: Date.now() - DAY_MS, estimatedMinutes: 35,
    priority: 'normale', createdAt: Date.now() - 4 * DAY_MS,
  },
];

export const ASSESSMENTS: Assessment[] = [
  {
    id: 'as_1', subjectId: 'math', chapterIds: ['ch_math_1', 'ch_math_2'], title: 'DS — Second degré et suites',
    kind: 'ds', at: Date.now() + 5 * DAY_MS, coefficient: 2, prepared: false, createdAt: Date.now() - 6 * DAY_MS,
  },
  {
    id: 'as_2', subjectId: 'fr', chapterIds: ['ch_fr_3'], title: 'Oral blanc — explication linéaire',
    kind: 'oral', at: Date.now() + 9 * DAY_MS, coefficient: 1, prepared: false, createdAt: Date.now() - 2 * DAY_MS,
  },
  {
    id: 'as_3', subjectId: 'en', chapterIds: ['ch_en_1'], title: 'Contrôle — present perfect',
    kind: 'controle', at: Date.now() + 2 * DAY_MS, coefficient: 1, prepared: true, createdAt: Date.now() - 3 * DAY_MS,
  },
];

/* --------------------------------- Projets -------------------------------- */

export const PROJECTS: Project[] = [
  {
    id: 'pr_1', title: 'Exposé — les femmes dans la Révolution', template: 'expose-oral',
    description: 'Exposé de 8 minutes sur le rôle des femmes entre 1789 et 1795.',
    subjectId: 'hg', conceptIds: ['c_revolution'],
    tasks: [
      { id: 'tk_1', title: 'Rechercher trois sources fiables', done: true, due: Date.now() - DAY_MS, priority: 'haute', order: 0, assignee: null },
      { id: 'tk_2', title: 'Rédiger le plan détaillé', done: true, due: Date.now() + DAY_MS, priority: 'haute', order: 1, assignee: null },
      { id: 'tk_3', title: 'Préparer les visuels', done: false, due: Date.now() + 3 * DAY_MS, priority: 'normale', order: 2, assignee: null },
      { id: 'tk_4', title: 'S’entraîner à l’oral (2 passages)', done: false, due: Date.now() + 5 * DAY_MS, priority: 'haute', order: 3, assignee: null },
    ],
    notes: 'Insister sur Olympe de Gouges et les clubs féminins.',
    documents: [{ id: 'doc_1', name: 'Déclaration des droits de la femme (extrait)', kind: 'note', ref: 'Texte distribué en cours.' }],
    participants: [], startAt: Date.now() - 8 * DAY_MS, dueAt: Date.now() + 6 * DAY_MS,
    priority: 'haute', archived: false, createdAt: Date.now() - 8 * DAY_MS, updatedAt: Date.now() - DAY_MS,
  },
  {
    id: 'pr_2', title: 'Travail de groupe — mini-site SNT', template: 'travail-groupe',
    description: 'Site en HTML/CSS présentant un algorithme de tri.',
    subjectId: 'snt', conceptIds: ['c_boucles', 'c_fonctions'],
    tasks: [
      { id: 'tk_5', title: 'Choisir la charte graphique', done: true, due: Date.now() - 2 * DAY_MS, priority: 'normale', order: 0, assignee: 'Lina' },
      { id: 'tk_6', title: 'Écrire la page d’accueil', done: false, due: Date.now() + 2 * DAY_MS, priority: 'normale', order: 1, assignee: 'Sami' },
      { id: 'tk_7', title: 'Implémenter le tri à bulles en JS', done: false, due: Date.now() + 4 * DAY_MS, priority: 'haute', order: 2, assignee: 'Moi' },
    ],
    notes: 'Collaboration locale uniquement : les tâches sont attribuées sur cet appareil.',
    documents: [], participants: ['Moi', 'Lina', 'Sami'],
    startAt: Date.now() - 10 * DAY_MS, dueAt: Date.now() + 10 * DAY_MS, priority: 'normale',
    archived: false, createdAt: Date.now() - 10 * DAY_MS, updatedAt: Date.now() - 2 * DAY_MS,
  },
  {
    id: 'pr_3', title: 'Carnet de lecture — « L’Étranger »', template: 'carnet-lecture',
    description: 'Cinq fiches de lecture avec citations.',
    subjectId: 'fr', conceptIds: ['c_lecture_lineaire'],
    tasks: [
      { id: 'tk_8', title: 'Fiche 1 : incipit', done: true, due: Date.now() - 4 * DAY_MS, priority: 'normale', order: 0 },
      { id: 'tk_9', title: 'Fiche 2 : le procès', done: false, due: Date.now() + 7 * DAY_MS, priority: 'normale', order: 1 },
    ],
    notes: '', documents: [], participants: [], startAt: Date.now() - 14 * DAY_MS,
    dueAt: Date.now() + 21 * DAY_MS, priority: 'basse', archived: false,
    createdAt: Date.now() - 14 * DAY_MS, updatedAt: Date.now() - 4 * DAY_MS,
  },
];

/* ---------------------------------- Langues ------------------------------- */

export const VOCAB_LISTS: VocabularyList[] = [
  {
    id: 'vl_en', name: 'Anglais — Débat & argumentation', lang: 'en',
    items: [
      { id: 'v1', term: 'however', translation: 'cependant', example: 'However, this is not the whole story.' },
      { id: 'v2', term: 'although', translation: 'bien que', example: 'Although it is expensive, it works.' },
      { id: 'v3', term: 'to argue', translation: 'soutenir / argumenter' },
      { id: 'v4', term: 'evidence', translation: 'preuve / données' },
      { id: 'v5', term: 'on the one hand', translation: 'd’une part' },
      { id: 'v6', term: 'to conclude', translation: 'conclure' },
      { id: 'v7', term: 'misleading', translation: 'trompeur' },
      { id: 'v8', term: 'a standpoint', translation: 'un point de vue' },
    ],
    createdAt: 0, updatedAt: 0,
  },
  {
    id: 'vl_zh', name: 'Chinois — Vie quotidienne', lang: 'zh',
    items: [
      { id: 'z1', term: '你好', pinyin: 'nǐ hǎo', translation: 'bonjour' },
      { id: 'z2', term: '谢谢', pinyin: 'xièxie', translation: 'merci' },
      { id: 'z3', term: '学生', pinyin: 'xuésheng', translation: 'élève / étudiant' },
      { id: 'z4', term: '老师', pinyin: 'lǎoshī', translation: 'professeur' },
      { id: 'z5', term: '学校', pinyin: 'xuéxiào', translation: 'école' },
      { id: 'z6', term: '朋友', pinyin: 'péngyou', translation: 'ami' },
      { id: 'z7', term: '今天', pinyin: 'jīntiān', translation: 'aujourd’hui' },
      { id: 'z8', term: '汉语', pinyin: 'Hànyǔ', translation: 'la langue chinoise' },
    ],
    createdAt: 0, updatedAt: 0,
  },
  {
    id: 'vl_es', name: 'Espagnol — Vie quotidienne', lang: 'es',
    items: [
      { id: 'e1', term: 'el hogar', translation: 'le foyer' },
      { id: 'e2', term: 'aprovechar', translation: 'profiter de' },
      { id: 'e3', term: 'el barrio', translation: 'le quartier' },
      { id: 'e4', term: 'madrugar', translation: 'se lever tôt' },
      { id: 'e5', term: 'el horario', translation: 'l’emploi du temps' },
      { id: 'e6', term: 'sin embargo', translation: 'cependant' },
    ],
    createdAt: 0, updatedAt: 0,
  },
  {
    id: 'vl_fr', name: 'Français — Figures & procédés', lang: 'fr',
    items: [
      { id: 'f1', term: 'anaphore', translation: 'répétition en tête de groupe' },
      { id: 'f2', term: 'litote', translation: 'dire moins pour suggérer plus' },
      { id: 'f3', term: 'chiasme', translation: 'structure ABBA' },
      { id: 'f4', term: 'hypallage', translation: 'transfert d’adjectif' },
      { id: 'f5', term: 'oxymore', translation: 'alliance de mots contraires' },
    ],
    createdAt: 0, updatedAt: 0,
  },
];

/* ----------------------------------- Atlas -------------------------------- */

export const HISTORY_PERIODS: HistoryPeriod[] = [
  { id: 'hp_antiquite', name: 'Antiquité', startYear: -3500, endYear: 476, color: 'warn' },
  { id: 'hp_moyenage', name: 'Moyen Âge', startYear: 476, endYear: 1492, color: 'violet' },
  { id: 'hp_moderne', name: 'Époque moderne', startYear: 1492, endYear: 1789, color: 'primary' },
  { id: 'hp_contemporaine', name: 'Époque contemporaine', startYear: 1789, endYear: 2026, color: 'ok' },
];

export const HISTORY_EVENTS: HistoryEvent[] = [
  { id: 'he_1', year: 1789, title: 'Prise de la Bastille', description: 'Le 14 juillet 1789, la forteresse royale est prise par les Parisiens.', periodId: 'hp_contemporaine', regions: ['France'], people: ['Lafayette'], tags: ['Révolution'] },
  { id: 'he_2', year: 1789, title: 'Déclaration des droits de l’homme', description: 'Adoptée le 26 août 1789 par l’Assemblée nationale constituante.', periodId: 'hp_contemporaine', regions: ['France'], tags: ['Révolution', 'Droits'] },
  { id: 'he_3', year: 1791, title: 'Déclaration des droits de la femme', description: 'Olympe de Gouges publie sa déclaration.', periodId: 'hp_contemporaine', regions: ['France'], people: ['Olympe de Gouges'], tags: ['Révolution', 'Droits'] },
  { id: 'he_4', year: 1799, title: 'Coup d’État du 18 Brumaire', description: 'Fin du Directoire, début du Consulat.', periodId: 'hp_contemporaine', regions: ['France'], people: ['Napoléon Bonaparte'] },
  { id: 'he_5', year: 1804, title: 'Code civil', description: 'Promulgation du Code civil napoléonien.', periodId: 'hp_contemporaine', regions: ['France'], people: ['Napoléon Bonaparte'] },
  { id: 'he_6', year: 1914, title: 'Début de la Première Guerre mondiale', description: 'Attentat de Sarajevo puis entrée en guerre des grandes puissances.', periodId: 'hp_contemporaine', regions: ['Europe'] },
  { id: 'he_7', year: 1916, title: 'Bataille de Verdun', description: 'Février–décembre 1916 : environ 300 000 morts.', periodId: 'hp_contemporaine', regions: ['France'] },
  { id: 'he_8', year: 1918, title: 'Armistice', description: '11 novembre 1918, fin des combats sur le front ouest.', periodId: 'hp_contemporaine', regions: ['Europe'] },
  { id: 'he_9', year: 1939, title: 'Début de la Seconde Guerre mondiale', description: 'Invasion de la Pologne, déclarations de guerre.', periodId: 'hp_contemporaine', regions: ['Europe'] },
  { id: 'he_10', year: 1944, title: 'Débarquement de Normandie', description: '6 juin 1944 : opération Overlord.', periodId: 'hp_contemporaine', regions: ['France'] },
  { id: 'he_11', year: 1945, title: 'Procès de Nuremberg', description: 'Novembre 1945 – octobre 1946 : jugement des dirigeants nazis.', periodId: 'hp_contemporaine', regions: ['Allemagne'] },
  { id: 'he_12', year: 1492, title: 'Prise de Grenade', description: 'Fin de la Reconquista en Espagne.', periodId: 'hp_moderne', regions: ['Espagne'] },
  { id: 'he_13', year: -52, title: 'Alésia', description: 'Victoire de César sur Vercingétorix.', periodId: 'hp_antiquite', regions: ['France'], people: ['Vercingétorix', 'Jules César'] },
  { id: 'he_14', year: 1969, title: 'Premier pas sur la Lune', description: 'Mission Apollo 11.', periodId: 'hp_contemporaine', regions: ['États-Unis'] },
];

export const MAPS: AnnotatedMap[] = [
  {
    id: 'map_1', name: 'Cartes annotées — Europe', description: 'Marqueurs personnels sur les lieux étudiés.',
    baseLayer: 'vectoriel',
    markers: [
      { id: 'mk_1', name: 'Verdun', lat: 49.16, lng: 5.38, note: 'Bataille de 1916', kind: 'personnel' },
      { id: 'mk_2', name: 'Paris', lat: 48.86, lng: 2.35, note: 'Révolution française', kind: 'personnel' },
      { id: 'mk_3', name: 'Berlin', lat: 52.52, lng: 13.4, note: 'Nuremberg / Shoah', kind: 'personnel' },
    ],
    createdAt: 0, updatedAt: 0,
  },
];

/* ----------------------------------- Code --------------------------------- */

export const CODE_PROJECTS: CodeProject[] = [
  {
    id: 'cp_1', name: 'Bac à sable Python',
    activeFileId: 'cf_main',
    files: [{
      id: 'cf_main', name: 'main.py', lang: 'python',
      content: `# Bac à sable STUDYX — Python (Pyodide, exécution locale dans un Web Worker)
notes = [12, 15, 9, 17]

def moyenne(valeurs):
    return sum(valeurs) / len(valeurs)

print("Moyenne :", moyenne(notes))
for i, n in enumerate(notes, start=1):
    mention = "réussite" if n >= 10 else "à revoir"
    print(f"Élève {i} : {n}/20 — {mention}")
`,
    }],
    createdAt: 0, updatedAt: 0,
  },
  {
    id: 'cp_2', name: 'Mini-site web',
    activeFileId: 'cf_html',
    files: [
      {
        id: 'cf_html', name: 'index.html', lang: 'html',
        content: `<!doctype html>
<html lang="fr">
  <head>
    <meta charset="utf-8" />
    <title>Mini-site</title>
    <link rel="stylesheet" href="style.css" />
  </head>
  <body>
    <h1>Mon mini-site</h1>
    <p id="compteur">0 clic</p>
    <button id="btn">Cliquer</button>
    <script src="app.js"></script>
  </body>
</html>`,
      },
      { id: 'cf_css', name: 'style.css', lang: 'css', content: `body { font-family: system-ui, sans-serif; margin: 2rem; color: #1a2230; }\nbutton { padding: .5rem 1rem; border-radius: 8px; border: 1px solid #d6dfea; background: #eaf1fb; }` },
      { id: 'cf_js', name: 'app.js', lang: 'javascript', content: `let n = 0;\nconst el = document.getElementById('compteur');\ndocument.getElementById('btn').addEventListener('click', () => {\n  n += 1;\n  el.textContent = n + ' clic' + (n > 1 ? 's' : '');\n});` },
    ],
    createdAt: 0, updatedAt: 0,
  },
];

/* -------------------------------- Gouvernante ----------------------------- */

export const SEED_DEMO_FLAG = 'studyx.demo.seeded';

export function assessmentDates(): Assessment[] {
  return ASSESSMENTS;
}

export function todayKey(): string {
  return dayKey();
}

export function currentWeekLabel(): string {
  return `S${isoWeek()} — ${startOfDay() ? 'semaine en cours' : ''}`;
}

export function seedId(): string {
  return uid('seed');
}
