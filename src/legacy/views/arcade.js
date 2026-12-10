/* STUDYX — arcade : 4 jeux réels, contenu du programme, scores enregistrés localement */
import { h, ico, clear, esc, toast, modal, pad } from '../core/ui.js';
import { icon } from '../core/icons.js';
import { store } from '../core/store.js';
import { LESSONS } from '../data/index.js';
import { LEX_EN } from '../data/references.js';
import { pageHeader } from './common.js';

const VF_FACTS = [
  ['Le tableau périodique contient 118 éléments chimiques.', true],
  ['La vitesse de la lumière dans le vide est d’environ 3 × 10⁵ km/s.', true],
  ['La Terre tourne autour du Soleil en 24 heures.', false],
  ['Un atome est électriquement neutre.', true],
  ['Le discriminant Δ = b² − 4ac permet de connaître le nombre de solutions d’une équation du second degré.', true],
  ['La moyenne d’une série est toujours égale à sa médiane.', false],
  ['Le sang artériel est plus riche en dioxygène que le sang veineux.', true],
  ['La photosynthèse produit du dioxygène.', true],
  ['L’ADN est constitué de deux brins complémentaires.', true],
  ['Un gène correspond à une protéine complète.', false],
  ['La masse volumique de l’eau liquide est d’environ 1 kg/L.', true],
  ['Dans un triangle rectangle, le carré de l’hypoténuse est égal à la somme des carrés des deux autres côtés.', true],
  ['Le produit scalaire de deux vecteurs orthogonaux est nul.', true],
  ['Deux vecteurs colinéaires ont forcément la même norme.', false],
  ['Le PIB mesure la production de richesses d’un pays.', true],
  ['La socialisation primaire se déroule principalement durant l’enfance.', true],
  ['Une métaphore utilise un outil de comparaison explicite (comme, tel que).', false],
  ['Un oxymore associe deux termes contradictoires.', true],
  ['L’imparfait exprime une action ponctuelle et achevée.', false],
  ['Le présent de l’indicatif peut exprimer une vérité générale.', true],
  ['En anglais, « although » introduit une concession.', true],
  ['En chinois mandarin, il existe quatre tons principaux.', true],
  ['Une adresse IP identifie un appareil sur un réseau.', true],
  ['Le HTML est un langage de programmation à part entière.', false],
  ['La fréquence se mesure en hertz.', true],
  ['Une période plus grande correspond à une fréquence plus grande.', false],
  ['L’eau bout à 100 °C sous une pression de 1 bar.', true],
  ['Le glucose est un glucide.', true],
  ['Les roches sédimentaires se forment par refroidissement du magma.', false],
  ['La sélection naturelle nécessite une variabilité génétique.', true],
];

