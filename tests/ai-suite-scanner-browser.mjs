import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const root=process.env.STUDYX_TEST_URL??'http://127.0.0.1:5187';
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH??'/usr/bin/chromium'});
try{
 const page=await browser.newPage();
 page.setDefaultTimeout(20000);
 await page.addInitScript(()=>localStorage.setItem('studyx.guest','1'));
 const sent=[];
 page.on('request',request=>{if(request.method()==='POST'&&/^https?:/.test(request.url())&&!request.url().startsWith(root+'/'))sent.push(request.url());});
 await page.goto(root+'/#/ia-suite');
 await page.getByRole('link',{name:'Photographier un exercice'}).click();
 const image=await page.evaluate(()=>{
  const canvas=document.createElement('canvas');
  canvas.width=700;canvas.height=170;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='white';ctx.fillRect(0,0,700,170);
  ctx.fillStyle='black';ctx.font='34px Arial';ctx.fillText('Le vecteur indique une direction.',30,75);
  return canvas.toDataURL('image/png').split(',')[1];
 });
 await page.getByLabel('Photo du cours').setInputFiles({name:'exercice.png',mimeType:'image/png',buffer:Buffer.from(image,'base64')});
 await page.getByRole('button',{name:'Extraire le texte de la photo'}).click();
 await page.waitForFunction(()=>document.querySelector('textarea')?.value.includes('vecteur'),{timeout:90000});
 const text=page.getByLabel('Texte à relire et corriger');
 if (await text.isDisabled()) throw Error('Scanner reste occupé après le délai de vérification');
 await text.fill('Un vecteur indique une direction et un sens.');
 await page.getByRole('button',{name:'Enregistrer ma note',exact:true}).click();
 await page.getByRole('link',{name:'Étudier la note dans AI Suite'}).click();
 assert.match(page.url(),/ia-suite\?source=/);
 assert.ok(await page.getByLabel('Document sélectionné').inputValue());
 assert.deepEqual(sent,[]);
 console.log('Scanner : OCR réel, correction et note sélectionnée dans AI Suite.');
}finally{await browser.close();}
