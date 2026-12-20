import type { ModuleId } from "../types";

export type Accent = {
  solid: string; // fond plein
  soft: string; // fond léger
  text: string;
  border: string;
  grad: string;
  ring: string;
  accentInput: string;
  hex: string;
};

export type ModuleMeta = {
  id: ModuleId;
  num: number;
  title: string;
  tagline: string;
  icon: string;
  minutes: number;
  objectives: string[];
  accent: Accent;
};

export const MODULES: ModuleMeta[] = [
  {
    id: "vocab",
    num: 1,
    title: "Vocabulaire économique",
    tagline: "Parler la même langue que les économistes.",
    icon: "📖",
    minutes: 20,
    objectives: [
      "Distinguer revenu, patrimoine, actif et passif",
      "Différencier action, obligation et fonds",
      "Utiliser 30 termes clés à bon escient",
    ],
    accent: {
      solid: "bg-violet-600",
      soft: "bg-violet-50",
      text: "text-violet-700",
      border: "border-violet-200",
      grad: "from-violet-600 to-indigo-600",
      ring: "ring-violet-300",
      accentInput: "accent-violet-600",
      hex: "#7c3aed",
    },
  },
  {
    id: "compta",
    num: 2,
    title: "Comptabilité de base",
    tagline: "Budget, bilan, résultat : suivre où va l'argent.",
    icon: "🧾",
    minutes: 25,
    objectives: [
      "Construire et lire un budget",
      "Comprendre l'équation du bilan : Actif = Passif",
      "Calculer un résultat : produits − charges",
    ],
    accent: {
      solid: "bg-sky-600",
      soft: "bg-sky-50",
      text: "text-sky-700",
      border: "border-sky-200",
      grad: "from-sky-600 to-cyan-600",
      ring: "ring-sky-300",
      accentInput: "accent-sky-600",
      hex: "#0284c7",
    },
  },
  {
    id: "inflation",
    num: 3,
    title: "L'inflation",
    tagline: "Pourquoi 100 € n'achètent pas la même chose avec le temps.",
    icon: "🥖",
    minutes: 20,
    objectives: [
      "Expliquer comment on mesure l'inflation",
      "Calculer un pouvoir d'achat et un taux réel",
      "Identifier gagnants et perdants de l'inflation",
    ],
    accent: {
      solid: "bg-orange-600",
      soft: "bg-orange-50",
      text: "text-orange-700",
      border: "border-orange-200",
      grad: "from-orange-500 to-red-500",
      ring: "ring-orange-300",
      accentInput: "accent-orange-600",
      hex: "#ea580c",
    },
  },
  {
    id: "interets",
    num: 4,
    title: "Les intérêts composés",
    tagline: "La boule de neige : le temps, meilleur allié… ou pire ennemi.",
    icon: "❄️",
    minutes: 25,
    objectives: [
      "Différencier intérêts simples et composés",
      "Utiliser la formule et la règle des 72",
      "Mesurer le poids de la durée sur le résultat",
    ],
    accent: {
      solid: "bg-emerald-600",
      soft: "bg-emerald-50",
      text: "text-emerald-700",
      border: "border-emerald-200",
      grad: "from-emerald-600 to-teal-600",
      ring: "ring-emerald-300",
      accentInput: "accent-emerald-600",
      hex: "#059669",
    },
  },
  {
    id: "histoire",
    num: 5,
    title: "Histoire des marchés",
    tagline: "Bulles, krachs, rebonds : le passé éclaire le présent.",
    icon: "🏛️",
    minutes: 25,
    objectives: [
      "Situer les grandes crises sur une frise",
      "Reconnaître les phases d'une bulle spéculative",
      "Comparer ampleur des chutes et durées de remontée",
    ],
    accent: {
      solid: "bg-amber-600",
      soft: "bg-amber-50",
      text: "text-amber-700",
      border: "border-amber-200",
      grad: "from-amber-500 to-rose-500",
      ring: "ring-amber-300",
      accentInput: "accent-amber-600",
      hex: "#d97706",
    },
  },
  {
    id: "risques",
    num: 6,
    title: "Comprendre les risques",
    tagline: "Le risque, ce n'est pas que la perte : c'est l'incertitude.",
    icon: "🎲",
    minutes: 30,
    objectives: [
      "Définir le risque et le lier au rendement attendu",
      "Expliquer diversification et horizon de temps",
      "Repérer biais de comportement et signaux d'arnaque",
    ],
    accent: {
      solid: "bg-rose-600",
      soft: "bg-rose-50",
      text: "text-rose-700",
      border: "border-rose-200",
      grad: "from-rose-600 to-pink-600",
      ring: "ring-rose-300",
      accentInput: "accent-rose-600",
      hex: "#e11d48",
    },
  },
];

export const getMeta = (id: ModuleId) => MODULES.find((m) => m.id === id)!;
