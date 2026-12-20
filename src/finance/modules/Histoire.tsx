import { useState } from "react";
import { ModuleShell } from "../components/ModuleShell";
import { Button, Callout, Card, Chip, Section, Slider, Stat } from "../components/ui";
import { HBar } from "../components/Charts";
import { eur, num } from "../utils/format";
import { cn } from "../utils/cn";
import type { Question } from "../types";

type Ev = {
  year: string;
  title: string;
  tag: "Origine" | "Bulle" | "Krach" | "Crise" | "Choc";
  summary: string;
  mechanics: string[];
  lesson: string;
  stat?: { label: string; value: string };
};

const TAG_STYLE: Record<Ev["tag"], string> = {
  Origine: "bg-sky-100 text-sky-800 border-sky-300",
  Bulle: "bg-amber-100 text-amber-800 border-amber-300",
  Krach: "bg-rose-100 text-rose-800 border-rose-300",
  Crise: "bg-purple-100 text-purple-800 border-purple-300",
  Choc: "bg-slate-200 text-slate-800 border-slate-300",
};

const EVENTS: Ev[] = [
  {
    year: "1602",
    title: "La VOC et la première bourse moderne",
    tag: "Origine",
    summary:
      "À Amsterdam, la Compagnie néerlandaise des Indes orientales (VOC) émet des actions que le public peut acheter et revendre. Un marché de titres se met à fonctionner de façon régulière.",
    mechanics: ["Le commerce lointain est risqué et coûteux : on répartit le risque entre de nombreux actionnaires", "Les actions peuvent être revendues : naissance d'un marché secondaire", "Apparition de la spéculation et des premières manipulations de cours"],
    lesson: "Les marchés servent à financer des projets en partageant les risques — et dès l'origine, ils attirent aussi la spéculation.",
  },
  {
    year: "1637",
    title: "La tulipomanie",
    tag: "Bulle",
    summary:
      "Aux Pays-Bas, le prix de certains bulbes de tulipes rares s'envole pendant l'hiver 1636-1637, puis s'effondre en février 1637. Les historiens débattent de l'ampleur réelle des dégâts économiques.",
    mechanics: ["Engouement collectif pour un objet rare", "Contrats à terme sur des bulbes : on achète pour revendre plus cher, pas pour planter", "Dès que les acheteurs manquent, les prix s'effondrent"],
    lesson: "Un prix qui monte parce que d'autres espèrent le voir monter (et non pour l'usage du bien) est un signal de prudence. Attention aussi aux récits trop simplifiés de l'histoire.",
  },
  {
    year: "1720",
    title: "Système de Law et South Sea Bubble",
    tag: "Bulle",
    summary:
      "En France, John Law associe banque, papier-monnaie et Compagnie du Mississippi ; l'action est multipliée par environ 20 en 1719. En Grande-Bretagne, la South Sea Company connaît le même scénario. Les deux s'effondrent en 1720.",
    mechanics: ["Promesses de profits énormes sur des territoires lointains", "Crédit facile et monnaie créée pour acheter des actions", "Perte de confiance : tout le monde veut vendre en même temps"],
    lesson: "Même un esprit brillant peut se faire piéger : le physicien Isaac Newton aurait perdu beaucoup d'argent dans la South Sea. L'intelligence ne protège pas de l'effet de foule.",
    stat: { label: "Hausse de l'action Mississippi en 1719", value: "≈ ×20" },
  },
  {
    year: "1929",
    title: "Le krach de Wall Street",
    tag: "Krach",
    summary:
      "Après une décennie de hausse, la Bourse de New York s'effondre en octobre 1929. Les banques font faillite, le crédit se contracte : c'est le début de la Grande Dépression.",
    mechanics: ["Achats d'actions à crédit (« sur marge ») très répandus", "Valorisations élevées et spéculation de masse", "Faillites bancaires en chaîne, chômage massif, repli du commerce mondial"],
    lesson: "Le levier (acheter avec de l'argent emprunté) amplifie gains et pertes. Après la crise, de nouvelles règles ont été créées : régulation boursière (SEC) et garantie des dépôts aux États-Unis.",
    stat: { label: "Baisse du Dow Jones (1929-1932)", value: "≈ −89 %" },
  },
  {
    year: "1973",
    title: "Choc pétrolier et stagflation",
    tag: "Choc",
    summary:
      "L'embargo pétrolier de 1973 fait fortement monter le prix du pétrole. Les économies occidentales connaissent à la fois inflation élevée et croissance faible : la stagflation.",
    mechanics: ["Hausse brutale du coût de l'énergie", "Inflation à deux chiffres, chômage en hausse", "Les actions comme les obligations souffrent ; l'épargne à taux faible perd du pouvoir d'achat"],
    lesson: "L'inflation peut détruire du pouvoir d'achat même quand le capital semble « en sécurité » : lien direct avec le module 3.",
    stat: { label: "Baisse du S&P 500 (1973-1974)", value: "≈ −48 %" },
  },
  {
    year: "1987",
    title: "Le lundi noir",
    tag: "Krach",
    summary:
      "Le 19 octobre 1987, le Dow Jones perd plus de 22 % en une seule séance, le plus gros recul quotidien de son histoire. La baisse se propage à toutes les places mondiales.",
    mechanics: ["Ventes automatisées en cascade (stratégies informatiques)", "Mouvement de panique, ordres de vente massifs", "Sans choc économique majeur à l'origine"],
    lesson: "Des mécanismes de marché peuvent amplifier une baisse. Depuis, des « coupe-circuits » suspendent la cotation en cas de chute trop rapide. Le marché américain a retrouvé son sommet en 2 ans environ.",
    stat: { label: "Baisse du Dow en une séance", value: "≈ −22,6 %" },
  },
  {
    year: "1989",
    title: "La bulle japonaise",
    tag: "Bulle",
    summary:
      "À la fin des années 1980, actions et immobilier explosent au Japon. L'indice Nikkei atteint un record fin 1989, puis chute pendant des années. Il n'a retrouvé ce sommet qu'en 2024.",
    mechanics: ["Crédit abondant et taux bas", "Prix de l'immobilier et des actions très déconnectés des revenus et profits", "Éclatement, puis des années de croissance faible"],
    lesson: "Un marché peut mettre des décennies à retrouver son sommet. Dépendre d'un seul pays, d'un seul secteur ou d'un seul moment d'achat est risqué : d'où la diversification.",
    stat: { label: "Durée pour retrouver le sommet du Nikkei", value: "≈ 34 ans" },
  },
  {
    year: "2000",
    title: "La bulle internet",
    tag: "Bulle",
    summary:
      "Fin des années 1990, l'arrivée d'internet suscite un enthousiasme énorme. Des entreprises sans profits atteignent des valorisations immenses. L'indice Nasdaq culmine en mars 2000 puis perd près de 80 % en deux ans et demi.",
    mechanics: ["Technologie réellement révolutionnaire, mais valorisations excessives", "« Cette fois c'est différent » : on ignore les profits", "Les entreprises sans modèle viable disparaissent ; certaines autres deviennent des géantes"],
    lesson: "Une innovation peut être vraie et le prix d'un titre quand même trop élevé : il faut distinguer la qualité d'une idée du prix payé.",
    stat: { label: "Baisse du Nasdaq (2000-2002)", value: "≈ −78 %" },
  },
  {
    year: "2008",
    title: "La crise des subprimes",
    tag: "Crise",
    summary:
      "Aux États-Unis, des crédits immobiliers accordés à des ménages fragiles (subprimes) sont transformés en produits financiers vendus dans le monde entier. Quand les défauts augmentent, la faillite de la banque Lehman Brothers (septembre 2008) provoque une panique mondiale.",
    mechanics: ["Crédits risqués empaquetés puis revendus (titrisation) : le risque devient opaque", "Banques très endettées, confiance qui disparaît", "Crise du crédit, récession mondiale, interventions massives des États et banques centrales"],
    lesson: "Quand personne ne comprend le risque d'un produit complexe, il est probablement mal mesuré. La finance est interconnectée : un problème local peut devenir mondial.",
    stat: { label: "Baisse du S&P 500 (2007-2009)", value: "≈ −57 %" },
  },
  {
    year: "2020",
    title: "Le krach Covid",
    tag: "Krach",
    summary:
      "En février-mars 2020, l'arrêt brutal de l'économie mondiale provoque la chute boursière la plus rapide de l'histoire (−34 % en un peu plus d'un mois). Soutenus par des aides massives, les marchés rebondissent en quelques mois.",
    mechanics: ["Choc externe imprévisible (pandémie)", "Panique puis intervention rapide des États et banques centrales", "Rebond très rapide, mais beaucoup de personnes avaient déjà vendu au plus bas"],
    lesson: "Les baisses peuvent être très rapides et les rebonds aussi. Réagir à la panique en vendant au plus bas transforme une perte temporaire en perte réelle — mais le rebond n'est pas garanti (cf. 1929, 1989).",
    stat: { label: "Baisse du S&P 500 (fév-mars 2020)", value: "≈ −34 %" },
  },
  {
    year: "2022",
    title: "Inflation et hausse des taux",
    tag: "Choc",
    summary:
      "L'inflation forte pousse les banques centrales à relever rapidement leurs taux directeurs. Actions et obligations baissent en même temps — chose rare.",
    mechanics: ["Énergie et perturbations d'approvisionnement font monter les prix", "Hausse des taux : les obligations existantes perdent de la valeur", "Les entreprises très valorisées sont pénalisées"],
    lesson: "La diversification réduit le risque mais ne l'élimine pas : en 2022, plusieurs types d'actifs ont baissé simultanément.",
    stat: { label: "Baisse du S&P 500 (2022)", value: "≈ −25 %" },
  },
];

