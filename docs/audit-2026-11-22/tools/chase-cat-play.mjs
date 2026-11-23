import { chromium } from 'playwright-core';
import fs from 'node:fs';

const SHOT = 'E:/app/docs/audit-2026-11-22/shots';
const OUT = 'E:/app/docs/audit-2026-11-22/tools/chase-cat-log.json';
const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--no-proxy-server'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const msgs = [];
page.on('console', m => { if (['error','warning'].includes(m.type())) msgs.push(`[${m.type()}] ${m.text()}`); });
page.on('pageerror', e => msgs.push(`[pageerror] ${e.message}`));

const state = () => page.evaluate(() => ({
  phase: document.querySelector('.cm-phase')?.textContent.trim() ?? '',
  msg: document.querySelector('.cm-message p')?.textContent.trim() ?? '',
  dist: document.querySelector('.cm-distance b')?.textContent.trim() ?? '',
  turn: document.querySelector('.cm-game-bar b')?.textContent.trim() ?? '',
  result: document.querySelector('.cm-result-card h2')?.textContent.trim() ?? '',
  coord: document.querySelector('.cm-coordinate')?.textContent.trim() ?? '',
  log: [...document.querySelectorAll('.cm-log div')].map(d => d.textContent.trim()),
  scentDots: [...document.querySelectorAll('.cm-resources strong')].map(s => [...s.querySelectorAll('i')].map(i => i.className)),
}));

// DOM 直接点击，避开图例叠层对坐标命中的拦截
const clickText = async (text) => {
  const ok = await page.evaluate((t) => {
    const btns = [...document.querySelectorAll('button')];
    const b = btns.find(x => x.textContent.trim().includes(t));
    if (b && !b.disabled) { b.click(); return true; }
    return false;
  }, text);
  return ok;
};
const clickAria = async (aria) => {
  const ok = await page.evaluate((a) => {
    const b = document.querySelector(`[aria-label="${a}"]`);
    if (b && !b.disabled) { b.click(); return true; }
    return false;
  }, aria);
  return ok;
};

const log = { cat: [], mouse: [], console: msgs };

// ---------- 猫方一局（快速局 20 回合） ----------
await page.goto('http://127.0.0.1:5173/playground/games/cat-mouse', { waitUntil: 'commit' });
await page.waitForTimeout(5000);
await clickText('快速局');
await page.waitForTimeout(200);
await clickText('开始追逐');
await page.waitForTimeout(1200);

let usedScent = false;
for (let i = 0; i < 28; i++) {
  const s = await state();
  log.cat.push({ i, ...s });
  if (s.result) break;
  const scentAvail = await page.evaluate(() => {
    const b = [...document.querySelectorAll('button')].find(x => x.textContent.includes('使用真实气味'));
    return b && !b.disabled;
  });
  if (!usedScent && scentAvail) {
    await clickText('使用真实气味');
    usedScent = true;
    await page.waitForTimeout(300);
  }
  await clickAria('目标向上移动半格');
  await page.waitForTimeout(150);
  const confirmReady = await page.evaluate(() => {
    const b = [...document.querySelectorAll('.cm-controls .cm-primary')].find(x => !x.textContent.includes('确认'));
    const c = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === '确认追踪');
    return c ? !c.disabled : false;
  });
  if (!confirmReady) { log.cat.push({ warn: 'confirm not ready', ...await state() }); break; }
  await clickText('确认追踪');
  await page.waitForTimeout(500);
}
await page.waitForTimeout(500);
const endCat = await state();
log.catEnd = endCat;
await page.screenshot({ path: `${SHOT}/cm-10-终局.png`, fullPage: false });

if (endCat.result) {
  await page.evaluate(() => { const s = document.querySelector('.cm-replay input[type=range]'); if (s) { s.value = 0; s.dispatchEvent(new Event('input')); } });
  await page.waitForTimeout(300);
  log.replay = await page.evaluate(() => ({
    detail: [...document.querySelectorAll('.cm-replay-detail dd')].map(d => d.textContent.trim()),
    labels: [...document.querySelectorAll('.cm-replay-detail dt')].map(d => d.textContent.trim()),
  }));
  await page.screenshot({ path: `${SHOT}/cm-11-复盘首回合.png`, fullPage: false });
}

// ---------- 鼠方：疾跑一次 + 偏置诱饵，验证不可连续 ----------
await page.goto('http://127.0.0.1:5173/playground/games/cat-mouse', { waitUntil: 'commit' });
await page.waitForTimeout(5000);
await clickText('扮演老鼠');
await page.waitForTimeout(200);
await clickText('快速局');
await page.waitForTimeout(200);
await clickText('开始追逐');
await page.waitForTimeout(1200);

for (let i = 0; i < 8; i++) {
  const s = await state();
  const sprintState = await page.evaluate(() => {
    const b = [...document.querySelectorAll('button')].find(x => x.textContent.includes('宣布疾跑') || x.textContent.includes('已宣布疾跑'));
    return b ? { text: b.textContent.trim(), disabled: b.disabled } : null;
  });
  log.mouse.push({ i, sprintState, ...s });
  if (i === 0 && sprintState && !sprintState.disabled) {
    await clickText('宣布疾跑');
    await page.waitForTimeout(200);
  }
  await clickAria('目标向上移动半格');
  await page.waitForTimeout(120);
  await clickAria('目标向上移动半格');
  await page.waitForTimeout(120);
  const moveReady = await page.evaluate(() => {
    const c = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === '确认移动');
    return c ? !c.disabled : false;
  });
  if (moveReady) {
    await clickText('确认移动');
    await page.waitForTimeout(400);
    const baitReady = await page.evaluate(() => {
      const c = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === '放置诱饵');
      return c ? !c.disabled : false;
    });
    if (baitReady) {
      await clickAria('目标向右移动半格');
      await page.waitForTimeout(120);
      await clickText('放置诱饵');
      await page.waitForTimeout(500);
    }
  }
}
log.mouseEnd = await state();
await page.screenshot({ path: `${SHOT}/cm-20-鼠方回合.png`, fullPage: false });

fs.writeFileSync(OUT, JSON.stringify(log, null, 2));
console.log('CAT RESULT:', endCat.result);
console.log('CAT LOGGED TURNS:', log.cat.length);
console.log('MOUSE END:', JSON.stringify(log.mouseEnd));
console.log('CONSOLE:', msgs.join('\n') || '(none)');
await browser.close();
