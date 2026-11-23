import { chromium } from 'playwright-core';
import fs from 'node:fs';

const OUT = 'E:/app/docs/audit-2026-11-22/shots';
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--no-proxy-server'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const logs = [];
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') logs.push(`[${m.type()}] ${m.text()}`); });
page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));

// 1) 旧路由重定向
await page.goto('http://127.0.0.1:5173/neural-clash', { waitUntil: 'commit' });
await page.waitForTimeout(3000);
console.log('REDIRECT URL:', page.url());

await page.goto('http://127.0.0.1:5173/playground/games/neural-clash', { waitUntil: 'commit' });
await page.waitForTimeout(5000);

const snap = () => page.evaluate(() => {
  const txt = (el) => (el.textContent || '').trim();
  const head = document.querySelector('.nc-field-head')?.textContent || '';
  const counts = document.querySelector('.nc-network-counts')?.textContent || '';
  const phase = document.querySelector('.nc-turn-card')?.textContent || '';
  const ap = document.querySelector('.nc-ap')?.textContent || '';
  const log = [...document.querySelectorAll('.nc-log p')].map(txt);
  const neighbors = [...document.querySelectorAll('.nc-neighbors button')].map(b => txt(b).replace(/\s+/g, ' '));
  const scores = [...document.querySelectorAll('.nc-score')].map(txt);
  return { head: head.replace(/\s+/g,' '), counts: counts.replace(/\s+/g,' '), phase: phase.replace(/\s+/g,' '), ap: ap.replace(/\s+/g,' '), log: log.slice(-6), neighbors, scores: scores.map(s=>s.replace(/\s+/g,' ')) };
});

let s = await snap();
console.log('SNAP1', JSON.stringify(s, null, 1));
await page.screenshot({ path: `${OUT}/clash-01-开局.png` });

// 规则原文
await page.getByRole('button', { name: '规则' }).click();
await page.waitForTimeout(300);
const rules = await page.evaluate(() => [...document.querySelectorAll('.nc-rules-grid p')].map(p => p.textContent.trim()));
console.log('RULES', JSON.stringify(rules, null, 1));
await page.keyboard.press('Escape');
await page.waitForTimeout(200);
// 关闭规则弹窗（点背景）
await page.evaluate(() => { const b = document.querySelector('.nc-modal-backdrop'); b && b.click(); });
await page.waitForTimeout(300);

// 进入扩张模式
await page.evaluate(() => {
  const btns = [...document.querySelectorAll('.nc-action-grid button')];
  btns.find(b => b.textContent.includes('扩张'))?.click();
});
await page.waitForTimeout(300);
// 选中己方起点节点（默认 selected=spawnBlue），再看邻居
await page.evaluate(() => { document.querySelector('canvas')?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); });
await page.waitForTimeout(300);
s = await snap();
console.log('EXPAND neighbors', JSON.stringify(s.neighbors));

// 非法操作：点红方邻居（若有），记录前后
const before = await snap();
await page.evaluate(() => {
  const btns = [...document.querySelectorAll('.nc-neighbors button')];
  const red = btns.find(b => b.className.includes('red'));
  red && red.click();
});
await page.waitForTimeout(300);
const after = await snap();
console.log('ILLEGAL red click unchanged=', JSON.stringify(before.scores) === JSON.stringify(after.scores), after.scores);

// 点一个中立邻居扩张
await page.evaluate(() => {
  const btns = [...document.querySelectorAll('.nc-neighbors button')];
  const neu = btns.find(b => !b.className.includes('red') && !b.className.includes('blue'));
  neu && neu.click();
});
await page.waitForTimeout(400);
s = await snap();
console.log('AFTER EXPAND', JSON.stringify(s, null, 1));
await page.screenshot({ path: `${OUT}/clash-02-扩张后.png` });

// 结束本方行动 → 对方行动 → 结束 → 脉冲
const clickPrimary = async (label) => {
  await page.evaluate((lab) => {
    const b = [...document.querySelectorAll('.nc-primary')][0];
    if (b && b.textContent.includes(lab)) b.click();
  }, label);
  await page.waitForTimeout(500);
};
await clickPrimary('结束本方行动');
s = await snap(); console.log('AFTER END1', JSON.stringify({ phase: s.phase, log: s.log }));
await clickPrimary('结束本方行动');
s = await snap(); console.log('AFTER END2', JSON.stringify({ phase: s.phase, log: s.log }));
await page.screenshot({ path: `${OUT}/clash-03-脉冲待发.png` });
await clickPrimary('轮脉冲');
s = await snap(); console.log('AFTER PULSE', JSON.stringify({ phase: s.phase, round: s.head, log: s.log }));
await page.screenshot({ path: `${OUT}/clash-04-脉冲后.png` });

console.log('CONSOLE', logs.slice(0, 20));
await browser.close();
