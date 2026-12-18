import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { chromium } from 'playwright';

const url=process.env.STUDYX_TEST_URL||'http://127.0.0.1:5187';
const captures=process.env.NEXUS_SCREENSHOTS;
const require=createRequire(import.meta.url);
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const context=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
await context.addInitScript(()=>localStorage.setItem('studyx.guest','1'));
const page=await context.newPage();
const errors=[];
page.on('pageerror',error=>errors.push(error.message));
page.setDefaultTimeout(16000);
const dock=()=>page.getByRole('navigation',{name:'Dock Nexus'});
const sidebar=()=>page.getByRole('navigation',{name:'Navigation principale'});
const tabs=()=>page.getByRole('navigation',{name:'Onglets ouverts'});
const go=async path=>page.goto(url+'/#'+path);
async function capture(name){
  if(!captures)return;
  await mkdir(captures,{recursive:true});
  await page.screenshot({path:captures+'/'+name+'.png'});
}
async function audit(selector){
  const violations=await page.evaluate(async scope=>(await window.axe.run(scope,{
    runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']},
  })).violations.map(item=>({rule:item.id,targets:item.nodes.map(node=>node.target)})),selector);
  assert.deepEqual(violations,[],selector);
}
async function home(){
  await go('/');
  await page.getByRole('heading',{name:/Bonjour|Bonsoir/}).waitFor();
}
try{
  await home();
  await page.getByText('Aucune note enregistrée.',{exact:true}).waitFor();
  await capture('nexus-mac');
  await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
  await audit('.nexus-shell');
  assert.equal(await sidebar().getByRole('link').count(),6);
  await sidebar().getByRole('link',{name:'Explorer',exact:true}).click();
  await page.getByRole('heading',{name:'Explorer',exact:true}).waitFor();

  await dock().getByRole('button',{name:'Ouvrir le lanceur'}).click();
  const launcher=page.getByRole('dialog',{name:'Lanceur STUDYX'});
  await audit('.nexus-launcher');
  const moduleSearch=launcher.getByRole('searchbox',{name:'Rechercher un module'});
  await moduleSearch.fill('Éditeur de formules');
  await launcher.getByRole('button',{name:'Épingler Éditeur de formules'}).click();
  assert.equal(await launcher.getByRole('button',{name:'Épingler Éditeur de formules'}).getAttribute('aria-pressed'),'true');
  await launcher.getByRole('link',{name:'Éditeur de formules'}).click();
  await page.getByRole('heading',{name:'Écrire les maths clairement'}).waitFor();
  await dock().getByRole('link',{name:'Éditeur de formules'}).waitFor();

  await page.keyboard.press('Control+k');
  const command=page.getByRole('dialog',{name:'Recherche universelle'});
  await command.getByRole('textbox').fill('Simulateur de moyenne');
  await command.getByRole('button',{name:/Simulateur de moyenne/}).click();
  await page.getByRole('heading',{name:'Et si j’obtenais cette note ?'}).waitFor();
  await tabs().getByRole('link',{name:'Éditeur de formules',exact:true}).click();
  await page.getByRole('heading',{name:'Écrire les maths clairement'}).waitFor();
  await page.reload();
  await tabs().getByRole('link',{name:'Simulateur de moyenne',exact:true}).waitFor();
  await tabs().getByRole('button',{name:'Fermer l’onglet Simulateur de moyenne'}).click();
  assert.equal(await tabs().getByRole('link',{name:'Simulateur de moyenne',exact:true}).count(),0);

  await go('/nexus/workspaces');
  await page.getByLabel('Nom du nouvel espace').fill('Mes révisions');
  await page.getByRole('button',{name:'Créer l’espace'}).click();
  await page.waitForURL(/#\/nexus\/workspaces\/[a-f0-9-]+$/);
  const workspaceRoute=page.url();
  assert.match(workspaceRoute,/#\/nexus\/workspaces\/[a-f0-9-]+$/);
  await page.getByRole('region',{name:'Panneau 1'}).getByRole('heading',{name:'Écrire les maths clairement'}).waitFor();
  await page.getByRole('region',{name:'Panneau 2'}).getByRole('heading',{name:'Et si j’obtenais cette note ?'}).waitFor();
  const divider=page.getByRole('slider',{name:'Largeur du premier panneau'});
  await divider.press('ArrowRight');
  await page.getByRole('status').filter({hasText:'Disposition enregistrée.'}).waitFor();
  await page.reload();
  assert.equal(await divider.inputValue(),'51');
  assert.equal(page.url(),workspaceRoute);
  await capture('nexus-espace');

  await go('/nexus/settings');
  await page.getByLabel('Mode d’apparence').selectOption('light');
  await home();
  assert.equal(await page.locator('.nexus-shell').getAttribute('data-nx-look'),'light');
  await capture('nexus-light');
  await go('/nexus/settings');
  await page.getByLabel('Mode d’apparence').selectOption('immersive');
  await home();

  for(const [width,height,file] of [[1180,820,'nexus-tablette-paysage'],[820,1180,'nexus-tablette-portrait'],[390,844,'nexus-iphone']]){
    await page.setViewportSize({width,height});
    await page.waitForFunction(()=>document.querySelector('.nx-main').clientWidth>0);
    assert.ok(await page.locator('.nx-main').evaluate(node=>node.scrollWidth<=node.clientWidth+1),file);
    await dock().getByRole('button',{name:'Ouvrir le lanceur'}).waitFor();
    await capture(file);
  }
  await page.getByRole('button',{name:'Ouvrir le menu',exact:true}).click();
  await sidebar().getByRole('link',{name:'Bibliothèque',exact:true}).click();
  await page.getByRole('heading',{name:'Bibliothèque',exact:true}).waitFor();
  assert.equal(await sidebar().count(),0);
  await page.goto(workspaceRoute);
  await page.getByRole('button',{name:'Panneau 2',exact:true}).click();
  await page.getByRole('region',{name:'Panneau 2'}).getByRole('heading',{name:'Et si j’obtenais cette note ?'}).waitFor();
  assert.equal(await page.getByRole('region',{name:'Panneau 1'}).count(),0);

  await go('/parametres');
  await page.getByLabel('Ressources hors connexion',{exact:true}).selectOption('tout');
  await page.getByRole('button',{name:'Préparer hors connexion',exact:true}).click();
  await page.getByRole('status').filter({hasText:'ressources prêtes hors connexion'}).waitFor({timeout:60000});
  await context.setOffline(true);
  await home();
  await page.reload();
  await page.getByRole('heading',{name:/Bonjour|Bonsoir/}).waitFor();
  await page.keyboard.press('Control+k');
  await command.getByRole('textbox').fill('Éditeur de formules');
  await command.getByRole('button',{name:/Éditeur de formules/}).click();
  await page.getByRole('heading',{name:'Écrire les maths clairement'}).waitFor();
  assert.deepEqual(errors,[]);
  console.log('Nexus : accueil, espaces, Dock, Command, onglets, split, apparences, mobile et fonctionnement hors connexion vérifiés.');
}finally{
  await browser.close();
}
