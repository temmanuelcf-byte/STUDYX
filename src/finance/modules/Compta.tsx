import { useState } from "react";
import { ModuleShell } from "../components/ModuleShell";
import { Button, Callout, Card, Formula, Section, Slider, Stat } from "../components/ui";
import { Donut } from "../components/Charts";
import { eur, pct } from "../utils/format";
import { cn } from "../utils/cn";
import type { Question } from "../types";

function Lesson() {
  return (
    <div className="space-y-12">
      <Section kicker="Idée 1" title="Le budget : prévoir plutôt que subir">
        <p className="leading-relaxed text-slate-700">
          Un budget compare, sur une période (le plus souvent un mois), ce qui <strong>entre</strong> (revenus) et ce qui{" "}
          <strong>sort</strong> (dépenses). La différence s'appelle le <strong>solde</strong> :
        </p>
        <Formula>Solde = Revenus − Dépenses</Formula>
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <h3 className="font-bold text-emerald-700">Solde positif</h3>
            <p className="mt-1 text-sm text-slate-600">Tu peux épargner ce surplus : pour un projet, un imprévu, un achat plus tard.</p>
          </Card>
          <Card>
            <h3 className="font-bold text-slate-700">Solde nul</h3>
            <p className="mt-1 text-sm text-slate-600">Tout est dépensé. Le moindre imprévu devient un problème.</p>
          </Card>
          <Card>
            <h3 className="font-bold text-rose-700">Solde négatif</h3>
            <p className="mt-1 text-sm text-slate-600">Déficit : il faut puiser dans l'épargne ou s'endetter. À éviter de façon durable.</p>
          </Card>
        </div>
        <Callout type="example" title="Une règle de repère : 50 / 30 / 20">
          <p>
            Une méthode populaire (et simplifiée !) : environ <strong>50 %</strong> du revenu pour les besoins (transport,
            nourriture, logement), <strong>30 %</strong> pour les envies (loisirs, sorties), <strong>20 %</strong> pour l'épargne.
            C'est un point de départ pour réfléchir, pas une obligation : chaque situation est différente.
          </p>
        </Callout>
      </Section>

      <Section kicker="Idée 2" title="Le bilan : une photographie du patrimoine">
        <p className="leading-relaxed text-slate-700">
          Le <strong>bilan</strong> décrit, à une date précise, ce que l'on <em>possède</em> (l'<strong>actif</strong>) et d'où
          vient l'argent qui a permis de le posséder (le <strong>passif</strong>) : soit des dettes, soit des fonds propres.
        </p>
        <Formula>ACTIF = PASSIF = Dettes + Capitaux propres</Formula>
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="border-sky-200 bg-sky-50/50">
            <h3 className="font-bold text-sky-800">Actif — « Qu'est-ce que j'ai ? »</h3>
            <ul className="mt-2 space-y-1 text-sm text-slate-700">
              <li>• Trésorerie : 400 €</li>
              <li>• Stock de marchandises : 200 €</li>
              <li>• Matériel : 300 €</li>
            </ul>
            <p className="mt-3 border-t border-sky-200 pt-2 text-sm font-bold">Total actif : 900 €</p>
          </Card>
          <Card className="border-orange-200 bg-orange-50/50">
            <h3 className="font-bold text-orange-800">Passif — « D'où ça vient ? »</h3>
            <ul className="mt-2 space-y-1 text-sm text-slate-700">
              <li>• Dette envers un proche : 500 €</li>
              <li>• Capitaux propres (apport + résultat) : 400 €</li>
            </ul>
            <p className="mt-3 border-t border-orange-200 pt-2 text-sm font-bold">Total passif : 900 €</p>
          </Card>
        </div>
        <Callout type="key" title="Pourquoi les deux côtés sont toujours égaux ?">
          <p>
            Parce que chaque euro possédé a forcément une origine : il a été emprunté (dette) ou il appartient au propriétaire
            (capitaux propres). Les <strong>capitaux propres</strong> sont ce qui reste quand on enlève les dettes de l'actif —
            c'est le <strong>patrimoine net</strong>.
          </p>
        </Callout>
      </Section>

      <Section kicker="Idée 3" title="Le compte de résultat : a-t-on gagné de l'argent ?">
        <p className="leading-relaxed text-slate-700">
          Le <strong>compte de résultat</strong> raconte l'activité sur une période : il compare ce que l'activité rapporte
          (<strong>produits</strong>, ex. les ventes) à ce qu'elle coûte (<strong>charges</strong>, ex. achats, loyers, frais).
        </p>
        <Formula>Résultat = Produits − Charges</Formula>
        <p className="text-sm text-slate-600">
          Un résultat positif est un <strong>bénéfice</strong> (il augmente les capitaux propres), un résultat négatif est une{" "}
          <strong>perte</strong>. Attention : un bénéfice n'est pas de la trésorerie ! Une vente à crédit crée du résultat avant
          que l'argent ne rentre.
        </p>
      </Section>

      <Section kicker="Idée 4" title="La partie double : chaque opération a deux faces">
        <p className="leading-relaxed text-slate-700">
          Les comptables enregistrent chaque opération <strong>deux fois</strong> (au débit et au crédit, pour le même montant).
          Résultat : le bilan reste toujours équilibré. Exemple : tu empruntes 500 €.
        </p>
        <div className="grid gap-3 text-sm sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="font-semibold text-slate-900">1re face</p>
            <p className="text-slate-600">La trésorerie (actif) augmente de 500 €.</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="font-semibold text-slate-900">2e face</p>
            <p className="text-slate-600">La dette (passif) augmente de 500 €.</p>
          </div>
        </div>
        <p className="text-sm text-slate-600">
          👉 Tu vas le vérifier toi-même dans le <strong>laboratoire</strong> : tente de « casser » l'équilibre du bilan !
        </p>
      </Section>
    </div>
  );
}

