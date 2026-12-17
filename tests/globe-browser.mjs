import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { globeChallenges } from '../src/arena/modules/atlas/places.ts';

const url = process.env.STUDYX_TEST_URL || 'http://127.0.0.1:5187';
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await context.addInitScript(() => localStorage.setItem('studyx.guest', '1'));
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(url + '/#/laboratoires');
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  await page.getByRole('link', { name: 'Globe terrestre' }).click();
  const board = page.getByRole('group', { name: 'Globe terrestre' });
  await board.waitFor();
  await page.getByText('Chargement des contours…').waitFor({ state: 'hidden' });
  assert.equal(await page.getByText('Fond de carte indisponible.').count(), 0);

  const places = page.getByLabel('Aller à un lieu');
  assert.equal(await places.locator('option').count(), 17);
  await places.selectOption('Tokyo');
  await page.getByRole('heading', { name: 'Tokyo' }).waitFor();
  assert.equal(await page.getByText('35,68° N · 139,69° E').count(), 1);
  const marker = board.getByRole('button', { name: 'Tokyo' });
  assert.equal(await marker.evaluate(node => node.style.left), '50%');
  await board.focus();
  await page.keyboard.press('ArrowRight');
  assert.notEqual(await marker.evaluate(node => node.style.left), '50%');
  await page.getByRole('button', { name: 'Centrer le repère' }).click();
  assert.equal(await marker.evaluate(node => node.style.left), '50%');

  const cdp = await context.newCDPSession(page);
  await board.scrollIntoViewIfNeeded();
  const bounds = await board.boundingBox();
  assert.ok(bounds);
  const point = { x: Math.round(bounds.x + bounds.width * .28), y: Math.round(bounds.y + bounds.height * .45) };
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: point.x + 65, y: point.y + 35 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  assert.notEqual(await marker.evaluate(node => node.style.left), '50%');
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));

  await page.getByRole('button', { name: 'Défi des repères' }).click();
  for (const [index, [right, wrong]] of globeChallenges.entries()) {
    await page.getByRole('button', { name: index === 0 ? wrong : right, exact: true }).click();
    await page.getByRole('button', { name: index === 4 ? 'Voir le résultat' : 'Question suivante' }).click();
  }
  await page.getByText('4 sur 5', { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Revenir à l’exploration' }).click();
  await board.waitFor();
  await page.goto(url + '/#/parametres');
  await page.getByLabel('Ressources hors connexion', { exact: true }).selectOption('tout');
  await page.getByRole('button', { name: 'Préparer hors connexion', exact: true }).click();
  await page.getByRole('status').filter({ hasText: 'ressources prêtes hors connexion' }).waitFor({ timeout: 60000 });
  await context.setOffline(true);
  await page.goto(url + '/#/atlas-monde?tab=globe');
  await page.reload();
  await board.waitFor();
  await page.getByText('Chargement des contours…').waitFor({ state: 'hidden' });
  assert.equal(await page.getByText('Fond de carte indisponible.').count(), 0);
  assert.deepEqual(errors, []);
  console.log('Globe : navigation, 17 lieux, clavier, tactile, 5 questions, format mobile et contours hors ligne.');
} finally {
  await browser.close();
}
