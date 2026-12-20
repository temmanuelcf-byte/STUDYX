import { useState } from "react";
import { ModuleShell } from "../components/ModuleShell";
import { Callout, Card, Chip, Formula, Section, Slider, Stat } from "../components/ui";
import { LineChart, HBar } from "../components/Charts";
import { eur, eur2, pct, num } from "../utils/format";
import { growth } from "../utils/math";
import type { Question } from "../types";

function Lesson() {
  const rows = [1, 5, 10, 20, 30].map((n) => ({
    n,
    simple: 1000 * (1 + 0.05 * n),
    comp: 1000 * Math.pow(1.05, n),
  }));
  return (
    <div className="space-y-12">
      <Section kicker="Principe" title="Des intérêts… sur les intérêts">
        <p className="leading-relaxed text-slate-700">
          Quand on place de l'argent (ou qu'on en emprunte), on paie ou on reçoit des <strong>intérêts</strong>. Deux logiques
          existent :
        </p>
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <h3 className="font-bold text-slate-800">Intérêts simples</h3>
            <p className="mt-1 text-sm text-slate-600">
              Calculés <strong>uniquement sur le capital de départ</strong>. Chaque année, le gain est identique : la croissance est
              <em> linéaire</em>.
            </p>
            <p className="mt-3 rounded-lg bg-slate-50 p-2 text-center font-mono text-sm">Cₙ = C₀ × (1 + r × n)</p>
          </Card>
          <Card className="border-emerald-300 bg-emerald-50/40">
            <h3 className="font-bold text-emerald-800">Intérêts composés</h3>
            <p className="mt-1 text-sm text-slate-600">
              Les intérêts gagnés sont <strong>ajoutés au capital</strong> et produisent à leur tour des intérêts : la croissance est
              <em> exponentielle</em>.
            </p>
            <p className="mt-3 rounded-lg bg-white p-2 text-center font-mono text-sm">Cₙ = C₀ × (1 + r)ⁿ</p>
          </Card>
        </div>
        <Callout type="example" title="Exemple : 1 000 € à 5 % par an (hypothèse de calcul)">
          <div className="overflow-x-auto">
            <table className="mt-1 w-full min-w-80 text-left text-sm">
              <thead>
                <tr className="text-xs uppercase tracking-wide text-slate-500">
                  <th className="py-1 pr-3">Années</th>
                  <th className="py-1 pr-3">Intérêts simples</th>
                  <th className="py-1 pr-3">Intérêts composés</th>
                  <th className="py-1">Écart</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.n} className="border-t border-emerald-200/70">
                    <td className="py-1.5 pr-3 font-medium">{r.n}</td>
                    <td className="py-1.5 pr-3 tabular-nums">{eur2(r.simple)}</td>
                    <td className="py-1.5 pr-3 font-semibold tabular-nums text-emerald-700">{eur2(r.comp)}</td>
                    <td className="py-1.5 tabular-nums text-slate-600">+{eur2(r.comp - r.simple)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>
            Au début, la différence est minime. Après 30 ans, les composés dépassent largement : l'effet est <strong>lent
            puis spectaculaire</strong>.
          </p>
        </Callout>
      </Section>

      <Section kicker="Raccourci mental" title="La règle des 72">
        <p className="leading-relaxed text-slate-700">
          Pour estimer en combien de temps un capital <strong>double</strong> avec des intérêts composés, divise 72 par le taux (en %).
        </p>
        <Formula>Années pour doubler ≈ 72 ÷ taux (%)</Formula>
        <p className="text-sm text-slate-600">
          À 6 % : 72 ÷ 6 = 12 ans. À 3 % : 24 ans. À 9 % : 8 ans. Fonctionne aussi pour une dette qui double, ou pour des prix
          qui doublent avec l'inflation (à 3 % d'inflation, les prix doublent en ~24 ans).
        </p>
      </Section>

      <Section kicker="Les trois leviers" title="Capital, taux, durée… et surtout le temps">
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <p className="text-2xl" aria-hidden>💰</p>
            <h3 className="mt-1 font-bold">Les versements</h3>
            <p className="mt-1 text-sm text-slate-600">Plus on met de côté régulièrement, plus la base qui produit des intérêts grossit.</p>
          </Card>
          <Card>
            <p className="text-2xl" aria-hidden>📈</p>
            <h3 className="mt-1 font-bold">Le taux</h3>
            <p className="mt-1 text-sm text-slate-600">Un taux plus élevé accélère la boule de neige… mais s'accompagne en général de plus de risque (module 6).</p>
          </Card>
          <Card className="border-emerald-300">
            <p className="text-2xl" aria-hidden>⏳</p>
            <h3 className="mt-1 font-bold">La durée</h3>
            <p className="mt-1 text-sm text-slate-600">Le facteur le plus puissant : les dernières années produisent bien plus que les premières.</p>
          </Card>
        </div>
        <Callout type="warn" title="Les composés jouent aussi contre l'emprunteur">
          <p>
            Une dette non remboursée qui porte des intérêts « grossit » de la même manière. Les <strong>frais</strong> (même de 1 % par
            an) s'accumulent aussi et réduisent fortement le résultat final sur longue durée.
          </p>
        </Callout>
        <Callout type="info" title="À propos des taux utilisés dans ce module">
          <p>
            Les taux des simulateurs sont des <strong>hypothèses de calcul</strong> pour comprendre un mécanisme. Aucun taux futur
            n'est garanti, et ces simulations ne sont pas une prévision ni un conseil pour toi.
          </p>
        </Callout>
      </Section>
    </div>
  );
}

