import { useMemo, useState } from "react";
import { ModuleShell } from "../components/ModuleShell";
import { Button, Callout, Card, Chip, Section } from "../components/ui";
import { shuffle } from "../utils/format";
import { cn } from "../utils/cn";
import type { Question } from "../types";

type Term = { term: string; cat: string; def: string; ex: string };

const CATS = ["Bases", "Banque & crédit", "Marchés", "Macroéconomie", "Risque"] as const;

const TERMS: Term[] = [
  { term: "Revenu", cat: "Bases", def: "Somme d'argent reçue sur une période (salaire, job d'été, allocation…). C'est un flux.", ex: "Tu gagnes 200 € ce mois-ci en travaillant le week-end." },
  { term: "Patrimoine", cat: "Bases", def: "Ensemble de ce que l'on possède, moins ce que l'on doit, à un instant donné. C'est un stock.", ex: "Ton vélo, ton épargne et ton ordinateur, moins l'argent que tu dois à un ami." },
  { term: "Épargne", cat: "Bases", def: "Partie du revenu que l'on ne dépense pas et que l'on met de côté.", ex: "Sur 100 € reçus, tu en gardes 20 € pour un projet." },
  { term: "Budget", cat: "Bases", def: "Plan qui répartit les revenus attendus entre dépenses et épargne sur une période.", ex: "Tableau mensuel : 200 € de revenus, 90 € de besoins, 60 € de loisirs, 50 € d'épargne." },
  { term: "Actif", cat: "Bases", def: "Ressource possédée qui a une valeur économique (argent, bien, créance, titre).", ex: "Un compte bancaire, un scooter, une action." },
  { term: "Passif", cat: "Bases", def: "Ce que l'on doit : dettes et engagements envers d'autres.", ex: "Un prêt étudiant, une facture à payer." },
  { term: "Coût d'opportunité", cat: "Bases", def: "Valeur de la meilleure alternative à laquelle on renonce quand on fait un choix.", ex: "Passer ta soirée à travailler te coûte… la sortie avec tes amis." },
  { term: "Capital", cat: "Bases", def: "Somme de départ prêtée, placée ou investie (ou ensemble des ressources d'une entreprise).", ex: "Tu places 500 € : ces 500 € sont le capital." },
  { term: "Taux d'intérêt", cat: "Banque & crédit", def: "Prix de l'argent prêté ou rémunération de l'argent placé, exprimé en % par an.", ex: "Un taux de 3 % sur 1 000 € représente 30 € d'intérêts par an." },
  { term: "Intérêts composés", cat: "Banque & crédit", def: "Intérêts calculés sur le capital ET sur les intérêts déjà accumulés.", ex: "Après la 1re année, tu gagnes des intérêts sur tes intérêts." },
  { term: "Crédit / dette", cat: "Banque & crédit", def: "Somme empruntée qu'il faudra rembourser, en général avec des intérêts.", ex: "Un prêt de 1 000 € remboursé 1 080 € au total." },
  { term: "Solvabilité", cat: "Banque & crédit", def: "Capacité d'une personne ou d'une entreprise à rembourser ses dettes.", ex: "Une banque vérifie tes revenus avant d'accorder un prêt." },
  { term: "Liquidité", cat: "Banque & crédit", def: "Facilité avec laquelle un actif se transforme rapidement en argent sans perdre de valeur.", ex: "L'argent d'un compte courant est très liquide ; une maison l'est peu." },
  { term: "Action", cat: "Marchés", def: "Titre de propriété : une petite part du capital d'une entreprise. Donne droit à des dividendes éventuels.", ex: "Posséder 1 action sur 1 million = posséder un millionième de l'entreprise." },
  { term: "Obligation", cat: "Marchés", def: "Titre de créance : on prête de l'argent à un État ou une entreprise qui promet de rembourser avec intérêts.", ex: "Un État emprunte 100 € à 2 %/an sur 10 ans via une obligation." },
  { term: "Dividende", cat: "Marchés", def: "Part des bénéfices qu'une entreprise verse à ses actionnaires.", ex: "Une entreprise verse 1 € par action à ses actionnaires." },
  { term: "Fonds indiciel (ETF)", cat: "Marchés", def: "Fonds qui cherche à reproduire un indice (ex. CAC 40) et regroupe de nombreux titres.", ex: "Un seul produit qui contient des centaines d'entreprises." },
  { term: "Indice boursier", cat: "Marchés", def: "Indicateur qui résume l'évolution d'un ensemble de titres (CAC 40, S&P 500…).", ex: "Le CAC 40 suit 40 grandes entreprises françaises cotées." },
  { term: "Marché financier", cat: "Marchés", def: "Lieu (souvent électronique) où acheteurs et vendeurs échangent des titres financiers.", ex: "Euronext Paris est la place boursière française." },
  { term: "Offre et demande", cat: "Marchés", def: "Mécanisme qui fixe les prix : plus la demande dépasse l'offre, plus le prix monte (et inversement).", ex: "Billets de concert très demandés et en nombre limité : leur prix grimpe." },
  { term: "Bulle spéculative", cat: "Marchés", def: "Hausse des prix très au-dessus de la valeur « raisonnable », nourrie par l'enthousiasme collectif.", ex: "Les bulbes de tulipes aux Pays-Bas en 1637." },
  { term: "Krach", cat: "Marchés", def: "Chute brutale et importante des cours sur un marché, souvent accompagnée de panique.", ex: "Le krach de Wall Street d'octobre 1929." },
  { term: "Inflation", cat: "Macroéconomie", def: "Hausse générale et durable du niveau des prix, qui réduit le pouvoir d'achat de la monnaie.", ex: "Le panier de courses coûte 3 % de plus que l'an dernier." },
  { term: "Pouvoir d'achat", cat: "Macroéconomie", def: "Quantité de biens et services qu'un revenu permet d'acheter.", ex: "Si les prix montent plus vite que ton argent de poche, ton pouvoir d'achat baisse." },
  { term: "PIB", cat: "Macroéconomie", def: "Produit intérieur brut : valeur de tout ce qui est produit dans un pays sur une année.", ex: "Un PIB en hausse de 2 % = l'économie produit 2 % de plus." },
  { term: "Récession", cat: "Macroéconomie", def: "Recul de l'activité économique (PIB qui baisse) pendant au moins deux trimestres consécutifs.", ex: "En 2009, le PIB de nombreux pays a reculé." },
  { term: "Banque centrale", cat: "Macroéconomie", def: "Institution qui gère la monnaie et fixe les taux directeurs (ex. la BCE pour la zone euro).", ex: "La BCE relève ses taux pour freiner l'inflation." },
  { term: "Volatilité", cat: "Risque", def: "Ampleur des variations d'un prix, à la hausse comme à la baisse.", ex: "Un titre qui varie de ±5 % par jour est plus volatil qu'un livret." },
  { term: "Rendement", cat: "Risque", def: "Gain obtenu sur un placement, rapporté à la somme investie (en %).", ex: "100 € deviennent 105 € : rendement de 5 %." },
  { term: "Diversification", cat: "Risque", def: "Répartir son argent sur plusieurs actifs différents pour ne pas dépendre d'un seul.", ex: "Ne pas mettre tous ses œufs dans le même panier." },
];

