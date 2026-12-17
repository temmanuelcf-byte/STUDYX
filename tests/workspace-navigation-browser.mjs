import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const base = process.env.STUDYX_TEST_URL || 'http://127.0.0.1:4173';
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, headless: true });
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
  const page = await context.newPage();
  await page.addInitScript(() => localStorage.setItem('studyx.guest', '1'));
  await page.route('**/api/pronote/**', route => route.fulfill({ status: 401, json: { error: { code: 'STUDYX_AUTH_REQUIRED' } } }));
  await page.goto(base + '/#/matieres');
  const sidebar = page.getByRole('navigation', { name: 'Navigation principale' });
  await sidebar.getByRole('link', { name: 'Matières', exact: true }).waitFor();
  assert.equal(await sidebar.getByRole('link', { name: 'Matières', exact: true }).getAttribute('aria-current'), 'page');
  assert.deepEqual(await sidebar.getByRole('heading', { level: 3 }).allTextContents(), ['Espace de travail', 'Intelligence', 'Apprentissage', 'Outils', 'Personnel']);
  const intelligence = sidebar.getByRole('button', { name: 'Intelligence', exact: true });
  await intelligence.click();
  assert.equal(await intelligence.getAttribute('aria-expanded'), 'false');
  assert.equal(await sidebar.getByRole('link', { name: 'Professeur IA' }).count(), 0);
  await page.waitForFunction(async () => {
    const read = () => new Promise(resolve => {
      const open = indexedDB.open('studyx');
      open.onerror = () => resolve(false);
      open.onsuccess = () => {
        const db = open.result;
        const request = db.transaction('kv').objectStore('kv').get('state');
        request.onsuccess = () => resolve(request.result?.prefs?.workspaceNavigation?.intelligence === true &&
          Boolean(request.result?.studentOS?.tables?.searchIndex?.length));
        request.onerror = () => resolve(false);
        db.close();
      };
    });
    return await read();
  });
  await page.waitForTimeout(1000);
  await page.reload();
  await sidebar.locator('button[aria-expanded="false"]').filter({hasText:'Intelligence'}).waitFor();
  assert.equal(await intelligence.getAttribute('aria-expanded'), 'false');

  await page.setViewportSize({ width: 1000, height: 900 });
  const expandSidebar = page.getByRole('button', { name: 'Agrandir le menu' });
  await expandSidebar.waitFor();
  await expandSidebar.click();
  await sidebar.locator('button[aria-expanded="false"]').filter({hasText:'Intelligence'}).waitFor();
  assert.equal(await intelligence.getAttribute('aria-expanded'), 'false');

  await page.setViewportSize({ width: 390, height: 844 });
  const mobile = page.getByRole('navigation', { name: 'Navigation mobile' });
  assert.deepEqual(await mobile.getByRole('link').allTextContents(), ['Accueil', 'Planning', 'Devoirs', 'Réviser']);
  assert.equal(await sidebar.count(), 0);
  const menu = mobile.getByRole('button', { name: 'Tout' });
  await menu.click();
  await sidebar.waitFor();
  assert.equal(await menu.getAttribute('aria-expanded'), 'true');
  await page.keyboard.press('Escape');
  await sidebar.waitFor({ state: 'hidden' });
  await mobile.getByRole('link', { name: 'Planning' }).click();
  await page.waitForURL('**/#/emploi-du-temps');
  await mobile.locator('a[aria-current="page"]').filter({ hasText: 'Planning' }).waitFor();

  await page.evaluate(() => new Promise((resolve, reject) => {
    const request = indexedDB.open('studyx');
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction('kv', 'readwrite');
      const table = tx.objectStore('kv');
      const get = table.get('state');
      get.onsuccess = () => {
        const state = get.result;
        delete state.prefs.workspaceNavigation;
        state.prefs.sidebarHiddenCats = ['CRÉER & EXPLORER'];
        table.put(state, 'state');
      };
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => reject(tx.error);
    };
  }));
  // Use a fresh page so the old page's pagehide flush cannot replace the fixture.
  const legacy = await page.context().newPage();
  await legacy.setViewportSize({ width: 1440, height: 900 });
  await legacy.goto(base + '/#/matieres');
  await legacy.getByRole('button', { name: 'Intelligence', exact: true }).waitFor();
  assert.equal(await legacy.getByRole('button', { name: 'Intelligence', exact: true }).getAttribute('aria-expanded'), 'false');
  assert.equal(await legacy.getByRole('button', { name: 'Outils', exact: true }).getAttribute('aria-expanded'), 'false');
  console.log('Navigation V2 : catégories, repli sauvegardé, rail iPad, raccourcis et menu mobile.');
} finally {
  await browser.close();
}