function Timeline() {
  const [sel, setSel] = useState(3);
  const ev = EVENTS[sel];
  return (
    <div className="space-y-4">
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-2">
        {EVENTS.map((e, i) => (
          <button
            key={e.year + e.title}
            type="button"
            onClick={() => setSel(i)}
            className={cn(
              "shrink-0 rounded-xl border-2 px-3.5 py-2 text-left transition",
              sel === i ? "border-amber-500 bg-amber-50 shadow" : "border-slate-200 bg-white hover:border-amber-300"
            )}
          >
            <p className="text-lg font-extrabold tabular-nums text-slate-900">{e.year}</p>
            <p className={cn("mt-0.5 inline-block rounded-full border px-1.5 text-[10px] font-bold", TAG_STYLE[e.tag])}>{e.tag}</p>
          </button>
        ))}
      </div>
      <Card className="border-amber-200">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-3xl font-extrabold tabular-nums text-amber-600">{ev.year}</span>
          <span className={cn("rounded-full border px-2 py-0.5 text-xs font-bold", TAG_STYLE[ev.tag])}>{ev.tag}</span>
        </div>
        <h3 className="mt-1 text-xl font-bold text-slate-900">{ev.title}</h3>
        <p className="mt-2 leading-relaxed text-slate-700">{ev.summary}</p>
        <div className="mt-4 grid gap-4 md:grid-cols-[1.4fr_1fr]">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Mécanismes</p>
            <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm text-slate-700">
              {ev.mechanics.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          </div>
          {ev.stat && (
            <Stat label={ev.stat.label} value={ev.stat.value} tone="bad" sub="ordre de grandeur arrondi" />
          )}
        </div>
        <Callout type="key" title="La leçon à retenir">
          <p>{ev.lesson}</p>
        </Callout>
        <div className="mt-4 flex justify-between">
          <Button variant="ghost" disabled={sel === 0} onClick={() => setSel(sel - 1)}>
            ← Précédent
          </Button>
          <Button variant="ghost" disabled={sel === EVENTS.length - 1} onClick={() => setSel(sel + 1)}>
            Suivant →
          </Button>
        </div>
      </Card>
    </div>
  );
}

function Lesson() {
  return (
    <div className="space-y-12">
      <Section kicker="Contexte" title="Un marché, c'est quoi ? Et pourquoi étudier son histoire ?">
        <p className="leading-relaxed text-slate-700">
          Un <strong>marché financier</strong> met en relation ceux qui ont besoin de financement (entreprises, États) et ceux qui
          peuvent prêter ou investir. Les prix s'y forment par l'<strong>offre et la demande</strong>, donc par les
          anticipations — et les émotions — de millions de personnes.
        </p>
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <p className="text-2xl" aria-hidden>🐂</p>
            <h3 className="mt-1 font-bold">Marché haussier (bull)</h3>
            <p className="mt-1 text-sm text-slate-600">Période de hausse durable des cours, souvent portée par la confiance.</p>
          </Card>
          <Card>
            <p className="text-2xl" aria-hidden>🐻</p>
            <h3 className="mt-1 font-bold">Marché baissier (bear)</h3>
            <p className="mt-1 text-sm text-slate-600">Par convention, baisse d'au moins 20 % depuis un sommet récent.</p>
          </Card>
          <Card>
            <p className="text-2xl" aria-hidden>🔄</p>
            <h3 className="mt-1 font-bold">Cycles</h3>
            <p className="mt-1 text-sm text-slate-600">Les phases de hausse et de baisse alternent, mais sans calendrier prévisible.</p>
          </Card>
        </div>
        <Callout type="key" title="Ce que l'histoire enseigne (et ce qu'elle n'enseigne pas)">
          <p>
            Les crises se ressemblent par leurs <strong>mécanismes</strong> (euphorie, dette, panique) mais jamais par leur{" "}
            <strong>date</strong> ni leur forme exacte. L'histoire n'est pas une boule de cristal : elle sert à reconnaître des
            comportements, pas à prédire.
          </p>
        </Callout>
      </Section>

      <Section kicker="Frise interactive" title="Quatre siècles de marchés en 11 étapes">
        <Timeline />
      </Section>

      <Section kicker="Fil rouge" title="Ce qui revient toujours">
        <div className="grid gap-4 md:grid-cols-2">
          {[
            ["Euphorie, puis panique", "Les prix dépassent la raison quand tout le monde est optimiste, puis chutent quand tout le monde veut sortir."],
            ["Dette et levier", "Emprunter pour spéculer amplifie les gains… et surtout les pertes (1929, 2008)."],
            ["Produits complexes", "Ce qu'on ne comprend pas est souvent plus risqué qu'il n'y paraît (2008)."],
            ["Le rebond n'est pas automatique", "Certains marchés remontent en quelques mois, d'autres en plusieurs décennies (Japon)."],
          ].map(([t, d]) => (
            <Card key={t}>
              <h3 className="font-bold text-slate-900">{t}</h3>
              <p className="mt-1 text-sm text-slate-600">{d}</p>
            </Card>
          ))}
        </div>
      </Section>
    </div>
  );
}

/* ------------------------------ Laboratoire ------------------------------ */

const DD = [
  { name: "Krach de 1929 — Dow Jones", dd: 89, rec: 25 },
  { name: "Bulle japonaise 1989 — Nikkei 225", dd: 82, rec: 34 },
  { name: "Bulle internet 2000 — Nasdaq", dd: 78, rec: 15 },
  { name: "Subprimes 2007 — S&P 500", dd: 57, rec: 5.5 },
  { name: "Choc pétrolier 1973 — S&P 500", dd: 48, rec: 7.5 },
  { name: "Lundi noir 1987 — S&P 500", dd: 34, rec: 2 },
  { name: "Covid 2020 — S&P 500", dd: 34, rec: 0.5 },
  { name: "Inflation et taux 2022 — S&P 500", dd: 25, rec: 2 },
];

function Drawdowns() {
  const [metric, setMetric] = useState<"dd" | "rec">("dd");
  const [idx, setIdx] = useState(3);
  const [amount, setAmount] = useState(1000);
  const sel = DD[idx];
  const left = amount * (1 - sel.dd / 100);
  const needed = (sel.dd / (100 - sel.dd)) * 100;
  const sorted = [...DD].sort((a, b) => b[metric] - a[metric]);
  const max = Math.max(...DD.map((d) => d[metric]));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        <Chip active={metric === "dd"} onClick={() => setMetric("dd")} activeClass="bg-amber-600 text-white border-amber-600">
          📉 Ampleur de la chute
        </Chip>
        <Chip active={metric === "rec"} onClick={() => setMetric("rec")} activeClass="bg-amber-600 text-white border-amber-600">
          ⏱️ Temps pour retrouver le sommet
        </Chip>
      </div>
      <div className="space-y-3.5">
        {sorted.map((d) => (
          <HBar
            key={d.name}
            label={d.name}
            value={d[metric]}
            max={max}
            color={metric === "dd" ? "#e11d48" : "#d97706"}
            display={metric === "dd" ? `−${d.dd} %` : d.rec < 1 ? `≈ ${Math.round(d.rec * 12)} mois` : `≈ ${num(d.rec, d.rec % 1 ? 1 : 0)} ans`}
          />
        ))}
      </div>
      <p className="text-xs text-slate-500">
        Valeurs approximatives et arrondies, calculées sur les niveaux nominaux des indices (hors dividendes et hors inflation), entre le
        sommet et le point bas. Ne sont qu'un support pédagogique : vérifie les sources pour des chiffres précis.
      </p>

      <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-5">
        <h4 className="font-bold text-slate-900">🧮 Pourquoi les pertes sont si difficiles à rattraper</h4>
        <p className="mt-1 text-sm text-slate-600">Choisis une crise et une somme fictive :</p>
        <div className="mt-3 grid gap-4 md:grid-cols-2">
          <div className="space-y-4">
            <select
              value={idx}
              onChange={(e) => setIdx(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
              aria-label="Choisir une crise"
            >
              {DD.map((d, i) => (
                <option key={d.name} value={i}>
                  {d.name}
                </option>
              ))}
            </select>
            <Slider label="Somme fictive investie" value={amount} min={100} max={5000} step={100} onChange={setAmount} format={eur} accent="accent-amber-600" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Stat label="Au plus bas" value={eur(left)} sub={`${eur(amount - left)} de perte latente`} tone="bad" />
            <Stat label="Hausse nécessaire pour revenir à l'équilibre" value={`+${num(needed, 0)} %`} tone="accent" />
          </div>
        </div>
        <p className="mt-3 text-sm text-slate-700">
          Une perte de <strong>{sel.dd} %</strong> exige un gain de <strong>{num(needed, 0)} %</strong> pour revenir au point de départ. Les
          maths sont asymétriques : −50 % puis +50 % ne ramène pas à 100 mais à 75.
        </p>
      </div>
    </div>
  );
}

const PHASES = [
  {
    name: "1. Déplacement",
    from: 30,
    to: 130,
    text: "Un événement change les perspectives : innovation (internet, nouveau territoire à exploiter), baisse des taux, nouvelle règle. Les premiers investisseurs avisés se positionnent.",
    hear: "« C'est une vraie opportunité, et peu de gens l'ont vue. »",
  },
  {
    name: "2. Boom",
    from: 130,
    to: 300,
    text: "Les prix montent, les médias en parlent, le crédit se fait plus facile. Les gains attirent de nouveaux acheteurs, qui font monter les prix davantage.",
    hear: "« Mon voisin a déjà doublé sa mise. »",
  },
  {
    name: "3. Euphorie",
    from: 300,
    to: 400,
    text: "Les prix dépassent largement toute valeur raisonnable. On achète parce que ça monte. Les critiques sont traités de rabat-joie, les mises en garde ignorées.",
    hear: "« Cette fois, c'est différent ! » · « Ça ne peut que monter. »",
  },
  {
    name: "4. Prises de bénéfices",
    from: 400,
    to: 470,
    text: "Les investisseurs les mieux informés vendent. Les prix hésitent, avec des rebonds trompeurs. Certains y voient encore « une simple pause ».",
    hear: "« Ce n'est qu'une correction, j'attends que ça remonte. »",
  },
  {
    name: "5. Panique",
    from: 470,
    to: 610,
    text: "Les prix chutent, les emprunteurs doivent vendre pour rembourser, la confiance disparaît. Tout le monde veut sortir en même temps : la baisse s'accélère.",
    hear: "« Je vends tout, peu importe le prix ! »",
  },
];

function Bubble() {
  const [p, setP] = useState(0);
  const ph = PHASES[p];
  return (
    <div className="space-y-4">
      <svg viewBox="0 0 640 270" className="h-auto w-full" role="img" aria-label="Courbe d'une bulle spéculative">
        {PHASES.map((x, i) => (
          <g key={x.name} onClick={() => setP(i)} className="cursor-pointer">
            <rect x={x.from} y={10} width={x.to - x.from} height={220} fill={i === p ? "#fef3c7" : "transparent"} stroke={i === p ? "#f59e0b" : "none"} rx={6} />
            <text x={(x.from + x.to) / 2} y={252} textAnchor="middle" fontSize={11} fontWeight={i === p ? 700 : 500} fill={i === p ? "#b45309" : "#64748b"}>
              {x.name.split(". ")[0]}
            </text>
          </g>
        ))}
        <line x1={30} x2={610} y1={170} y2={170} stroke="#0ea5e9" strokeDasharray="5 5" />
        <text x={36} y={186} fontSize={10.5} fill="#0369a1">valeur « raisonnable » (fondamentale)</text>
        <path
          d="M30,200 C80,198 100,190 130,178 S230,125 300,100 S370,32 400,26 S440,42 470,62 S520,160 610,232"
          fill="none"
          stroke="#d97706"
          strokeWidth={4}
          strokeLinecap="round"
        />
        <text x={330} y={20} fontSize={11} fill="#92400e" fontWeight={600}>sommet</text>
        <text x={602} y={222} fontSize={11} fill="#9f1239" textAnchor="end" fontWeight={600}>chute</text>
      </svg>
      <div className="flex flex-wrap gap-2">
        {PHASES.map((x, i) => (
          <Chip key={x.name} active={p === i} onClick={() => setP(i)} activeClass="bg-amber-600 text-white border-amber-600">
            {x.name}
          </Chip>
        ))}
      </div>
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
        <h4 className="text-lg font-bold text-amber-900">{ph.name}</h4>
        <p className="mt-1 leading-relaxed text-slate-700">{ph.text}</p>
        <p className="mt-3 rounded-lg bg-white p-3 text-sm italic text-slate-700">💬 Ce qu'on entend : {ph.hear}</p>
      </div>
      <div className="flex justify-between">
        <Button variant="outline" disabled={p === 0} onClick={() => setP(p - 1)}>
          ← Phase précédente
        </Button>
        <Button variant="outline" disabled={p === PHASES.length - 1} onClick={() => setP(p + 1)}>
          Phase suivante →
        </Button>
      </div>
      <p className="text-xs text-slate-500">
        Modèle simplifié inspiré des travaux de Hyman Minsky et Charles Kindleberger. En pratique, il est difficile (voire impossible)
        de savoir en temps réel dans quelle phase on se trouve : ce schéma sert à comprendre, pas à prévoir.
      </p>
    </div>
  );
}

function Lab() {
  return (
    <div className="space-y-12">
      <Section kicker="Atelier 1" title="Chutes spectaculaires… et remontées très inégales">
        <Card><Drawdowns /></Card>
      </Section>
      <Section kicker="Atelier 2" title="Anatomie d'une bulle spéculative">
        <Card><Bubble /></Card>
      </Section>
      <Callout type="info" title="Pour réfléchir">
        <p>
          Imagine que tu es en phase d'« euphorie » : quels signaux pourraient t'alerter ? Et en phase de « panique » : qu'est-ce qui
          pourrait t'aider à ne pas décider sous le coup de l'émotion ? Discute-en avec ta classe.
        </p>
      </Callout>
    </div>
  );
}

const questions: Question[] = [
  {
    id: "h1",
    q: "Quelle société est considérée comme l'une des premières à avoir émis des actions négociables auprès du public (1602) ?",
    options: ["La Banque de France", "La Compagnie néerlandaise des Indes orientales (VOC)", "Ford Motor Company", "La Société Générale"],
    answer: 1,
    explain: "La VOC, à Amsterdam, a ouvert son capital à de nombreux actionnaires et ses actions pouvaient être revendues : un jalon de la bourse moderne.",
  },
  {
    id: "h2",
    q: "Quel point commun trouve-t-on dans la tulipomanie, le système de Law et la bulle internet ?",
    options: [
      "Ils ont tous été provoqués par une guerre",
      "Un enthousiasme collectif fait monter les prix bien au-delà de la valeur raisonnable, avant un retournement brutal",
      "Ils n'ont touché que des investisseurs étrangers",
      "Ils ont été causés par l'inflation",
    ],
    answer: 1,
    explain: "Ce sont des bulles : euphorie, crédit facile, récits du type « cette fois c'est différent », puis perte de confiance et chute.",
  },
  {
    id: "h3",
    q: "Le krach de 1929 a été suivi par…",
    options: ["Une période de forte inflation et de plein-emploi", "La Grande Dépression : faillites bancaires et chômage massif", "Une hausse immédiate des marchés", "L'invention de la monnaie papier"],
    answer: 1,
    explain: "Le krach, combiné à la fragilité bancaire et à la contraction du crédit, a plongé l'économie mondiale dans une longue dépression.",
  },
  {
    id: "h4",
    q: "Le Nikkei japonais a atteint un record fin 1989. Quand a-t-il retrouvé ce niveau ?",
    options: ["Dès 1995", "Vers 2005", "Vers 2015", "En 2024, environ 34 ans plus tard"],
    answer: 3,
    explain: "Cet exemple montre que le rebond n'est pas garanti à court terme : un marché peut mettre plusieurs décennies à retrouver son sommet, d'où l'intérêt de se méfier des bulles et de diversifier.",
  },
  {
    id: "h5",
    q: "Qu'est-ce qui a déclenché la crise mondiale de 2008 ?",
    options: ["La découverte d'un nouveau gisement de pétrole", "L'effondrement du marché des crédits immobiliers américains risqués (subprimes), puis la faillite de Lehman Brothers", "Un choc sur le prix du blé", "L'adoption de l'euro"],
    answer: 1,
    explain: "Des crédits risqués avaient été transformés en produits financiers vendus dans le monde entier. Quand les défauts ont augmenté, la confiance entre banques a disparu.",
  },
  {
    id: "h6",
    q: "Une perte de 50 % sur un placement nécessite, pour revenir au point de départ, un gain de…",
    options: ["50 %", "75 %", "100 %", "150 %"],
    answer: 2,
    explain: "100 € qui perdent 50 % deviennent 50 €. Pour revenir à 100 €, il faut doubler : +100 %. Plus la chute est forte, plus la remontée requise est grande.",
  },
  {
    id: "h7",
    q: "Que montre l'exemple du krach du Covid (2020), comparé à 1929 ?",
    options: [
      "Les marchés remontent toujours en quelques mois",
      "Les baisses sont toujours lentes",
      "Les baisses peuvent être très rapides, et la remontée parfois rapide (2020) mais parfois très longue (1929) : rien n'est garanti",
      "Il faut toujours vendre dès que les prix baissent",
    ],
    answer: 2,
    explain: "Le rebond de 2020 fut rapide, mais les 25 ans nécessaires au Dow Jones pour retrouver son sommet de 1929 rappellent qu'aucun scénario n'est assuré.",
  },
];

export default function Histoire() {
  return <ModuleShell id="histoire" lesson={<Lesson />} lab={<Lab />} questions={questions} />;
}

export const histoireQuestions = questions;