/* ------------------------------ Laboratoire ------------------------------ */

function Snowball() {
  const [initial, setInitial] = useState(1000);
  const [monthly, setMonthly] = useState(50);
  const [rate, setRate] = useState(5);
  const [years, setYears] = useState(30);
  const [real, setReal] = useState(false);
  const inflation = 0.02;
  const adj = (arr: number[]) => (real ? arr.map((v, i) => v / Math.pow(1 + inflation, i)) : arr);
  const comp = adj(growth({ initial, monthly, rate: rate / 100, years }));
  const simple = adj(growth({ initial, monthly, rate: rate / 100, years, simple: true }));
  const contrib = adj(Array.from({ length: years + 1 }, (_, i) => initial + monthly * 12 * i));
  const labels = Array.from({ length: years + 1 }, (_, i) => `${i} an${i > 1 ? "s" : ""}`);
  const finalC = comp[years];
  const paid = initial + monthly * 12 * years;
  const paidAdj = contrib[years];
  const gains = finalC - paidAdj;

  return (
    <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
      <div className="space-y-5">
        <Slider label="Capital de départ" value={initial} min={0} max={5000} step={100} onChange={setInitial} format={eur} accent="accent-emerald-600" />
        <Slider label="Versement mensuel" value={monthly} min={0} max={300} step={10} onChange={setMonthly} format={eur} accent="accent-emerald-600" />
        <Slider label="Taux annuel (hypothèse)" value={rate} min={0} max={12} step={0.5} onChange={setRate} format={(v) => pct(v)} accent="accent-emerald-600" />
        <Slider label="Durée" value={years} min={1} max={50} onChange={setYears} format={(v) => `${v} ans`} accent="accent-emerald-600" />
        <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm">
          <input type="checkbox" checked={real} onChange={(e) => setReal(e.target.checked)} className="h-4 w-4 accent-emerald-600" />
          <span>
            Afficher en <strong>euros d'aujourd'hui</strong> (inflation de 2 %/an)
          </span>
        </label>
      </div>
      <div className="space-y-4">
        <LineChart
          series={[
            { name: "Intérêts composés", color: "#059669", data: comp, area: true },
            { name: "Intérêts simples", color: "#0ea5e9", data: simple },
            { name: "Somme versée (sans intérêts)", color: "#94a3b8", data: contrib, dashed: true },
          ]}
          labels={labels}
          yFormat={eur}
          yMin={0}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label="Valeur finale" value={eur(finalC)} tone="good" />
          <Stat label="Total versé" value={eur(paidAdj)} sub={real ? `(${eur(paid)} nominal)` : undefined} />
          <Stat label="Intérêts gagnés" value={eur(gains)} tone="accent" />
          <Stat label="Part des intérêts" value={pct(finalC > 0 ? (gains / finalC) * 100 : 0, 0)} sub="de la valeur finale" />
        </div>
        <p className="text-xs text-slate-500">
          Simulation pédagogique à taux constant et sans frais ni impôts — dans la réalité, les rendements varient et peuvent être négatifs.
        </p>
      </div>
    </div>
  );
}

