import {chromium} from 'playwright';
import fs from 'node:fs';
const base=process.env.STUDYX_TEST_URL||'http://127.0.0.1:4173',results=[],errors=[];
const browser=await chromium.launch({headless:true});const context=await browser.newContext({viewport:{width:1440,height:1000}});
await context.addInitScript(()=>{if(window===window.top)localStorage.setItem('studyx.guest','1')});
const page=await context.newPage();page.setDefaultTimeout(20000);page.on('pageerror',e=>errors.push(e.message));
async function check(name,fn){try{await fn();results.push({name,ok:true});console.log('PASS',name)}catch(e){results.push({name,ok:false,error:e.message});console.log('FAIL',name,e.message.slice(0,400))}}
await check('MathLVL dans la bibliothèque, filtre éditeur et ouverture de sa fiche',async()=>{
 await page.goto(base+'/#/bibliotheque');await page.getByLabel('Filtrer par éditeur',{exact:true}).selectOption('MathLVL');
 const card=page.getByRole('region',{name:'MathLVL — Maths Seconde',exact:true});await card.waitFor();
 await card.getByRole('heading',{name:'MathLVL — Maths Seconde',exact:true}).getByRole('link').click();
 await page.getByRole('heading',{name:'MathLVL — Maths Seconde',level:1,exact:true}).waitFor();
});
await check('19 liens de chapitres, ressources à venir distinguées, fiches PDF externes',async()=>{
 const region=page.getByRole('region',{name:'Chapitres MathLVL',exact:true});
 if(await region.locator('li').count()!==19||await region.getByRole('checkbox',{name:'Étudié',exact:true}).count()!==18)throw Error('Catalogue incohérent');
 for(const link of await region.locator('li>a').all()){
  if(!/^https:\/\/mathlvl.fr\/seconde\//.test(await link.getAttribute('href'))||await link.getAttribute('target')!=='_blank')throw Error('Lien externe incorrect');
 }
 const pdf=region.getByRole('link',{name:'Ouvrir les fiches de seconde en PDF',exact:true});
 if(!new URL(await pdf.getAttribute('href')).pathname.endsWith('fiches-de-revision.pdf'))throw Error('PDF absent');
 if(await page.locator('iframe').count())throw Error('Site tiers intégré à tort');
});
await check('Progression manuelle MathLVL mémorisée sans valider le cours scolaire',async()=>{
 await page.getByRole('region',{name:'Chapitres MathLVL',exact:true}).getByRole('checkbox',{name:'Étudié',exact:true}).first().check();
 await page.waitForTimeout(500);await page.reload();
 if(!await page.getByRole('region',{name:'Chapitres MathLVL',exact:true}).getByRole('checkbox',{name:'Étudié',exact:true}).first().isChecked())throw Error('Suivi perdu');
 if(!(await page.locator('.lib-reader-heading p').innerText()).includes('6 %'))throw Error('Progression incorrecte');
 await page.goto(base+'/#/lecon/math-01');await page.getByRole('button',{name:'Marquer comme lu',exact:true}).waitFor();
});
await check('Cours de maths : liens thématiques et accès à MathLVL',async()=>{
 await page.getByRole('button',{name:'MathLVL',exact:true}).click();const region=page.getByRole('region',{name:'Ressources MathLVL pour ce cours',exact:true});
 const link=region.getByRole('link',{name:'Calcul numérique',exact:false});
 if(await link.getAttribute('href')!=='https://mathlvl.fr/seconde/nombres-et-calculs')throw Error('Mauvaise association');
 await region.getByRole('link',{name:'Ma collection MathLVL',exact:true}).click();
 await page.getByRole('heading',{name:'MathLVL — Maths Seconde',level:1,exact:true}).waitFor();
});
await check('MathLVL sur iPhone : fiche et cours sans débordement',async()=>{
 await page.setViewportSize({width:390,height:844});
 for(const path of ['/bibliotheque/mathlvl-seconde','/lecon/math-01']){
  await page.goto(base+'/#'+path);await page.getByRole('heading',{level:1}).waitFor();
  if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1))throw Error('Débordement '+path);
 }
 await page.screenshot({path:'docs/mathlvl-mobile.png',fullPage:true});
});
await browser.close();fs.writeFileSync('docs/mathlvl-browser-tests.json',JSON.stringify({base,results,errors},null,2));if(results.some(r=>!r.ok)||errors.length)process.exitCode=1;