/* ------------------------------ Laboratoire ------------------------------ */

const EXPENSES = [
  { key: "transport", label: "Transport", color: "#0284c7", need: true, init: 30 },
  { key: "food", label: "Repas & courses", color: "#0ea5e9", need: true, init: 40 },
  { key: "phone", label: "Forfait téléphone", color: "#38bdf8", need: true, init: 15 },
  { key: "fun", label: "Sorties & loisirs", color: "#f59e0b", need: false, init: 50 },
  { key: "shop", label: "Vêtements & shopping", color: "#f97316", need: false, init: 30 },
  { key: "subs", label: "Abonnements (streaming…)", color: "#ef4444", need: false, init: 15 },
];

function Budget() {
  const [income, setIncome] = useState(250);
  const [vals, setVals] = useState<Record<string, number>>(Object.fromEntries(EXPENSES.map((e) => [e.key, e.init])));
  const total = Object.values(vals).reduce((a, b) => a + b, 0);
  const solde = income - total;
  const needs = EXPENSES.filter((e) => e.need).reduce((s, e) => s + vals[e.key], 0);
  const wants = total - needs;
  const parts = [
    ...EXPENSES.map((e) => ({ label: e.label, value: vals[e.key], color: e.color })),
    { label: "Épargne", value: Math.max(solde, 0), color: "#10b981" },
  ];
  const base = Math.max(income, total, 1);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
      <div className="space-y-4">
        <Slider label="💶 Revenu mensuel (job, argent de poche…)" value={income} min={0} max={800} step={10} onChange={setIncome} format={eur} accent="accent-emerald-600" />
        <div className="space-y-3 border-t border-slate-100 pt-4">
          {EXPENSES.map((e) => (
            <Slider
              key={e.key}
              label={`${e.need ? "🔵" : "🟠"} ${e.label}`}
              value={vals[e.key]}
              min={0}
              max={200}
              step={5}
              onChange={(v) => setVals({ ...vals, [e.key]: v })}
              format={eur}
              accent="accent-sky-600"
            />
          ))}
        </div>
        <p className="text-xs text-slate-500">🔵 besoins · 🟠 envies — budget fictif à adapter : ce n'est pas une recommandation personnelle.</p>
      </div>

      <div className="space-y-4">
        <div className="flex flex-col items-center gap-4 sm:flex-row">
          <Donut parts={parts} center={{ top: eur(solde), bottom: solde >= 0 ? "épargné / mois" : "déficit / mois" }} />
          <ul className="w-full space-y-1.5 text-sm">
            {parts.map((p) => (
              <li key={p.label} className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-slate-600">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: p.color }} />
                  {p.label}
                </span>
                <span className="font-semibold tabular-nums">{eur(p.value)}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Stat label="Besoins" value={pct((needs / base) * 100, 0)} sub="repère : ~50 %" />
          <Stat label="Envies" value={pct((wants / base) * 100, 0)} sub="repère : ~30 %" />
          <Stat label="Épargne" value={pct((Math.max(solde, 0) / base) * 100, 0)} sub="repère : ~20 %" tone={solde >= 0 ? "good" : "bad"} />
        </div>
        {solde < 0 ? (
          <Callout type="warn" title={`Déficit de ${eur(-solde)} par mois`}>
            <p>Tu dépenses plus que tu ne gagnes. Pour tenir, il faudrait puiser dans l'épargne ou emprunter : réduis une ligne de dépense ou augmente tes revenus.</p>
          </Callout>
        ) : solde === 0 ? (
          <Callout type="info" title="Budget juste à l'équilibre">
            <p>Aucune marge pour les imprévus. Essaie de dégager un petit solde positif.</p>
          </Callout>
        ) : (
          <Callout type="example" title={`Solde positif : ${eur(solde)} / mois`}>
            <p>
              Sur un an, cela représente <strong>{eur(solde * 12)}</strong> mis de côté (hors intérêts) pour un projet ou un imprévu.
            </p>
          </Callout>
        )}
      </div>
    </div>
  );
}

type EventDef = {
  id: string;
  label: string;
  explain: string;
  apply: (s: Books) => Books;
};
type Books = { cash: number; stock: number; equip: number; loan: number; supplier: number; produits: number; charges: number };
const APPORT = 1000;
const START: Books = { cash: 1000, stock: 0, equip: 0, loan: 0, supplier: 0, produits: 0, charges: 0 };

const EVENTS: EventDef[] = [
  {
    id: "equip",
    label: "Acheter du matériel : 300 € comptant",
    explain: "Échange d'actifs : la trésorerie baisse de 300 €, le matériel augmente de 300 €. Le total de l'actif ne change pas.",
    apply: (s) => ({ ...s, cash: s.cash - 300, equip: s.equip + 300 }),
  },
  {
    id: "loan",
    label: "Emprunter 500 € à un proche",
    explain: "Actif +500 € (trésorerie) et passif +500 € (dette). Le bilan grossit des deux côtés ; le patrimoine net ne change pas.",
    apply: (s) => ({ ...s, cash: s.cash + 500, loan: s.loan + 500 }),
  },
  {
    id: "stock",
    label: "Acheter 200 € de perles à crédit (fournisseur)",
    explain: "Actif +200 € (stock) et passif +200 € (dette fournisseur). Aucun argent n'a encore bougé.",
    apply: (s) => ({ ...s, stock: s.stock + 200, supplier: s.supplier + 200 }),
  },
  {
    id: "sale",
    label: "Vendre des bracelets 400 € (perles utilisées : 150 €)",
    explain: "Produit de 400 €, charge de 150 € : le résultat est de +250 €. La trésorerie gagne 400 €, le stock perd 150 € : l'actif augmente de 250 €, tout comme les capitaux propres.",
    apply: (s) => ({ ...s, cash: s.cash + 400, stock: s.stock - 150, produits: s.produits + 400, charges: s.charges + 150 }),
  },
  {
    id: "fees",
    label: "Payer 80 € de frais d'emplacement au marché",
    explain: "Charge de 80 € : la trésorerie baisse de 80 € et le résultat aussi, donc les capitaux propres baissent de 80 €.",
    apply: (s) => ({ ...s, cash: s.cash - 80, charges: s.charges + 80 }),
  },
  {
    id: "repay",
    label: "Rembourser 200 € du prêt au proche",
    explain: "Trésorerie −200 € et dette −200 € : le bilan rétrécit des deux côtés. Rembourser n'est pas une charge.",
    apply: (s) => ({ ...s, cash: s.cash - 200, loan: s.loan - 200 }),
  },
  {
    id: "paysup",
    label: "Payer 200 € au fournisseur de perles",
    explain: "Trésorerie −200 € et dette fournisseur −200 € : on règle une dette déjà enregistrée.",
    apply: (s) => ({ ...s, cash: s.cash - 200, supplier: s.supplier - 200 }),
  },
];

function Workshop() {
  const [log, setLog] = useState<string[]>([]);
  const books = log.reduce((s, id) => EVENTS.find((e) => e.id === id)!.apply(s), START);
  const valid = (e: EventDef) => {
    const n = e.apply(books);
    return n.cash >= 0 && n.stock >= 0 && n.loan >= 0 && n.supplier >= 0;
  };
  const actif = books.cash + books.stock + books.equip;
  const resultat = books.produits - books.charges;
  const equity = APPORT + resultat;
  const dettes = books.loan + books.supplier;
  const passif = dettes + equity;
  const balanced = actif === passif;
  const last = log.length ? EVENTS.find((e) => e.id === log[log.length - 1])! : null;
  const max = Math.max(actif, passif, 1);

  const Row = ({ label, v, tone }: { label: string; v: number; tone?: string }) => (
    <div className="flex items-center justify-between py-1 text-sm">
      <span className="text-slate-600">{label}</span>
      <span className={cn("font-semibold tabular-nums", tone)}>{eur(v)}</span>
    </div>
  );

  return (
    <div className="space-y-5">
      <Callout type="info" title="Le scénario">
        <p>
          Lina lance une micro-activité de vente de bracelets. Elle démarre avec <strong>1 000 €</strong> d'apport personnel sur un
          compte. Clique sur les opérations dans l'ordre que tu veux et observe le bilan : il reste <strong>toujours équilibré</strong>.
        </p>
      </Callout>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <div className="space-y-2">
          <p className="text-sm font-semibold text-slate-700">Opérations disponibles</p>
          {EVENTS.map((e) => {
            const ok = valid(e);
            return (
              <button
                key={e.id}
                type="button"
                disabled={!ok}
                onClick={() => setLog([...log, e.id])}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-left text-sm font-medium text-slate-800 transition enabled:hover:border-sky-400 enabled:hover:bg-sky-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {e.label}
                {!ok && <span className="ml-2 text-xs font-normal text-rose-500">(impossible : fonds ou stock insuffisants)</span>}
              </button>
            );
          })}
          <Button variant="outline" onClick={() => setLog([])} disabled={!log.length} className="mt-2">
            ↺ Réinitialiser
          </Button>
        </div>

        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border-2 border-sky-200 bg-sky-50/60 p-4">
              <h4 className="text-xs font-bold uppercase tracking-widest text-sky-700">Actif</h4>
              <Row label="Trésorerie" v={books.cash} />
              <Row label="Stock" v={books.stock} />
              <Row label="Matériel" v={books.equip} />
              <div className="mt-2 border-t border-sky-200 pt-2">
                <Row label="TOTAL ACTIF" v={actif} tone="text-sky-800" />
              </div>
            </div>
            <div className="rounded-2xl border-2 border-orange-200 bg-orange-50/60 p-4">
              <h4 className="text-xs font-bold uppercase tracking-widest text-orange-700">Passif</h4>
              <Row label="Apport de Lina" v={APPORT} />
              <Row label="Résultat cumulé" v={resultat} tone={resultat < 0 ? "text-rose-600" : undefined} />
              <Row label="Dette (prêt proche)" v={books.loan} />
              <Row label="Dette fournisseur" v={books.supplier} />
              <div className="mt-2 border-t border-orange-200 pt-2">
                <Row label="TOTAL PASSIF" v={passif} tone="text-orange-800" />
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="h-3 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-sky-500 transition-all duration-500" style={{ width: `${(actif / max) * 100}%` }} />
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-orange-500 transition-all duration-500" style={{ width: `${(passif / max) * 100}%` }} />
            </div>
            <p className={cn("text-sm font-bold", balanced ? "text-emerald-600" : "text-rose-600")}>
              {balanced ? `✓ Équilibre respecté : ${eur(actif)} = ${eur(passif)}` : "✗ Déséquilibre !"}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <Stat label="Produits (ventes)" value={eur(books.produits)} />
            <Stat label="Charges" value={eur(books.charges)} />
            <Stat label="Résultat" value={eur(resultat)} tone={resultat >= 0 ? "good" : "bad"} />
          </div>
          <Stat label="Patrimoine net (actif − dettes)" value={eur(actif - dettes)} sub="= capitaux propres" tone="accent" />

          {last && (
            <Callout type="key" title="Dernière opération — comment lire le bilan ?">
              <p>{last.explain}</p>
            </Callout>
          )}
        </div>
      </div>
    </div>
  );
}

function Lab() {
  return (
    <div className="space-y-12">
      <Section kicker="Atelier 1" title="Construis ton budget mensuel">
        <Card>
          <Budget />
        </Card>
      </Section>
      <Section kicker="Atelier 2" title="Le bilan qui reste toujours équilibré">
        <Card>
          <Workshop />
        </Card>
      </Section>
    </div>
  );
}

const questions: Question[] = [
  {
    id: "c1",
    q: "Quelle égalité décrit le bilan ?",
    options: ["Actif = Produits − Charges", "Actif = Passif (dettes + capitaux propres)", "Passif = Revenus − Dépenses", "Actif = Dettes − Capitaux propres"],
    answer: 1,
    explain: "Tout ce que l'on possède (actif) a été financé par des dettes ou par des fonds propres : les deux totaux sont toujours égaux.",
  },
  {
    id: "c2",
    q: "Lina emprunte 500 € à un proche. Que se passe-t-il dans son bilan ?",
    options: ["Seul l'actif augmente de 500 €", "Actif +500 € (trésorerie) et passif +500 € (dette)", "Les capitaux propres augmentent de 500 €", "Rien, car l'argent n'est pas à elle"],
    answer: 1,
    explain: "Partie double : la trésorerie (actif) augmente, mais la dette (passif) aussi. Le patrimoine net n'a pas changé : l'argent doit être rendu.",
  },
  {
    id: "c3",
    q: "Comment calcule-t-on le résultat d'une activité sur une période ?",
    options: ["Actif − Passif", "Trésorerie finale − trésorerie initiale", "Produits − Charges", "Ventes + Dettes"],
    answer: 2,
    explain: "Résultat = Produits − Charges. Positif : bénéfice ; négatif : perte.",
  },
  {
    id: "c4",
    q: "Ton budget du mois : revenus 200 €, dépenses 230 €. Quelle est la situation ?",
    options: ["Excédent de 30 €", "Équilibre parfait", "Déficit de 30 € à financer (épargne ou dette)", "Épargne de 230 €"],
    answer: 2,
    explain: "Solde = 200 − 230 = −30 €. Un déficit se comble en puisant dans l'épargne ou en empruntant — peu viable si cela se répète.",
  },
  {
    id: "c5",
    q: "Une entreprise achète du matériel pour 300 € comptant. Quel est l'effet sur le total de l'actif ?",
    options: ["Il augmente de 300 €", "Il diminue de 300 €", "Il ne change pas : trésorerie −300 €, matériel +300 €", "Il double"],
    answer: 2,
    explain: "C'est un simple échange entre deux éléments d'actif. Le total de l'actif, les dettes et les capitaux propres restent inchangés.",
  },
  {
    id: "c6",
    q: "Que signifie le principe de la « partie double » ?",
    options: ["On compte deux fois plus de dépenses que de revenus", "Chaque opération est enregistrée sous deux angles (débit et crédit) pour des montants égaux", "Il faut deux comptables pour valider une opération", "Le bilan est établi deux fois par an"],
    answer: 1,
    explain: "Chaque opération a une origine et un emploi : les enregistrer en parallèle garantit que le bilan reste équilibré.",
  },
  {
    id: "c7",
    q: "Tes actifs valent 5 000 € et tes dettes 1 800 €. Quel est ton patrimoine net ?",
    options: ["6 800 €", "3 200 €", "1 800 €", "5 000 €"],
    answer: 1,
    explain: "Patrimoine net = Actifs − Passifs (dettes) = 5 000 − 1 800 = 3 200 €.",
  },
];

export default function Compta() {
  return <ModuleShell id="compta" lesson={<Lesson />} lab={<Lab />} questions={questions} />;
}

export const comptaQuestions = questions;
