import {chromium} from 'playwright';
import fs from 'node:fs';
const base=process.env.STUDYX_TEST_URL||'http://127.0.0.1:4173';
process.title='studyx-library-qa-offline';
const backupPath='/private/tmp/studyx-library-backup-chromium-desktop.json';
const backup=JSON.parse(fs.readFileSync(backupPath,'utf8'));
const book=backup.state.library.books.find(b=>b.title==='Manuel SVT personnel test');
if(!book)throw Error('Exécuter le test du lecteur sur ordinateur avant ce test.');
const browser=await chromium.launch({headless:true});
const context=await browser.newContext({viewport:{width:1440,height:1100},acceptDownloads:true});
await context.addInitScript(()=>{if(window===window.top)localStorage.setItem('studyx.guest','1')});
const page=await context.newPage(),results=[],errors=[];
page.setDefaultTimeout(30000);page.on('pageerror',e=>errors.push(e.message));
async function check(name,fn){try{await fn();results.push({name,ok:true});console.log('PASS',name)}catch(e){results.push({name,ok:false,error:e.message});console.log('FAIL',name,e.message.slice(0,500));}}
await check('Restauration complète : PDF, notes, signets et surlignage',async()=>{
 await page.goto(base+'/#/parametres',{waitUntil:'domcontentloaded'});
 await page.getByRole('button',{name:'Exporter tout',exact:true}).waitFor();
 page.once('dialog',d=>d.accept());await page.locator('input[type=file]').setInputFiles(backupPath);
 await page.getByRole('status').filter({hasText:/restaur/i}).waitFor();
 await page.goto(base+'/#/bibliotheque/'+book.id,{waitUntil:'domcontentloaded'});
 await page.locator('.lib-text-layer span').first().waitFor();
 if(!(await page.getByLabel('Notes du manuel',{exact:true}).inputValue()).includes('Notes personnelles'))throw Error('Notes perdues');
 await page.getByLabel('Page du document',{exact:true}).fill('1');
 await page.locator('.lib-pdf-highlight').first().waitFor();
 await page.getByLabel('Page du document',{exact:true}).fill('2');
 await page.waitForFunction(()=>document.querySelector('button[aria-label="Ajouter ou retirer un signet"]')?.getAttribute('aria-pressed')==='true');
});
await check('Préparation des ressources de lecture hors connexion',async()=>{
 await page.goto(base+'/#/parametres',{waitUntil:'domcontentloaded'});
 await page.getByLabel('Ressources hors connexion',{exact:true}).selectOption('tout');
 await page.getByRole('button',{name:'Préparer hors connexion',exact:true}).click();
 await page.getByRole('status').filter({hasText:'ressources prêtes hors connexion'}).waitFor({timeout:120000});
 await page.evaluate(async()=>{await navigator.serviceWorker.ready});await page.reload();
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
});
await check('PDF et sauvegarde des notes utilisables sans réseau après rechargement',async()=>{
 await context.setOffline(true);
 await page.goto(base+'/#/bibliotheque/'+book.id,{waitUntil:'domcontentloaded'});
 await page.locator('.lib-text-layer span').first().waitFor();
 await page.getByLabel('Notes du manuel',{exact:true}).fill('Note PDF écrite hors connexion.');
 await page.getByRole('button',{name:'Enregistrer mes notes',exact:true}).click();
 await page.getByText('Notes enregistrées.',{exact:true}).waitFor();
 await page.reload();await page.locator('.lib-text-layer span').first().waitFor();
 if(await page.getByLabel('Notes du manuel',{exact:true}).inputValue()!=='Note PDF écrite hors connexion.')throw Error('Note hors connexion perdue');
 await page.getByLabel('Page du document',{exact:true}).fill('3');
 await page.locator('.lib-text-layer').getByText('Membrane : elle delimite chaque cellule.',{exact:true}).waitFor();
 await context.setOffline(false);
});
await check('Un autre profil de navigateur ne reçoit pas le PDF privé',async()=>{
 const other=await browser.newContext();await other.addInitScript(()=>localStorage.setItem('studyx.guest','1'));
 const p=await other.newPage();await p.goto(base+'/#/bibliotheque',{waitUntil:'domcontentloaded'});
 await p.getByRole('heading',{name:'Bibliothèque',exact:true}).waitFor();
 if(await p.getByRole('heading',{name:book.title,exact:true}).count())throw Error('Document partagé entre profils');
 await other.close();
});
await browser.close();fs.writeFileSync('docs/library-offline-tests.json',JSON.stringify({base,results,errors},null,2));
if(results.some(r=>!r.ok)||errors.length)process.exitCode=1;
