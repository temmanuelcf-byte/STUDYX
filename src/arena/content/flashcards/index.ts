/**
 * Chargeur des paquets de flashcards STUDYX.
 *
 * Les paquets JSON sont importés statiquement : ils sont donc embarqués dans
 * le bundle, disponibles DÈS le premier lancement et utilisables hors connexion
 * (aucun fetch, aucun service worker à mettre à jour pour les lire).
 * Ajouter un paquet = créer le fichier JSON puis l’ajouter à `CARD_PACKS`
 * (contrôle automatique par `npm test` → tests/flashcards-content.test.mjs).
 */
import manifest from './manifest.json';
import francais from './francais.json';
import mathematiques from './mathematiques.json';
import physiqueChimie from './physique-chimie.json';
import svt from './svt.json';
import histoireGeo from './histoire-geo.json';
import emc from './emc.json';
import anglais from './anglais.json';
import espagnol from './espagnol.json';
import chinois from './chinois.json';
import enseignementScientifique from './enseignement-scientifique.json';
import snt from './snt.json';
import humanites from './humanites.json';
import type { StudyCard, StudyCardPack } from '../../core/srs/types';

export const CARD_MANIFEST = manifest as unknown as {
  format: string;
  version: number;
  identity: string;
  target: string;
  policy: string;
  engine: string;
  packs: Array<{ pack: string; file: string; subject: string; cards: number }>;
  total: number;
};

/** Tous les paquets validés, dans l’ordre du manifeste. */
export const CARD_PACKS: StudyCardPack[] = [
  francais,
  mathematiques,
  physiqueChimie,
  svt,
  histoireGeo,
  emc,
  anglais,
  espagnol,
  chinois,
  enseignementScientifique,
  snt,
  humanites,
].map((pack) => pack as unknown as StudyCardPack);

/** Toutes les cartes du programme (ordre stable : paquet, puis recto). */
export function allPackCards(): StudyCard[] {
  return CARD_PACKS.flatMap((pack) => pack.cards);
}

export function packById(packId: string): StudyCardPack | undefined {
  return CARD_PACKS.find((pack) => pack.pack === packId);
}

/** Cartes d’une matière, tous paquets confondus. */
export function cardsBySubject(subject: string): StudyCard[] {
  return CARD_PACKS.filter((pack) => pack.subject === subject).flatMap((pack) => pack.cards);
}
