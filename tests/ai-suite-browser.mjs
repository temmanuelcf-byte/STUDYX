import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { PDFDocument } from 'pdf-lib';
import { strToU8, zipSync } from 'fflate';

const base = process.env.STUDYX_TEST_URL ?? 'http://127.0.0.1:5187';
const browser = await chromium.launch({executablePath:process.env.CHROME_PATH??'/usr/bin/chromium'});
const context=await browser.newContext({viewport:{width:1180,height:820}});
await context.addInitScript(()=>localStorage.setItem('studyx.guest','1'));
const page=await context.newPage();
const errors=[];
const external=new Set();
page.on('pageerror',error=>errors.push(error.message));
page.on('request',request=>{if(/^https?:/.test(request.url())&&!request.url().startsWith(base+'/'))external.add(request.url());});
page.setDefaultTimeout(20000);
const source = page.getByLabel('Document sélectionné');
const result = page.getByRole('region',{name:'Résultat'});
const act = label => page.getByRole('group',{name:'Choisir le traitement'}).getByRole('button',{name:label,exact:true}).click();
const run = () => page.getByRole('button',{name:/^Lancer /}).click();
try {
  const pdf=await PDFDocument.create();
  pdf.addPage().drawText('Le chapitre de geometrie commence par le vocabulaire du plan.',{y:690,size:11});
  pdf.addPage().drawText('Un vecteur est un objet geometrique caracterise par une direction et une norme.',{y:690,size:11});
  await page.goto(base+'/#/');
  await page.getByRole('link',{name:'Importer un cours',exact:true}).click();
  await page.getByRole('heading',{name:'Que veux-tu apprendre aujourd’hui ?'}).waitFor();
  await page.getByLabel('Importer un document').setInputFiles({name:'géométrie.pdf',mimeType:'application/pdf',buffer:Buffer.from(await pdf.save())});
  await page.getByRole('status').filter({hasText:/passage\(s\) indexé/}).waitFor();
  const id=await source.inputValue();
  assert.ok(id);
  await page.getByLabel('Mots à rechercher').fill('vecteur norme');
  await run();
  await result.getByText('géométrie.pdf · page 2').first().waitFor();
  await result.getByRole('link',{name:'Ouvrir la page source'}).first().click();
  assert.match(page.url(),/bibliotheque\/source-.*\?page=2/);
  await page.getByRole('spinbutton',{name:'Page du document'}).waitFor();
  assert.equal(await page.getByRole('spinbutton',{name:'Page du document'}).inputValue(),'2');
  console.log('PDF et page source vérifiés.');

  await page.goto(base+'/#/ia-suite?source='+encodeURIComponent(id));
  await act('Fiche d’extraits');
  await run();
  await result.getByText('géométrie.pdf · page 2').first().waitFor();
  await result.getByRole('button',{name:'Enregistrer le résultat'}).click();
  await page.getByRole('status').filter({hasText:'Résultat enregistré.'}).waitFor();
  await act('Flashcards');
  await run();
  await result.getByRole('button',{name:'Ajouter les cartes à Learn'}).click();
  await page.getByRole('link',{name:'Réviser ces cartes dans Learn'}).waitFor();
  await result.getByRole('button',{name:'Proposer cette notion à Brain'}).last().click();
  const form=page.getByRole('form',{name:'Validation Brain'});
  await form.getByLabel('Nom de la notion').fill('Vecteur du document de test');
  await form.getByLabel('Chapitre').selectOption('math-09');
  await form.getByRole('button',{name:'Ajouter à Brain'}).click();
  await page.getByRole('link',{name:'Ouvrir la notion dans Brain Universe'}).waitFor();
  console.log('Flashcards Learn et lien Brain vérifiés.');

  await act('Quiz');
  await run();
  await result.or(page.getByRole('alert')).waitFor();
  assert.equal(await page.getByRole('alert').count(),0,await page.getByRole('alert').allTextContents());
  await result.getByRole('button',{name:'Vérifier mes réponses'}).click();
  await result.getByText(/^À revoir./).first().waitFor();
  await act('Calculer');
  await page.getByLabel('Expression mathématique').fill('(3/4) + (1/8)');
  await run();
  await result.getByText('0.875',{exact:true}).waitFor();
  await act('Poser une question');
  await page.getByLabel('Ta question').fill('Quelle est la norme du vecteur ?');
  await run();
  await result.getByText('Réponse par extraits · sur cet appareil').waitFor();
  await result.getByText('géométrie.pdf · page 2').first().waitFor();
  await source.selectOption('');
  await run();
  await page.getByRole('alert').filter({hasText:/Sélectionne un document/}).waitFor();
  await page.getByLabel('Importer un document').setInputFiles({name:'renommé.pdf',mimeType:'application/pdf',buffer:Buffer.from('texte simple')});
  await page.getByRole('alert').filter({hasText:/ne correspond pas/}).waitFor();
  const docx=zipSync({
    '[Content_Types].xml':strToU8('<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'),
    '_rels/.rels':strToU8('<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'),
    'word/document.xml':strToU8('<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Le document de chimie décrit le noyau atomique.</w:t></w:r></w:p></w:body></w:document>'),
  });
  await page.getByLabel('Importer un document').setInputFiles({name:'chimie.docx',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',buffer:Buffer.from(docx)});
  await page.getByRole('status').filter({hasText:/chimie.docx.*indexé/}).waitFor();
  await act('Rechercher');
  await page.getByLabel('Mots à rechercher').fill('noyau atomique');
  await run();
  await result.getByText('chimie.docx',{exact:true}).waitFor();
  console.log('Quiz, calcul et DOCX vérifiés.');
  await page.reload();
  await page.getByRole('button',{name:'Fiche d’extraits · géométrie.pdf'}).click();
  await result.getByText('géométrie.pdf · page 2').first().waitFor();
  await page.setViewportSize({width:390,height:844});
  assert.ok(await page.locator('.nx-main').evaluate(node=>node.scrollWidth<=node.clientWidth+1));
  if(process.env.AI_SCREENSHOTS){
    await mkdir(process.env.AI_SCREENSHOTS,{recursive:true});
    await page.screenshot({path:process.env.AI_SCREENSHOTS+'/ai-suite-mobile.png'});
    await page.setViewportSize({width:1180,height:820});
    await page.screenshot({path:process.env.AI_SCREENSHOTS+'/ai-suite-tablette.png'});
  }
  await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller),{timeout:30000});
  await page.reload();
  await page.getByRole('heading',{name:'Que veux-tu apprendre aujourd’hui ?'}).waitFor();
  await context.setOffline(true);
  await page.reload();
  await page.getByRole('button',{name:'Fiche d’extraits · géométrie.pdf'}).click();
  await result.getByText('géométrie.pdf · page 2').first().waitFor();
  await source.selectOption(id);
  await act('Poser une question');
  await page.getByLabel('Ta question').fill('vecteur et norme');
  await run();
  await result.getByText('Réponse par extraits · sur cet appareil').waitFor();
  await result.getByText('géométrie.pdf · page 2').first().waitFor();
  assert.deepEqual(errors,[]);
  assert.deepEqual([...external],[]);
  console.log('AI Suite : PDF, citations, résultat local, flashcards, quiz, Brain, calcul, questions locales sans modèle et rejet des faux PDF.');
} finally { await browser.close(); }
