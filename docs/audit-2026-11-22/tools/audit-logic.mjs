import { chromium } from 'playwright-core';
import fs from 'node:fs';

const OUT = 'E:/app/docs/audit-2026-11-22/shots';
fs.mkdirSync(OUT, { recursive: true });
const logs = [];
const results = [];

const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--no-proxy-server'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('console', (m) => {
  if (m.type() === 'error' || m.type() === 'warning') logs.push(`[${m.type()}] ${m.text()}`);
});
page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));

async function shot(name) {
  const p = `${OUT}/${name}.png`;
  await page.screenshot({ path: p });
  results.push({ shot: p, bytes: fs.statSync(p).size });
}

// ============ 1. 狡兔三窟 ============
console.log('--- 狡兔三窟 ---');
logs.length = 0;
await page.goto('http://127.0.0.1:5173/playground/games/cunning-rabbit', { waitUntil: 'commit' });
await page.waitForTimeout(5000);
await shot('rabbit-01-welcome');

await page.selectOption('.rabbit-field select', '0');
await page.click('.rabbit-primary-button');
await page.waitForTimeout(1500);
await shot('rabbit-02-board');

const board = await page.evaluate(() => [...document.querySelectorAll('[data-rabbit-cell]')].map((el) => ({
  row: Number(el.dataset.row), col: Number(el.dataset.col),
  mark: el.className.match(/rabbit-cell--(\d)/)?.[1],
  given: el.classList.contains('rabbit-cell--given'),
  bg: getComputedStyle(el).backgroundColor,
  disabled: el.disabled,
})));
const n = 4;
const regions = [...new Set(board.map((c) => c.bg))];
const reg = board.map((c) => regions.indexOf(c.bg));
console.log('区域数:', regions.length, '格数:', board.length);

const usedCols = new Set(), usedReg = new Set(), chosen = [];
const adj = (r1, c1, r2, c2) => Math.max(Math.abs(r1 - r2), Math.abs(c1 - c2)) <= 1 && !(r1 === r2 && c1 === c2);
function solve(row) {
  if (row === n) return true;
  for (let col = 0; col < n; col++) {
    if (usedCols.has(col)) continue;
    const rg = reg[row * n + col];
    if (usedReg.has(rg)) continue;
    if (chosen.some(([r, c]) => adj(row, col, r, c))) continue;
    usedCols.add(col); usedReg.add(rg); chosen.push([row, col]);
    if (solve(row + 1)) return true;
    chosen.pop(); usedCols.delete(col); usedReg.delete(rg);
  }
  return false;
}
const solved = solve(0);
console.log('求解:', solved, JSON.stringify(chosen));

if (solved) {
  // 交互：点空格 → 再点清除；切排除工具标记一格再清除
  await page.click('[data-rabbit-cell][data-row="0"][data-col="0"]');
  await page.waitForTimeout(200);
  await page.click('[data-rabbit-cell][data-row="0"][data-col="0"]');
  await page.waitForTimeout(200);
  await page.click('.rabbit-tools button:nth-child(2)');
  await page.click('[data-rabbit-cell][data-row="1"][data-col="1"]');
  await page.waitForTimeout(200);
  await shot('rabbit-03-exclude-mark');
  await page.click('[data-rabbit-cell][data-row="1"][data-col="1"]');
  await page.click('.rabbit-tools button:nth-child(1)');
  for (const [r, c] of chosen) {
    await page.click(`[data-rabbit-cell][data-row="${r}"][data-col="${c}"]`);
    await page.waitForTimeout(150);
  }
  await page.waitForTimeout(800);
  const winText = await page.textContent('.rabbit-result').catch(() => null);
  console.log('通关横幅:', winText?.trim());
  await shot('rabbit-04-win');
}

// 投降揭示答案 → 再来一局
const dangerBtn = page.locator('.rabbit-danger-button');
if (await dangerBtn.count()) {
  await dangerBtn.first().click();
  await page.waitForTimeout(800);
  const surrenderText = await page.textContent('.rabbit-result').catch(() => null);
  console.log('投降横幅:', surrenderText?.trim());
  await shot('rabbit-05-surrender');
  await page.click('.rabbit-primary-button');
  await page.waitForTimeout(1000);
  console.log('再来一局后棋盘格数:', await page.locator('[data-rabbit-cell]').count());
}
results.push({ game: 'rabbit', console: logs.slice(0, 20) });

