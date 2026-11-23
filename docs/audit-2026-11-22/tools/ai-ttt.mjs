import { chromium } from 'playwright-core';
import fs from 'node:fs';

const OUT = 'E:/app/docs/audit-2026-11-22/shots';
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--no-proxy-server'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const logs = [];
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') logs.push(`[${m.type()}] ${m.text()}`); });
page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));

const snap = () => page.evaluate(() => {
  const txt = (el) => (el.textContent || '').trim();
  const cells = [...document.querySelectorAll('button')].filter(b => /^(\d+%|O|X|封印|封锁|\?\?\?)$/.test(txt(b))).map(b => txt(b));
  const log = [...document.querySelectorAll('.h-40 p')].map(txt);
  const turn = document.querySelector('.ring-1, [class*="ring-1"]')?.textContent || '';
  const sp = [...document.querySelectorAll('span')].map(txt).filter(t => /^\d+ \/ \d+ SP$/.test(t));
  return { cells, log: log.slice(-8), turn: txt(turn), sp };
});

await page.goto('http://127.0.0.1:5173/playground/games/skill-tic-tac-toe', { waitUntil: 'commit' });
await page.waitForTimeout(5000);

// 打开设置
await page.getByRole('button', { name: '设置' }).click();
await page.waitForTimeout(400);
// 两组选项按钮：每组第 4 个 = AI Lv3
const groups = await page.evaluate(() => {
  const modals = [...document.querySelectorAll('[role="dialog"], .fixed.inset-0')];
  const btns = [...document.querySelectorAll('button')].filter(b => /AI Lv|玩家/.test((b.textContent||'').trim()));
  return btns.map((b, i) => ({ i, text: b.textContent.trim() }));
});
console.log('SETUP BTNS', JSON.stringify(groups));
// O 列与 X 列各 4 个按钮；点第 4 个（Lv3）两次
await page.evaluate(() => {
  const btns = [...document.querySelectorAll('button')].filter(b => /AI Lv3/.test((b.textContent||'').trim()));
  btns.forEach(b => b.click());
});
await page.waitForTimeout(300);
await page.screenshot({ path: `${OUT}/ttt-05-AI设置.png` });
await page.getByRole('button', { name: '开始游戏' }).click();
await page.waitForTimeout(1500);

const s1 = await snap();
console.log('T+1.5s', JSON.stringify(s1, null, 1));
await page.screenshot({ path: `${OUT}/ttt-06-AI对局-1.png` });

await page.waitForTimeout(6000);
const s2 = await snap();
console.log('T+7.5s', JSON.stringify(s2, null, 1));
await page.screenshot({ path: `${OUT}/ttt-07-AI对局-2.png` });

const frozen = JSON.stringify(s1.cells) === JSON.stringify(s2.cells) && s1.turn === s2.turn && JSON.stringify(s1.log) === JSON.stringify(s2.log);
console.log('FROZEN=', frozen);
console.log('CONSOLE', logs.slice(0, 20));
await browser.close();
