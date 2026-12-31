import { preview } from 'vite';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
const outDir = process.argv.find(arg=>arg.startsWith('--out='))?.slice(6) || 'dist';
const server = await preview({build:{outDir},preview:{host:'127.0.0.1',port:5234,open:false},logLevel:'error'});
let browser;
try {
 const base = server.resolvedUrls.local[0];
 console.log(base);
 if (process.argv.includes('--site')) console.log((await promisify(execFile)(process.execPath, ['scripts/site-smoke.mjs', base])).stdout);
 browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:1366,height:800}});
 const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
 page.setDefaultTimeout(60000);
 page.on('console',m=>{if(m.type()==='error') console.log(m.text().slice(0,180))});
 await page.goto(base+'open-world?verify'+(process.argv.includes('--harbor-only')?'&localScene=1':''),{waitUntil:'domcontentloaded'});
 const toggle=page.locator('.ow-title-copy button[aria-pressed]').first();
 await toggle.waitFor();
 await page.waitForFunction(()=>window.__openWorldTest);
 console.log(await toggle.innerText());
 if (!process.argv.includes('--harbor-only')) await page.locator('.ow-title-copy button[aria-pressed=false]').first().click();
 await page.waitForURL(/localScene/);
 await page.waitForFunction(()=>window.__openWorldTest?.snapshot().localScene?.indexedEntries===4600);
 await page.evaluate(()=>window.__openWorldTest.startNew());
 if (!process.argv.includes('--harbor-only')) for (const id of ['world:calculators','world:classes','world:hyper-communication','world:land-allocation','math:nyaumae8','stories:fragments','characters:miiya','hub:atlas','other:api-docs','other:ocr']){
  console.log('Opening', id);
  await page.evaluate(id=>window.__openWorldTest.open(id),id);
  await page.waitForFunction(()=>document.querySelector('.ow-panel-body')?.innerText.trim().length>20);
  console.log(id,(await page.locator('.ow-panel-body').innerText()).slice(0,48));
  if (id === 'characters:miiya') assert.equal(await page.locator('.ow-panel-body video').count(),2);
  if (id === 'hub:atlas') assert.equal(await page.locator('.ow-panel-body video').count(),1);
  if(id==='world:calculators'){
   const select=page.locator('.ow-panel-body select').first();
   assert.equal(await select.locator('option').count(),35);
   await select.selectOption({index:1});
  }
  if (id==='other:api-docs') {
   const dir = page.locator('.ow-providers');
   await dir.waitFor();
   assert.equal(await dir.locator('details').count(),17);
   await dir.locator('input').fill('deepseek-reasoner');
   assert.equal(await dir.locator('details').count(),1);
   const card=dir.locator('details[data-provider="deepseek"]');
   await card.locator('summary').click();
   assert.match(await card.innerText(),/POST \/chat\/completions/);
   await dir.locator('input').fill('not-a-known-example-1024');
   assert.equal(await dir.locator('details').count(),0);
   await dir.locator('input').fill('');
   assert.equal(await dir.locator('details').count(),17);
   assert.equal(new URL(page.url()).pathname,'/open-world');
   console.log('Provider search and details passed');
  }
  if (id==='other:ocr') {
   const input=page.locator('.ow-panel-body .ocr-page input[type=file]');
   await input.waitFor({state:'attached'});
   assert.equal(await input.getAttribute('accept'),'image/*');
   if (process.argv.includes('--ocr-sheet')) {
    // Synthetic fixed-layout sheet checks real inference, not handwriting accuracy.
    const png = await page.evaluate(()=>{
     const canvas=document.createElement('canvas');
     canvas.width=1240; canvas.height=1754;
     const ctx=canvas.getContext('2d');
     ctx.fillStyle='#ffffff'; ctx.fillRect(0,0,1240,1754);
     ctx.fillStyle='#101010';
     for(let row=0;row<20;row++) for(let col=0;col<15;col++){
      const x=273+59*col, y=236+59.25*row;
      ctx.fillRect(x+12,y+27,33,5);
      if(row%2) ctx.fillRect(x+26,y+13,5,32);
     }
     return canvas.toDataURL().split(',')[1];
    });
    await input.setInputFiles({name:'test-sheet.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});
    await page.locator('.ocr-facts, .ocr-error').first().waitFor({timeout:180000});
    assert.equal(await page.locator('.ocr-error').count(),0,await page.locator('.ocr-error').allTextContents().then(a=>a.join(' ')));
    assert.equal(await page.locator('.ocr-facts b').first().innerText(),'300');
    assert.equal(await page.locator('.ocr-table tbody td').count(),300);
    console.log('OCR runtime',await page.locator('.ocr-status').innerText());
   }
  }
  const started = Date.now();
  await page.locator('.ow-panel-head button.ow-icon-button').click();
  await page.locator('.ow-panel').waitFor({state:'detached'});
  const closed=await page.evaluate(()=>window.__openWorldTest.snapshot());
  assert.equal(closed.phase,'playing');
  assert.equal(closed.panelId,null);
  console.log('Closed',id,Date.now()-started,'ms');
 }
 if (!process.argv.includes('--harbor-only')) {
  await page.keyboard.press('m');
  const search = page.locator('.ow-map-panel input');
  await search.fill('两只老鼠');
  await page.locator('.ow-map-entry-name').filter({hasText:'两只老鼠'}).first().waitFor();
  await search.fill('亲缘距离公式');
  await page.locator('.ow-map-entry-name').filter({hasText:'亲缘距离公式'}).first().waitFor();
  for (const name of ['API 服务商目录','手写识别']) {
   await search.fill(name);
   const row = page.locator('.ow-map-entry').filter({hasText:name}).first();
   await row.locator('.ow-map-entry-name.is-visited').waitFor();
   assert.equal(await row.locator('.ow-map-entry-open:not(.is-warp)').count(), 1);
  }
  await page.locator('.ow-map-panel button.ow-icon-button').first().click();
  console.log('Collection search passed');
 }
 const progress = () => page.evaluate(()=>{
  const {visited,stardust,shards,achievements} = window.__openWorldTest.snapshot();
  return {visited,stardust,shards,achievements};
 });
 const beforeHarbor = await progress();
 await page.locator('[data-harbor-travel]').click();
 await page.waitForFunction(()=>window.__openWorldTest.snapshot().localScene.harbor.length>0);
 const harbor = await page.evaluate(()=>window.__openWorldTest.snapshot().localScene.harbor);
 console.log('Harbor', harbor.length, harbor.map(h=>h.id).join(','));
 assert.equal(harbor.length,24);
 await page.waitForFunction(()=>window.__openWorldTest.snapshot().localScene.modelReady===true);
 console.log('Blender GLB loaded');
 if (process.argv.includes('--capture')) await page.screenshot({path:'tmp/harbor-in-game.png'});
 const use = async (id, action) => {
  await page.waitForFunction(id=>window.__openWorldTest.snapshot().localScene.targetId===id,id);
  const interact = page.locator('button.ow-interaction');
  await interact.click({timeout:30000});
  await page.locator('[data-harbor-action='+action+']').click();
  await page.locator('.ow-local-panel').waitFor({state:'detached'});
  console.log('used',id,action);
 };
 const approach = async id => {
  const slot = harbor.find(s=>s.id===id);
  await page.evaluate(({x,z})=>window.__openWorldTest.place(x-1.6,0.45,z),slot);
 };
 await use('wg2a-0090','gate');
 await page.waitForFunction(()=>window.__openWorldTest.snapshot().localScene.gateLift===1);
 await approach('wg2a-0139');
 await use('wg2a-0139','light');
 assert.deepEqual(await page.evaluate(()=>window.__openWorldTest.snapshot().localScene.lights),['wg2a-0139']);
 await approach('wg2a-0731');
 await use('wg2a-0731','sit');
 assert.equal(await page.evaluate(()=>window.__openWorldTest.snapshot().localScene.seated),true);
 await use('wg2a-0731','sit');
 assert.equal(await page.evaluate(()=>window.__openWorldTest.snapshot().localScene.seated),false);
 assert.deepEqual(await progress(),beforeHarbor,'Harbor preview changed exploration progress');
 console.log('Harbor progress unchanged',beforeHarbor.visited,beforeHarbor.stardust);
 await page.locator('[data-harbor-travel]').click();
 await page.evaluate(()=>window.__openWorldTest.travel('world:calculators'));
 await page.waitForFunction(()=>window.__openWorldTest.snapshot().localScene.instantiated>0);
 console.log('active',await page.evaluate(()=>window.__openWorldTest.snapshot().localScene.instantiated));
 assert.deepEqual(errors,[]);
} finally {await browser?.close();server.httpServer.closeAllConnections();server.httpServer.close()}