function StartEarly() {
  const [monthly, setMonthly] = useState(50);
  const [rate, setRate] = useState(5);
  const [startB, setStartB] = useState(28);
  const startA = 18;
  const end = 60;
  const a = growth({ initial: 0, monthly, rate: rate / 100, years: end - startA });
  const bRaw = growth({ initial: 0, monthly, rate: rate / 100, years: end - startB });
  const ages = Array.from({ length: end - startA + 1 }, (_, i) => startA + i);
  const b = ages.map((age) => (age < startB ? 0 : bRaw[age - startB]));
  const paidA = monthly * 12 * (end - startA);
  const paidB = monthly * 12 * (end - startB);
  return (
    <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
      <div className="space-y-5">
        <p className="text-sm text-slate-600">
          Deux personnes versent <strong>la même somme chaque mois</strong> jusqu'à 60 ans (scénario fictif). Seule l'âge de départ
          change.
        </p>
        <Slider label="Versement mensuel (les deux)" value={monthly} min={10} max={200} step={10} onChange={setMonthly} format={eur} accent="accent-emerald-600" />
        <Slider label="Taux annuel (hypothèse)" value={rate} min={1} max={9} step={0.5} onChange={setRate} format={(v) => pct(v)} accent="accent-emerald-600" />
        <Slider label="Âge de départ de Sam (Alex : 18 ans)" value={startB} min={19} max={45} onChange={setStartB} format={(v) => `${v} ans`} accent="accent-emerald-600" />
      </div>
      <div className="space-y-4">
        <LineChart
          series={[
            { name: "Alex (commence à 18 ans)", color: "#059669", data: a, area: true },
            { name: `Sam (commence à ${startB} ans)`, color: "#f59e0b", data: b },
          ]}
          labels={ages.map((x) => `${x} ans`)}
          yFormat={eur}
          yMin={0}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <Stat label="Alex à 60 ans" value={eur(a[a.length - 1])} sub={`dont ${eur(paidA)} versés`} tone="good" />
          <Stat label="Sam à 60 ans" value={eur(bRaw[bRaw.length - 1])} sub={`dont ${eur(paidB)} versés`} />
        </div>
        <Callout type="key" title="Ce que montre l'expérience">
          <p>
            Alex a versé <strong>{eur(paidA - paidB)}</strong> de plus que Sam, mais finit avec{" "}
            <strong>{eur(a[a.length - 1] - bRaw[bRaw.length - 1])}</strong> de plus : chaque année d'avance fait travailler
            l'argent plus longtemps.
          </p>
        </Callout>
      </div>
    </div>
  );
}

function Rule72() {
  const [rate, setRate] = useState(6);
  const approx = 72 / rate;
  const exact = Math.log(2) / Math.log(1 + rate / 100);
  const rates = [1, 2, 3, 4, 6, 8, 10, 12];
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-5">
        <Slider label="Taux annuel" value={rate} min={1} max={15} step={0.5} onChange={setRate} format={(v) => pct(v)} accent="accent-emerald-600" />
        <div className="grid grid-cols-2 gap-3">
          <Stat label="Règle des 72" value={`${num(approx, 1)} ans`} tone="accent" />
          <Stat label="Calcul exact" value={`${num(exact, 1)} ans`} />
        </div>
        <p className="text-xs text-slate-500">L'écart reste faible pour des taux usuels : c'est un excellent calcul mental.</p>
      </div>
      <div className="space-y-3">
        <p className="text-sm font-semibold text-slate-700">Temps pour doubler selon le taux</p>
        {rates.map((r) => (
          <HBar key={r} label={`${r} %`} value={72 / r} max={72} color={r === Math.round(rate) ? "#059669" : "#a7f3d0"} display={`${num(72 / r, 1)} ans`} />
        ))}
      </div>
    </div>
  );
}

function DebtSnowball() {
  const [debt, setDebt] = useState(1000);
  const [rate, setRate] = useState(15);
  const [years, setYears] = useState(5);
  const [mode, setMode] = useState<"comp" | "simple">("comp");
  const comp = Array.from({ length: years + 1 }, (_, i) => debt * Math.pow(1 + rate / 100, i));
  const simple = Array.from({ length: years + 1 }, (_, i) => debt * (1 + (rate / 100) * i));
  return (
    <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
      <div className="space-y-5">
        <p className="text-sm text-slate-600">Imagine une dette <strong>sans aucun remboursement</strong> pendant des années (cas extrême, pour comprendre le mécanisme).</p>
        <Slider label="Montant emprunté" value={debt} min={200} max={5000} step={100} onChange={setDebt} format={eur} accent="accent-rose-600" />
        <Slider label="Taux annuel de la dette" value={rate} min={2} max={25} step={1} onChange={setRate} format={(v) => pct(v, 0)} accent="accent-rose-600" />
        <Slider label="Durée sans rembourser" value={years} min={1} max={10} onChange={setYears} format={(v) => `${v} ans`} accent="accent-rose-600" />
        <div className="flex gap-2">
          <Chip active={mode === "comp"} onClick={() => setMode("comp")} activeClass="bg-rose-600 text-white border-rose-600">Composés</Chip>
          <Chip active={mode === "simple"} onClick={() => setMode("simple")} activeClass="bg-rose-600 text-white border-rose-600">Simples</Chip>
        </div>
      </div>
      <div className="space-y-4">
        <LineChart
          height={260}
          series={[
            { name: "Dette avec intérêts composés", color: "#e11d48", data: comp, area: mode === "comp", opacity: mode === "comp" ? 1 : 0.35 },
            { name: "Dette avec intérêts simples", color: "#64748b", data: simple, area: mode === "simple", opacity: mode === "simple" ? 1 : 0.35 },
          ]}
          labels={Array.from({ length: years + 1 }, (_, i) => `an ${i}`)}
          yFormat={eur}
          yMin={0}
        />
        <Stat label={`Après ${years} ans, la dette de ${eur(debt)} vaudrait`} value={eur(mode === "comp" ? comp[years] : simple[years])} tone="bad" sub={`soit ${eur((mode === "comp" ? comp[years] : simple[years]) - debt)} d'intérêts`} />
      </div>
    </div>
  );
}

