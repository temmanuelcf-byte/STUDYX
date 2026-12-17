import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const url = process.env.STUDYX_TEST_URL || 'http://127.0.0.1:5187';
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await context.addInitScript(() => localStorage.setItem('studyx.guest', '1'));
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const image = page.waitForResponse(response => response.url().endsWith('/earth-blue-marble.jpg') && response.ok());
  await page.goto(url + '/#/atlas-monde?tab=terre');
  await image;
  const atlas = page.getByRole('group', { name: 'Scène cartographique' });
  const canvas = atlas.locator('canvas');
  await canvas.waitFor();
  await page.getByLabel('Repères', { exact: true }).uncheck();
  await canvas.scrollIntoViewIfNeeded();
  await canvas.evaluate(node => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(node.width)))));
  const bounds = await canvas.boundingBox();
  assert.ok(bounds && bounds.width > 100 && bounds.height > 100);
  await page.touchscreen.tap(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
  await page.getByRole('heading', { name: 'France', exact: true }).waitFor();
  await page.getByLabel(/Rechercher un pays/).fill('pekin');
  await page.getByRole('button', { name: /Pékin/ }).click();
  await page.getByRole('heading', { name: 'Pékin' }).waitFor();
  await page.getByLabel('Grille', { exact: true }).check();
  await page.getByRole('button', { name: 'Enregistrer les couches' }).click();
  await page.getByText('Couches enregistrées.').waitFor();
  await page.reload();
  await page.getByLabel('Grille', { exact: true }).waitFor();
  assert.ok(await page.getByLabel('Grille', { exact: true }).isChecked());
  assert.equal(await page.getByLabel('Repères', { exact: true }).isChecked(), false);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  assert.equal(await canvas.evaluate(node => Boolean(node.getContext('webgl2'))), true);

  await page.getByRole('link', { name: 'STUDYX Space', exact: true }).click();
  await page.getByRole('heading', { name: 'STUDYX Space', exact: true }).waitFor();
  const spaceCanvas = page.getByRole('group', { name: 'Scène du système solaire' }).locator('canvas');
  await spaceCanvas.waitFor();
  assert.equal(await spaceCanvas.evaluate(node => Boolean(node.getContext('webgl2'))), true);
  await page.getByLabel('Objet céleste').selectOption('mars');
  await page.getByRole('heading', { name: 'Mars', exact: true }).waitFor();
  await page.getByLabel('Échelle', { exact: true }).selectOption('linear');
  await page.getByText(/Distances et rayons sur la même échelle/).waitFor();
  await page.getByLabel('Vitesse', { exact: true }).selectOption('365');
  await page.getByRole('button', { name: 'Démarrer', exact: true }).click();
  await page.waitForFunction(() => Number(document.querySelector('#space-date')?.value) > 0);
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));

  await spaceCanvas.evaluate(node => node.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext());
  await page.getByRole('heading', { name: 'Positions calculées', exact: true }).waitFor();
  await page.getByRole('button', { name: 'Relancer la 3D', exact: true }).click();
  await spaceCanvas.waitFor();

  await page.goto(url + '/#/parametres');
  await page.getByLabel('Ressources hors connexion', { exact: true }).selectOption('tout');
  await page.getByRole('button', { name: 'Préparer hors connexion', exact: true }).click();
  await page.getByRole('status').filter({ hasText: 'ressources prêtes hors connexion' }).waitFor({ timeout: 60000 });
  await context.setOffline(true);
  await page.goto(url + '/#/atlas-monde?tab=terre');
  await page.reload();
  await page.getByRole('group', { name: 'Scène cartographique' }).locator('canvas').waitFor();
  await page.goto(url + '/#/space?objet=neptune');
  await page.reload();
  await page.getByRole('heading', { name: 'Neptune', exact: true }).waitFor();
  assert.deepEqual(errors, []);
  console.log('Atlas et Space : WebGL, sélection tactile, recherche, IndexedDB, contrôle temporel, repli et ressources hors ligne.');
} finally {
  await browser.close();
}
