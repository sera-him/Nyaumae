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

async function pieceCount() {
  return page.$$eval('[role=gridcell]', els => els.filter(el => /棋子/.test(el.getAttribute('aria-label') || '')).length);
}
async function clockTimes() {
  const txt = await page.evaluate(() => document.body.innerText);
  const times = [...txt.matchAll(/(\d+:\d{2})/g)].map(m => m[1]);
  return times.slice(0, 2);
}
async function hasStartButton() {
  return page.$('button:has-text("开始对弈")') !== null;
}
async function statusText() {
  const t = await page.evaluate(() => document.body.innerText);
  return t.split('\n').filter(l => /走子|获胜|和棋|第 \d+ 手|回合/.test(l)).slice(0, 6);
}

await page.goto('http://127.0.0.1:5173/playground/games/compound-chess', { waitUntil: 'commit' });
await page.waitForTimeout(5000);
await page.click('button:has-text("开始对弈")');
await page.waitForTimeout(800);
console.log('START:', JSON.stringify(await statusText()), 'pieces=', await pieceCount());

// ---------- Pause test ----------
const w0 = await clockTimes();
console.log('CLOCK BEFORE PAUSE:', JSON.stringify(w0));
await page.click('button[data-action="pause"], .game-session-actions button:has-text("暂停")');
await page.waitForTimeout(400);
const overlayVisible = await page.$('.game-session-pause') !== null;
console.log('PAUSE OVERLAY VISIBLE:', overlayVisible);
await page.screenshot({ path: `${OUT}/chess-11-暂停.png` });
await page.waitForTimeout(3500);
const w1 = await clockTimes();
console.log('CLOCK AFTER 3.5s PAUSED:', JSON.stringify(w1), 'ADVANCED:', JSON.stringify(w0) !== JSON.stringify(w1));
// resume
await page.click('.game-session-pause button:has-text("继续游戏"), .game-session-actions button:has-text("继续")');
await page.waitForTimeout(400);

// ---------- Undo test ----------
await clickCell(8, 7);
await page.waitForTimeout(300);
await clickCell(7, 7);
await page.waitForTimeout(400);
console.log('AFTER MOVE pieces=', await pieceCount(), JSON.stringify(await statusText()));
const undoClock0 = await clockTimes();
await page.click('button:has-text("撤销")');
await page.waitForTimeout(400);
console.log('AFTER UNDO pieces=', await pieceCount(), JSON.stringify(await statusText()));
await page.screenshot({ path: `${OUT}/chess-12-悔棋.png` });
await page.waitForTimeout(2500);
const undoClock1 = await clockTimes();
console.log('CLOCK 2.5s AFTER UNDO:', JSON.stringify(undoClock0), '->', JSON.stringify(undoClock1), 'TICKING:', JSON.stringify(undoClock0) !== JSON.stringify(undoClock1));

// ---------- Shell restart ----------
await page.click('button[data-action="reset"]');
await page.waitForTimeout(300);
const dialogVisible = await page.$('.game-session-dialog') !== null;
console.log('RESTART DIALOG VISIBLE:', dialogVisible);
await page.click('.game-session-dialog button[data-action="reset"]');
await page.waitForTimeout(600);
console.log('AFTER SHELL RESTART: startButton=', await hasStartButton(), 'pieces=', await pieceCount(), JSON.stringify(await statusText()));
await page.screenshot({ path: `${OUT}/chess-13-重新开始.png`, fullPage: true });

// ---------- Refresh recovery ----------
await page.click('button:has-text("开始对弈")');
await page.waitForTimeout(600);
await clickCell(8, 7); await page.waitForTimeout(200);
await clickCell(7, 7); await page.waitForTimeout(400);
console.log('BEFORE RELOAD: pieces=', await pieceCount(), JSON.stringify(await statusText()));
await page.reload();
await page.waitForTimeout(5000);
console.log('AFTER RELOAD: startButton=', await hasStartButton(), 'pieces=', await pieceCount(), JSON.stringify(await statusText()));
await page.screenshot({ path: `${OUT}/chess-14-刷新后.png`, fullPage: true });

// ---------- Exit / re-enter ----------
// start a fresh game first
await page.click('button:has-text("开始对弈")');
await page.waitForTimeout(600);
await clickCell(8, 7); await page.waitForTimeout(200);
await clickCell(7, 7); await page.waitForTimeout(400);
const beforeExit = { pieces: await pieceCount(), status: await statusText() };
console.log('BEFORE EXIT:', JSON.stringify(beforeExit));
await page.click('button[data-action="exit"]');
await page.waitForTimeout(1200);
console.log('URL AFTER EXIT:', page.url());
await page.goto('http://127.0.0.1:5173/playground/games/compound-chess', { waitUntil: 'commit' });
await page.waitForTimeout(5000);
const afterReenter = { pieces: await pieceCount(), startButton: await hasStartButton(), status: await statusText() };
console.log('AFTER RE-ENTER:', JSON.stringify(afterReenter));
await page.screenshot({ path: `${OUT}/chess-15-退出重进.png`, fullPage: true });

console.log('CONSOLE:', JSON.stringify(logs, null, 2));
await browser.close();
