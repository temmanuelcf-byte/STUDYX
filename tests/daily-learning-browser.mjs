import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const url = process.env.STUDYX_TEST_URL || 'http://127.0.0.1:5187';
test('réviser depuis Nexus, reprendre hors ligne et conserver le bilan', async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROME_PATH});
  try {
    const context = await browser.newContext({viewport:{width:1180,height:820}});
    await context.addInitScript(() => localStorage.setItem('studyx.guest','1'));
    const page = await context.newPage();
    page.setDefaultTimeout(40_000);
    const click = name => page.getByRole('button',{name,exact:true}).click();
    const text = name => page.getByText(name,{exact:true});
    await page.goto(url + '/#/', {waitUntil:'domcontentloaded'});
    await page.getByRole('heading',{name:'Révisions du jour'}).waitFor();
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    await page.reload({waitUntil:'domcontentloaded'});
    await page.getByText(/^Aucune échéance enregistrée/).waitFor();
    assert.equal(await text('Non évaluée').count(),1);
    await page.getByText('Choisir les matières',{exact:true}).click();
    await page.getByRole('checkbox',{name:'Mathématiques',exact:true}).check();
    await page.getByRole('button',{name:/15 min.*Express/}).click();
    for (const viewport of [{width:820,height:1180},{width:1180,height:820},{width:390,height:844}]) {
      await page.setViewportSize(viewport);
      assert.deepEqual(await page.locator('.nx-main,.daily-learning,.daily-grid,.daily-insights').evaluateAll(
        elements=>elements.filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>el.className),
      ),[]);
    }
    await page.setViewportSize({width:820,height:1180});
    await page.waitForFunction(() => {
      const side = document.querySelector('.nx-sidebar');
      const main = document.querySelector('.nx-main');
      return !side || main.getBoundingClientRect().left >= side.getBoundingClientRect().right - 1;
    });
    await page.getByRole('navigation',{name:'Dock Nexus'}).waitFor();
    if (process.env.DAILY_SCREENSHOT) await page.screenshot({path:process.env.DAILY_SCREENSHOT});
    await click('Commencer mes révisions');
    console.log('Programme démarré');
    await page.getByRole('radio',{name:'(3 ; −4)',exact:true}).check();
    await click('Valider ma réponse');
    await page.getByRole('button',{name:'Voir la correction',exact:true}).waitFor();
    assert.equal(await text('Réponse à revoir').count(),0);
    await click('Voir la correction');
    await text('Réponse à revoir').waitFor();
    await click('Suspendre la séance');
    console.log('Réponse enregistrée et séance suspendue');
    await context.setOffline(true);
    await page.reload({waitUntil:'domcontentloaded'});
    await click('Modifier la séance');
    await page.getByRole('button',{name:/30 min.*Standard/}).click();
    await click('Enregistrer le nouveau programme');
    await page.getByText(/activités réalisées · 30 min prévues/).waitFor();
    await click('Reprendre mes révisions');
    await page.getByRole('button',{name:'Voir la correction',exact:true}).waitFor();
    for (let i=0; i<20; i++) {
      const finish = page.getByRole('button',{name:'Terminer et voir le bilan',exact:true});
      if (await finish.count()) { await finish.click(); break; }
      await click('Activité suivante');
      const radio = page.locator('.daily-player input[type=radio]').first();
      const entry = page.getByRole('textbox',{name:'Ta réponse'});
      await radio.or(entry).first().waitFor();
      if (await radio.count()) await radio.check();
      else await entry.fill('123');
      await click('Valider ma réponse');
      await page.locator('.daily-next').waitFor();
    }
    await page.getByRole('heading',{name:'Bilan des révisions'}).waitFor();
    await page.reload({waitUntil:'domcontentloaded'});
    await page.getByRole('heading',{name:'Bilan des révisions'}).waitFor();
    await page.getByRole('link',{name:'Revoir mes erreurs'}).waitFor();
    await click('Prendre un jour de repos');
    await page.getByRole('button',{name:'Réactiver le programme'}).waitFor();
    console.log('Bilan conservé après rechargement hors ligne');
    await context.setOffline(false);
    await click('Réactiver le programme');
    await page.getByRole('link',{name:'Importer un cours'}).click();
    await page.locator('input[type=file]').setInputFiles({
      name:'La lumière.txt',mimeType:'text/plain',
      buffer:Buffer.from('Réfraction : changement de direction de la lumière quand elle passe d’un milieu transparent à un autre.\n\nRéflexion : renvoi de la lumière par une surface.'),
    });
    await page.getByText(/passage\(s\) indexé\(s\)/).waitFor();
    await page.locator('.ai-tools').getByRole('button',{name:'Flashcards',exact:true}).click();
    await click('Lancer le traitement');
    await click('Valider les cartes pour les révisions');
    await page.getByText(/carte\(s\) ajoutée/).waitFor();
    await click('Valider les cartes pour les révisions');
    await page.getByText('Ces cartes sont déjà dans tes révisions.').waitFor();
    console.log('Cartes Fusion validées et dédupliquées');
    await page.goto(url + '/#/');
    await page.getByRole('link',{name:/Flashcards à revoir [1-9]/}).waitFor();
    const dueText = await page.getByRole('link',{name:/Flashcards à revoir/}).innerText();
    const before = Number(dueText.match(/\d+/)?.[0]);
    await page.getByText('1 matière sélectionnée',{exact:true}).click();
    await page.getByRole('checkbox',{name:'Mathématiques',exact:true}).uncheck();
    await click('Commencer mes révisions');
    await page.locator('.daily-player input[type=radio]').first().check();
    await click('Valider ma réponse');
    await click('Activité suivante');
    await click('Révéler la réponse');
    await click('Bien');
    await page.getByRole('link',{name:new RegExp('Flashcards à revoir ' + (before - 1) + '$')}).waitFor();
    console.log('Nouvelle échéance FSRS appliquée à la carte');
  } finally { await browser.close(); }
});
