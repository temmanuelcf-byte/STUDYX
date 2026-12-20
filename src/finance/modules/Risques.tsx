import { useMemo, useState } from "react";
import { ModuleShell } from "../components/ModuleShell";
import { Button, Callout, Card, Chip, Section, Slider, Stat } from "../components/ui";
import { LineChart } from "../components/Charts";
import { eur, num, pct } from "../utils/format";
import { gaussian, mulberry32, normCdf } from "../utils/math";
import { cn } from "../utils/cn";
import type { Question } from "../types";

function Lesson() {
  const risks = [
    ["📉", "Risque de marché", "Les prix de marché baissent (actions, obligations…) pour des raisons générales : crise, panique, hausse des taux."],
    ["🏚️", "Risque de crédit", "L'émetteur d'une dette ne rembourse pas, ou en retard (entreprise en faillite, État en difficulté)."],
    ["🧊", "Risque de liquidité", "On ne peut pas vendre rapidement sans accepter un prix très inférieur."],
    ["🥖", "Risque d'inflation", "Le rendement ne compense pas la hausse des prix : le pouvoir d'achat recule."],
    ["💱", "Risque de change", "Un actif en monnaie étrangère perd de la valeur si cette monnaie baisse face à l'euro."],
    ["🥚", "Risque de concentration", "Tout miser sur une entreprise, un secteur ou un pays : si ça tourne mal, tout est touché."],
    ["📊", "Risque de taux", "Quand les taux montent, la valeur des obligations déjà émises baisse."],
    ["🕵️", "Risque de fraude", "Arnaques, fausses plateformes, promesses irréalistes : on peut perdre 100 % de la somme."],
  ];
  const biases = [
    ["😨", "Aversion à la perte", "Une perte fait plus mal qu'un gain équivalent ne fait plaisir : on vend trop vite ou on s'accroche trop longtemps."],
    ["🐑", "Effet de troupeau & FOMO", "Peur de « rater le train » : on achète parce que tout le monde achète."],
    ["😎", "Excès de confiance", "Prendre une série de chances pour une compétence."],
    ["⚓", "Ancrage", "Se fixer sur le prix d'achat : « je revends quand je serai revenu à mon prix »."],
  ];
  return (
    <div className="space-y-12">
      <Callout type="warn" title="Cadre de ce module">
        <p>
          Ce module a pour but de <strong>comprendre</strong> le risque, pas de te dire quoi acheter. Aucune recommandation
          personnalisée n'est faite ici, et aucune transaction n'est possible. Investir en Bourse suppose en général d'être majeur ou
          accompagné d'un représentant légal.
        </p>
      </Callout>

      <Section kicker="Définition" title="Le risque, c'est l'incertitude du résultat">
        <p className="leading-relaxed text-slate-700">
          En finance, le <strong>risque</strong> n'est pas seulement « perdre de l'argent » : c'est le fait que le résultat réel
          puisse <strong>s'écarter de ce qu'on attendait</strong>, vers le haut comme vers le bas. Le mot « volatilité » mesure
          l'ampleur de ces écarts. Une volatilité élevée = résultats très dispersés = plus de gains possibles <em>et</em> plus de pertes
          possibles.
        </p>
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <h3 className="font-bold text-slate-900">Lien risque ↔ rendement attendu</h3>
            <p className="mt-1 text-sm text-slate-600">
              En moyenne, personne n'accepte plus de risque sans espérer plus de rendement. Mais attention :{" "}
              <strong>plus de risque ne garantit pas plus de gains</strong> — cela signifie seulement que l'éventail des résultats est
              plus large, dont de mauvais.
            </p>
          </Card>
          <Card>
            <h3 className="font-bold text-slate-900">Capacité vs tolérance</h3>
            <p className="mt-1 text-sm text-slate-600">
              La <strong>capacité</strong> à subir une perte dépend de la situation financière (revenus, besoins à court terme). La{" "}
              <strong>tolérance</strong> est psychologique (supporter de voir son capital baisser). Les deux comptent, et une idée simple
              demeure : on ne risque pas l'argent dont on a besoin à court terme.
            </p>
          </Card>
        </div>
      </Section>

      <Section kicker="Panorama" title="Les principaux risques">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {risks.map(([i, t, d]) => (
            <div key={t} className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-2xl" aria-hidden>{i}</p>
              <h3 className="mt-1 text-sm font-bold text-slate-900">{t}</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">{d}</p>
            </div>
          ))}
        </div>
        <Callout type="info" title="Il n'existe pas de placement sans aucun risque">
          <p>
            Même ce qui protège le capital en euros (risque de marché très faible) expose à l'inflation. Chaque option a ses risques ;
            seul leur <em>type</em> et leur <em>niveau</em> changent.
          </p>
        </Callout>
      </Section>

      <Section kicker="Réduire le risque" title="Diversification et horizon de temps">
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <h3 className="font-bold text-slate-900">🧺 Diversifier</h3>
            <p className="mt-1 text-sm text-slate-600">
              Le risque propre à <em>une</em> entreprise (scandale, faillite) peut être réduit en en détenant beaucoup d'autres. En
              revanche, le <strong>risque de marché</strong> qui touche tout le monde en même temps ne disparaît pas.
            </p>
          </Card>
          <Card>
            <h3 className="font-bold text-slate-900">⌛ Allonger l'horizon</h3>
            <p className="mt-1 text-sm text-slate-600">
              Plus la durée est longue, plus la probabilité d'une perte finale diminue pour un actif au rendement espéré positif. Mais elle ne
              devient jamais nulle, et les crises (module 5) montrent que les pertes possibles restent considérables.
            </p>
          </Card>
        </div>
      </Section>

      <Section kicker="Psychologie" title="Notre cerveau face au risque">
        <div className="grid gap-3 sm:grid-cols-2">
          {biases.map(([i, t, d]) => (
            <div key={t} className="flex gap-3 rounded-xl border border-slate-200 bg-white p-4">
              <span className="text-2xl" aria-hidden>{i}</span>
              <div>
                <h3 className="text-sm font-bold text-slate-900">{t}</h3>
                <p className="mt-0.5 text-sm text-slate-600">{d}</p>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section kicker="Prévention" title="Repérer les arnaques">
        <Callout type="warn" title="Signaux d'alerte classiques">
          <ul className="list-disc space-y-1 pl-5">
            <li>Rendement <strong>élevé et « garanti »</strong> (rendement élevé = risque élevé, forcément).</li>
            <li><strong>Urgence</strong> artificielle : « offre valable aujourd'hui seulement ».</li>
            <li>Gains qui viennent surtout du <strong>recrutement</strong> de nouvelles personnes (schéma pyramidal, type Ponzi).</li>
            <li>Contact inconnu sur les réseaux sociaux, demande de virement ou de crypto, impossibilité de retirer l'argent.</li>
            <li>Acteur non identifiable : vérifie toujours les listes publiées par l'AMF (Autorité des marchés financiers).</li>
          </ul>
        </Callout>
      </Section>
    </div>
  );
}

/* ------------------------------ Laboratoire ------------------------------ */

const PRESETS = [
  { label: "Très faible volatilité", mu: 2, sigma: 3 },
  { label: "Volatilité modérée", mu: 4, sigma: 8 },
  { label: "Volatilité élevée", mu: 6, sigma: 16 },
  { label: "Volatilité extrême", mu: 8, sigma: 45 },
];

function simulate(mu: number, sigma: number, years: number, seed: number, n = 40) {
  const rng = mulberry32(seed);
  const drift = mu - (sigma * sigma) / 2;
  return Array.from({ length: n }, () => {
    let v = 1000;
    const p = [v];
    for (let t = 0; t < years; t++) {
      v *= Math.exp(drift + sigma * gaussian(rng));
      p.push(v);
    }
    return p;
  });
}

function pLossBelow(mu: number, sigma: number, T: number, threshold: number) {
  const drift = mu - (sigma * sigma) / 2;
  if (sigma === 0) return drift * T < Math.log(threshold) ? 1 : 0;
  return normCdf((Math.log(threshold) - drift * T) / (sigma * Math.sqrt(T)));
}

function Simulator() {
  const [muP, setMuP] = useState(6);
  const [sigP, setSigP] = useState(16);
  const [years, setYears] = useState(20);
  const [seed, setSeed] = useState(2024);
  const mu = muP / 100;
  const sigma = sigP / 100;

  const paths = useMemo(() => simulate(mu, sigma, years, seed), [mu, sigma, years, seed]);
  const finals = paths.map((p) => p[p.length - 1]).sort((a, b) => a - b);
  const below = finals.filter((f) => f < 1000).length;
  const median = finals[Math.floor(finals.length / 2)];
  const expected = Array.from({ length: years + 1 }, (_, t) => 1000 * Math.pow(1 + mu, t));
  const medianTheo = Array.from({ length: years + 1 }, (_, t) => 1000 * Math.exp((mu - (sigma * sigma) / 2) * t));
  const q90 = finals[Math.floor(finals.length * 0.9)];
  const yMax = Math.max(1500, Math.min(finals[finals.length - 1] * 1.05, Math.max(q90, expected[years]) * 1.25));

  const labels = Array.from({ length: years + 1 }, (_, i) => `an ${i}`);
  const horizon = Array.from({ length: 40 }, (_, i) => i + 1);
  const pl = horizon.map((T) => pLossBelow(mu, sigma, T, 1) * 100);
  const pl20 = horizon.map((T) => pLossBelow(mu, sigma, T, 0.8) * 100);

  return (
    <div className="space-y-8">
      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <div className="space-y-5">
          <div>
            <p className="mb-2 text-sm font-medium text-slate-700">Profils illustratifs (hypothèses)</p>
            <div className="flex flex-wrap gap-2">
              {PRESETS.map((p) => (
                <Chip
                  key={p.label}
                  active={muP === p.mu && sigP === p.sigma}
                  onClick={() => {
                    setMuP(p.mu);
                    setSigP(p.sigma);
                  }}
                  activeClass="bg-rose-600 text-white border-rose-600"
                >
                  {p.label}
                </Chip>
              ))}
            </div>
            <p className="mt-2 text-xs text-slate-500">Ce sont des profils de calcul fictifs, pas des produits ni des recommandations.</p>
          </div>
          <Slider label="Rendement annuel espéré (hypothèse)" value={muP} min={0} max={12} step={0.5} onChange={setMuP} format={(v) => pct(v)} accent="accent-rose-600" />
          <Slider label="Volatilité annuelle" value={sigP} min={0} max={60} step={1} onChange={setSigP} format={(v) => pct(v, 0)} accent="accent-rose-600" hint="Écart-type typique des rendements annuels." />
          <Slider label="Horizon" value={years} min={1} max={40} onChange={setYears} format={(v) => `${v} ans`} accent="accent-rose-600" />
          <Button onClick={() => setSeed(Math.floor(Math.random() * 1e9))} className="w-full">
            🎲 Nouveau tirage de 40 scénarios
          </Button>
        </div>
        <div className="space-y-4">
          <p className="text-sm font-semibold text-slate-700">Que deviennent 1 000 € fictifs dans 40 futurs possibles ?</p>
          <LineChart
            height={320}
            yMin={0}
            yMax={yMax}
            labels={labels}
            yFormat={eur}
            series={[
              ...paths.map((p, i) => ({ name: `s${i}`, color: "#e11d48", data: p, opacity: 0.22, width: 1.5, quiet: true })),
              { name: "Trajectoire médiane (théorique)", color: "#0f172a", data: medianTheo, width: 3 },
              { name: "Croissance « moyenne » espérée", color: "#0284c7", data: expected, dashed: true },
            ]}
          />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="Pire scénario" value={eur(finals[0])} tone="bad" />
            <Stat label="Scénario médian" value={eur(median)} />
            <Stat label="Meilleur scénario" value={eur(finals[finals.length - 1])} tone="good" />
            <Stat label="Finissent sous la mise" value={`${below} / 40`} sub={`${pct((below / 40) * 100, 0)} des tirages`} tone={below > 0 ? "bad" : "good"} />
          </div>
          <Callout type="key" title="Lecture">
            <p>
              Chaque courbe rouge est un futur possible : seule la <strong>dispersion</strong> change quand tu augmentes la volatilité.
              Avec une volatilité élevée, la trajectoire médiane peut même être inférieure à la croissance « moyenne » espérée (effet
              de la volatilité : −50 % puis +50 % ne ramène pas à zéro perte). Un modèle simplifié ne prévoit pas les crises réelles.
            </p>
          </Callout>
        </div>
      </div>

      <div>
        <h3 className="mb-1 text-lg font-bold text-slate-900">Probabilité de perte selon l'horizon</h3>
        <p className="mb-3 text-sm text-slate-600">
          Avec les paramètres ci-dessus (calcul théorique, hypothèse de rendements aléatoires indépendants chaque année) :
        </p>
        <LineChart
          height={260}
          yMin={0}
          yMax={100}
          labels={horizon.map((h) => `${h} an${h > 1 ? "s" : ""}`)}
          yFormat={(n) => `${num(n, 0)} %`}
          series={[
            { name: "Probabilité de finir sous la mise", color: "#e11d48", data: pl, area: true },
            { name: "Probabilité de finir 20 % sous la mise", color: "#7c3aed", data: pl20 },
          ]}
        />
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[1, 5, 10, 20].map((T) => (
            <Stat key={T} label={`Perte à ${T} an${T > 1 ? "s" : ""}`} value={pct(pl[T - 1], 0)} sub={`−20 % ou pire : ${pct(pl20[T - 1], 0)}`} />
          ))}
        </div>
        <p className="mt-2 text-xs text-slate-500">
          Observation : avec un rendement espéré positif, la probabilité de perte baisse avec le temps — mais ne tombe jamais à zéro. Avec
          un rendement espéré de 0 % ou une volatilité extrême, l'horizon ne règle rien.
        </p>
      </div>
    </div>
  );
}

function Diversification() {
  const [n, setN] = useState(10);
  const [sigma, setSigma] = useState(30);
  const [rho, setRho] = useState(0.3);
  const vol = (k: number) => sigma * Math.sqrt(rho + (1 - rho) / k);
  const ns = Array.from({ length: 30 }, (_, i) => i + 1);
  const floor = sigma * Math.sqrt(rho);
  return (
    <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
      <div className="space-y-5">
        <p className="text-sm text-slate-600">
          Modèle simple : <em>n</em> actifs de même volatilité, avec une corrélation moyenne entre eux. Plus ils évoluent de façon
          indépendante, plus la diversification aide.
        </p>
        <Slider label="Nombre d'actifs différents" value={n} min={1} max={30} onChange={setN} accent="accent-rose-600" />
        <Slider label="Volatilité de chaque actif" value={sigma} min={10} max={60} onChange={setSigma} format={(v) => pct(v, 0)} accent="accent-rose-600" />
        <Slider label="Corrélation moyenne" value={rho} min={0} max={1} step={0.05} onChange={setRho} format={(v) => num(v, 2)} accent="accent-rose-600" hint="0 = indépendants · 1 = bougent exactement ensemble" />
        <div className="grid grid-cols-2 gap-3">
          <Stat label={`Volatilité avec ${n} actif${n > 1 ? "s" : ""}`} value={pct(vol(n), 1)} tone="accent" />
          <Stat label="Réduction du risque" value={pct((1 - vol(n) / sigma) * 100, 0)} tone="good" />
        </div>
      </div>
      <div className="space-y-3">
        <LineChart
          height={280}
          yMin={0}
          yMax={sigma}
          labels={ns.map(String)}
          xTitle="Nombre d'actifs détenus"
          yFormat={(v) => pct(v, 0)}
          series={[
            { name: "Volatilité du portefeuille", color: "#e11d48", data: ns.map(vol), area: true },
            { name: "Risque de marché (non diversifiable)", color: "#64748b", data: ns.map(() => floor), dashed: true },
          ]}
        />
        <Callout type="key" title="Ce que montre le graphique">
          <p>
            Les premiers actifs ajoutés réduisent beaucoup le risque ; ensuite l'effet s'essouffle. Il reste toujours un plancher :{" "}
            <strong>le risque commun à tous</strong> (ici {pct(floor, 1)}). Quand la corrélation monte (ex. en pleine crise), la
            diversification protège moins bien.
          </p>
        </Callout>
      </div>
    </div>
  );
}

type Choice = { label: string; tone: "warn" | "good" | "neutral"; title: string; feedback: string };
const SCENARIOS: { text: string; choices: Choice[] }[] = [
  {
    text: "Ton portefeuille fictif de 1 000 € tombe à 700 € en un mois pendant un krach. Les gros titres sont alarmistes.",
    choices: [
      { label: "Je vends tout tout de suite pour ne pas perdre davantage.", tone: "warn", title: "Aversion à la perte / panique", feedback: "Réaction très humaine : vendre fige la perte et peut faire rater un rebond (comme en 2020). Mais ne rien faire n'est pas toujours mieux. Se fixer à l'avance des règles aide à ne pas décider sous le coup de l'émotion." },
      { label: "Je ne regarde plus rien et j'attends.", tone: "neutral", title: "Évitement", feedback: "Cela réduit le stress mais peut faire passer à côté d'informations utiles (ex. une entreprise en difficulté durable). Ne pas décider est aussi une décision." },
      { label: "Je relis mon plan de départ et j'analyse ce qui s'est passé avant de décider.", tone: "good", title: "Décision réfléchie", feedback: "Séparer émotion et décision est un bon réflexe. Cela ne garantit pas le résultat, mais améliore la qualité de la décision." },
    ],
  },
  {
    text: "Tous tes amis parlent d'un actif qui a triplé en 3 mois, et tu vois des publicités partout.",
    choices: [
      { label: "J'achète vite avant de rater le train.", tone: "warn", title: "FOMO / effet de troupeau", feedback: "Quand tout le monde en parle, la hausse est souvent déjà passée. Les phases d'euphorie (module 5) ressemblent à ça." },
      { label: "Je cherche à comprendre ce que c'est vraiment, d'où vient la hausse et quels sont les risques.", tone: "good", title: "Démarche d'analyse", feedback: "Comprendre ce que l'on détient et d'où viennent les gains est une protection majeure contre les bulles et les arnaques." },
      { label: "Je ne comprends pas bien, mais je mets un petit montant « pour voir ».", tone: "neutral", title: "Curiosité prudente… mais risquée", feedback: "Limiter la mise limite les dégâts, mais agir sans comprendre reste risqué. Le plus sûr est de comprendre avant." },
    ],
  },
  {
    text: "Un placement fictif a gagné 15 % deux années de suite. Tu as l'impression d'avoir du flair.",
    choices: [
      { label: "Je concentre tout dessus : j'ai le nez fin.", tone: "warn", title: "Excès de confiance / biais de récence", feedback: "Deux bonnes années ne prouvent pas une compétence : la chance joue un grand rôle à court terme." },
      { label: "Je me rappelle que deux années ne prouvent rien, et que la chance compte.", tone: "good", title: "Humilité statistique", feedback: "Bon réflexe : distinguer la chance de la compétence est difficile, même pour les professionnels." },
      { label: "Je regarde la performance sur 10 ou 20 ans avant de conclure.", tone: "neutral", title: "Élargir la perspective", feedback: "Mieux qu'une courte période, mais « les performances passées ne préjugent pas des performances futures »." },
    ],
  },
  {
    text: "Tu as acheté une action fictive à 100 €, elle vaut maintenant 60 €. Tu te dis : « Je ne vends pas tant qu'elle n'est pas revenue à 100 € ».",
    choices: [
      { label: "D'accord : tant que je n'ai pas vendu, je n'ai pas perdu.", tone: "warn", title: "Ancrage / effet de disposition", feedback: "Le marché se moque de ton prix d'achat. La perte existe déjà, vendue ou non : seule compte la perspective future de l'actif." },
      { label: "Je me demande si je rachèterais cette action aujourd'hui à 60 €.", tone: "good", title: "Regard neuf", feedback: "Excellente question : elle supprime l'ancrage sur le prix d'achat et force à juger l'actif tel qu'il est maintenant." },
      { label: "J'en rachète pour faire baisser mon prix moyen.", tone: "neutral", title: "Moyenne à la baisse", feedback: "Peut se justifier si l'on croit toujours à l'entreprise ; devient dangereux si c'est « pour se refaire » (escalade d'engagement)." },
    ],
  },
];

function Scenarios() {
  const [i, setI] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  const [seen, setSeen] = useState<Set<number>>(new Set());
  const sc = SCENARIOS[i];
  const choose = (c: number) => {
    setPick(c);
    setSeen(new Set(seen).add(i));
  };
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-sm text-slate-500">
        <span>
          Situation {i + 1} / {SCENARIOS.length}
        </span>
        <span>{seen.size} explorée(s)</span>
      </div>
      <p className="text-lg font-semibold leading-snug text-slate-900">{sc.text}</p>
      <div className="space-y-2.5">
        {sc.choices.map((c, k) => (
          <button
            key={c.label}
            type="button"
            onClick={() => choose(k)}
            className={cn(
              "w-full rounded-xl border-2 p-3.5 text-left text-sm transition",
              pick === k ? "border-rose-500 bg-rose-50" : "border-slate-200 bg-white hover:border-rose-300"
            )}
          >
            {c.label}
          </button>
        ))}
      </div>
      {pick !== null && (
        <div
          className={cn(
            "rounded-xl border p-4 text-sm leading-relaxed",
            sc.choices[pick].tone === "good" && "border-emerald-200 bg-emerald-50",
            sc.choices[pick].tone === "warn" && "border-amber-200 bg-amber-50",
            sc.choices[pick].tone === "neutral" && "border-slate-200 bg-slate-50"
          )}
        >
          <p className="font-bold text-slate-900">
            {sc.choices[pick].tone === "good" ? "✅ " : sc.choices[pick].tone === "warn" ? "⚠️ Biais repéré : " : "🤔 "}
            {sc.choices[pick].title}
          </p>
          <p className="mt-1 text-slate-700">{sc.choices[pick].feedback}</p>
          <p className="mt-2 text-xs text-slate-500">
            Il n'y a pas de « bonne réponse » universelle : l'objectif est de repérer ses réflexes pour mieux les maîtriser.
          </p>
        </div>
      )}
      <div className="flex justify-between">
        <Button variant="outline" disabled={i === 0} onClick={() => { setI(i - 1); setPick(null); }}>
          ← Précédente
        </Button>
        <Button variant="outline" disabled={i === SCENARIOS.length - 1} onClick={() => { setI(i + 1); setPick(null); }}>
          Suivante →
        </Button>
      </div>
    </div>
  );
}

const ADS: { text: string; red: boolean; why: string }[] = [
  {
    text: "« Gagnez 20 % PAR MOIS, rendement garanti et sans aucun risque ! Plus que 3 places, décidez aujourd'hui. »",
    red: true,
    why: "Un rendement élevé s'accompagne toujours d'un risque élevé. « Garanti », « sans risque » et l'urgence artificielle sont des marqueurs classiques d'arnaque.",
  },
  {
    text: "Message privé d'un inconnu : « Envoie-moi 200 € en crypto, je te les rends doublés demain. »",
    red: true,
    why: "Aucune activité réelle ne double un capital en un jour. Contact non sollicité + demande de virement = fraude très probable.",
  },
  {
    text: "Un fonds géré par une société agréée : documents d'information officiels, frais indiqués, mention « le capital n'est pas garanti ; les performances passées ne préjugent pas des performances futures ».",
    red: false,
    why: "Plutôt rassurant sur la transparence (information claire, risque annoncé). Cela ne signifie PAS que le produit est adapté ou bon pour toi : il faut encore le comprendre et vérifier l'agrément.",
  },
  {
    text: "« Rejoins notre club ! Tu gagnes surtout en faisant entrer des amis, qui paient eux aussi un droit d'entrée. »",
    red: true,
    why: "Les gains proviennent de l'argent des nouveaux entrants, pas d'une activité réelle : c'est le schéma pyramidal (Ponzi), qui finit forcément par s'effondrer.",
  },
  {
    text: "Une banque présente un livret avec un taux annoncé, un plafond de dépôt, des conditions écrites et la garantie légale des dépôts.",
    red: false,
    why: "Conditions claires, risque faible sur le capital. Mais n'oublie pas le risque d'inflation : le taux réel peut être négatif (module 3).",
  },
  {
    text: "Formation à 997 € : « Je transforme 500 € en 50 000 € en un mois, voici mes captures d'écran de résultats. »",
    red: true,
    why: "Des captures d'écran sont faciles à falsifier, les promesses sont irréalistes, et le vrai revenu est la vente de la formation. Méfiance !",
  },
];

function Scam() {
  const [ans, setAns] = useState<Record<number, boolean>>({});
  const score = ADS.reduce((s, a, i) => s + (ans[i] === a.red ? 1 : 0), 0);
  const done = Object.keys(ans).length === ADS.length;
  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-600">Pour chaque annonce fictive, indique si elle contient des signaux d'alerte. La correction apparaît juste après.</p>
      {ADS.map((a, i) => {
        const r = ans[i];
        return (
          <div key={i} className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-sm italic text-slate-800">{a.text}</p>
            {r === undefined ? (
              <div className="mt-3 flex gap-2">
                <Button variant="outline" onClick={() => setAns({ ...ans, [i]: true })}>🚩 Suspect</Button>
                <Button variant="outline" onClick={() => setAns({ ...ans, [i]: false })}>🙂 Plutôt plausible</Button>
              </div>
            ) : (
              <div className={cn("mt-3 rounded-lg p-3 text-sm", r === a.red ? "bg-emerald-50 text-emerald-900" : "bg-rose-50 text-rose-900")}>
                <p className="font-bold">
                  {r === a.red ? "✓ Bien vu." : "✗ Pas tout à fait."} Verdict : {a.red ? "suspect 🚩" : "plutôt plausible 🙂"}
                </p>
                <p className="mt-1 text-slate-700">{a.why}</p>
              </div>
            )}
          </div>
        );
      })}
      <div className="flex items-center justify-between">
        {done ? (
          <p className="font-bold text-slate-900">
            Score : {score} / {ADS.length}
          </p>
        ) : (
          <span />
        )}
        <Button variant="outline" onClick={() => setAns({})}>
          Recommencer
        </Button>
      </div>
    </div>
  );
}

