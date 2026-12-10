import {chromium} from 'playwright';import assert from 'node:assert/strict';import fs from 'node:fs/promises';
const b=await chromium.launch({headless:true});const c=await b.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
await c.addInitScript(()=>{if(window===window.top)localStorage.setItem('studyx.guest','1')});await c.route('**/*.supabase.co/**',r=>r.abort());await c.route('**/api/pronote/**',r=>r.fulfill({status:503,body:'{}'}));
const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
async function go(path){await p.goto('http://127.0.0.1:5177/#/'+path);await p.locator('.arena-navigation').waitFor();await p.locator('#main-content h1').waitFor();}
try{
 await go('math');await p.getByLabel('Expression mathématique',{exact:true}).fill('2+3*4');await p.getByLabel('Expression mathématique',{exact:true}).press('Enter');await p.waitForTimeout(300);assert((await p.locator('#main-content').innerText()).includes('14'));console.log('calculator');
 await p.getByRole('tab',{name:'Graphiques',exact:true}).click();await p.locator('.arena-page svg text').first().waitFor({timeout:30000});console.log('graph');
 await go('languages?tab=exercices');const question=await p.locator('#main-content').textContent();assert(question.includes('Traduis'));await p.getByRole('textbox',{name:'Votre réponse',exact:true}).fill('incorrect');await p.getByRole('button',{name:'Valider',exact:true}).click();await p.getByText('Attendu :',{exact:false}).waitFor();assert(await p.getByRole('button',{name:'Valider',exact:true}).isDisabled());
 await p.getByRole('button',{name:'Autre question',exact:true}).click();assert.equal(await p.getByRole('textbox',{name:'Votre réponse',exact:true}).inputValue(),'');
 await go('projects');await p.getByRole('button',{name:'Nouveau projet',exact:true}).click();await p.getByRole('dialog').getByLabel('Titre *',{exact:true}).fill('Projet créé par interface');await p.getByRole('button',{name:'Créer le projet',exact:true}).click();await p.getByText('Projet créé par interface',{exact:true}).first().waitFor();
 await go('oral');await p.getByRole('tab',{name:/Enregistrements/}).click();await p.getByRole('button',{name:/Nouvelle session/i}).click();await p.getByRole('tab',{name:'Préparation',exact:true}).click();await p.getByLabel('Titre de la partie 1',{exact:true}).waitFor();assert.equal(await p.getByLabel('Titre de la partie 1',{exact:true}).inputValue(),'Introduction');
 await go('atlas-monde');await p.getByRole('button',{name:'Commencer le quiz',exact:true}).click();const quizTitle=p.getByText(/Capitale de/);await quizTitle.waitFor();await quizTitle.locator('..').getByRole('button').first().click();const count=await p.evaluate(async()=>{const{getDB}=await import('/src/arena/core/database/db.ts');return(await getDB().attempts.toArray()).filter(a=>a.source==='atlas').length});assert.equal(count,1);
 await go('command');await p.getByRole('button',{name:'Ouvrir la palette de commandes',exact:true}).click();await p.getByRole('dialog',{name:'Recherche universelle'}).waitFor();await p.getByRole('textbox',{name:'Rechercher dans STUDYX',exact:true}).fill('Projet créé par interface');await p.getByRole('dialog').getByRole('button',{name:/Projet créé par interface/}).click();await p.getByText('Projet créé par interface',{exact:true}).first().waitFor();
 console.log('PASS UI: calculator, graph, visible language question/correction, project creation, oral plan, Atlas quiz, universal command.');
 for(const width of [390,768,1024,1440]){
  await p.setViewportSize({width,height:width<500?844:1000});
  for(const route of ['briefing','brain','mastery','mistakes','oral','projects','languages','atlas-monde','code','timeline','math']){
   await go(route);await p.waitForTimeout(180);const size=await p.evaluate(()=>({w:innerWidth,scroll:document.documentElement.scrollWidth}));assert(size.scroll<=size.w+2,`${route} ${width}: overflow ${JSON.stringify(size)}`);
  }
  await p.screenshot({path:`/tmp/studyx-arena-${width}.png`,fullPage:true});console.log('RESPONSIVE',width);
 }
 assert.deepEqual(errors,[]);
}finally{await b.close()}
