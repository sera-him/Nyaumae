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

async function legalTargets() {
  const els = await cells();
  const res = { moves: [], captures: [] };
  for (const el of els) {
    const label = await el.getAttribute('aria-label') || '';
    const i = Number((await el.getAttribute('aria-rowindex')) || 0) - 1;
    const j = Number((await el.getAttribute('aria-colindex')) || 0) - 1;
    if (/可吃子/.test(label)) res.captures.push([i, j]);
    else if (/可移动/.test(label)) res.moves.push([i, j]);
  }
  return res;
}

async function statusText() {
  const t = await page.evaluate(() => document.body.innerText);
  return t.split('\n').filter(l => /走子|获胜|和棋|第 \d+ 手|回合/.test(l)).slice(0, 6);
}

await page.goto('http://127.0.0.1:5173/playground/games/compound-chess', { waitUntil: 'commit' });
await page.waitForTimeout(5000);
await page.click('button:has-text("开始对弈")');
await page.waitForTimeout(800);
console.log('START STATUS:', JSON.stringify(await statusText()));

// ---------- 1. Illegal move ----------
await clickCell(8, 4);
await page.waitForTimeout(300);
const legal = await legalTargets();
console.log('P(8,4) LEGAL:', JSON.stringify(legal));
const before = JSON.stringify(await dumpBoard());
// illegal target: (5,4) straight ahead two beyond legal range
await clickCell(5, 4);
await page.waitForTimeout(300);
const after = JSON.stringify(await dumpBoard());
console.log('ILLEGAL (5,4) BOARD CHANGED:', before !== after);
const selLeft = await page.$$eval('[role=gridcell]', els => els.filter(el => /已选中/.test(el.getAttribute('aria-label')||'')).length);
console.log('SELECTION LEFT AFTER ILLEGAL:', selLeft);
await page.screenshot({ path: `${OUT}/chess-07b-非法走法.png` });

// ---------- 2. Opening + engineered capture ----------
async function tryMove(fr, fc, tr, tc, tag) {
  await clickCell(fr, fc);
  const lv = await legalTargets();
  const ok = [...lv.moves, ...lv.captures].some(([r, c]) => r === tr && c === tc);
  if (!ok) {
    console.log(`[${tag}] TARGET (${tr},${tc}) NOT LEGAL; legal=`, JSON.stringify(lv));
    return false;
  }
  const isCap = lv.captures.some(([r, c]) => r === tr && c === tc);
  await clickCell(tr, tc);
  console.log(`[${tag}] ${fr},${fc}->${tr},${tc} ${isCap ? '(CAPTURE)' : ''}`);
  return isCap;
}

await tryMove(8, 7, 7, 7, 'W1');
await tryMove(2, 6, 3, 6, 'B1');
await tryMove(7, 7, 6, 7, 'W2');
await tryMove(3, 6, 4, 6, 'B2');
await tryMove(6, 7, 5, 7, 'W3');
await tryMove(3, 1, 4, 1, 'B3'); // move another black pawn, leave p(4,6)
const cap = await tryMove(5, 7, 4, 6, 'W4');
console.log('CAPTURE HAPPENED:', cap);
await page.waitForTimeout(400);
console.log('BOARD AFTER CAPTURE:');
(await dumpBoard()).forEach(r => console.log(r.join(' ')));
console.log('STATUS:', JSON.stringify(await statusText()));
await page.screenshot({ path: `${OUT}/chess-08-吃子.png`, fullPage: true });

// ---------- 3. Poison ----------
// black filler move first (it is black's turn after the capture)
await tryMove(4, 1, 5, 1, 'B4');

// place poison at (8,3) via white W(9,3)
await clickCell(9, 3);
await page.waitForTimeout(300);
await page.click('button:has-text("下毒")');
await page.waitForTimeout(200);
await clickCell(8, 3);
await page.waitForTimeout(400);
console.log('AFTER POISON PLACE STATUS:', JSON.stringify(await statusText()));
let boardMid = await dumpBoard();
console.log('POISON CELL (8,3) label:', await (await cells())[idx(8,3)].getAttribute('aria-label'));

// black filler move after poison placement
await tryMove(3, 4, 4, 4, 'B5');

// white N(9,5) jumps onto poison (8,3)
await tryMove(9, 5, 8, 3, 'W5-N-onto-poison');
await page.waitForTimeout(400);
const poisonLabel = await (await cells())[idx(8,3)].getAttribute('aria-label');
console.log('N(8,3) LABEL AFTER POISON:', poisonLabel);
// read poison marker number from cell text
const cellText = await (await cells())[idx(8,3)].innerText();
console.log('N(8,3) CELL TEXT:', JSON.stringify(cellText));
console.log('STATUS:', JSON.stringify(await statusText()));
await page.screenshot({ path: `${OUT}/chess-10-中毒.png`, fullPage: true });

console.log('CONSOLE:', JSON.stringify(logs, null, 2));
await browser.close();
