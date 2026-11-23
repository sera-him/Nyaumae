import { chromium } from 'playwright-core';
import fs from 'node:fs';

const OUT = 'E:/app/docs/audit-2026-11-22/shots';
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--no-proxy-server'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const logs = [];
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') logs.push(`[${m.type()}] ${m.text()}`); });
page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));

const idx = (r, c) => r * 12 + c;
async function cells() { return page.$$('[role=gridcell]'); }
async function clickCell(r, c) { const els = await cells(); await els[idx(r, c)].click(); await page.waitForTimeout(300); }
async function dumpRow(r) {
  const els = await cells(); const row = [];
  for (let c = 0; c < 12; c++) {
    const label = await els[idx(r, c)].getAttribute('aria-label') || '';
    const m = label.match(/(\S+)\s*棋子/);
    row.push(m ? m[1] : '.');
  }
  return row.join(' ');
}
async function startBtn() { return page.$('button:has-text("开始对弈")'); }
async function statusText() {
  const t = await page.evaluate(() => document.body.innerText);
  return t.split('\n').filter(l => /走子|获胜|和棋|第 \d+ 手|回合|尚未/.test(l)).slice(0, 6);
}
async function clockTimes() {
  const txt = await page.evaluate(() => document.body.innerText);
  return [...txt.matchAll(/(\d+:\d{2})/g)].map(m => m[1]).slice(0, 2);
}

const base = 'http://127.0.0.1:5173/playground/games/compound-chess';

// ===== SPA exit / re-enter =====
await page.goto(base, { waitUntil: 'commit' });
await page.waitForTimeout(5000);
await page.click('button:has-text("开始对弈")');
await page.waitForTimeout(600);
await clickCell(8, 7); await page.waitForTimeout(200);
await clickCell(7, 7); await page.waitForTimeout(400);
console.log('[EXIT] BEFORE exit status:', JSON.stringify(await statusText()), 'row7:', await dumpRow(7));
await page.click('button[data-action="exit"]');
await page.waitForTimeout(1200);
console.log('[EXIT] URL:', page.url());
const links = await page.$$eval('a,button', els => els.map(e => ({ t: e.textContent.trim(), href: e.getAttribute('href') || '' })).filter(x => /chess|象棋/.test(x.t + x.href)));
console.log('[EXIT] LIST ENTRIES:', JSON.stringify(links));
const card = await page.$('a[href*="compound-chess"], button:has-text("复合象棋")');
if (card) { await card.click(); await page.waitForTimeout(5000); }
else { await page.goto(base, { waitUntil: 'commit' }); await page.waitForTimeout(5000); }
console.log('[EXIT] AFTER re-enter startBtn=', (await startBtn()) !== null, 'status:', JSON.stringify(await statusText()), 'row7:', await dumpRow(7));
await page.screenshot({ path: `${OUT}/chess-15-退出重进.png`, fullPage: true });

// ===== Preset switch: Bullet 3+1 =====
await page.goto(base, { waitUntil: 'commit' });
await page.waitForTimeout(5000);
await page.click('button:has-text("3+1")');
await page.waitForTimeout(300);
const desc31 = await page.evaluate(() => document.body.innerText.split('\n').find(l => /基础|加秒/.test(l)));
console.log('[PRESET] 3+1 description:', desc31);
await page.click('button:has-text("开始对弈")');
await page.waitForTimeout(600);
console.log('[PRESET] clocks after start 3+1:', JSON.stringify(await clockTimes()));
await page.screenshot({ path: `${OUT}/chess-16-档位3+1.png`, fullPage: true });

// ===== Timeout: Flash 1/4+1 (15s), white idle =====
await page.goto(base, { waitUntil: 'commit' });
await page.waitForTimeout(5000);
await page.click('button:has-text("1/4+1")');
await page.waitForTimeout(300);
const descFlash = await page.evaluate(() => document.body.innerText.split('\n').find(l => /基础|加秒/.test(l)));
console.log('[TIMEOUT] flash description:', descFlash);
await page.click('button:has-text("开始对弈")');
await page.waitForTimeout(600);
console.log('[TIMEOUT] clocks after start:', JSON.stringify(await clockTimes()));
await page.waitForTimeout(18000);
console.log('[TIMEOUT] after 18s status:', JSON.stringify(await statusText()), 'clocks:', JSON.stringify(await clockTimes()));
await page.screenshot({ path: `${OUT}/chess-17-超时判负.png`, fullPage: true });

console.log('CONSOLE:', JSON.stringify(logs, null, 2));
await browser.close();
