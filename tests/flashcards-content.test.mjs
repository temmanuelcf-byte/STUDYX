import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CARD_FORMAT,
  CARD_FORMAT_VERSION,
  CARD_TYPES,
  SUBJECTS,
  dedupeCards,
  fingerprint,
  validatePack,
  validatePacks,
} from '../src/arena/core/srs/format.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'arena', 'content', 'flashcards');
const files = readdirSync(root).filter((f) => f.endsWith('.json') && f !== 'manifest.json').sort();
const manifest = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8'));
const packs = files.map((file) => JSON.parse(readFileSync(join(root, file), 'utf8')));

function assertNoErrors(result, label) {
  assert.ok(result.ok, `${label} :\n${result.errors.join('\n')}`);
  assert.deepEqual(result.errors, [], `${label} : aucune erreur`);
}

test('Contenu : manifeste cohérent avec les fichiers et compte exactement 100 cartes', () => {
  assert.equal(manifest.format, 'studyx-flashcards-manifest');
  assert.equal(manifest.version, 1);
  assert.equal(manifest.identity, 'STUDYX 01B');
  assert.equal(manifest.packs.length, files.length, 'un paquet annoncé = un fichier JSON');
  assert.deepEqual(
    manifest.packs.map((p) => p.file).sort(),
    files,
    'fichiers annoncés = fichiers présents',
  );
  const total = packs.reduce((sum, pack) => sum + pack.cards.length, 0);
  assert.equal(total, 100, `100 cartes livrées, trouvé ${total}`);
  assert.equal(manifest.total, total);
  for (const entry of manifest.packs) {
    const pack = packs.find((p) => p.pack === entry.pack);
    assert.ok(pack, `paquet manquant : ${entry.pack}`);
    assert.equal(pack.cards.length, entry.cards, `compte du paquet ${entry.pack}`);
    assert.equal(pack.subject, entry.subject, `matière du paquet ${entry.pack}`);
    assert.equal(pack.format, CARD_FORMAT);
    assert.equal(pack.version, CARD_FORMAT_VERSION);
  }
});

test('Contenu : validation stricte de chaque paquet (format v1)', () => {
  for (const pack of packs) {
    const result = validatePack(pack);
    assertNoErrors(result, `paquet ${pack.pack}`);
    assert.ok(result.stats.total > 0);
  }
});

test('Contenu : validation croisée — identifiants et empreintes uniques', () => {
  const result = validatePacks(packs);
  assertNoErrors(result, 'paquets croisés');
  assert.equal(result.stats.total, 100);
  // Empreinte : même carte, espaces/casse différents → même empreinte.
  const base = { subject: 'math', type: 'text', front: 'Un  recto  test', back: 'Le verso.' };
  const variant = { subject: 'MATH', type: 'text', front: 'un recto test', back: 'le  verso.' };
  assert.equal(fingerprint(base), fingerprint(variant));
  const other = { ...base, back: 'Autre verso.' };
  assert.notEqual(fingerprint(base), fingerprint(other));
  // Déduplication : garde la première occurrence.
  const { unique, duplicates } = dedupeCards([base, variant, other]);
  assert.equal(unique.length, 2);
  assert.equal(duplicates.length, 1);
  assert.equal(duplicates[0].duplicateOf, base.id ?? '#0');
});

test('Contenu : couverture par types — textuelle, cloze, maths, visuelle, vocab, hanzi', () => {
  const result = validatePacks(packs);
  const byType = result.stats.byType;
  for (const type of CARD_TYPES) {
    assert.ok(byType[type] > 0, `au moins une carte de type ${type}`);
  }
  assert.ok(byType.text >= 30, `texte dominant (${byType.text})`);
  assert.ok(byType.cloze >= 10, `textes à trous (${byType.cloze})`);
  assert.ok(byType.math >= 8, `cartes mathématiques (${byType.math})`);
  assert.ok(byType.visual >= 5, `cartes visuelles (${byType.visual})`);
  assert.ok(byType.vocab >= 8, `vocabulaire anglais (${byType.vocab})`);
  assert.ok(byType.hanzi >= 8, `chinois avec pinyin (${byType.hanzi})`);
});

