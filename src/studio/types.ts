/** STUDYX Studio — modèle de données du module autonome d’édition visuelle.
 * Tous les types sont serialisables : un document complet tient dans IndexedDB. */

export type StudioDocType =
  | 'fiche'
  | 'infographie'
  | 'schema'
  | 'carte'
  | 'presentation'
  | 'frise'
  | 'expose'
  | 'quiz'
  | 'vierge';

export type ElementKind = 'text' | 'shape' | 'image' | 'latex' | 'path' | 'connector' | 'quiz';

export type ShapeKind = 'rect' | 'round' | 'ellipse' | 'triangle' | 'diamond' | 'star' | 'arrow';

export type TextAlign = 'left' | 'center' | 'right';

export type AlignAction = 'left' | 'centerH' | 'right' | 'top' | 'middleV' | 'bottom' | 'distH' | 'distV';

export type ResizeHandle = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ElementBase {
  id: string;
  kind: ElementKind;
  /** Nom affiché dans les calques ; généré automatiquement si absent. */
  name?: string;
  x: number;
  y: number;
  w: number;
  h: number;
  /** Rotation en degrés, autour du centre de l’élément. */
  rotation: number;
  /** Opacité 0…1 */
  opacity: number;
  locked?: boolean;
  hidden?: boolean;
}

export interface TextElement extends ElementBase {
  kind: 'text';
  text: string;
  fontSize: number;
  fontWeight: number;
  fontFamily: string;
  italic?: boolean;
  underline?: boolean;
  color: string;
  align: TextAlign;
  lineHeight: number;
}

export interface ShapeElement extends ElementBase {
  kind: 'shape';
  shape: ShapeKind;
  fill: string;
  stroke: string;
  strokeWidth: number;
  /** Rayon des coins arrondis (kind « round »). */
  radius: number;
  label: string;
  labelSize: number;
  labelColor: string;
  labelWeight: number;
}

export interface ImageElement extends ElementBase {
  kind: 'image';
  src: string;
  fit: 'cover' | 'contain';
  radius: number;
}

export interface LatexElement extends ElementBase {
  kind: 'latex';
  source: string;
  color: string;
  fontSize: number;
}

export interface PathElement extends ElementBase {
  kind: 'path';
  /** Points en coordonnées locales (0…w / 0…h), tracé au stylet ou à la souris. */
  points: number[][];
  stroke: string;
  strokeWidth: number;
}

export interface ConnectorElement extends ElementBase {
  kind: 'connector';
  from: string;
  to: string;
  curve: boolean;
  arrowStart: boolean;
  arrowEnd: boolean;
  stroke: string;
  strokeWidth: number;
  label: string;
  labelColor: string;
}

export interface QuizElement extends ElementBase {
  kind: 'quiz';
  question: string;
  answers: string[];
  /** Index de la réponse attendue ; -1 = sans correction. */
  correct: number;
  accent: string;
}

export type StudioElement =
  | TextElement
  | ShapeElement
  | ImageElement
  | LatexElement
  | PathElement
  | ConnectorElement
  | QuizElement;

export interface StudioPage {
  id: string;
  name: string;
  /** Fond propre à la page ; sinon fond du document. */
  background?: string;
  elements: StudioElement[];
}

export interface StudioDoc {
  id: string;
  type: StudioDocType;
  name: string;
  width: number;
  height: number;
  background: string;
  accent: string;
  createdAt: number;
  updatedAt: number;
  pages: StudioPage[];
}

/** Référence légère pour la galerie (sans les images en base64). */
export interface StudioDocMeta {
  id: string;
  name: string;
  type: StudioDocType;
  createdAt: number;
  updatedAt: number;
  pageCount: number;
  width: number;
  height: number;
}

/** Modèle personnalisable enregistré par l’utilisateur. */
export interface StudioTemplate {
  id: string;
  name: string;
  type: StudioDocType;
  createdAt: number;
  /** Pages dupliquées à la création d’un document. */
  pages: StudioPage[];
  width: number;
  height: number;
  background: string;
  accent: string;
}

export type StudioTool = 'select' | 'pen' | 'eraser' | 'text' | 'connector' | 'hand';

export type SaveStatus = 'idle' | 'dirty' | 'saving' | 'saved' | 'error';
