import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { strToU8, zipSync } from 'fflate';

const base=process.env.STUDYX_TEST_URL??'http://127.0.0.1:5187';
const p='http://schemas.openxmlformats.org/presentationml/2006/main';
const a='http://schemas.openxmlformats.org/drawingml/2006/main';
const r='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const sld=text=>`<p:sld xmlns:p="${p}" xmlns:a="${a}"><p:cSld><p:spTree><p:sp><p:txBody><a:p><a:r><a:t>${text}</a:t></a:r></a:p></p:txBody></p:sp></p:spTree></p:cSld></p:sld>`;
const deck=zipSync({
  'ppt/presentation.xml':strToU8(`<p:presentation xmlns:p="${p}" xmlns:r="${r}"><p:sldIdLst><p:sldId id="256" r:id="rId2"/><p:sldId id="257" r:id="rId1"/></p:sldIdLst></p:presentation>`),
  'ppt/_rels/presentation.xml.rels':strToU8(`<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${r}/slide" Target="slides/slide1.xml"/><Relationship Id="rId2" Type="${r}/slide" Target="slides/slide2.xml"/></Relationships>`),
  'ppt/slides/slide1.xml':strToU8(sld('Une projection orthogonale est réalisée sur une droite.')),
  'ppt/slides/slide2.xml':strToU8(sld('Un vecteur possède une direction et une norme.')),
});
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH??'/usr/bin/chromium'});
try {
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.setDefaultTimeout(25000);
  await page.goto(base+'/#/ia-suite');
  const input=page.getByLabel('Importer un document');
  async function upload(name,mimeType,buffer){
    await input.setInputFiles({name,mimeType,buffer});
    await page.getByRole('status').filter({hasText:name}).waitFor();
  }
  await upload('Révision.pptx','application/vnd.openxmlformats-officedocument.presentationml.presentation',Buffer.from(deck));
  const select=page.getByLabel('Document sélectionné');
  const first=await select.inputValue();
  assert.ok(first);
  await upload('Notes.txt','text/plain',Buffer.from('La norme d’un vecteur peut être déterminée par un calcul.'));
  const second=await select.inputValue();
  await upload('Autre.txt','text/plain',Buffer.from('Un vecteur peut représenter un déplacement.'));
  await select.selectOption(first);
  await page.getByRole('button',{name:'Comparer deux documents',exact:true}).click();
  const other=page.getByLabel('Deuxième document');
  assert.equal(await other.locator(`option[value="${first}"]`).count(),0);
  await other.selectOption(second);
  await page.getByLabel('Sujet à comparer').fill('vecteur norme');
  const run=page.getByRole('button',{name:'Lancer le traitement'});
  await run.click();
  const result=page.getByRole('region',{name:'Résultat'});
  const presentation=result.getByRole('region',{name:'Révision.pptx'});
  await presentation.getByText('Révision.pptx · diapositive 1',{exact:true}).waitFor();
  assert.equal(await presentation.getByRole('link',{name:'Ouvrir la page source'}).count(),0);
  await result.getByRole('region',{name:'Notes.txt'}).getByText(/La norme d’un vecteur/).waitFor();
  assert.equal(await result.getByText('Autre.txt',{exact:true}).count(),0);
  await result.getByRole('button',{name:'Enregistrer le résultat'}).click();
  await page.getByRole('status').filter({hasText:'Résultat enregistré.'}).waitFor();
  await input.setInputFiles({name:'incomplet.pptx',mimeType:'application/vnd.openxmlformats-officedocument.presentationml.presentation',buffer:Buffer.from(zipSync({'ppt/slides/slide1.xml':strToU8(sld('Extrait sans manifeste.'))}))});
  await page.getByRole('alert').filter({hasText:/Structure PowerPoint incomplète/}).waitFor();
  await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller),{timeout:30000});
  await page.reload();
  await select.waitFor();
  await page.context().setOffline(true);
  await page.reload();
  await page.getByRole('button',{name:'Comparer deux documents · vecteur norme',exact:true}).click();
  await presentation.getByText('Révision.pptx · diapositive 1',{exact:true}).waitFor();
  await page.setViewportSize({width:390,height:844});
  assert.ok(await page.locator('.nx-main').evaluate(node=>node.scrollWidth<=node.clientWidth+1));
  assert.deepEqual(errors,[]);
  console.log('Fusion : ordre réel des diapositives, recherche répartie entre les deux sources, citation et résultat préservés.');
} finally { await browser.close(); }
