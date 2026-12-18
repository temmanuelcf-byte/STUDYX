export const V = "math-09",
  F = "math-11",
  A = "pc-04",
  Q = "math-06";
export const modes = [
  "Cours",
  "Explication",
  "Exercice",
  "Correction",
  "Socratique",
  "Express",
  "Préparation",
  "Expert",
];
export const styles = [
  "Visuel",
  "Concis",
  "Bienveillant",
  "Exigeant",
  "Interactif",
];
export const pair = ([x, y]) => "(" + x + " ; " + y + ")";
export const diff = ([x, y, u, v]) => [u - x, v - y];
export const num = (n) => (n < 0 ? "(" + n + ")" : String(n));
export const plus = (n) => (n > 0 ? "+" + n : String(n));
export const norm = (s) =>
  String(s)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
export function wrap(str, width) {
  const lines = [];
  for (const token of String(str).split(/\s+/)) {
    let w = token;
    while (w.length > width) {
      lines.push(w.slice(0, width));
      w = w.slice(width);
    }
    if (lines.length && lines.at(-1).length + w.length < width)
      lines[lines.length - 1] += " " + w;
    else lines.push(w);
  }
  return lines;
}
export function question(l, index, points, hard = false) {
  const n = index % 17,
    negative = hard || index % 2;
  if (l.id === V) {
    const p =
      index === 0 && !hard
        ? [1, 1, 5, 4]
        : [
            negative ? 6 : 1,
            2 + (n % 4),
            negative ? 1 + (n % 4) : 4 + (n % 3),
            1 + ((n + 3) % 5),
          ];
    return {
      p,
      prompt: "Calcule les coordonnées de AB à partir des deux points.",
      hint: "Soustrais le départ à l’arrivée sur chaque axe.",
      answer: pair(diff(p)),
      why: pair([p[2] + " − " + p[0], p[3] + " − " + p[1]]),
    };
  }
  if (l.id === F) {
    const m = (negative ? -1 : 1) * ((n % 3) + 1),
      b = (n % 4) + 1,
      x = 2 + (n % 5);
    return {
      prompt: "f(x) = " + m + "x + " + b + " . Calcule f(" + x + ").",
      answer: String(m * x + b),
      why: m + " × " + x + " + " + b,
      hint: "Remplace x par " + x + " dans la formule.",
    };
  }
  if (l.id === Q) {
    const a = 2 + (n % 5),
      b = (n % 7) + 1,
      x = negative ? -2 - (n % 3) : 2 + (n % 4);
    return {
      prompt:
        "Résous " +
        a +
        "x + " +
        b +
        " = " +
        (a * x + b) +
        ". Donne la valeur de x.",
      answer: String(x),
      why: "(" + (a * x + b) + " − " + b + ") ÷ " + a,
      hint: "Retire " + b + " des deux côtés, puis divise par " + a + ".",
    };
  }
  if (l.id === A) {
    const z = 6 + (n % 9),
      a = 2 * z + (n % 2);
    return {
      prompt:
        "Un noyau possède " +
        a +
        " nucléons, dont " +
        z +
        " protons. Combien de neutrons contient-il ?",
      answer: String(a - z),
      why: a + " − " + z,
      hint: "Nombre de neutrons = nombre de nucléons − nombre de protons.",
    };
  }
  const list = l.notions.filter((t) => t.t && t.d),
    item = list[index % list.length] || { t: l.title, d: l.intro };
  const choices = [
    ...new Set([item.t, ...list.filter((t) => t.d !== item.d).map((t) => t.t)]),
  ].slice(0, 4);
  const offset = (index + 1) % choices.length;
  return {
    prompt: "Retrouve la notion · " + item.d,
    answer: item.t,
    hint: "Son nom commence par « " + item.t.slice(0, 1) + " ».",
    why: item.d,
    choices: hard ? [] : choices.slice(offset).concat(choices.slice(0, offset)),
  };
}
export function check(q, raw) {
  const a = norm(raw).replace(/−/g, "-").replace(/\s/g, "");
  if (q.p) {
    const m = a.match(/^\(?([+-]?\d+)[;,]([+-]?\d+)\)?$/);
    const [x, y] = diff(q.p);
    if (!m)
      return [
        false,
        "Écris les deux coordonnées séparées par un point-virgule.",
      ];
    if (+m[1] === -x && +m[2] === -y)
      return [
        false,
        "Tu as calculé BA. Inverse l’ordre des deux soustractions.",
      ];
    if (+m[1] !== x)
      return [
        false,
        "Reprends l’abscisse, en vert. Calcule " +
          q.p[2] +
          " − " +
          q.p[0] +
          ".",
      ];
    if (+m[2] !== y)
      return [
        false,
        "La première coordonnée est juste. Reprends la verticale, " +
          q.p[3] +
          " − " +
          q.p[1] +
          ".",
      ];
    return [true, "Les deux déplacements sont exacts."];
  }
  const ok =
    norm(raw) === norm(q.answer) ||
    (/^[-+]?\d+$/.test(q.answer) &&
      /^([a-z]=)?[-+]?\d+([.,]0+)?$/.test(a) &&
      Number(a.replace(/^[a-z]=/, "").replace(",", ".")) === Number(q.answer));
  return [ok, ok ? "Exact !" : q.hint];
}
export function content(l, pts, unit = 0) {
  const [x, y, u, v] = pts,
    [a, b] = diff(pts);
  if (l.id === V)
    return {
      title: "Coordonnées d’un vecteur",
      names: [
        "Placer les points",
        "Tracer le vecteur",
        "Coordonnées",
        "À toi de jouer",
      ],
      body: [
        "A " +
          pair([x, y]) +
          " est le départ. B " +
          pair([u, v]) +
          " est l’arrivée. Déplace un point pour modifier le tracé.",
        "La flèche part de A et pointe vers B. Son sens compte. En échangeant les points, on change les signes.",
        "On part de A pour arriver en B. Pour chaque coordonnée, on calcule l’arrivée moins le départ.",
      ],
      alt:
        "Imagine un trajet sur un quadrillage. De A à B, tu te déplaces de " +
        Math.abs(a) +
        " case(s) " +
        (a < 0 ? "à gauche" : "à droite") +
        " et de " +
        Math.abs(b) +
        " case(s) " +
        (b < 0 ? "vers le bas" : "vers le haut") +
        ".",
      formula:
        "AB = " + pair([u + " − " + x, v + " − " + y]) + " = " + pair([a, b]),
    };
  const special = {
    [A]: [
      "L’atome de carbone 12",
      "Le numéro atomique Z = 6 indique que le noyau contient six protons. Le nombre de masse A = 12 compte les nucléons.",
      "Le noyau contient 12 − 6 = 6 neutrons. Un atome neutre possède autant d’électrons que de protons.",
      "Les six électrons se répartissent en deux couches, avec 2 sur la première et 4 sur la deuxième. Le dessin est schématique.",
      "N = A − Z = 12 − 6 = 6",
    ],
    [F]: [
      "Lire une droite",
      "La droite représente la fonction f(x) = 2x + 1. Pour x = 0, on obtient 1.",
      "Quand on avance de 1 vers la droite, on monte de 2. Le coefficient directeur vaut 2.",
      "Pour x = 2, on lit le point (2 ; 5). On vérifie en remplaçant x dans la formule.",
      "f(2) = 2 × 2 + 1 = 5",
    ],
    [Q]: [
      "Résoudre une équation",
      "Partons de 3x + 4 = 19. Les deux membres ont la même valeur.",
      "Soustrais 4 aux deux membres. Il reste 3x = 15.",
      "Divise chaque membre par 3. La solution est 5. On vérifie en remplaçant x.",
      "3 × 5 + 4 = 19",
    ],
  }[l.id];
  const item = l.notions[unit % l.notions.length] || {};
  const body = special
    ? special.slice(1, 4)
    : [
        l.intro,
        item.d || l.intro,
        String(
          l.examples?.[unit % l.examples.length] ||
            l.methods?.[0] ||
            l.notions[(unit + 1) % l.notions.length]?.d ||
            l.intro,
        ),
      ];
  return {
    title: special?.[0] || item.t || l.title,
    names: ["Découvrir", "Comprendre", "Appliquer", "À toi de jouer"],
    body,
    formula: special?.[4] || "",
    alt: body[2],
  };
}
