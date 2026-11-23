import { chromium } from 'playwright-core';
import fs from 'node:fs';
const OUT = 'E:/app/docs/audit-2026-11-22/shots';
const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--no-proxy-server'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const logs = [];
page.on('console', (m) => { if (m.type() === 'error') logs.push(`[${m.type()}] ${m.text()}`); });
page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));

await page.goto('http://127.0.0.1:5173/playground/games/neural-clash', { waitUntil: 'commit' });
await page.waitForTimeout(5000);

// 尝试一次扩张：先点画布选中己方起点，再切扩张模式，再点中立强化邻居
// 1) 观察模式下点击默认选中的己方节点（canvas 默认 selected=spawnBlue）
await page.evaluate(() => {
  const c = document.querySelector('canvas');
  const r = c.getBoundingClientRect();
  // 默认选中节点在画布中左侧偏上（spawn 点）；点画布中心偏左
  c.dispatchEvent(new PointerEvent('pointerdown', { clientX: r.left + r.width*0.3, clientY: r.top + r.height*0.55, bubbles: true }));
});
await page.waitForTimeout(200);
// 切扩张
await page.evaluate(() => [...document.querySelectorAll('.nc-action-grid button')].find(b => b.textContent.includes('扩张'))?.click());
await page.waitForTimeout(200);
//  inspector 中立强化邻居按钮
const neigh = await page.evaluate(() => [...document.querySelectorAll('.nc-neighbors button')].map(b => ({ t: b.textContent.replace(/\s+/g,' '), cls: b.className })));
console.log('NEIGHBORS', JSON.stringify(neigh));
await page.evaluate(() => {
  const btns = [...document.querySelectorAll('.nc-neighbors button')];
  const neu = btns.find(b => !b.className.includes('red') && !b.className.includes('blue') && b.textContent.includes('×2'));
  neu && neu.click();
});
await page.waitForTimeout(400);
let s = await page.evaluate(() => ({ phase: document.querySelector('.nc-turn-card')?.textContent.replace(/\s+/g,' '), log: [...document.querySelectorAll('.nc-log p')].map(p=>p.textContent).slice(-3), ap: document.querySelector('.nc-ap')?.textContent }));
console.log('AFTER EXPAND TRY', JSON.stringify(s));
await page.screenshot({ path: `${OUT}/clash-02-扩张后.png` });

const clickPrimary = async (lab) => {
  await page.evaluate((l) => { const b=[...document.querySelectorAll('.nc-primary')][0]; if(b&&b.textContent.includes(l)) b.click(); }, lab);
  await page.waitForTimeout(400);
};
await clickPrimary('结束本方行动');
await clickPrimary('结束本方行动');
await page.screenshot({ path: `${OUT}/clash-03-脉冲待发.png` });
await clickPrimary('轮脉冲');
await page.waitForTimeout(400);
s = await page.evaluate(() => ({ phase: document.querySelector('.nc-turn-card')?.textContent.replace(/\s+/g,' '), log: [...document.querySelectorAll('.nc-log p')].map(p=>p.textContent).slice(-3) }));
console.log('AFTER PULSE', JSON.stringify(s));
await page.screenshot({ path: `${OUT}/clash-04-脉冲后.png` });
console.log('CONSOLE', logs);
await browser.close();
