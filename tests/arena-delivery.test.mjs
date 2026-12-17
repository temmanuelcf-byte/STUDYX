import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import test from 'node:test';

const context = { subjectId: 'math', lessonId: 'math-01' };
const result = (paths) => {
  const run = spawnSync(process.execPath, ['--experimental-strip-types', 'scripts/check-arena-deliveries.mjs', ...paths], { encoding: 'utf8' });
  assert.ifError(run.error);
  assert.ok(run.stdout, run.stderr);
  return { status: run.status, ...JSON.parse(run.stdout) };
};

async function writeManifest(root, contribution, entries, componentId) {
  const dir = join(root, contribution);
  await mkdir(dir, { recursive: true });
  const path = join(dir, 'manifest.json');
  const components = componentId ? [{ id: componentId, file: 'View.tsx' }] : [];
  if (componentId) await writeFile(join(dir, 'View.tsx'), 'THIS CODE MUST NEVER RUN.');
  await writeFile(path, JSON.stringify({
    formatVersion: 1, lotId: contribution, contribution, entries, components, dependencies: [],
  }));
  return path;
}

test('Arena contrôle les six familles et résout les références croisées sans exécuter les composants', async () => {
  const dir = await mkdtemp('incoming/test-valid-');
  try {
    const exerciseId = 'arena:exercise:exemple';
    const labId = 'arena:lab:exemple';
    const entries = [
      ['lab', { ...context, id: labId, componentId: 'lab-preview', objectives: ['Tester'], assumptions: ['Repère orthogonal'], sources: ['Cours de seconde'] }, 'lab-preview'],
      ['mind-map', { ...context, id: 'arena:mind-map:exemple', center: 'Rationnels', branches: [{ id: 'a', label: 'Fractions', definition: 'Quotients de deux nombres entiers.' }] }],
      ['exercise', { ...context, id: exerciseId, format: 'calcul', prompt: 'Calculer 1302 + 9.', answer: '1311', solution: ['Décomposer par unités.'], hints: [], difficulty: 1 }],
      ['notes', { id: 'arena:notes:exemple', componentId: 'notes-preview', storageVersion: 1, input: ['pencil', 'touch'] }, 'notes-preview'],
      ['math', { id: 'arena:math:exemple', componentId: 'math-preview', tools: ['graph'] }, 'math-preview'],
      ['session', { ...context, id: 'arena:session:exemple', mode: 'standard', minutes: 25, objectives: ['Résoudre'], steps: [{ id: '1', kind: 'exercise', exerciseId }, { id: '2', kind: 'lab', labId }] }],
    ];
    const paths = await Promise.all(entries.map(([kind, entry, component]) => writeManifest(dir, kind, [{ title: 'Exemple de validation', kind, ...entry }], component)));
    const checked = result(paths);
    assert.deepEqual(checked.erreurs, []);
    assert.equal(checked.lots, 6);
    assert.equal(checked.ressources, 6);
    assert.equal(checked.status, 0);
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test('Arena refuse collisions, références incorrectes et manifestes hors du dossier', async () => {
  const dir = await mkdtemp('incoming/test-rejected-');
  try {
    const entry = { ...context, subjectId: 'svt', id: 'arena:session:double', title: 'Essai', kind: 'session', mode: 'standard', minutes: 25, objectives: ['Résoudre'], steps: [{ id: '1', kind: 'exercise', exerciseId: 'absent' }] };
    const path = await writeManifest(dir, 'session', [entry, entry]);
    const alias = join(dir, 'alias');
    await symlink('session', alias);
    const checked = result([path, join(alias, 'manifest.json'), 'package.json']);
    assert.equal(checked.status, 1);
    for (const reason of ['Collision', 'catalogue', 'introuvable', 'symbolique', 'incoming/']) {
      assert.ok(checked.erreurs.some(message => message.includes(reason)), reason);
    }
  } finally { await rm(dir, { recursive: true, force: true }); }
});