function Lab() {
  return (
    <div className="space-y-12">
      <Section kicker="Atelier 1" title="Simulateur d'avenirs possibles">
        <Card><Simulator /></Card>
      </Section>
      <Section kicker="Atelier 2" title="La diversification en action">
        <Card><Diversification /></Card>
      </Section>
      <Section kicker="Atelier 3" title="Mises en situation : quels réflexes ?">
        <Card><Scenarios /></Card>
      </Section>
      <Section kicker="Atelier 4" title="Détecteur d'arnaques">
        <Card><Scam /></Card>
      </Section>
    </div>
  );
}

const questions: Question[] = [
  {
    id: "r1",
    q: "En finance, le « risque » désigne surtout…",
    options: ["Uniquement la probabilité de tout perdre", "L'incertitude du résultat : il peut s'écarter de ce qui était attendu, à la hausse comme à la baisse", "Le taux d'intérêt d'un livret", "Le montant des frais bancaires"],
    answer: 1,
    explain: "Le risque mesure la dispersion possible des résultats. Un actif très volatil peut rapporter beaucoup… ou faire perdre beaucoup.",
  },
  {
    id: "r2",
    q: "Quelle est la relation générale entre rendement espéré et risque ?",
    options: ["Plus de risque garantit plus de gain", "Un rendement espéré plus élevé s'accompagne généralement d'un risque plus élevé, sans aucune garantie de gain", "Risque et rendement n'ont aucun lien", "Le risque baisse quand le rendement monte"],
    answer: 1,
    explain: "Prendre plus de risque ne fait que rendre possible un rendement plus élevé (en moyenne) ; le résultat réel peut être très mauvais.",
  },
  {
    id: "r3",
    q: "La diversification permet surtout de…",
    options: ["Supprimer tout risque", "Réduire le risque propre à chaque actif, sans supprimer le risque de marché commun à tous", "Garantir un rendement positif", "Éviter l'inflation"],
    answer: 1,
    explain: "Diversifier atténue les risques spécifiques (faillite d'une entreprise) mais pas les chocs qui touchent tous les marchés à la fois (2008, 2020, 2022).",
  },
  {
    id: "r4",
    q: "On te propose « 20 % par mois, garanti et sans risque ». Quelle est la meilleure analyse ?",
    options: ["C'est une offre exceptionnelle à saisir", "Un signal d'alerte majeur : rendement irréaliste, « garanti » et pression : probable arnaque (type pyramide de Ponzi)", "C'est normal pour les jeunes investisseurs", "C'est plausible si la banque est connue"],
    answer: 1,
    explain: "À 20 % par mois, un capital serait multiplié par près de 9 en un an. Aucun placement légitime ne peut le garantir.",
  },
  {
    id: "r5",
    q: "Avec un rendement espéré positif, que se passe-t-il généralement quand l'horizon s'allonge ?",
    options: ["La probabilité de perte finale diminue, mais ne devient jamais nulle", "La perte devient impossible", "La probabilité de perte augmente toujours", "Rien ne change"],
    answer: 0,
    explain: "Le temps lisse une partie des aléas, mais les crises longues (1929, Japon 1989) montrent que de lourdes pertes durables restent possibles.",
  },
  {
    id: "r6",
    q: "L'« aversion à la perte » désigne le fait de…",
    options: ["Détester prendre des décisions", "Ressentir une perte plus intensément qu'un gain de même montant", "Refuser tout emprunt", "Ne jamais regarder ses comptes"],
    answer: 1,
    explain: "Ce biais explique pourquoi on vend parfois dans la panique, ou à l'inverse pourquoi on garde trop longtemps un actif perdant.",
  },
  {
    id: "r7",
    q: "Un placement perd 50 %. Quel gain faut-il pour revenir au point de départ ?",
    options: ["+50 %", "+75 %", "+100 %", "+200 %"],
    answer: 2,
    explain: "100 € → 50 € : pour revenir à 100 €, il faut doubler, soit +100 %.",
  },
  {
    id: "r8",
    q: "Un épargnant garde 1 000 € en liquide, sans aucun rendement, pendant 10 ans avec 2 % d'inflation par an. Quel risque principal court-il ?",
    options: ["Aucun risque", "Le risque d'inflation : son pouvoir d'achat diminue", "Le risque de krach boursier", "Le risque de change"],
    answer: 1,
    explain: "Aucun placement n'est sans risque : ici, l'argent ne baisse pas en euros mais achète moins de choses (≈ 820 € de pouvoir d'achat actuel après 10 ans).",
  },
];

export default function Risques() {
  return <ModuleShell id="risques" lesson={<Lesson />} lab={<Lab />} questions={questions} />;
}

export const risquesQuestions = questions;
