import assert from 'node:assert/strict';
import test from 'node:test';
import 'fake-indexeddb/auto';

globalThis.window = globalThis;
globalThis.document = { addEventListener() {} };
globalThis.localStorage = { getItem() { return null; }, setItem() {}, removeItem() {} };
globalThis.sessionStorage = {};
const { store, switchWorkspace, exportComplete } = await import('../src/legacy/core/store.js');
const { studioStorage } = await import('../src/studio/workspaceStorage.ts');
const { createDocument } = await import('../src/studio/templates.ts');

test('Studio visuel sépare les identités et inclut ses documents dans la sauvegarde STUDYX', async () => {
  await store.load();
  const doc = createDocument('fiche', 'Fiche locale');
  await studioStorage.putDoc(doc);
  assert.equal((await studioStorage.getDoc(doc.id)).name, 'Fiche locale');
  const backup = await exportComplete();
  assert.equal(backup.state.studioVisual.documents[0].id, doc.id);

  await switchWorkspace('123abc');
  assert.equal(await studioStorage.getDoc(doc.id), null);
  const ownDoc = createDocument('fiche', 'Fiche de l’autre compte');
  await studioStorage.putDoc(ownDoc);

  await switchWorkspace('');
  assert.equal((await studioStorage.getDoc(doc.id)).name, 'Fiche locale');
  assert.equal(await studioStorage.getDoc(ownDoc.id), null);
});
