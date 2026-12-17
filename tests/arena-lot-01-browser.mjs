import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import labs from '../src/modules/math-labs/definitions.json' with { type: 'json' };
import exercises from '../src/learning/arena-lot/lot-01.json' with { type: 'json' };
import maps from '../src/legacy/data/mindmaps/arena-lot-01.json' with { type: 'json' };

const base = process.env.STUDYX_TEST_URL || 'http://127.0.0.1:5174';
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true });
  await context.addInitScript(() => localStorage.setItem('studyx.guest', '1'));
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(base + '/#/laboratoires');
  await page.getByRole('link', { name: '5 laboratoires de mathématiques' }).click();
  const picker = page.getByLabel('Expérience', { exact: true });
  for (const lab of labs) {
    await picker.selectOption(lab.id);
    await page.getByRole('heading', { name: lab.title, exact: true }).waitFor();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true, lab.id);
  }

  await picker.selectOption(labs[0].id);
  const slider = page.getByRole('slider', { name: 'A · abscisse' });
  await slider.focus();
  await page.keyboard.press('ArrowRight');
  assert.equal(await slider.inputValue(), '-1');
  const csv = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exporter les mesures' }).click();
  assert.equal((await csv).suggestedFilename(), 'vector-studyx.csv');
  await page.getByRole('link', { name: 'Faire les exercices' }).click();

  const ex = exercises[0];
  const question = page.locator(`[data-exercise="${ex.id}"]`);
  await question.getByRole('button', { name: 'Afficher un indice' }).click();
  await question.getByText(ex.hints[0].text, { exact: true }).waitFor();
  await question.locator('input').fill('1/0');
  assert.equal(await question.getByRole('button', { name: 'Vérifier', exact: true }).isEnabled(), false);
  await question.locator('input').fill(ex.answer);
  await question.getByRole('button', { name: 'Vérifier', exact: true }).click();
  await question.getByRole('status').getByText('C’est correct.').waitFor();
  await page.reload();
  await question.getByRole('status').getByText('C’est correct.').waitFor();
  await question.getByText(ex.hints[0].text, { exact: true }).waitFor();

  const map = maps[0];
  await page.goto(base + '/#/cartes');
  const link = page.getByRole('link', { name: new RegExp(map.title) });
  await link.click();
  await page.locator('.mm-panel').getByRole('link', { name: /Leçon/ }).waitFor();
  assert.match(page.url(), new RegExp(map.id));
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  await page.goto(base + '/#/laboratoires/maths');
  const firstLab = page.getByRole('heading', { name: labs[0].title, exact: true });
  await firstLab.waitFor();
  await context.setOffline(true);
  await page.reload();
  await firstLab.waitFor();
  assert.deepEqual(errors, []);
  console.log('5 labos accessibles, vérification numérique et indices conservés, carte mentale ouverte depuis la bibliothèque, laboratoire rechargé hors ligne.');
} finally {
  await browser.close();
}