// ============ 2. 地狱迷宫 ============
console.log('--- 地狱迷宫 ---');
logs.length = 0;
await page.goto('http://127.0.0.1:5173/playground/games/hell-maze-vi', { waitUntil: 'commit' });
await page.waitForTimeout(5000);
await shot('maze-01-welcome');

await page.click('button:has-text("开始挑战")');
await page.waitForTimeout(1500);
await shot('maze-02-feedback');

const readFeedback = () => page.evaluate(() =>
  [...document.querySelectorAll('.maze-feedback')].map((el) => ({
    label: el.querySelector('.text-xs')?.textContent?.trim(),
    status: el.dataset.status,
  })));
console.log('初始反馈:', JSON.stringify(await readFeedback()));

const bodySteps = () => page.textContent('body').then((t) => (t.match(/步数\s*(\d+)/) || [])[1]);
const stepsBefore = await bodySteps();
await page.click('.maze-control.is-primary');
await page.waitForTimeout(150);
await page.click('.maze-control:first-child');
await page.waitForTimeout(150);
await page.click('.maze-control:last-child');
await page.waitForTimeout(150);
console.log('操作后反馈:', JSON.stringify(await readFeedback()));
const stepsAfter = await bodySteps();
console.log('步数 before/after:', stepsBefore, stepsAfter);

// 键盘绑定检查
const kbBefore = await bodySteps();
await page.keyboard.press('ArrowLeft');
await page.keyboard.press('ArrowUp');
await page.keyboard.press('ArrowRight');
await page.waitForTimeout(300);
const kbAfter = await bodySteps();
console.log('键盘方向键后步数:', kbBefore, '->', kbAfter, kbBefore === kbAfter ? '(无键盘绑定)' : '(有键盘绑定)');

await shot('maze-03-after-moves');
await page.click('button:has-text("投降")');
await page.waitForTimeout(1000);
await shot('maze-04-revealed-map');
console.log('揭示后 SVG 地图数量:', await page.locator('svg').count());
results.push({ game: 'maze', console: logs.slice(0, 20) });

// ============ 3. 递归回响 ============
console.log('--- 递归回响 ---');
logs.length = 0;
await page.goto('http://127.0.0.1:5173/playground/games/fractal-echo', { waitUntil: 'commit' });
await page.waitForTimeout(5000);
await shot('fractal-01-rules');

await page.click('.re-mode-list button:nth-child(1)'); // 极速 8 步
await page.waitForTimeout(800);

const readTurn = () => page.textContent('.re-turn-counter').catch(() => '');
const readActor = () => page.textContent('.re-turn-card strong').catch(() => '');
console.log('开局回合:', await readTurn(), '行动方:', await readActor());

for (let i = 0; i < 8; i++) {
  const actor = await readActor();
  const coord = [0, 4, 8, 2, 6, 1, 7, 3][i];
  await page.click(`.re-root-cell:nth-child(${coord + 1})`);
  await page.waitForTimeout(150);
  await page.click('.re-broadcast-button');
  await page.waitForTimeout(250);
  console.log(`#${i + 1} ${actor} 广播后 回合=${await readTurn()}`);
}
await page.waitForTimeout(800);
const finishBanner = await page.textContent('.re-finish-banner').catch(() => null);
console.log('终局横幅:', finishBanner?.trim().slice(0, 160));
await shot('fractal-02-finish');

const broadcastDisabled = await page.locator('.re-broadcast-button').isDisabled();
console.log('结束后广播按钮禁用:', broadcastDisabled);

await page.click('.re-finish-banner button');
await page.waitForTimeout(800);
console.log('重开后回合:', await readTurn());
await shot('fractal-03-restart');
results.push({ game: 'echo', console: logs.slice(0, 20) });

console.log('\n===== 汇总 =====');
console.log(JSON.stringify(results, null, 2));
await browser.close();
