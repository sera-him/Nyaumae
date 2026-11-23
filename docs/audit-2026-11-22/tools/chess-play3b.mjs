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

async function dumpBoard() {
  const els = await cells();
  const board = [];
  for (let r = 0; r < 12; r++) {
    const row = [];
    for (let c = 0; c < 12; c++) {
      const label = await els[idx(r, c)].getAttribute('aria-label') || '';
      const m = label.match(/(\S+)\s*棋子/);
      row.push(m ? m[1] : '.');
    }
    board.push(row);
  }
  return board;
}
async function startBtn() { return page.$('button:has-text("开始对弈")'); }
async function statusText() {
  const t = await page.evaluate(() => document.body.innerText);
  return t.split('\n').filter(l => /走子|获胜|和棋|第 \d+ 手|回合|尚未/.test(l)).slice(0, 6);
}

await page.goto('http://127.0.0.1:5173/playground/games/compound-chess', { waitUntil: 'commit' });
await page.waitForTimeout(5000);
await page.click('button:has-text("开始对弈")');
await page.waitForTimeout(800);
await clickCell(8, 7); await page.waitForTimeout(200);
await clickCell(7, 7); await page.waitForTimeout(400);
console.log('AFTER 1 MOVE status:', JSON.stringify(await statusText()));
console.log('board row7:', (await dumpBoard())[7].join(' '));

// shell restart
await page.click('button[data-action="reset"]');
await page.waitForTimeout(300);
await page.click('.game-session-dialog button[data-action="reset"]');
await page.waitForTimeout(700);
console.log('AFTER SHELL RESTART startBtn=', (await startBtn()) !== null, 'status:', JSON.stringify(await statusText()));
console.log('board row7 after restart:', (await dumpBoard())[7].join(' '));
await page.screenshot({ path: `${OUT}/chess-13-重新开始.png`, fullPage: true });

// refresh recovery: start again, move, reload
const sb = await startBtn();
if (sb) { await sb.click(); await page.waitForTimeout(600); }
await clickCell(8, 7); await page.waitForTimeout(200);
await clickCell(7, 7); await page.waitForTimeout(400);
console.log('BEFORE RELOAD status:', JSON.stringify(await statusText()));
await page.reload();
await page.waitForTimeout(5000);
console.log('AFTER RELOAD startBtn=', (await startBtn()) !== null, 'status:', JSON.stringify(await statusText()));
const body = await page.evaluate(() => document.body.innerText);
console.log('LOSS PROMPT PRESENT:', /丢失|刷新|存档|未保存/.test(body));
await page.screenshot({ path: `${OUT}/chess-14-刷新后.png`, fullPage: true });

// exit / re-enter
const sb2 = await startBtn();
if (sb2) { await sb2.click(); await page.waitForTimeout(600); }
await clickCell(8, 7); await page.waitForTimeout(200);
await clickCell(7, 7); await page.waitForTimeout(400);
console.log('BEFORE EXIT status:', JSON.stringify(await statusText()));
await page.click('button[data-action="exit"]');
await page.waitForTimeout(1200);
console.log('URL AFTER EXIT:', page.url());
await page.goto('http://127.0.0.1:5173/playground/games/compound-chess', { waitUntil: 'commit' });
await page.waitForTimeout(5000);
console.log('AFTER RE-ENTER startBtn=', (await startBtn()) !== null, 'status:', JSON.stringify(await statusText()));
console.log('board row7 after re-enter:', (await dumpBoard())[7].join(' '));
await page.screenshot({ path: `${OUT}/chess-15-退出重进.png`, fullPage: true });

console.log('CONSOLE:', JSON.stringify(logs, null, 2));
await browser.close();
