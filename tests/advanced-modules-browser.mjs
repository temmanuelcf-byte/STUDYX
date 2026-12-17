import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { chromium } from 'playwright';
import { PDFDocument } from 'pdf-lib';

const url=process.env.STUDYX_TEST_URL||'http://127.0.0.1:5187';
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const errors=[];
const require=createRequire(import.meta.url);
try {
  const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,acceptDownloads:true});
  await context.addInitScript(()=>localStorage.setItem('studyx.guest','1'));
  const page=await context.newPage();
  page.setDefaultTimeout(16000);
  page.on('pageerror', error=>errors.push(error.message));
  const open=async(name)=>{
    const nav=page.getByRole('navigation',{name:'Ateliers STUDYX Infinity'});
    await nav.getByRole('link',{name,exact:true}).click();
    await page.getByRole('heading',{name:'STUDYX '+name,exact:true}).waitFor();
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name);
    console.log('Ouvert',name);
  };
  await page.goto(url+'/#/infinity');
  await page.getByRole('heading',{name:'STUDYX Infinity',exact:true}).waitFor();
  const metreTick = page.locator('.ad-ruler-ticks span').nth(1);
  await metreTick.waitFor();
  assert.equal(await metreTick.evaluate(element=>element.style.left),'40%');
  await page.getByRole('button',{name:'Atome d’hydrogène',exact:true}).click();
  await page.getByRole('heading',{name:'Atome d’hydrogène'}).waitFor();
  await page.getByLabel('Comparer avec',{exact:true}).selectOption('cell');
  await page.getByLabel('Unité d’affichage',{exact:true}).selectOption('nm');
  await page.getByRole('link',{name:'Ouvrir dans Brain'}).waitFor();

  await open('Anatomy');
  const anatomy=page.getByRole('group',{name:'Modèle respiratoire'});
  const lungCanvas=anatomy.locator('canvas');
  await lungCanvas.waitFor();
  assert.ok(await lungCanvas.evaluate(node=>Boolean(node.getContext('webgl2'))));
  await page.getByRole('button',{name:'Diaphragme',exact:true}).click();
  await page.getByLabel('Isoler la structure',{exact:true}).check();
  await page.getByRole('heading',{name:'Diaphragme',exact:true}).waitFor();
  await page.getByRole('slider',{name:'Phase d’inspiration'}).focus();
  await page.keyboard.press('End');
  assert.equal(await page.getByRole('slider',{name:'Phase d’inspiration'}).inputValue(),'1');
  await anatomy.scrollIntoViewIfNeeded();
  await lungCanvas.waitFor();
  await lungCanvas.evaluate(node=>node.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext());
  await page.getByRole('img',{name:'Schéma respiratoire de face'}).waitFor();

  await open('Quantum');
  await page.locator('.ad-element').first().waitFor();
  assert.equal(await page.locator('.ad-element').count(),118);
  await page.getByLabel('Rechercher un élément').fill('oganesson');
  assert.equal(await page.locator('.ad-element').count(),1);
  await page.getByRole('button',{name:'118 Og, Oganesson'}).click();
  await page.getByRole('heading',{name:'Oganesson · Og'}).waitFor();

  await open('Dimension');
  await page.getByRole('group',{name:'Construction géométrique'}).locator('canvas').waitFor();
  await page.getByRole('button',{name:'Vue 2D',exact:true}).click();
  await page.getByRole('img',{name:'Projection du triangle'}).waitFor();
  await page.getByRole('slider',{name:'Abscisse de B'}).focus();
  await page.keyboard.press('End');
  assert.equal(await page.getByRole('slider',{name:'Abscisse de B'}).inputValue(),'5');
  await page.getByRole('button',{name:'Enregistrer',exact:true}).click();
  await page.getByText('Enregistré sur cet appareil.',{exact:true}).waitFor();
  await page.reload();
  await page.getByRole('slider',{name:'Abscisse de B'}).waitFor();
  assert.equal(await page.getByRole('slider',{name:'Abscisse de B'}).inputValue(),'5');

  await open('Genesis');
  await page.getByRole('button',{name:'Démarrer',exact:true}).click();
  await page.waitForFunction(()=>Number(document.querySelector('input[aria-label="Jour simulé"]')?.value)>0);
  await page.getByRole('button',{name:'Pause',exact:true}).click();
  await page.getByText(/individus$/).first().waitFor();

  await open('Chronos');
  await page.getByRole('button',{name:'Le Colisée',exact:true}).click();
  await page.getByRole('button',{name:'Gradins',exact:true}).click();
  await page.getByRole('heading',{name:'Le Colisée',exact:true}).waitFor();
  await page.getByRole('link',{name:'Parc archéologique du Colisée'}).waitFor();

  await open('Sandbox');
  await page.getByRole('button',{name:'Démarrer',exact:true}).click();
  await page.waitForFunction(()=>Number(document.querySelector('input[aria-label="Temps simulé"]')?.value)>0);
  await page.getByRole('button',{name:'Pause',exact:true}).click();
  const csv=page.waitForEvent('download');
  await page.getByRole('button',{name:'Exporter les mesures',exact:true}).click();
  const download=await csv;
  assert.equal(download.suggestedFilename(),'studyx-ressort.csv');
  assert.equal((await readFile(await download.path(),'utf8')).split(/\r?\n/).length,122);

  await open('Flow');
  await page.getByRole('button',{name:'Ajouter un bloc',exact:true}).click();
  await page.getByRole('combobox',{name:'Opération du bloc 4'}).selectOption('print');
  await page.getByRole('spinbutton',{name:'Valeur du bloc 1'}).fill('4');
  await page.getByRole('button',{name:'Exécuter',exact:true}).click();
  await page.getByText('Sortie 8',{exact:true}).first().waitFor();
  await page.getByRole('button',{name:'Enregistrer',exact:true}).click();
  await page.getByText('Enregistré sur cet appareil.',{exact:true}).waitFor();

  await open('Library');
  const document=await PDFDocument.create();
  document.addPage().drawText('Document de verification STUDYX');
  await page.getByLabel('Choisir un fichier PDF').setInputFiles({
    name:'Infinity - Document de test.pdf',mimeType:'application/pdf',buffer:Buffer.from(await document.save()),
  });
  await page.getByRole('button',{name:'Importer et ouvrir le PDF',exact:true}).click();
  await page.getByRole('spinbutton',{name:'Page du document'}).waitFor();
  assert.match(page.url(),/#\/bibliotheque\//);

  await page.goto(url+'/#/parametres');
  await page.getByLabel('Ressources hors connexion',{exact:true}).selectOption('tout');
  await page.getByRole('button',{name:'Préparer hors connexion',exact:true}).click();
  await page.getByRole('status').filter({hasText:'ressources prêtes hors connexion'}).waitFor({timeout:60000});
  await context.setOffline(true);
  await page.goto(url+'/#/infinity/flow');
  await page.reload();
  await page.getByRole('spinbutton',{name:'Valeur du bloc 1'}).waitFor();
  assert.equal(await page.getByRole('spinbutton',{name:'Valeur du bloc 1'}).inputValue(),'4');
  await context.setOffline(false);
  for(const path of ['/infinity','/infinity/quantum','/infinity/flow']){
    await page.goto(url+'/#'+path);
    await page.locator('.ad-inspector').waitFor();
    await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
    const violations=await page.evaluate(async()=> (await window.axe.run('.ad-suite',{
      runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']},
    })).violations.map(item=>({rule:item.id, targets:item.nodes.map(node=>node.target)})));
    assert.deepEqual(violations,[],path);
  }
  assert.deepEqual(errors,[]);
  console.log('Neuf ateliers, WebGL, repli 2D, PDF, CSV, sauvegarde et réouverture hors ligne vérifiés.');
} finally { await browser.close(); }
