import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const b=await chromium.launch({headless:true});
const c=await b.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
await c.addInitScript(()=>{if(window===window.top)localStorage.setItem('studyx.guest','1')});
await c.route('**/*.supabase.co/**',r=>r.abort());
await c.route('**/api/pronote/**',r=>r.fulfill({status:503,body:'{}'}));
const p=await c.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
for(const route of ['briefing','mastery','mistakes','projects','oral','languages','atlas-monde','code','timeline','math','brain','command']){
 await p.goto('http://127.0.0.1:5177/#/'+route);
 await p.locator('.arena-navigation').waitFor({timeout:60000});
 await p.waitForTimeout(900);
 const text=await p.locator('#main-content').innerText();
 assert(!text.includes('n’a pas pu s’ouvrir')&&!text.includes('n’a pas pu démarrer'),`${route}: ${text.slice(0,300)}`);
 assert.equal(await p.locator('vite-error-overlay').count(),0,route);
 console.log(route,await p.locator('#main-content h1').allTextContents());
}
await p.screenshot({path:'/tmp/studyx-arena-desktop.png',fullPage:true});
assert.deepEqual(errors,[]);
await b.close();