export function arcadeView() {
  const wrap = h('div', { class: 'view' });
  wrap.dataset.title = 'Arcade';
  wrap.appendChild(pageHeader({
    title: 'Arcade', iconName: 'gamepad',
    subtitle: 'Quatre jeux courts, entièrement hors ligne, alimentés par le contenu du programme. Les scores sont réels et enregistrés sur cet appareil.',
  }));
  const best = store.state.settings.arcadeBest || {};
  const games = [
    { id: 'sprint', title: 'Sprint de calcul', desc: '60 secondes, quatre opérations, difficulté croissante.', icon: 'zap', color: '#FF9F0A', run: sprintGame },
    { id: 'memory', title: 'Memory lexique', desc: 'Associe les mots anglais à leur traduction française.', icon: 'layers', color: '#0A84FF', run: memoryGame },
    { id: 'pendu', title: 'Pendu des notions', desc: 'Devine la notion du programme à partir de sa définition.', icon: 'type', color: '#BF5AF2', run: penduGame },
    { id: 'vraifaux', title: 'Vrai ou faux éclair', desc: '30 affirmations du programme, sans chrono.', icon: 'check-circle', color: '#34C759', run: vfGame },
  ];
  const grid = h('div', { class: 'grid-auto lg' });
  for (const g of games) {
    grid.appendChild(h('div', { class: 'card', style: { display: 'flex', flexDirection: 'column', gap: '8px' } },
      h('div', { style: { display: 'flex', alignItems: 'center', gap: '10px' } },
        h('span', { class: 'ico', style: { width: '38px', height: '38px', borderRadius: '11px', display: 'grid', placeItems: 'center', background: `color-mix(in srgb, ${g.color} 16%, transparent)`, color: g.color }, html: icon(g.icon) }),
        h('div', {}, h('div', { style: { fontWeight: '650', fontSize: '14px' }, text: g.title }), h('div', { class: 'tiny muted', text: g.desc }))),
      h('div', { class: 'tiny', style: { marginTop: 'auto' }, text: best[g.id] != null ? `Meilleur score : ${best[g.id]}` : 'Jamais joué' }),
      h('button', { class: 'btn pri', text: 'Jouer', onclick: () => g.run() })));
  }
  wrap.appendChild(grid);
  return wrap;
}
function setBest(id, score, higher = true) {
  const best = store.state.settings.arcadeBest ||= {};
  const cur = best[id];
  if (cur == null || (higher ? score > cur : score < cur)) { best[id] = score; store.save(); return true; }
  return false;
}

/* ---------------- Sprint ---------------- */
function sprintGame() {
  let score = 0, timeLeft = 60, timer = null, level = 1;
  const scoreEl = h('div', { style: { fontSize: '30px', fontWeight: '700' }, text: '0' });
  const timeEl = h('div', { class: 'tiny muted', text: '60 s' });
  const qEl = h('div', { style: { fontSize: '34px', fontWeight: '600', letterSpacing: '-.02em', text: '', minHeight: '48px' } });
  const ansEl = h('input', { class: 'input', type: 'number', inputmode: 'numeric', placeholder: 'Ta réponse', style: { fontSize: '20px', textAlign: 'center' } });
  const fb = h('div', { class: 'tiny', style: { minHeight: '20px' } });
  let answer = 0;
  const newQ = () => {
    const r = Math.random;
    const ops = level <= 2 ? ['+', '−'] : level <= 4 ? ['+', '−', '×'] : ['+', '−', '×', '÷'];
    const op = ops[Math.floor(r() * ops.length)];
    let a, b;
    if (op === '+') { a = 2 + Math.floor(r() * 40 * level); b = 2 + Math.floor(r() * 20 * level); answer = a + b; }
    else if (op === '−') { a = 10 + Math.floor(r() * 50 * level); b = 1 + Math.floor(r() * a); answer = a - b; }
    else if (op === '×') { a = 2 + Math.floor(r() * (4 + level * 2)); b = 2 + Math.floor(r() * 10); answer = a * b; }
    else { b = 2 + Math.floor(r() * 9); answer = 2 + Math.floor(r() * 10); a = b * answer; }
    qEl.textContent = `${a} ${op} ${b} = ?`;
    ansEl.value = ''; ansEl.focus();
  };
  const submit = () => {
    if (!timer) return;
    const v = parseFloat(ansEl.value);
    if (!isFinite(v)) return;
    if (v === answer) { score++; level = 1 + Math.floor(score / 5); fb.textContent = '✓'; fb.style.color = 'var(--ok)'; store.addXP(1, 'arcade'); }
    else { fb.textContent = `✗ attendu ${answer}`; fb.style.color = 'var(--err)'; }
    scoreEl.textContent = String(score);
    newQ();
  };
  ansEl.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });
  const m = modal({
    title: 'Sprint de calcul', iconName: 'zap', wide: true,
    body: h('div', {},
      h('div', { style: { display: 'flex', justifyContent: 'space-between', marginBottom: '12px' } }, h('div', {}, h('div', { class: 'tiny muted', text: 'Score' }), scoreEl), h('div', { style: { textAlign: 'right' } }, h('div', { class: 'tiny muted', text: 'Temps' }), timeEl)),
      qEl, ansEl, fb,
      h('div', { style: { marginTop: '10px' } }, h('button', { class: 'btn pri block', text: 'Valider (Entrée)', onclick: submit }))),
    onClose: () => { clearInterval(timer); timer = null; },
  });
  setTimeout(() => {
    newQ();
    timer = setInterval(() => {
      timeLeft--;
      timeEl.textContent = `${timeLeft} s`;
      if (timeLeft <= 0) {
        clearInterval(timer); timer = null;
        const rec = setBest('sprint', score);
        toast(rec ? `Nouveau record : ${score} !` : `Score : ${score}`, rec ? 'ok' : 'info');
        m.close();
      }
    }, 1000);
  }, 50);
}

