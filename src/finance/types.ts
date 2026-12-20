export type ModuleId =
  | "vocab"
  | "compta"
  | "inflation"
  | "interets"
  | "histoire"
  | "risques";

export type Question = {
  id: string;
  q: string;
  options: string[];
  /** index de la bonne réponse dans `options` (les options sont mélangées à l'affichage) */
  answer: number;
  explain: string;
};