function Lab() {
  return (
    <div className="space-y-12">
      <Section kicker="Atelier 1" title="La boule de neige : simple vs composé">
        <Card><Snowball /></Card>
      </Section>
      <Section kicker="Atelier 2" title="Alex et Sam : l'importance de commencer tôt">
        <Card><StartEarly /></Card>
      </Section>
      <Section kicker="Atelier 3" title="La règle des 72">
        <Card><Rule72 /></Card>
      </Section>
      <Section kicker="Atelier 4" title="Quand la boule de neige joue contre toi : la dette">
        <Card><DebtSnowball /></Card>
      </Section>
    </div>
  );
}

const questions: Question[] = [
  {
    id: "p1",
    q: "Tu places 1 000 € à 5 % par an en intérêts composés. Combien as-tu après 2 ans ?",
    options: ["1 100,00 €", "1 102,50 €", "1 050,00 €", "1 250,00 €"],
    answer: 1,
    explain: "1 000 × 1,05² = 1 102,50 €. En intérêts simples, on aurait seulement 1 100 € : les 2,50 € d'écart sont les intérêts de la 2e année sur les intérêts de la 1re.",
  },
  {
    id: "p2",
    q: "Avec un taux de 6 % composé, un capital double en environ…",
    options: ["6 ans", "12 ans", "18 ans", "36 ans"],
    answer: 1,
    explain: "Règle des 72 : 72 ÷ 6 = 12 ans.",
  },
  {
    id: "p3",
    q: "Quelle est la différence entre intérêts simples et composés ?",
    options: [
      "Les composés sont calculés sur le capital seul ; les simples sur le capital plus les intérêts",
      "Les simples sont calculés sur le capital de départ seul ; les composés aussi sur les intérêts déjà gagnés",
      "Il n'y a aucune différence sur longue durée",
      "Les composés ne concernent que les dettes",
    ],
    answer: 1,
    explain: "Dans le système composé, les intérêts s'ajoutent au capital et produisent eux-mêmes des intérêts : c'est l'effet « boule de neige ».",
  },
  {
    id: "p4",
    q: "À versements mensuels identiques, quel facteur a généralement le plus d'impact sur le résultat à long terme ?",
    options: ["La couleur de la carte bancaire", "La durée pendant laquelle l'argent reste investi", "Le jour du mois où l'on verse", "Le nom de la banque"],
    answer: 1,
    explain: "Le temps amplifie l'effet des composés : commencer 10 ans plus tôt peut compter plus que verser nettement plus chaque mois.",
  },
  {
    id: "p5",
    q: "Les intérêts composés peuvent aussi…",
    options: ["Faire disparaître une dette automatiquement", "Alourdir fortement une dette qu'on ne rembourse pas", "Être utilisés uniquement par les banques", "Annuler l'inflation"],
    answer: 1,
    explain: "Si une dette produit des intérêts qui s'ajoutent à la dette, elle grossit de façon exponentielle. C'est pourquoi il faut comprendre le coût d'un crédit avant de s'engager.",
  },
  {
    id: "p6",
    q: "Tu places 1 000 € à 10 % en intérêts SIMPLES pendant 3 ans. Valeur finale ?",
    options: ["1 300 €", "1 331 €", "1 100 €", "1 030 €"],
    answer: 0,
    explain: "Intérêts simples : 1 000 × (1 + 0,10 × 3) = 1 300 €. En composés, on aurait 1 000 × 1,1³ = 1 331 €.",
  },
  {
    id: "p7",
    q: "Dans un simulateur, tu utilises un taux de 7 %. Que représente-t-il ?",
    options: ["Le rendement garanti des prochaines années", "Une hypothèse de calcul pour illustrer un mécanisme, sans garantie", "Le taux légal fixé par l'État", "Le rendement moyen de tous les produits financiers"],
    answer: 1,
    explain: "Un taux de simulation est une hypothèse. Les rendements réels varient d'une année à l'autre, peuvent être négatifs, et dépendent des frais et de la fiscalité.",
  },
];

export default function Interets() {
  return <ModuleShell id="interets" lesson={<Lesson />} lab={<Lab />} questions={questions} />;
}

export const interetsQuestions = questions;
