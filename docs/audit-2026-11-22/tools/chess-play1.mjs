import { chromium } from 'playwright-core';
import fs from 'node:fs';

const OUT = 'E:/app/docs/audit-2026-11-22/shots';
fs.mkdirSync(OUT, { recursive: true });

const EXPECTED = [
  ['x','x','x','r','c','t','q','k','t','m','c','r'],
  ['x','h','x','a','b','l','y','j','t','a','l','b'],
  ['x','x','x','w','e','n','p','e','p','n','e','w'],
  ['x','p','x','x','p','x','x','p','x','x','p','x'],
  ['x','x','x','x','x','x','x','x','x','x','x','x'],
  ['x','x','x','x','x','x','x','x','x','x','x','x'],
  ['x','x','x','x','x','x','x','x','x','x','x','x'],
  ['x','x','x','x','x','x','x','x','x','x','x','x'],
  ['x','P','x','x','P','x','x','P','x','x','P','x'],
  ['x','x','x','W','E','N','P','E','P','N','E','W'],
  ['x','H','x','A','B','L','Y','J','T','A','L','B'],
  ['x','x','x','R','C','T','Q','K','T','M','C','R'],
];

const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--no-proxy-server'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const logs = [];
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') logs.push(`[${m.type()}] ${m.text()}`); });
page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));

await page.goto('http://127.0.0.1:5173/playground/games/compound-chess', { waitUntil: 'commit' });
await page.waitForTimeout(5000);

// --- tab screenshots ---
const tabNames = ['棋子规则', '棋子等级', '特殊机制', '中毒查询'];
const tabFiles = ['chess-02-棋子规则.png', 'chess-03-棋子等级.png', 'chess-04-特殊机制.png', 'chess-05-中毒查询.png'];
for (let i = 0; i < tabNames.length; i++) {
  await page.click(`button:has-text("${tabNames[i]}")`);
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${OUT}/${tabFiles[i]}` });
}
// back to board tab
await page.click('button:has-text("对  弈")');
await page.waitForTimeout(500);

// dump board helper
async function dumpBoard() {
  const cells = await page.$$('[role=gridcell]');
  const board = [];
  for (let r = 0; r < 12; r++) {
    const row = [];
    for (let c = 0; c < 12; c++) {
      const el = cells[r * 12 + c];
      const label = await el.getAttribute('aria-label') || '';
      const m = label.match(/(\S+)\s*棋子/);
      row.push(m ? m[1] : '.');
    }
    board.push(row);
  }
  return board;
}

// start game
await page.click('button:has-text("开始对弈")');
await page.waitForTimeout(800);

const board = await dumpBoard();
console.log('BOARD AFTER START:');
for (const row of board) console.log(row.join(' '));

// compare
const mismatches = [];
for (let r = 0; r < 12; r++) for (let c = 0; c < 12; c++) {
  const exp = EXPECTED[r][c] === 'x' ? '.' : EXPECTED[r][c];
  if (board[r][c] !== exp) mismatches.push(`(${r},${c}) expected=${exp} actual=${board[r][c]}`);
}
console.log('MISMATCHES:', mismatches.length ? mismatches : 'none');

// status / clocks
const status = await page.$eval('[aria-label="复合象棋棋盘，复合象棋棋盘，"]', () => '').catch(() => 'n/a');
const bodyText = await page.evaluate(() => document.body.innerText);
const turnLine = bodyText.split('\n').filter(l => /走子|获胜|和棋|手|回合/.test(l)).slice(0, 10);
console.log('STATUS LINES:', JSON.stringify(turnLine));

await page.screenshot({ path: `${OUT}/chess-06-对局开始.png`, fullPage: true });

// --- illegal move test: select white P at (8,4) ---
const cells = await page.$$('[role=gridcell]');
await cells[8 * 12 + 4].click();
await page.waitForTimeout(400);
const legalInfo = await page.$$eval('[role=gridcell]', (els) => els.map((el, i) => ({
  i, label: el.getAttribute('aria-label') || '',
}))).then(arr => arr.filter(x => /可移动|可吃子/.test(x.label)));
console.log('LEGAL MOVES FOR P(8,4):', JSON.stringify(legalInfo));

// pick an illegal target: an empty cell far away, e.g. (6,4)
const before = await dumpBoard();
const targetIdx = 6 * 12 + 4;
await page.$$('[role=gridcell]').then(els => els[targetIdx].click());
await page.waitForTimeout(400);
const after = await dumpBoard();
console.log('ILLEGAL MOVE BOARD CHANGED:', JSON.stringify(before) !== JSON.stringify(after));
// selection state: any legal rings left?
const stillSelected = await page.$$eval('[role=gridcell]', els => els.filter(el => /已选中/.test(el.getAttribute('aria-label')||'')).length);
console.log('STILL_SELECTED_CELLS:', stillSelected);
await page.screenshot({ path: `${OUT}/chess-07-非法走法.png`, fullPage: false });

console.log('CONSOLE:', JSON.stringify(logs, null, 2));
await browser.close();