/* ---------------- Memory ---------------- */
function memoryGame() {
  const pairs = [...LEX_EN].sort(() => Math.random() - 0.5).slice(0, 8);
  const cards = [];
  pairs.forEach(([en, fr], i) => { cards.push({ id: i, label: en, kind: 'en' }); cards.push({ id: i, label: fr, kind: 'fr' }); });
  cards.sort(() => Math.random() - 0.5);
  let first = null, matched = 0, moves = 0;
  const grid = h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px' } });
  const status = h('div', { class: 'tiny muted', text: 'Associe chaque mot anglais à sa traduction.' });
  const renderCard = (c, el) => {
    el.onclick = () => {
      if (el.dataset.done || el.dataset.open) return;
      el.dataset.open = '1'; el.textContent = c.label;
      if (!first) { first = { c, el }; return; }
      moves++;
      if (first.c.id === c.id && first.c.kind !== c.kind) {
        el.dataset.done = '1'; first.el.dataset.done = '1';
        el.style.background = 'color-mix(in srgb, var(--ok) 18%, transparent)';
        first.el.style.background = 'color-mix(in srgb, var(--ok) 18%, transparent)';
        matched++; first = null;
        status.textContent = `${matched} paire(s) sur 8 — ${moves} essai(s)`;
        if (matched === 8) {
          const score = Math.max(0, 200 - moves * 5);
          const rec = setBest('memory', score);
          store.addXP(10, 'arcade');
          status.innerHTML = `<b>Terminé en ${moves} essais.</b> Score : ${score}${rec ? ' — nouveau record !' : ''}`;
        }
      } else {
        const a = first; first = null;
        setTimeout(() => { [a.el, el].forEach(x => { delete x.dataset.open; x.textContent = '?'; }); }, 650);
      }
    };
  };
  cards.forEach(c => {
    const el = h('button', { class: 'btn', style: { height: '62px', fontSize: '13px', justifyContent: 'center' }, text: '?' });
    renderCard(c, el); grid.appendChild(el);
  });
  modal({ title: 'Memory lexique', iconName: 'layers', wide: true, body: h('div', {}, grid, h('div', { style: { marginTop: '10px' } }, status)) });
}

