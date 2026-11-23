import { chromium } from 'playwright-core';
import fs from 'node:fs';

const OUT = 'E:/app/docs/audit-2026-11-22/shots';
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--no-proxy-server'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

const logs = [];
page.on('console', (m) => {
  if (m.type() === 'error' || m.type() === 'warning') logs.push(`[${m.type()}] ${m.text()}`);
});
page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));

await page.goto('http://127.0.0.1:5173/playground/games/compound-chess', { waitUntil: 'commit' });
await page.waitForTimeout(5000);

// Tabs
const tabs = await page.$$eval('button', (btns) => btns.map(b => b.textContent.trim()).filter(Boolean));
console.log('BUTTONS:', JSON.stringify(tabs, null, 2));

// Grid cells
const cells = await page.$$eval('[role=gridcell]', (els) => els.map((el, i) => ({
  i,
  label: el.getAttribute('aria-label') || '',
  text: el.textContent.trim(),
})));
console.log('CELL_COUNT:', cells.length);
// dump initial board letters
const board = [];
for (let r = 0; r < 12; r++) {
  const row = [];
  for (let c = 0; c < 12; c++) {
    const el = cells[r * 12 + c];
    const m = el.label.match(/棋子\s*([A-Za-z]+)/);
    row.push(m ? m[1] : '.');
  }
  board.push(row);
}
console.log('BOARD:');
for (const row of board) console.log(row.join(' '));

// preset buttons
const presets = await page.$$eval('button', (btns) =>
  btns.map(b => b.textContent.trim()).filter(t => /^\d|Flash|Bullet|Blitz|Rapid|Classical|Turtle|Entropy|Erosion|Accelerando|Surge|Pool|Bounty|Tug|Armageddon|正计时/.test(t)));
console.log('PRESETS:', JSON.stringify(presets));

await page.screenshot({ path: `${OUT}/chess-01-开局未开始.png`, fullPage: false });
console.log('CONSOLE:', JSON.stringify(logs, null, 2));

await browser.close();
