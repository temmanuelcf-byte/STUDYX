import {
  Home,
  BookOpen,
  GraduationCap,
  CalendarDays,
  LayoutGrid,
} from "lucide-react";
import { registry, routeLabel, resolveModule } from "./registry";
import { LESSON_MAP, subName } from "../legacy/data/index.js";
import { store } from "../legacy/core/store.js";
export const sections = [
  { path: "/", label: "Accueil", icon: Home },
  { path: "/nexus/cours", label: "Cours", icon: BookOpen },
  { path: "/nexus/reviser", label: "Réviser", icon: GraduationCap },
  { path: "/nexus/planning", label: "Planning", icon: CalendarDays },
  { path: "/nexus/apps", label: "Applications", icon: LayoutGrid },
];

const groups: [number, string, string][] = [
  [1, "Retrouver un cours", "matieres cours bibliotheque cahiers"],
  [1, "Mes supports", "ia-suite documents scanner cartes favoris infinity/library"],
  [1, "Relier les notions", "brain brain/universe atlas"],
  [2, "Commencer une séance", "professor learn flashcards entrainement"],
  [2, "Préparer un contrôle", "preparer exam qcm diagnostic parcours"],
  [
    2,
    "Revoir et progresser",
    "memoire mes-revisions sessions erreurs mistakes mastery",
  ],
  [2, "Autres méthodes", "ia languages associations duo creer-cartes"],
  [3, "Ma semaine", "emploi-du-temps devoirs echeances agenda"],
  [3, "Organisation", "projects rappels pronote objectifs controles"],
  [3, "Ma journée", "daily briefing timeline bilan"],
  [4, "Créer", "studio studio-visuel canvas style code"],
  [4, "Explorer", "atlas-monde space infinity arcade"],
  [4, "Éducation financière", "finance"],
  [4, "Laboratoires", "math laboratoires laboratoires/maths formules outils"],
  [4, "Mes résultats", "notes simuler-notes statistiques recompenses"],
  [
    4,
    "Mon espace",
    "focus compte parametres nexus/settings nexus/workspaces nexus/classic historique sauvegardes corbeille",
  ],
];
export const names: Record<string, string> = {
  "/professor": "Professor · Tableau interactif",
  "/learn": "Learn · Cartes et quiz",
  "/ia": "Assistant IA",
  "/erreurs": "Cahier d’erreurs",
  "/mistakes": "Mistakes · Erreurs à revoir",
  "/studio": "Studio de texte",
  "/canvas": "Tableau libre",
  "/memoire": "Révisions espacées",
  "/nexus/workspaces": "Écran partagé",
  "/matieres": "Mes matières",
  "/cours": "Tous les cours",
  "/daily": "Ma journée",
  "/brain": "Notions",
  "/brain/universe": "Brain Universe · 3D",
};
const slots = new Map(
  groups.flatMap(([n, title, paths]) =>
    paths.split(" ").map((path, i) => ["/" + path, { n, title, i }] as const),
  ),
);
export const catalog = registry
  .filter((m) => m.route !== "/")
  .map((m) => ({
    ...m,
    label: names[m.route] || m.label,
    slot: slots.get(m.route) ?? {
      n: 4,
      title: m.route.startsWith("/infinity/")
        ? "Univers interactifs"
        : "Autres outils",
      i: 99,
    },
  }));
export const headings = [
  ...groups.map((g) => g[1]),
  "Univers interactifs",
  "Autres outils",
];
export function sectionOf(path: string) {
  const key = path.split("?")[0];
  return (
    sections.find((s) => s.path === key) ??
    sections[
      /^\/(lecon|matiere|carte)\//.test(key)
        ? 1
        : (slots.get(resolveModule(key)?.route || "")?.n ?? 4)
    ]
  );
}
export function displayName(route: string) {
  const [path, search] = route.split("?");
  const params = new URLSearchParams(search);
  const pack = params.get("pack");
  const state = store.state as any;
  if (path === "/professor") {
    const lesson =
      LESSON_MAP[params.get("lesson") || state.professorV1?.last || "math-09"];
    return lesson ? "Professor · " + lesson.title : "Professor";
  }
  if (path === "/learn") {
    const title =
      LESSON_MAP[pack]?.title ||
      state.customCards?.find((c) => pack && c.learnSet === pack)?.learnTitle;
    const mode = [
      "Accueil",
      "Capture",
      "Cartes",
      "Jeux",
      "Contrôle",
      "Acquis",
      "Programme",
      "Groupe",
    ][Number(params.get("tab") ?? (pack ? 2 : 0))];
    return "Learn · " + (title || mode || "Révisions");
  }
  if (path.startsWith("/matiere/")) return subName(path.slice(9)) || "Matière";
  return (
    sections.find((s) => s.path === path)?.label ||
    names[path] ||
    routeLabel(route)
  );
}
export function back(nav: any) {
  if (window.history.state?.idx > 0) nav(-1);
  else nav("/", { replace: true });
}
