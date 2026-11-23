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
  const spPanels = [...document.querySelectorAll('.rounded-lg.border')].slice(0, 2).map(p => txt(p).replace(/\s+/g, ' ').slice(0, 80));
  const log = [...document.querySelectorAll('.h-40 p, .h-40 div p')].map(txt).filter(Boolean);
  const turn = document.querySelector('.text-sm.font-medium, .text-sm')?.textContent || '';
  return { cells, spPanels, log: log.slice(-10), turn: txt(turn) };
});

await page.goto('http://127.0.0.1:5173/playground/games/skill-tic-tac-toe', { waitUntil: 'commit' });
await page.waitForTimeout(5000);

await page.getByRole('button', { name: '开始对弈' }).click();
await page.waitForTimeout(800);
console.log('SNAP0', JSON.stringify(await snap(), null, 1));
await page.screenshot({ path: `${OUT}/ttt-02-对局开始.png` });

// 连续落子（人人交替），观察成功/失败与 SP、日志
for (let i = 0; i < 6; i++) {
  const before = await snap();
  // 找一个可点的空格按钮（百分比文本）
  const idx = await page.evaluate(() => {
    const btns = [...document.querySelectorAll('button')];
    const cell = btns.find(b => /^\d+%$/.test((b.textContent||'').trim()) && !b.disabled);
    if (!cell) return -1;
    btns.forEach((x, j) => { if (x === cell) cell.dataset.i = j; });
    return cell.dataset.i;
  });
  if (idx < 0) { console.log('no free cell at', i); break; }
  await page.evaluate((i) => { document.querySelectorAll('button')[i].click(); }, Number(idx));
  await page.waitForTimeout(500);
  const after = await snap();
  console.log(`MOVE${i}`, JSON.stringify({ beforeCells: before.cells, afterCells: after.cells, sp: after.spPanels, logTail: after.log.slice(-3) }));
  await page.screenshot({ path: `${OUT}/ttt-03-回合${i+1}.png` });
}

// 非法操作：点已占用格，比对快照
const s1 = await snap();
await page.evaluate(() => {
  const btns = [...document.querySelectorAll('button')];
  const occ = btns.find(b => /^(O|X)$/.test((b.textContent||'').trim()));
  if (occ) occ.click();
});
await page.waitForTimeout(300);
const s2 = await snap();
console.log('OCCUPIED CLICK unchanged=', JSON.stringify(s1.cells) === JSON.stringify(s2.cells), JSON.stringify(s2.cells));

// 技能按钮状态盘点
const skills = await page.evaluate(() => {
  return [...document.querySelectorAll('button')].filter(b => b.querySelector('svg')).map(b => ({
    text: (b.textContent||'').trim().slice(0, 24), disabled: b.disabled,
    cls: b.className.includes('cursor-not-allowed') ? 'denied' : ''
  })).filter(x => x.text);
});
console.log('SKILLS', JSON.stringify(skills, null, 1));
await page.screenshot({ path: `${OUT}/ttt-04-技能面板.png` });

// 规则面板原文
await page.getByRole('button', { name: '规则' }).click();
await page.waitForTimeout(300);
const rules = await page.evaluate(() => document.body.innerText.match(/核心机制[\s\S]{0,500}/)?.[0] || '');
console.log('RULES', rules.slice(0, 600));

console.log('CONSOLE', logs.slice(0, 20));
await browser.close();
