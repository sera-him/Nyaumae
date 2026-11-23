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
async function label(r, c) { return (await cells())[idx(r, c)].getAttribute('aria-label') || ''; }
async function cellText(r, c) { return (await cells())[idx(r, c)].innerText(); }
async function statusText() {
  const t = await page.evaluate(() => document.body.innerText);
  return t.split('\n').filter(l => /走子|获胜|和棋|第 \d+ 手/.test(l)).slice(0, 4);
}

async function tryMove(fr, fc, tr, tc, tag) {
  await clickCell(fr, fc);
  const els = await cells();
  const labels = await Promise.all(els.map(e => e.getAttribute('aria-label') || ''));
  const ok = labels.some(l => l.includes(`第 ${tr + 1} 行，第 ${tc + 1} 列`) && /可移动|可吃子/.test(l));
  if (!ok) { console.log(`[${tag}] NOT LEGAL -> ${tr},${tc}`); return false; }
  await clickCell(tr, tc);
  console.log(`[${tag}] ${fr},${fc}->${tr},${tc}`);
  return true;
}

await page.goto('http://127.0.0.1:5173/playground/games/compound-chess', { waitUntil: 'commit' });
await page.waitForTimeout(5000);
await page.click('button:has-text("开始对弈")');
await page.waitForTimeout(600);

await tryMove(8, 4, 7, 4, 'W1');
await tryMove(3, 1, 4, 1, 'B1');

// poison D1 at (8,4)
await clickCell(9, 3);
await page.click('button:has-text("下毒")');
await page.waitForTimeout(200);
await clickCell(8, 4);
await page.waitForTimeout(300);
console.log('D1 label:', await label(8, 4));
await tryMove(4, 1, 5, 1, 'B2');

// E steps onto D1
await tryMove(9, 4, 8, 4, 'W2-E+1');
console.log('E(8,4) after +1:', await label(8, 4), 'text:', JSON.stringify(await cellText(8, 4)));
await page.screenshot({ path: `${OUT}/chess-18-中毒1层.png`, fullPage: true });
await tryMove(3, 4, 4, 4, 'B3');

// poison D2 at (8,3)
await clickCell(9, 3);
await page.click('button:has-text("下毒")');
await page.waitForTimeout(200);
await clickCell(8, 3);
await page.waitForTimeout(300);
console.log('D2 label:', await label(8, 3));
await tryMove(4, 4, 5, 4, 'B4');

// E steps onto D2 -> poison 2
await tryMove(8, 4, 8, 3, 'W3-E+2');
await page.waitForTimeout(400);
console.log('E(8,3) after +2:', await label(8, 3), 'text:', JSON.stringify(await cellText(8, 3)));
console.log('E origin (8,4):', await label(8, 4));
console.log('STATUS:', JSON.stringify(await statusText()));
await page.screenshot({ path: `${OUT}/chess-19-中毒2层.png`, fullPage: true });

console.log('CONSOLE:', JSON.stringify(logs, null, 2));
await browser.close();