/* ---------------- Pendu ---------------- */
function penduGame() {
  const pool = [];
  for (const l of LESSONS) for (const n of (l.notions || [])) if (/^[a-zà-ÿ’ -]{5,18}$/i.test(n) && n.split(' ').length <= 2) pool.push({ word: n, def: l.title, lesson: l.id });
  const chosen = pool[Math.floor(Math.random() * pool.length)];
  const word = chosen.word.toLowerCase();
  const letters = [...new Set(word.split(''))].filter(c => /[a-zà-ÿ]/.test(c));
  const guessed = new Set();
  let errors = 0;
  const wordEl = h('div', { style: { fontSize: '26px', letterSpacing: '.22em', fontWeight: '600', textAlign: 'center', margin: '16px 0' } });
  const livesEl = h('div', { class: 'tiny muted', text: '6 vies' });
  const defEl = h('div', { class: 'tiny', style: { textAlign: 'center', marginBottom: '10px', color: 'var(--text-2)' }, text: `Indice : notion de la leçon « ${chosen.def} »` });
  const alpha = h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '6px', justifyContent: 'center' } });
  const draw = () => {
    wordEl.textContent = word.split('').map(c => (/[a-zà-ÿ]/i.test(c) ? (guessed.has(c) ? c : '·') : c)).join(' ');
    livesEl.textContent = `${6 - errors} vie(s)`;
    const won = [...word].every(c => !/[a-zà-ÿ]/i.test(c) || guessed.has(c));
    if (won || errors >= 6) {
      [...alpha.children].forEach(b => b.disabled = true);
      if (won) {
        const score = Math.max(0, 100 - errors * 12);
        const rec = setBest('pendu', score);
        store.addXP(6, 'arcade');
        livesEl.innerHTML = `<b style="color:var(--ok)">Trouvé !</b> Score ${score}${rec ? ' — record !' : ''} · ${chosen.word}`;
      } else livesEl.innerHTML = `<b style="color:var(--err)">Perdu</b> — la réponse était : ${chosen.word}`;
    }
  };
  for (const c of 'abcdefghijklmnopqrstuvwxyz'.split('').concat(['é', 'è', 'à', 'ç', 'ô'])) {
    alpha.appendChild(h('button', {
      class: 'btn sm', text: c, onclick: (e) => {
        guessed.add(c);
        if (!word.includes(c)) errors++;
        e.currentTarget.disabled = true;
        draw();
      }
    }));
  }
  draw();
  modal({ title: 'Pendu des notions', iconName: 'type', wide: true, body: h('div', {}, defEl, wordEl, livesEl, h('div', { style: { marginTop: '12px' } }, alpha)),
    footer: [h('a', { class: 'btn', href: `#/lecon/${chosen.lesson}`, text: 'Ouvrir la leçon' })] });
}

/* ---------------- Vrai / Faux ---------------- */
function vfGame() {
  const qs = [...VF_FACTS].sort(() => Math.random() - 0.5).slice(0, 10);
  let i = 0, good = 0;
  const body = h('div', {});
  const render = () => {
    clear(body);
    if (i >= qs.length) {
      const score = good * 10;
      const rec = setBest('vraifaux', score);
      body.append(
        h('div', { style: { textAlign: 'center', padding: '20px 0' } },
          h('div', { style: { fontSize: '40px', fontWeight: '700' }, text: `${score}` }),
          h('div', { class: 'tiny muted', text: `sur 100${rec ? ' — nouveau record !' : ''}` }),
          h('div', { style: { marginTop: '14px' } }, h('button', { class: 'btn pri', text: 'Rejouer', onclick: () => { i = 0; good = 0; render(); } }))));
      store.addXP(8, 'arcade');
      return;
    }
    const [text, val] = qs[i];
    body.append(
      h('div', { class: 'tiny muted', text: `Question ${i + 1} / ${qs.length} — ${good} bonne(s)` }),
      h('div', { style: { fontSize: '17px', lineHeight: 1.5, margin: '14px 0 18px', fontWeight: '500' }, text }),
      h('div', { style: { display: 'flex', gap: '10px' } },
        h('button', { class: 'btn pri', style: { flex: 1, height: '48px' }, text: 'Vrai', onclick: () => answer(true) }),
        h('button', { class: 'btn', style: { flex: 1, height: '48px' }, text: 'Faux', onclick: () => answer(false) })));
    function answer(given) {
      if (given === val) { good++; toast('Bonne réponse', 'ok'); } else toast('Raté', 'err');
      i++; render();
    }
  };
  render();
  modal({ title: 'Vrai ou faux éclair', iconName: 'check-circle', wide: true, body });
}
