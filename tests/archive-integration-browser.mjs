import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium'});
const context=await browser.newContext({ viewport:{ width: 1180, height: 820 }, reducedMotion:'reduce' });
await context.addInitScript(()=>localStorage.setItem('studyx.guest','1'));
const page=await context.newPage();
page.setDefaultTimeout(20000);
const errors=[];
page.on('pageerror',error=>errors.push(error.message));
const root=process.env.STUDYX_TEST_URL||'http://127.0.0.1:5187';
const go=(path)=>page.goto(root+'/#'+path);
try {
  await go('/nexus/apps');
  await page.getByRole('searchbox',{name:'Filtrer les outils'}).fill('finance');
  await page.getByRole('link',{name:/FINANCEX/}).click();
  await page.getByRole('heading',{name:'FINANCEX',exact:true}).waitFor();
  assert.equal(await page.locator('.finance-scope section .grid > button').count(),6);
  await page.locator('.finance-scope').getByRole('button',{name:/Les intérêts composés/}).click();
  await page.getByRole('tab',{name:/Laboratoire/}).click();
  const capital=page.getByRole('slider',{name:/Capital de départ/});
  await capital.press('End');
  assert.equal(await capital.inputValue(),'5000');
  await page.getByRole('tab',{name:/Quiz/}).click();
  await page.getByRole('button',{name:/Tous les modules/}).click();
  await page.getByText('2/18 étapes').waitFor();
  await page.waitForFunction(()=>new Promise(resolve=>{
    const open=indexedDB.open('studyx');
    open.onsuccess=()=>{
      const db=open.result;
      const request=db.transaction('kv').objectStore('kv').get('state');
      request.onsuccess=()=>{db.close();resolve(Boolean(request.result?.financeEducation?.visited?.['interets:lab']));};
      request.onerror=()=>{db.close();resolve(false);};
    };
    open.onerror=()=>resolve(false);
  }));
  await page.reload();
  await page.getByText('2/18 étapes').waitFor();

  await go('/professor?lesson=math-09');
  const ink=page.locator('.pfInkSurface').first();
  await ink.waitFor();
  const widths=await ink.evaluate(async el=>{
    const box=el.getBoundingClientRect();
    const widths=[];
    for(const pressure of [0.2,0.9]){
      const event=(type,delta)=>el.dispatchEvent(new PointerEvent(type,{
        bubbles:true,cancelable:true,pointerType:'pen',pointerId:13,button:0,buttons:type==='pointerup'?0:1,
        pressure:type==='pointerup'?0:pressure,clientX:box.left+45+delta,clientY:box.top+40+delta,
      }));
      event('pointerdown',0);event('pointermove',30);event('pointerup',38);
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      const path=el.parentElement.querySelector('svg > g[pointer-events="none"]:last-child path:last-child');
      widths.push(Number(path?.getAttribute('stroke-width')));
    }
    return widths;
  });
  assert.ok(widths[0]>0 && widths[1]>widths[0], JSON.stringify(widths));

  await go('/nexus/apps');
  await page.getByRole('button',{name:'Récents',exact:true}).click();
  const recent=page.getByRole('dialog',{name:'Récents'});
  const pin=recent.getByRole('button',{name:/Épingler Professor/}).first();
  await pin.click();
  await recent.getByRole('button',{name:'Effacer les récents',exact:true}).click();
  await recent.getByRole('button',{name:'Effacer les pages non épinglées',exact:true}).click();
  assert.equal(await recent.getByRole('link').count(),1);
  assert.match(await recent.getByRole('link').first().innerText(),/Professor/);
  await page.keyboard.press('Escape');
  await go('/nexus/apps');
  await page.setViewportSize({width:390,height:844});
  assert.ok(await page.locator('.nx-main').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  assert.deepEqual(errors,[]);
  console.log('Navigation, récents, Pencil synthétique et FINANCEX avec persistance IndexedDB vérifiés.');
} finally {
  await browser.close();
}
