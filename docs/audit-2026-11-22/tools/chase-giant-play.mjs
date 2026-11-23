import { chromium } from 'playwright-core';
import fs from 'node:fs';

const SHOT = 'E:/app/docs/audit-2026-11-22/shots';
const OUT = 'E:/app/docs/audit-2026-11-22/tools/chase-giant-log.json';
const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--no-proxy-server'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const msgs = [];
page.on('console', m => { if (['error','warning'].includes(m.type())) msgs.push(`[${m.type()}] ${m.text()}`); });
page.on('pageerror', e => msgs.push(`[pageerror] ${e.message}`));

const state = () => page.evaluate(() => ({
  status: document.querySelector('.gc-turn-chip')?.textContent.trim() ?? '',
  counter: document.querySelector('.gc-counter')?.textContent.trim() ?? '',
  dash: document.querySelector('.gc-dash')?.textContent.trim() ?? '',
  outcome: document.querySelector('.gc-banner h3')?.textContent.trim() ?? '',
  log: [...document.querySelectorAll('.gc-log-list li')].map(li => li.textContent.trim()),
  clickable: [...document.querySelectorAll('.gc-cell.is-clickable')].map(b => b.getAttribute('aria-label')),
}));

const clickText = async (t) => page.evaluate((tt) => {
  const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim().includes(tt));
  if (b && !b.disabled) { b.click(); return true; } return false;
}, t);

const log = { mouse: [], giant: [], refresh: {}, console: msgs };

// ---- 鼠方（喵呜）快速局 16 回合 ----
await page.goto('http://127.0.0.1:5173/playground/games/giant-catch', { waitUntil: 'commit' });
await page.waitForTimeout(5000);
await clickText('快速局');
await page.waitForTimeout(300);
await page.screenshot({ path: `${SHOT}/giant-01-开局.png` });

for (let i = 0; i < 40; i++) {
  const s = await state();
  log.mouse.push({ i, ...s });
  if (s.outcome) break;
  // 小满回合：点让位按钮
  const pass = [...(await page.$$('button'))];
  const passInfo = await page.evaluate(() => {
    const b = [...document.querySelectorAll('button')].find(x => x.textContent.includes('伸手指') || x.textContent.includes('先跑'));
    return b ? { text: b.textContent.trim(), disabled: b.disabled } : null;
  });
  if (passInfo && !passInfo.disabled) {
    await clickText(passInfo.text.includes('伸手指') ? '伸手指' : '先跑');
    await page.waitForTimeout(400);
    continue;
  }
  // 鼠方回合：点第一个可走格
  const clicked = await page.evaluate(() => {
    const c = document.querySelector('.gc-cell.is-clickable');
    if (c) { c.click(); return c.getAttribute('aria-label'); } return null;
  });
  if (!clicked) { log.mouse.push({ warn: 'no clickable and no pass' }); break; }
  await page.waitForTimeout(400);
}
log.mouseEnd = await state();
await page.screenshot({ path: `${SHOT}/giant-10-终局.png` });

// ---- 刷新是否重置会话局 ----
const before = await state();
await page.reload({ waitUntil: 'commit' });
await page.waitForTimeout(5000);
const after = await state();
log.refresh = { before: { counter: before.counter, logLen: before.log.length, outcome: before.outcome }, after: { counter: after.counter, logLen: after.log.length, outcome: after.outcome, status: after.status } };
await page.screenshot({ path: `${SHOT}/giant-20-刷新后.png` });

// ---- 小满阵营玩几回合 ----
await clickText('小满');
await page.waitForTimeout(300);
for (let i = 0; i < 10; i++) {
  const s = await state();
  log.giant.push({ i, ...s });
  if (s.outcome) break;
  const passInfo = await page.evaluate(() => {
    const b = [...document.querySelectorAll('button')].find(x => x.textContent.includes('伸手指') || x.textContent.includes('先跑'));
    return b ? { text: b.textContent.trim(), disabled: b.disabled } : null;
  });
  if (passInfo && !passInfo.disabled) { await clickText(passInfo.text.includes('伸手指') ? '伸手指' : '先跑'); await page.waitForTimeout(400); continue; }
  const clicked = await page.evaluate(() => {
    const c = document.querySelector('.gc-cell.is-clickable');
    if (c) { c.click(); return c.getAttribute('aria-label'); } return null;
  });
  if (!clicked) break;
  await page.waitForTimeout(400);
}
log.giantEnd = await state();
await page.screenshot({ path: `${SHOT}/giant-30-小满阵营.png` });

fs.writeFileSync(OUT, JSON.stringify(log, null, 2));
console.log('MOUSE END:', JSON.stringify(log.mouseEnd));
console.log('REFRESH:', JSON.stringify(log.refresh));
console.log('GIANT END:', JSON.stringify(log.giantEnd));
console.log('CONSOLE:', msgs.join('\n') || '(none)');
await browser.close();