test('Contenu : couverture par matières de seconde (12 matières, équilibrage respecté)', () => {
  const result = validatePacks(packs);
  const bySubject = result.stats.bySubject;
  const expected = ['fr', 'math', 'pc', 'svt', 'hg', 'emc', 'ang', 'esp', 'zh', 'es', 'snt', 'hlp'];
  assert.deepEqual(Object.keys(bySubject).sort(), [...expected].sort());
  for (const subject of expected) {
    assert.ok(bySubject[subject] >= 4, `${subject} : au moins 4 cartes (${bySubject[subject]})`);
  }
  // Les matières principales pèsent au moins 8 cartes.
  for (const subject of ['fr', 'math', 'pc', 'ang', 'zh']) {
    assert.ok(bySubject[subject] >= 8, `${subject} : ${bySubject[subject]} cartes`);
  }
});

test('Contenu : contrôles spécifiques par type (pinyin, trous, SVG sûr, LaTeX)', () => {
  const all = packs.flatMap((pack) => pack.cards);
  const hanzi = all.filter((c) => c.type === 'hanzi');
  for (const card of hanzi) {
    assert.ok(/[\u4e00-\u9fff]/.test(card.front), `${card.id} : caractères chinois au recto`);
    assert.ok(card.pinyin && card.pinyin.trim().length > 0, `${card.id} : pinyin présent`);
    assert.ok(!/\d/.test(card.pinyin), `${card.id} : pinyin sans chiffre`);
    assert.ok(card.back.includes(card.pinyin), `${card.id} : pinyin rappelé au verso`);
  }
  const clozes = all.filter((c) => c.type === 'cloze');
  for (const card of clozes) {
    const holes = (card.front.match(/\[\[/g) ?? []).length;
    assert.ok(holes >= 1, `${card.id} : trou manquant`);
    assert.ok(!card.back.includes('[['), `${card.id} : verso sans trou`);
  }
  const visuals = all.filter((c) => c.type === 'visual');
  for (const card of visuals) {
    assert.ok(card.svg.startsWith('<svg'), `${card.id} : svg`);
    assert.ok(!/<script/i.test(card.svg), `${card.id} : pas de script`);
    assert.ok(!/\son[a-z]+\s*=/i.test(card.svg), `${card.id} : pas d’événement inline`);
    assert.ok(!/<foreignObject/i.test(card.svg), `${card.id} : pas de foreignObject`);
  }
  const maths = all.filter((c) => c.type === 'math');
  for (const card of maths) {
    const dollars = ((card.front + card.back).match(/\$/g) ?? []).length;
    assert.ok(dollars >= 2 || card.latex, `${card.id} : formule $…$ ou latex`);
    assert.equal(dollars % 2, 0, `${card.id} : dollars appariés`);
  }
  const vocab = all.filter((c) => c.type === 'vocab');
  for (const card of vocab) {
    assert.ok(/[a-zA-Z]/.test(card.front), `${card.id} : mot anglais au recto`);
    assert.ok(card.back.trim().length > 0, `${card.id} : traduction`);
  }
});

test('Contenu : diversité des difficultés et provenance explicite', () => {
  const all = packs.flatMap((pack) => pack.cards);
  const difficulties = new Set(all.map((c) => c.difficulty));
  assert.ok(difficulties.size >= 4, `au moins 4 niveaux de difficulté (${[...difficulties].join(', ')})`);
  for (const card of all) {
    assert.ok(card.source, `${card.id} : provenance indiquée`);
    assert.ok(card.tags?.length >= 1, `${card.id} : au moins un tag`);
  }
});

test('Schéma : le document JSON Schema est valide et correspond au validateur', () => {
  const schemaPath = join(dirname(fileURLToPath(import.meta.url)), '..', 'docs', 'schemas', 'flashcards-v1.schema.json');
  const schema = JSON.parse(readFileSync(schemaPath, 'utf8'));
  assert.equal(schema.$schema, 'https://json-schema.org/draft/2020-12/schema');
  assert.equal(schema.properties.format.const, CARD_FORMAT);
  assert.equal(schema.properties.version.const, CARD_FORMAT_VERSION);
  assert.deepEqual(schema.$defs.card.properties.type.enum, [...CARD_TYPES]);
  assert.deepEqual(schema.$defs.card.required, ['id', 'type', 'subject', 'front', 'back']);
  // Les matières annoncées par le schéma = celles du validateur.
  assert.deepEqual(schema.properties.subject.enum, Object.keys(SUBJECTS));
});