function Glossary() {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string>("Toutes");
  const [open, setOpen] = useState<string | null>(null);
  const list = TERMS.filter(
    (t) =>
      (cat === "Toutes" || t.cat === cat) &&
      (q === "" || (t.term + t.def).toLowerCase().includes(q.toLowerCase()))
  );
  return (
    <div className="space-y-4">
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Rechercher un mot (ex. « dividende »)…"
        className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-200"
      />
      <div className="flex flex-wrap gap-2">
        {["Toutes", ...CATS].map((c) => (
          <Chip key={c} active={cat === c} onClick={() => setCat(c)} activeClass="bg-violet-600 text-white border-violet-600">
            {c}
          </Chip>
        ))}
      </div>
      <p className="text-xs text-slate-500">{list.length} terme(s) — clique sur un mot pour voir un exemple.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {list.map((t) => (
          <button
            key={t.term}
            type="button"
            onClick={() => setOpen(open === t.term ? null : t.term)}
            className={cn(
              "rounded-xl border bg-white p-4 text-left transition hover:shadow-md",
              open === t.term ? "border-violet-400 ring-2 ring-violet-100" : "border-slate-200"
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <h4 className="font-bold text-slate-900">{t.term}</h4>
              <span className="rounded-full bg-violet-50 px-2 py-0.5 text-[11px] font-semibold text-violet-700">{t.cat}</span>
            </div>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{t.def}</p>
            {open === t.term && (
              <p className="mt-2 rounded-lg bg-violet-50 p-2.5 text-sm text-violet-900">
                <strong>Exemple :</strong> {t.ex}
              </p>
            )}
          </button>
        ))}
        {list.length === 0 && <p className="text-sm text-slate-500">Aucun résultat.</p>}
      </div>
    </div>
  );
}

function Lesson() {
  return (
    <div className="space-y-10">
      <Section kicker="Pourquoi ?" title="Un langage commun pour comprendre l'économie">
        <p className="leading-relaxed text-slate-700">
          Les mots de la finance reviennent dans l'actualité, dans les débats politiques et dans la vie de tous les jours (job d'été,
          compte bancaire, prêt…). Les maîtriser permet de comprendre ce qu'on lit, de poser les bonnes questions et de ne pas se
          laisser impressionner par du jargon. Voici d'abord trois distinctions fondamentales.
        </p>
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <p className="text-2xl" aria-hidden>🌊</p>
            <h3 className="mt-2 font-bold text-slate-900">Flux ≠ stock</h3>
            <p className="mt-1 text-sm text-slate-600">
              Le <strong>revenu</strong> est un flux (ce qui entre sur une période). Le <strong>patrimoine</strong> est un stock (ce
              que tu possèdes à un instant). Une baignoire : le robinet = flux, l'eau dedans = stock.
            </p>
          </Card>
          <Card>
            <p className="text-2xl" aria-hidden>🏦</p>
            <h3 className="mt-2 font-bold text-slate-900">Épargner ≠ investir</h3>
            <p className="mt-1 text-sm text-slate-600">
              <strong>Épargner</strong> = mettre de côté (faible risque, rémunération faible). <strong>Investir</strong> = acheter des
              actifs dont la valeur peut monter… ou baisser, avec un risque de perte.
            </p>
          </Card>
          <Card>
            <p className="text-2xl" aria-hidden>🤝</p>
            <h3 className="mt-2 font-bold text-slate-900">Action ≠ obligation</h3>
            <p className="mt-1 text-sm text-slate-600">
              Une <strong>action</strong> = tu deviens copropriétaire. Une <strong>obligation</strong> = tu deviens prêteur. Le
              propriétaire partage les profits et les pertes ; le prêteur attend son remboursement.
            </p>
          </Card>
        </div>
        <Callout type="key" title="À retenir">
          <p>
            Patrimoine net = <strong>Actifs − Passifs</strong>. On peut avoir un revenu élevé et un patrimoine faible (on dépense
            tout), ou l'inverse.
          </p>
        </Callout>
      </Section>

      <Section kicker="Dictionnaire" title="Glossaire interactif (30 mots)">
        <Glossary />
      </Section>
    </div>
  );
}

/* ------------------------------ Laboratoire ------------------------------ */

function Flashcards() {
  const [deck, setDeck] = useState(() => shuffle(TERMS));
  const [i, setI] = useState(0);
  const [flip, setFlip] = useState(false);
  const [known, setKnown] = useState<Set<string>>(new Set());
  const [again, setAgain] = useState<Set<string>>(new Set());
  const finished = i >= deck.length;
  const t = deck[i];

  const answer = (ok: boolean) => {
    const k = new Set(known);
    const a = new Set(again);
    if (ok) {
      k.add(t.term);
      a.delete(t.term);
    } else {
      a.add(t.term);
      k.delete(t.term);
    }
    setKnown(k);
    setAgain(a);
    setFlip(false);
    setI(i + 1);
  };

  const redo = (onlyAgain: boolean) => {
    const base = onlyAgain ? TERMS.filter((x) => again.has(x.term)) : TERMS;
    setDeck(shuffle(base));
    setI(0);
    setFlip(false);
    if (!onlyAgain) {
      setKnown(new Set());
      setAgain(new Set());
    }
  };

  return (
    <div>
      <div className="mb-3 flex items-center justify-between text-sm text-slate-600">
        <span>
          Carte {Math.min(i + 1, deck.length)} / {deck.length}
        </span>
        <span>
          ✅ {known.size} sue(s) · 🔁 {again.size} à revoir
        </span>
      </div>
      {!finished ? (
        <>
          <button
            type="button"
            onClick={() => setFlip(!flip)}
            className={cn(
              "flex min-h-52 w-full flex-col items-center justify-center rounded-2xl border-2 p-6 text-center transition",
              flip ? "border-violet-300 bg-violet-50" : "border-slate-200 bg-white hover:border-violet-300"
            )}
            aria-label="Retourner la carte"
          >
            {!flip ? (
              <>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-500">{t.cat}</span>
                <span className="mt-3 text-3xl font-extrabold text-slate-900">{t.term}</span>
                <span className="mt-4 text-xs text-slate-400">Essaie de définir ce mot, puis clique pour vérifier</span>
              </>
            ) : (
              <>
                <span className="text-base leading-relaxed text-slate-800 sm:text-lg">{t.def}</span>
                <span className="mt-3 text-sm italic text-violet-800">Ex. : {t.ex}</span>
              </>
            )}
          </button>
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            {!flip ? (
              <Button onClick={() => setFlip(true)}>Retourner la carte</Button>
            ) : (
              <>
                <Button variant="outline" onClick={() => answer(false)}>
                  🔁 À revoir
                </Button>
                <Button onClick={() => answer(true)}>✅ Je le savais</Button>
              </>
            )}
          </div>
        </>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-8 text-center">
          <p className="text-3xl" aria-hidden>🎉</p>
          <p className="mt-2 text-lg font-bold text-slate-900">
            Paquet terminé : {known.size} mot(s) maîtrisé(s), {again.size} à revoir.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            {again.size > 0 && <Button onClick={() => redo(true)}>Revoir seulement les {again.size} difficiles</Button>}
            <Button variant="outline" onClick={() => redo(false)}>
              Recommencer tout le paquet
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function shortDef(d: string) {
  const first = d.split(". ")[0];
  return first.endsWith(".") ? first : first + ".";
}

function Matching() {
  const [round, setRound] = useState(0);
  const items = useMemo(() => shuffle(TERMS).slice(0, 5), [round]); // eslint-disable-line react-hooks/exhaustive-deps
  const defs = useMemo(() => shuffle(items), [items]);
  const [selT, setSelT] = useState<string | null>(null);
  const [matched, setMatched] = useState<string[]>([]);
  const [errors, setErrors] = useState(0);
  const [wrong, setWrong] = useState<string | null>(null);

  const pickDef = (term: string) => {
    if (!selT || matched.includes(term)) return;
    if (selT === term) {
      setMatched([...matched, term]);
      setSelT(null);
    } else {
      setErrors(errors + 1);
      setWrong(term);
      setTimeout(() => setWrong(null), 600);
    }
  };

  const reset = () => {
    setRound(round + 1);
    setMatched([]);
    setSelT(null);
    setErrors(0);
  };

  const win = matched.length === items.length;

  return (
    <div>
      <p className="mb-3 text-sm text-slate-600">
        Clique d'abord sur un <strong>mot</strong> (colonne de gauche), puis sur sa <strong>définition</strong>.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          {items.map((t) => (
            <button
              key={t.term}
              type="button"
              disabled={matched.includes(t.term)}
              onClick={() => setSelT(t.term)}
              className={cn(
                "w-full rounded-xl border-2 px-4 py-3 text-left text-sm font-bold transition",
                matched.includes(t.term) && "border-emerald-400 bg-emerald-50 text-emerald-800",
                !matched.includes(t.term) && (selT === t.term ? "border-violet-500 bg-violet-50 text-violet-900" : "border-slate-200 bg-white hover:border-violet-300")
              )}
            >
              {matched.includes(t.term) && "✓ "}
              {t.term}
            </button>
          ))}
        </div>
        <div className="space-y-2">
          {defs.map((t) => (
            <button
              key={t.term}
              type="button"
              disabled={matched.includes(t.term) || !selT}
              onClick={() => pickDef(t.term)}
              className={cn(
                "w-full rounded-xl border-2 px-4 py-3 text-left text-sm transition",
                matched.includes(t.term) && "border-emerald-400 bg-emerald-50 text-emerald-800",
                wrong === t.term && "animate-pulse border-rose-400 bg-rose-50",
                !matched.includes(t.term) && wrong !== t.term && "border-slate-200 bg-white enabled:hover:border-violet-300 disabled:opacity-70"
              )}
            >
              {shortDef(t.def)}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between text-sm">
        <span className="text-slate-600">
          {matched.length}/{items.length} associés · {errors} erreur(s)
        </span>
        {win && <span className="font-semibold text-emerald-600">Bravo ! {errors === 0 ? "Sans faute 🎉" : "Terminé ✔"}</span>}
        <Button variant="outline" onClick={reset}>
          Nouvelle série
        </Button>
      </div>
    </div>
  );
}

function Lab() {
  const [mode, setMode] = useState<"cards" | "match">("cards");
  return (
    <div className="space-y-6">
      <Section kicker="S'entraîner" title="Cartes mémoire et jeu d'association">
        <div className="flex gap-2">
          <Chip active={mode === "cards"} onClick={() => setMode("cards")} activeClass="bg-violet-600 text-white border-violet-600">
            🃏 Cartes mémoire
          </Chip>
          <Chip active={mode === "match"} onClick={() => setMode("match")} activeClass="bg-violet-600 text-white border-violet-600">
            🔗 Associer mot ↔ définition
          </Chip>
        </div>
        <Card>{mode === "cards" ? <Flashcards /> : <Matching />}</Card>
        <Callout type="info" title="Astuce de révision">
          <p>
            Retrouver une définition de mémoire (au lieu de seulement la relire) est l'une des techniques d'apprentissage les plus
            efficaces. Dis la définition à voix haute avant de retourner la carte.
          </p>
        </Callout>
      </Section>
    </div>
  );
}

const questions: Question[] = [
  {
    id: "v1",
    q: "En comptabilité, un « actif » est…",
    options: ["Une ressource possédée qui a une valeur économique", "Une dette qu'il faut rembourser", "Un revenu mensuel régulier", "Un impôt à payer"],
    answer: 0,
    explain: "Un actif est ce que l'on possède et qui a de la valeur (argent, bien, créance, titre). Les dettes forment le passif.",
  },
  {
    id: "v2",
    q: "Quelle est la différence entre revenu et patrimoine ?",
    options: ["Il n'y en a pas, ce sont des synonymes", "Le revenu est un flux sur une période ; le patrimoine est un stock à un instant donné", "Le patrimoine désigne uniquement les dépenses", "Le revenu est toujours supérieur au patrimoine"],
    answer: 1,
    explain: "Le revenu s'écoule sur une période (par mois, par an) ; le patrimoine est ce que l'on possède à un moment précis. On peut avoir l'un sans l'autre.",
  },
  {
    id: "v3",
    q: "Posséder une action d'une entreprise, c'est…",
    options: ["Lui avoir prêté de l'argent", "Détenir une part de son capital", "Avoir un contrat d'assurance avec elle", "Être son client"],
    answer: 1,
    explain: "Une action est un titre de propriété : on est copropriétaire de l'entreprise. Le prêteur, lui, détient une obligation.",
  },
  {
    id: "v4",
    q: "Une obligation est…",
    options: ["Une part de propriété d'une entreprise", "Un impôt", "Un titre de créance : on prête de l'argent à un émetteur qui promet de rembourser avec intérêts", "Une règle imposée par la banque centrale"],
    answer: 2,
    explain: "L'obligation est un prêt découpé en titres. L'émetteur (État ou entreprise) verse des intérêts et rembourse à l'échéance — sauf s'il fait défaut.",
  },
  {
    id: "v5",
    q: "La liquidité d'un actif mesure…",
    options: ["Le risque qu'il perde de la valeur", "La facilité à le transformer rapidement en argent sans perte importante", "Le rendement qu'il rapporte", "La quantité d'eau qu'il contient"],
    answer: 1,
    explain: "L'argent sur un compte est très liquide ; un appartement l'est peu : il faut du temps pour le vendre à un bon prix.",
  },
  {
    id: "v6",
    q: "La volatilité d'un prix, c'est…",
    options: ["La hausse générale des prix", "L'ampleur de ses variations, à la hausse comme à la baisse", "Le taux d'un prêt", "Une taxe sur les échanges"],
    answer: 1,
    explain: "Un prix très volatil bouge beaucoup et vite. Ne pas confondre avec l'inflation (hausse générale des prix des biens et services).",
  },
  {
    id: "v7",
    q: "Tu choisis de réviser plutôt que de faire un job rémunéré 50 €. Le coût d'opportunité de ton choix est…",
    options: ["0 €, tu n'as rien payé", "Le prix de tes cahiers", "Les 50 € auxquels tu renonces", "Le salaire moyen en France"],
    answer: 2,
    explain: "Le coût d'opportunité est la valeur de la meilleure alternative abandonnée. Même sans dépense, un choix a un coût.",
  },
];

export default function Vocab() {
  return <ModuleShell id="vocab" lesson={<Lesson />} lab={<Lab />} questions={questions} />;
}

export const vocabQuestions = questions;
