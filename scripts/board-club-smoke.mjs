// Local production preview, with a disposable browser profile. Never modify a visitor save.
import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { preview } from 'vite';

const [outDir='dist',output] = process.argv.slice(2);
if (output) await mkdir(output,{recursive:true});
const server=await preview({build:{outDir},preview:{host:'127.0.0.1',port:5354,strictPort:true,open:false},logLevel:'error'});
const browser=await chromium.launch({
  ...(process.env.CHESS_BROWSER_PATH ? {executablePath:process.env.CHESS_BROWSER_PATH} :
      process.platform==='win32'?{channel:'msedge'}:{}),
  headless:true,args:['--enable-unsafe-swiftshader','--disable-background-networking'],
});
const page=await browser.newPage({viewport:{width:1366,height:880},locale:'zh-CN',reducedMotion:'reduce'});
const errors=[];
page.on('pageerror',e=>{errors.push(e.message);console.log('pageerror',e.message);});
page.setDefaultTimeout(45000);
const png=async name=>{
  if (output) await page.screenshot({path:join(output,'club-'+name+'.png'),animations:'disabled',timeout:45000});
};
const probe=()=>page.evaluate(()=>window.__openWorldTest.snapshot());
const state=()=>page.evaluate(()=>window.__openWorldTest.snapshot().boardClub);
const openNearby=async id=>{
  await page.waitForFunction(id=>window.__openWorldTest.snapshot().targetId===id,id,{timeout:35000});
  await page.locator('.ow-interaction').click();
  await page.locator('.ow-panel').waitFor();
  assert.equal((await probe()).panelId,id);
};
const click=async name=>page.locator('.ow-panel').getByRole('button',{name,exact:true}).click();
const action=async code=>page.locator('[data-club="'+code+'"]').click();
const at=async sq=>page.locator('[data-square="'+sq+'"]').click();
const accept=async game=>page.locator('[data-invite="'+game+'"]').click();
const host='characters:miiya',chess='compound-chess',chance='skill-tic-tac-toe';
const cabinet=game=>'playground:'+game;
try {
  await page.addInitScript(()=>{
    localStorage.setItem('neural-connection.open-world.quality','low');
    localStorage.setItem('neural-connection.open-world.muted','1');
  });
  await page.goto(server.resolvedUrls.local[0]+'open-world?verify',{waitUntil:'domcontentloaded',timeout:100000});
  await page.waitForFunction(()=>window.__openWorldTest);
  // Only the initial positioning and funds use the test hook.
  await page.evaluate(id=>{const t=window.__openWorldTest;t.startNew();t.grant(40);t.travel(id);},host);
  await openNearby(host);
  await page.locator('[data-invite]').first().waitFor();
  await png('invite');
  await accept(chess);
  assert.equal((await state()).active.game,chess);
  await action('travel');
  await page.locator('.ow-club-guide').waitFor();
  await openNearby(cabinet(chess));
  await action('start');
  await at('F7');
  await page.locator('[data-square="F6"][data-legal="true"]').waitFor();
  await png('whale');
  await at('F6');
  await page.getByText('白方获胜。',{exact:true}).waitFor();
  await click('确认赛果');
  assert.equal((await state()).active.returning,true);
  await page.reload({waitUntil:'domcontentloaded',timeout:100000});
  await page.waitForFunction(()=>window.__openWorldTest);
  await page.evaluate(()=>window.__openWorldTest.continueSaved());
  const back = await state();
  assert.equal(back.active.host,host);
  assert.equal(back.active.returning,true);
  await page.locator('.ow-club-guide button').click();
  await openNearby(host);
  const budget=(await probe()).stardust;
  await action('claim');
  assert.ok((await probe()).stardust>budget);
  assert.equal((await state()).wins[chess][host],1);
  assert.equal(await page.locator('[data-club="claim"]').count(),0);
  console.log('PASS physical NPC, invite, cabinet, legal whale move, reload, return and award');
  await accept(chess);
  assert.equal((await state()).active.tier,2);
  await action('travel');
  await openNearby(cabinet(chess));
  await action('start');
  await click('请对手示范一手');
  await page.getByText(/试试 D9/).waitFor();
  await at('D4');
  await page.getByText(/黑方.*H3/).waitFor({timeout:60000});
  await png('rooks');
  await click('退出本盘，保留邀约');
  await click('取消邀约');
  await click('保留邀约');
  assert.equal((await state()).active.tier,2);
  await click('取消邀约');
  await click('确认取消邀约');
  assert.equal((await state()).active,null);
  assert.equal((await state()).wins[chess][host],1);
  console.log('PASS NPC reply, hint, preserve and cancel without damaging prior results');
  await click('关闭');
  // A remote panel may display the profile but may never accept a new match.
  await page.evaluate(id=>window.__openWorldTest.open(id),host);
  await page.getByText('到角色身边发出邀约',{exact:true}).waitFor();
  assert.equal(await page.locator('[data-invite]').count(),0);
  await click('到角色身边发出邀约');
  await openNearby(host);
  await page.setViewportSize({width:390,height:850});
  await page.locator('[data-invite]').first().waitFor();
  await png('mobile');
  const clipped=await page.locator('.ow-club').evaluate(e=>e.scrollWidth>e.clientWidth+1);
  assert.equal(clipped,false);
  await accept(chance);
  await action('travel');
  await openNearby(cabinet(chance));
  await action('start');
  const match=page.locator('.ow-club-match');
  await match.locator('button.aspect-square').nth(4).click();
  await match.getByText(/^回合 2 · O/).first().waitFor({timeout:90000});
  await png('chance');
  assert.equal(await match.getByLabel('打开对局设置').count(),0);
  await click('退出本盘，保留邀约');
  await page.locator('#skill-ttt').getByText('AI 观战',{exact:true}).waitFor();
  assert.equal((await state()).active.game,chance);
  console.log('PASS remote guard, mobile NPC invitation, live probability match and isolated controller');
  assert.deepEqual(errors,[]);
} catch(e) {
  console.error(e,await probe().catch(()=>undefined),(await page.locator('body').innerText().catch(()=>'')).slice(-550));
  await png('fail').catch(()=>{});
  process.exitCode=1;
} finally {
  await browser.close();
  await new Promise(resolve=>server.httpServer.close(resolve));
}
