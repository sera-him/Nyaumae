import { chromium } from 'playwright-core';
import fs from 'node:fs';

const SHOT = 'E:/app/docs/audit-2026-11-22/shots';
const OUT = 'E:/app/docs/audit-2026-11-22/tools/chase-followup.json';
const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--no-proxy-server'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const msgs = [];
page.on('console', m => { if (['error','warning'].includes(m.type())) msgs.push(`[${m.type()}] ${m.text()}`); });
page.on('pageerror', e => msgs.push(`[pageerror] ${e.message}`));
const out = { echo: {}, cat: {}, console: msgs };

// ---------- 神经回响：规则面板 + 非法点选 ----------
await page.goto('http://127.0.0.1:5173/playground/games/neural-echo', { waitUntil: 'commit' });
await page.waitForTimeout(5000);
await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => x.getAttribute('aria-label')?.includes('规则')); if (b) b.click(); });
await page.waitForTimeout(300);
out.echo.rules = await page.evaluate(() => [...document.querySelectorAll('.fractal-rules p')].map(p => p.textContent.trim()));
await page.screenshot({ path: `${SHOT}/echo-02-规则面板.png` });

// A 回合点击 B 的种子枝梢（555,500），应被拦截
const before = await page.evaluate(() => ({ notice: document.querySelector('.fractal-notice')?.textContent.trim(), previews: document.querySelectorAll('.fractal-preview').length }));
await page.evaluate(() => {
  const svg = document.querySelector('.fractal-board');
  const r = svg.getBoundingClientRect();
  const x = r.left + 555 / 760 * r.width;
  const y = r.top + 500 / 560 * r.height;
  svg.dispatchEvent(new PointerEvent('pointerdown', { clientX: x, clientY: y, bubbles: true }));
});
await page.waitForTimeout(200);
const after = await page.evaluate(() => ({ notice: document.querySelector('.fractal-notice')?.textContent.trim(), previews: document.querySelectorAll('.fractal-preview').length }));
out.echo.opponentClick = { before, after };

// ---------- 猫鼠：鼠方诱饵 + 疾跑不可连续 ----------
await page.goto('http://127.0.0.1:5173/playground/games/cat-mouse', { waitUntil: 'commit' });
await page.waitForTimeout(5000);
await page.evaluate(() => { [...document.querySelectorAll('button')].find(x => x.textContent.includes('扮演老鼠'))?.click(); });
await page.waitForTimeout(200);
await page.evaluate(() => { [...document.querySelectorAll('button')].find(x => x.textContent.includes('快速局'))?.click(); });
await page.waitForTimeout(200);
await page.evaluate(() => { [...document.querySelectorAll('button')].find(x => x.textContent.includes('开始追逐'))?.click(); });
await page.waitForTimeout(1200);

const cmState = () => page.evaluate(() => ({
  phase: document.querySelector('.cm-phase')?.textContent.trim(),
  msg: document.querySelector('.cm-message p')?.textContent.trim(),
  coord: document.querySelector('.cm-coordinate')?.textContent.trim(),
  turn: document.querySelector('.cm-game-bar b')?.textContent.trim(),
  sprint: (() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.includes('疾跑')); return b ? { text: b.textContent.trim(), disabled: b.disabled } : null; })(),
}));

out.cat.step0 = await cmState();
// 宣布疾跑
await page.evaluate(() => { [...document.querySelectorAll('button')].find(x => x.textContent.includes('宣布疾跑'))?.click(); });
await page.waitForTimeout(200);
// 走位：方向键两次
await page.evaluate(() => document.querySelector('[aria-label="目标向上移动半格"]')?.click());
await page.waitForTimeout(120);
await page.evaluate(() => document.querySelector('[aria-label="目标向上移动半格"]')?.click());
await page.waitForTimeout(120);
out.cat.step1 = await cmState();
await page.evaluate(() => { [...document.querySelectorAll('button')].find(x => x.textContent.trim() === '确认移动')?.click(); });
await page.waitForTimeout(400);
out.cat.step2 = await cmState();
// 诱饵：向右偏一点
await page.evaluate(() => document.querySelector('[aria-label="目标向右移动半格"]')?.click());
await page.waitForTimeout(150);
out.cat.step3 = await cmState();
await page.evaluate(() => { [...document.querySelectorAll('button')].find(x => x.textContent.trim() === '放置诱饵')?.click(); });
await page.waitForTimeout(500);
out.cat.step4 = await cmState();
await page.screenshot({ path: `${SHOT}/cm-21-鼠方诱饵后.png` });

fs.writeFileSync(OUT, JSON.stringify(out, null, 2));
console.log('ECHO RULES:', JSON.stringify(out.echo.rules, null, 1));
console.log('ECHO OPP:', JSON.stringify(out.echo.opponentClick, null, 1));
console.log('CAT:', JSON.stringify(out.cat, null, 1));
console.log('CONSOLE:', msgs.join('\n') || '(none)');
await browser.close();
