import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const url = process.env.STUDYX_TEST_URL || 'http://127.0.0.1:4181';
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  await page.addInitScript(() => { if (window === window.top) localStorage.setItem('studyx.guest', '1'); });
  await page.route('**/api/pronote/**', route => route.fulfill({ status: 401, json: { error: { code: 'STUDYX_AUTH_REQUIRED' } } }));
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(url + '/#/sessions');
  await page.getByRole('textbox', { name: 'Rechercher une séance' }).waitFor();
  assert.equal(await page.locator('.sx-library-card').count(), 100);
  await page.locator('a[href="#/sessions/SX2-MATH-01"]').click();
  await page.getByRole('heading', { name: /Vecteurs : coordonnées/ }).waitFor();

  await page.goto(url + '/#/memoire');
  await page.getByRole('heading', { name: 'Répétition espacée, sans magie' }).waitFor();
  await page.getByText(/100 cartes du programme/).waitFor();
  await page.getByRole('status').filter({ hasText: /100.*carte.*importée/ }).waitFor();

  await page.goto(url + '/#/studio-visuel');
  await page.getByRole('heading', { name: 'Crée tes supports pédagogiques.' }).waitFor();
  await page.getByRole('button', { name: /Fiche de révision/ }).first().click();
  await page.waitForURL('**/#/studio-visuel/**');
  const name = page.getByRole('textbox', { name: 'Nom du document' });
  await name.waitFor();
  const savedName = await name.inputValue();
  assert.ok(savedName);
  await page.reload();
  await name.waitFor();
  assert.equal(await name.inputValue(), savedName);

  await page.goto(url + '/#/studio');
  await page.locator('.workspace-main').getByRole('heading', { name: 'Crée ce qui t’aide à comprendre.' }).first().waitFor();
  assert.deepEqual(errors, []);
  console.log('Sessions, Mémoire, Studio visuel et Studio texte accessibles. Rechargement Studio validé.');
} finally {
  await browser.close();
}
