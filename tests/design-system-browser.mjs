import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { chromium } from 'playwright';

const require = createRequire(import.meta.url);
const base = process.env.STUDYX_TEST_URL || 'http://127.0.0.1:4173';
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  await page.addInitScript(() => localStorage.setItem('studyx.guest', '1'));
  await page.route('**/api/pronote/**', route => route.fulfill({ status: 401, json: { error: { code: 'STUDYX_AUTH_REQUIRED' } } }));
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));

  await page.goto(base + '/#/parametres');
  await page.getByRole('link', { name: 'Ouvrir la galerie' }).click();
  const gallery = page.locator('.sxui-page');
  await gallery.getByRole('heading', { name: 'Design system' }).waitFor();
  await gallery.getByRole('button', { name: 'Ajouter un point' }).click();
  assert.equal(await gallery.getByRole('progressbar').getAttribute('value'), '1');

  await gallery.getByLabel('Titre du chapitre').fill('x');
  assert.equal(await gallery.getByLabel('Titre du chapitre').getAttribute('aria-invalid'), 'true');
  await gallery.getByLabel('Titre du chapitre').fill('Vecteurs');
  assert.equal(await gallery.getByLabel('Titre du chapitre').getAttribute('aria-invalid'), null);

  const opener = gallery.getByRole('button', { name: 'Ouvrir le dialogue' });
  await opener.click();
  const dialog = page.getByRole('dialog', { name: 'Boîte de dialogue' });
  await dialog.waitFor();
  assert.equal(await page.evaluate(() => document.activeElement?.textContent?.trim()), 'Fermer');
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  assert.equal(await opener.evaluate(el => el === document.activeElement), true);

  await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') });
  for (const [theme, width] of [['apple-dark', 1440], ['apple-light', 390], ['apple-dark', 820]]) {
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate(value => { document.documentElement.dataset.theme = value; }, theme);
    await page.waitForFunction(() => Number(getComputedStyle(document.querySelector('.workspace-main > div')).opacity) > 0.99);
    assert.equal(await gallery.evaluate(el => el.scrollWidth <= el.clientWidth + 1), true, theme + ' ' + width);
    const violations = await page.evaluate(async () => (await window.axe.run('.sxui-page', {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
      rules: { 'color-contrast': { enabled: true } }
    })).violations.map(({ id, nodes }) => ({ id, targets: nodes.map(node => node.target) })));
    assert.deepEqual(violations, [], theme + ' ' + width);
  }
  await page.keyboard.press('Control+k');
  const search = page.getByRole('textbox', { name: 'Rechercher dans STUDYX' });
  await search.fill('Design system');
  await page.getByRole('button', { name: /Design system.*Navigation/ }).waitFor();
  assert.deepEqual(errors, []);
  console.log('Galerie, actions, dialogue clavier, navigation, thèmes et axe : OK.');
} finally {
  await browser.close();
}
