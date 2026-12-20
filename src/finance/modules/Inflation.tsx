import { useState } from "react";
import { ModuleShell } from "../components/ModuleShell";
import { Callout, Card, Formula, Section, Slider, Stat } from "../components/ui";
import { ColumnChart, LineChart } from "../components/Charts";
import { eur, eur2, pct } from "../utils/format";
import type { Question } from "../types";

function Lesson() {
  return (
    <div className="space-y-12">
      <Section kicker="Définition" title="L'inflation : quand les prix montent partout, durablement">
        <p className="leading-relaxed text-slate-700">
          L'<strong>inflation</strong> est la hausse <em>générale</em> et <em>durable</em> du niveau des prix. Ce n'est pas la
          hausse d'un seul produit (le prix du cacao, par exemple) : c'est le prix d'un grand ensemble de biens et services qui
          augmente. Conséquence directe : avec la même somme d'argent, on peut acheter <strong>moins de choses</strong>. On dit que
          le <strong>pouvoir d'achat</strong> de la monnaie baisse.
        </p>
        <Callout type="example" title="Exemple concret">
          <p>
            Un menu coûte 10 € aujourd'hui. Avec 3 % d'inflation par an, il coûtera environ <strong>13,44 €</strong> dans 10 ans
            (10 × 1,03¹⁰). Inversement, 10 € dans 10 ans n'achèteront que ce que <strong>7,44 €</strong> achètent aujourd'hui.
          </p>
        </Callout>
      </Section>

      <Section kicker="Mesure" title="Comment mesure-t-on l'inflation ?">
        <p className="leading-relaxed text-slate-700">
          En France, l'<strong>INSEE</strong> calcule l'<strong>indice des prix à la consommation (IPC)</strong>. Il suit chaque mois le
          prix d'un « panier » représentatif de ce que consomment les ménages : alimentation, logement, transport, santé, loisirs…
          Chaque poste est pondéré selon son importance dans le budget. Le taux d'inflation est la variation de cet indice
          sur 12 mois.
        </p>
        <Formula>Inflation = (IPC aujourd'hui − IPC il y a un an) ÷ IPC il y a un an</Formula>
        <p className="text-sm text-slate-600">
          Limite : ton inflation personnelle peut différer de la moyenne (un étudiant qui prend le train et loue une chambre ne
          consomme pas comme une famille avec voiture).
        </p>
      </Section>

      <Section kicker="Causes" title="Pourquoi les prix augmentent-ils ?">
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <p className="text-2xl" aria-hidden>🛒</p>
            <h3 className="mt-2 font-bold">Inflation par la demande</h3>
            <p className="mt-1 text-sm text-slate-600">
              Trop de demande face à une production limitée : les vendeurs peuvent augmenter leurs prix.
            </p>
          </Card>
          <Card>
            <p className="text-2xl" aria-hidden>⛽</p>
            <h3 className="mt-2 font-bold">Inflation par les coûts</h3>
            <p className="mt-1 text-sm text-slate-600">
              Énergie, matières premières ou salaires plus chers : les entreprises répercutent la hausse sur leurs prix (chocs pétroliers
              des années 1970, 2022).
            </p>
          </Card>
          <Card>
            <p className="text-2xl" aria-hidden>🖨️</p>
            <h3 className="mt-2 font-bold">Inflation monétaire</h3>
            <p className="mt-1 text-sm text-slate-600">
              Si la quantité de monnaie augmente beaucoup plus vite que la production, chaque unité de monnaie « vaut » moins.
            </p>
          </Card>
        </div>
        <Callout type="info" title="Vocabulaire proche">
          <p>
            <strong>Désinflation</strong> : les prix montent, mais moins vite qu'avant. <strong>Déflation</strong> : les prix
            baissent (et peuvent freiner l'économie : on retarde ses achats). <strong>Hyperinflation</strong> : les prix explosent
            (Allemagne 1923) et la monnaie perd presque toute valeur en quelques mois.
          </p>
        </Callout>
      </Section>

      <Section kicker="Conséquences" title="Qui gagne, qui perd ?">
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="border-rose-200">
            <h3 className="font-bold text-rose-700">Plutôt perdants</h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
              <li>Ceux dont les revenus n'augmentent pas aussi vite que les prix</li>
              <li>Les épargnants dont l'argent rapporte moins que l'inflation (taux réel négatif)</li>
              <li>Les prêteurs à taux fixe (on leur rend une monnaie qui vaut moins)</li>
            </ul>
          </Card>
          <Card className="border-emerald-200">
            <h3 className="font-bold text-emerald-700">Plutôt gagnants</h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
              <li>Les emprunteurs à taux fixe : leur dette « pèse » moins avec le temps</li>
              <li>Ceux dont les revenus sont indexés sur les prix</li>
              <li>Les détenteurs d'actifs dont la valeur suit les prix (immobilier, par exemple, selon les cas)</li>
            </ul>
          </Card>
        </div>
      </Section>

      <Section kicker="Calcul clé" title="Taux nominal, taux réel">
        <p className="leading-relaxed text-slate-700">
          Un placement qui rapporte 2 % affiche un <strong>taux nominal</strong> de 2 %. Mais si les prix montent de 3 %, ton
          argent permet d'acheter <em>moins</em> qu'avant : le <strong>taux réel</strong> est négatif.
        </p>
        <Formula>Taux réel ≈ Taux nominal − Inflation</Formula>
        <p className="text-sm text-slate-600">
          Formule exacte : (1 + nominal) ÷ (1 + inflation) − 1. L'approximation suffit quand les taux sont faibles.
        </p>
        <Callout type="key" title="À retenir">
          <p>
            Garder son argent « sous le matelas » n'est pas sans risque : c'est le <strong>risque d'inflation</strong>. Mais
            chercher plus de rendement implique d'accepter d'autres risques (module 6).
          </p>
        </Callout>
      </Section>
    </div>
  );
}

/* ------------------------------ Laboratoire ------------------------------ */

function Purchasing() {
  const [amount, setAmount] = useState(1000);
  const [infl, setInfl] = useState(3);
  const [years, setYears] = useState(20);
  const f = Math.pow(1 + infl / 100, years);
  const real = amount / f;
  const labels = Array.from({ length: years + 1 }, (_, i) => `an ${i}`);
  const realSeries = Array.from({ length: years + 1 }, (_, i) => amount / Math.pow(1 + infl / 100, i));
  const nominal = Array.from({ length: years + 1 }, () => amount);
  const basket = [
    { name: "Baguette", price: 1.1, icon: "🥖" },
    { name: "Place de cinéma", price: 10, icon: "🎬" },
    { name: "Menu fast-food", price: 10, icon: "🍔" },
    { name: "Paire de baskets", price: 90, icon: "👟" },
    { name: "Smartphone", price: 400, icon: "📱" },
  ];

  return (
    <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
      <div className="space-y-5">
        <Slider label="Somme gardée (sans rendement)" value={amount} min={100} max={5000} step={100} onChange={setAmount} format={eur} accent="accent-orange-600" />
        <Slider label="Inflation annuelle moyenne" value={infl} min={0} max={15} step={0.5} onChange={setInfl} format={(v) => pct(v)} accent="accent-orange-600" hint="Repère : l'objectif de la BCE est ≈ 2 %." />
        <Slider label="Durée" value={years} min={1} max={40} onChange={setYears} format={(v) => `${v} ans`} accent="accent-orange-600" />
      </div>
      <div className="space-y-5">
        <LineChart
          series={[
            { name: "Somme affichée (nominale)", color: "#94a3b8", data: nominal, dashed: true },
            { name: "Pouvoir d'achat réel (en € d'aujourd'hui)", color: "#ea580c", data: realSeries, area: true },
          ]}
          labels={labels}
          yFormat={eur}
          yMin={0}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Stat label={`Pouvoir d'achat dans ${years} ans`} value={eur(real)} sub={`pour ${eur(amount)} affichés`} tone="bad" />
          <Stat label="Pouvoir d'achat perdu" value={pct((1 - 1 / f) * 100, 0)} tone="bad" />
          <Stat label={`Pour acheter l'équivalent de ${eur(amount)}`} value={eur(amount * f)} sub={`il faudra ${eur(amount * f)} dans ${years} ans`} />
        </div>
        <div>
          <p className="mb-2 text-sm font-semibold text-slate-700">Le même panier dans {years} ans (inflation constante, prix simplifiés)</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {basket.map((b) => (
              <div key={b.name} className="rounded-xl border border-slate-200 bg-white p-3 text-center">
                <p className="text-2xl" aria-hidden>{b.icon}</p>
                <p className="mt-1 text-xs font-medium text-slate-600">{b.name}</p>
                <p className="text-xs text-slate-400 line-through">{eur2(b.price)}</p>
                <p className="text-sm font-bold text-orange-600">{eur2(b.price * f)}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function RealRate() {
  const [nom, setNom] = useState(2);
  const [infl, setInfl] = useState(3.5);
  const approx = nom - infl;
  const exact = ((1 + nom / 100) / (1 + infl / 100) - 1) * 100;
  const years = 10;
  const labels = Array.from({ length: years + 1 }, (_, i) => `an ${i}`);
  const nomSeries = Array.from({ length: years + 1 }, (_, i) => 1000 * Math.pow(1 + nom / 100, i));
  const realSeries = Array.from({ length: years + 1 }, (_, i) => 1000 * Math.pow(1 + exact / 100, i));
  return (
    <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
      <div className="space-y-5">
        <Slider label="Taux nominal (rémunération annoncée)" value={nom} min={0} max={10} step={0.1} onChange={setNom} format={(v) => pct(v)} accent="accent-orange-600" />
        <Slider label="Inflation" value={infl} min={0} max={10} step={0.1} onChange={setInfl} format={(v) => pct(v)} accent="accent-orange-600" />
        <div className="grid grid-cols-2 gap-3">
          <Stat label="Taux réel ≈ n − i" value={pct(approx, 1)} tone={approx >= 0 ? "good" : "bad"} />
          <Stat label="Taux réel exact" value={pct(exact, 2)} tone={exact >= 0 ? "good" : "bad"} />
        </div>
        <Callout type={exact >= 0 ? "example" : "warn"} title={exact >= 0 ? "Ton pouvoir d'achat progresse" : "Ton pouvoir d'achat recule"}>
          <p>
            {exact >= 0
              ? "La rémunération dépasse l'inflation : en plus de grossir en euros, ton capital achète plus de choses."
              : "Même si le montant en euros augmente, il progresse moins vite que les prix : tu peux acheter moins qu'avant."}
          </p>
        </Callout>
      </div>
      <div>
        <p className="mb-2 text-sm font-semibold text-slate-700">Que devient 1 000 € en {years} ans ?</p>
        <LineChart
          height={280}
          series={[
            { name: "Valeur en euros (nominale)", color: "#64748b", data: nomSeries },
            { name: "Valeur en pouvoir d'achat (réelle)", color: "#ea580c", data: realSeries, area: true },
          ]}
          labels={labels}
          yFormat={eur}
          yMin={0}
        />
      </div>
    </div>
  );
}

const HIST: { y: number; v: number }[] = [
  { y: 1970, v: 5.2 }, { y: 1974, v: 13.7 }, { y: 1976, v: 9.6 }, { y: 1980, v: 13.6 }, { y: 1982, v: 11.8 }, { y: 1985, v: 5.8 },
  { y: 1988, v: 2.7 }, { y: 1990, v: 3.4 }, { y: 1995, v: 1.8 }, { y: 2000, v: 1.7 }, { y: 2005, v: 1.7 }, { y: 2008, v: 2.8 },
  { y: 2009, v: 0.1 }, { y: 2012, v: 2.0 }, { y: 2015, v: 0.1 }, { y: 2018, v: 1.8 }, { y: 2020, v: 0.5 }, { y: 2021, v: 1.6 },
  { y: 2022, v: 5.2 }, { y: 2023, v: 4.9 }, { y: 2024, v: 2.0 },
];

function History() {
  return (
    <div className="space-y-4">
      <ColumnChart
        items={HIST.map((h) => ({ label: String(h.y), value: h.v, color: h.v >= 5 ? "#e11d48" : h.v >= 2 ? "#f59e0b" : "#10b981" }))}
        format={(n) => pct(n, n % 1 === 0 ? 0 : 1)}
        height={280}
      />
      <div className="flex flex-wrap gap-4 text-xs text-slate-600">
        <span><span className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-emerald-500" />moins de 2 %</span>
        <span><span className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-amber-500" />2 à 5 %</span>
        <span><span className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-rose-600" />5 % et plus</span>
      </div>
      <p className="text-xs text-slate-500">
        Inflation annuelle moyenne en France, années sélectionnées, valeurs arrondies (ordres de grandeur d'après l'INSEE — à vérifier
        sur insee.fr pour des chiffres exacts). Survole une barre pour lire sa valeur.
      </p>
      <Callout type="info" title="Lecture guidée">
        <p>
          Les années 1970–1980 (chocs pétroliers) connaissent plus de 10 % d'inflation : les prix doublent en 6-7 ans. Puis vient une
          longue période calme autour de 2 %, avant le retour de l'inflation en 2022-2023 (énergie, perturbations
          d'approvisionnement). Les prix ne « redescendent » pas pour autant : après une hausse, c'est le <em>rythme</em> qui ralentit.
        </p>
      </Callout>
    </div>
  );
}

function Lab() {
  return (
    <div className="space-y-12">
      <Section kicker="Atelier 1" title="Mesure l'érosion du pouvoir d'achat">
        <Card><Purchasing /></Card>
      </Section>
      <Section kicker="Atelier 2" title="Taux nominal contre taux réel">
        <Card><RealRate /></Card>
      </Section>
      <Section kicker="Atelier 3" title="L'inflation en France depuis 1970">
        <Card><History /></Card>
      </Section>
    </div>
  );
}

const questions: Question[] = [
  {
    id: "i1",
    q: "L'inflation est…",
    options: ["La hausse du prix d'un seul produit", "Une hausse générale et durable du niveau des prix", "La baisse des taux d'intérêt", "L'augmentation du salaire minimum"],
    answer: 1,
    explain: "L'inflation concerne le niveau général des prix, pas un produit isolé, et elle s'inscrit dans la durée.",
  },
  {
    id: "i2",
    q: "L'inflation est de 3 % et ton épargne rapporte 1 %. Ton taux réel est d'environ…",
    options: ["+4 %", "+1 %", "0 %", "−2 %"],
    answer: 3,
    explain: "Taux réel ≈ nominal − inflation = 1 − 3 = −2 %. Ton capital augmente en euros mais perd du pouvoir d'achat.",
  },
  {
    id: "i3",
    q: "Avec 2 % d'inflation par an, 100 € d'aujourd'hui auront dans 10 ans un pouvoir d'achat d'environ…",
    options: ["98 €", "90 €", "82 €", "80 €"],
    answer: 2,
    explain: "100 ÷ 1,02¹⁰ ≈ 82 €. Les pertes s'accumulent : 2 % par an « seulement » font perdre près d'un cinquième en 10 ans.",
  },
  {
    id: "i4",
    q: "Lorsque l'inflation est plus forte que prévu, qui est généralement avantagé ?",
    options: ["Le prêteur à taux fixe", "Celui qui garde du cash", "L'emprunteur à taux fixe", "Personne"],
    answer: 2,
    explain: "L'emprunteur rembourse avec une monnaie qui vaut moins qu'à l'emprunt : le poids réel de sa dette diminue. Le prêteur à taux fixe y perd.",
  },
  {
    id: "i5",
    q: "En France, comment l'inflation est-elle mesurée ?",
    options: ["Par la Banque de France à partir du prix de l'or", "Par l'INSEE via l'indice des prix à la consommation (IPC), calculé sur un panier représentatif", "Par le gouvernement, en comptant les augmentations de salaires", "Par les banques, d'après les taux de crédit"],
    answer: 1,
    explain: "L'INSEE relève chaque mois les prix d'un panier de biens et services, pondérés selon leur poids dans la consommation des ménages.",
  },
  {
    id: "i6",
    q: "Que signifie « désinflation » ?",
    options: ["Les prix baissent", "Les prix montent, mais moins vite qu'avant", "Les prix montent plus vite qu'avant", "Les prix restent identiques"],
    answer: 1,
    explain: "Désinflation = ralentissement de l'inflation (le taux baisse mais reste positif). La baisse des prix, c'est la déflation.",
  },
  {
    id: "i7",
    q: "Ton salaire augmente de 2 % alors que l'inflation est de 4 %. Ton pouvoir d'achat…",
    options: ["Augmente d'environ 2 %", "Reste stable", "Baisse d'environ 2 %", "Baisse de 4 %"],
    answer: 2,
    explain: "Variation réelle ≈ 2 % − 4 % = −2 %. Le salaire nominal monte, mais moins vite que les prix.",
  },
];

export default function Inflation() {
  return <ModuleShell id="inflation" lesson={<Lesson />} lab={<Lab />} questions={questions} />;
}

export const inflationQuestions = questions;
