// A disposable guest profile exercises local workspace changes, without Auth calls.
import {chromium} from 'playwright';
import fs from 'node:fs';
const base=process.env.STUDYX_TEST_URL||'http://127.0.0.1:5174';
const browser=await chromium.launch({headless:true});
const context=await browser.newContext();
await context.addInitScript(()=>localStorage.setItem('studyx.guest','1'));
const page=await context.newPage();const results=[];
try{
 await page.goto(base+'/#/bibliotheque',{waitUntil:'domcontentloaded'});
 await page.getByRole('heading',{name:'Bibliothèque',exact:true}).waitFor();
 const checks=await page.evaluate(async()=>{
  const {blobStore,switchWorkspace}=await import('/src/legacy/core/store.js');
  const checks=[];
  await blobStore.put('private-test',new Blob(['espace invité'],{type:'text/plain'}));
  let release;const barrier=new Promise(r=>release=r);
  const slow=new Blob(['import interrompu']);slow.arrayBuffer=async()=>{await barrier;return new TextEncoder().encode('import interrompu').buffer};
  const pending=blobStore.put('slow-test',slow);
  await switchWorkspace('11111111-1111-4111-8111-111111111111');release();
  checks.push({name:'Import en cours refusé après changement d’espace',ok:await pending===false});
  checks.push({name:'Aucun fichier de l’invité dans le nouvel espace',ok:await blobStore.get('private-test')===null&&await blobStore.get('slow-test')===null});
  await switchWorkspace('');
  const original=await blobStore.get('private-test');
  checks.push({name:'Fichier original conservé dans l’espace invité',ok:original instanceof Blob&&await original.text()==='espace invité'});
  return checks;
 });results.push(...checks);for(const r of checks)console.log(r.ok?'PASS':'FAIL',r.name);
}catch(e){results.push({name:'Parcours de séparation des fichiers',ok:false,error:e.message});console.log('FAIL',e.message)}
await browser.close();fs.writeFileSync('docs/workspace-files-tests.json',JSON.stringify({base,localWorkspacesOnly:true,results},null,2));
if(results.some(r=>!r.ok))process.exitCode=1;
