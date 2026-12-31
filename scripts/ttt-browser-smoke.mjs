import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const base = process.argv[2] ?? 'http://127.0.0.1:4173';
const offline = base.endsWith('.html');
const output = process.argv[3];
if (output) await mkdir(output, {recursive:true});
const browser = await chromium.launch({
  ...(process.env.CHESS_BROWSER_PATH ? {executablePath:process.env.CHESS_BROWSER_PATH}
    : process.platform === 'win32' ? {channel:'msedge'} : {}),
  args:['--disable-gpu','--disable-background-networking'],headless:true,
});
const page = await browser.newPage({ viewport:{width:1360,height:960},locale:'zh-CN',reducedMotion:'reduce',offline });
const errors = [],workers = [];
page.on('pageerror',e=>errors.push(e.message));
page.on('worker',w=>workers.push(w.url()));
if (offline) page.on('request',r=>{if (/^https?:/.test(r.url())) errors.push(r.url());});
page.setDefaultTimeout(20000);
const main = page.locator('#skill-ttt');
const theater = main.locator('.ttt-theater');
const btn = (name,root=main) => root.getByRole('button',{name,exact:true});
const snap = async (name,root=theater) => {
  if (output) await root.screenshot({path:join(output,'ttt-'+name+'.png'),animations:'disabled',timeout:30000});
};
const noClip = async root => {
  const clipped = await root.evaluate(el=>[el,...el.querySelectorAll('button,select,.ttt-caption,.ttt-stage')]
    .filter(s=>s.clientWidth>0 && s.scrollWidth>s.clientWidth+2).map(s=>s.className));
  assert.deepEqual(clipped,[]);
};
try {
  const target = offline ? pathToFileURL(base) : new URL('/playground/games/skill-tic-tac-toe',base);
  await page.goto(target.href,{waitUntil:'domcontentloaded',timeout:100000});
  await main.waitFor({timeout:100000});
  await btn('战术演练').click();
  await theater.waitFor();
  await theater.locator('.ttt-mini button').nth(4).click();
  await theater.getByText('再试一下',{exact:true}).waitFor();
  await theater.locator('.ttt-mini button').nth(3).click();
  await theater.getByText('选对了',{exact:true}).waitFor();
  await btn('下一步',theater).click();
  assert.equal(await theater.locator('.ttt-mini strong').nth(3).textContent(),'O');
  await theater.getByRole('button',{name:/封住胜点/}).click();
  await snap('seal');
  await theater.locator('.ttt-mini button').nth(6).click();
  await theater.getByText('选对了',{exact:true}).waitFor();
  await btn('下一步',theater).click();
  assert.equal(await theater.locator('.ttt-mini strong').nth(6).textContent(),'封印');
  await theater.getByRole('button',{name:/决胜一手/}).click();
  await theater.locator('.ttt-mini button').nth(6).click();
  await theater.getByText('选对了',{exact:true}).waitFor();
  await btn('看演示',theater).click();
  await theater.locator('.ttt-mini svg:has(line)').waitFor();
  await snap('win');
  await theater.locator('nav').getByRole('button',{name:/完整对局/}).click();
  const slider = theater.getByRole('slider');
  assert.equal(await slider.getAttribute('max'),'21');
  await slider.press('End');
  await theater.locator('.ttt-mini svg:has(line)').waitFor();
  await btn('重播',theater).click();
  await btn('暂停',theater).click();
  await slider.press('Home');
  await noClip(theater);
  for (const width of [375,320]) {
    await page.setViewportSize({width,height:840});
    await noClip(main);
    await snap('mobile-'+width);
  }
  console.log('PASS 3 drills, success, miss, seal, ending, scrub, pause and narrow screens');
  await page.setViewportSize({width:1280,height:960});
  await btn('对弈').click();
  await btn('设置').click();
  await btn('Lv4 困难').first().click();
  await btn('Lv5 专家').last().click();
  await btn('开始游戏').click();
  await btn('暂停观战').click();
  const turn = main.getByText(/^回合 \d+ · [OX]/).first();
  const state = () => main.locator('[data-ttt-action]').getAttribute('data-ttt-action');
  const before = await state();
  await page.waitForTimeout(1150);
  assert.equal(await state(),before);
  await btn('规则').click();
  await btn('对弈').click();
  await btn('继续观战').waitFor();
  assert.equal(await state(),before);
  await btn('下一步').click();
  await page.waitForFunction(n=>document.querySelector('[data-ttt-action]')?.getAttribute('data-ttt-action')!==n,before);
  assert.equal(Number(await state()),Number(before)+1);
  await snap('watch',main);
  assert.ok(await turn.isVisible());
  await btn('打开对局设置').click();
  await btn('玩家').first().click();
  await btn('取消').click();
  await btn('继续观战').waitFor();
  await main.getByLabel('观战速度').selectOption('170');
  await page.evaluate(()=>window.dispatchEvent(new CustomEvent('nc-game-session-state',{detail:{gameId:'skill-tic-tac-toe',paused:true}})));
  await btn('继续观战').click();
  const blocked = await state();
  await page.waitForTimeout(750);
  assert.equal(await state(),blocked);
  await page.evaluate(()=>window.dispatchEvent(new CustomEvent('nc-game-session-state',{detail:{gameId:'skill-tic-tac-toe',paused:false}})));
  await main.getByText(/玩家 [OX] 获胜/).first().waitFor({timeout:120000});
  await main.getByLabel('本局回放').waitFor();
  await theater.getByRole('slider').press('End');
  await theater.locator('.ttt-mini svg:has(line)').waitFor();
  await snap('review');
  assert.ok(workers.some(url=>offline ? url.startsWith('blob:') : url.includes('ai.worker')),workers.join(','));
  console.log('PASS Lv4 + Lv5 Worker, step, tab, settings, system pause, full match, actual match replay',workers.length);
  await btn('返回菜单').click();
  await btn('设置').click();
  await btn('玩家').first().click();
  await btn('Lv5 专家').last().click();
  await btn('开始游戏').click();
  await page.setViewportSize({width:360,height:880});
  await main.getByText(/^回合 0 · O/).first().waitFor();
  await main.locator('button.aspect-square').nth(4).click();
  await main.getByText(/^回合 2 · O/).first().waitFor({timeout:60000});
  await noClip(main);
  await snap('human',main);
  assert.deepEqual(errors,[]);
  console.log('PASS mobile player vs expert, no runtime errors. Offline:',offline);
} catch (e) {
  console.error(e,errors,(await main.innerText({timeout:1500}).catch(()=>'' )).slice(0,450));
  if(output) await page.screenshot({path:join(output,'ttt-fail.png')}).catch(()=>{});
  process.exitCode=1;
} finally {
  await browser.close();
}
