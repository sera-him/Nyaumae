import { chromium } from 'playwright-core';

const BASE = 'http://127.0.0.1:5173';
const AFTER = 'E:/app/docs/audit-2026-11-22/after-fix';

const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--no-proxy-server'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const consoleMsgs = [];
const pageErrors = [];
page.on('console', (m) => consoleMsgs.push({ type: m.type(), text: m.text() }));
page.on('pageerror', (e) => pageErrors.push(String(e)));

const snap = () => page.evaluate(() => {
  const modal = document.querySelector('[role="dialog"]');
  const modalBtns = modal ? [...modal.querySelectorAll('button')].map(b => ({ text: b.textContent.trim(), disabled: b.disabled })) : [];
  const amount = modal?.querySelector('.text-4xl')?.textContent.trim() ?? null;
  const hint = modal?.querySelector('#box-duel-input-hint')?.textContent.trim() ?? null;
  const logs = [...document.querySelectorAll('.max-h-\\[150px\\] div')].map(d => d.textContent.trim()).filter(Boolean);
  const opened = [...document.querySelectorAll('button')].filter(b => /\$/.test(b.textContent)).length;
  const avail = [...document.querySelectorAll('button:not([disabled])')].filter(b => /^\d{1,2}$/.test(b.textContent.trim())).length;
  return { modalText: modal?.textContent.trim() ?? '', modalBtns, amount, hint, logs: logs.slice(-10), opened, avail };
});

async function openOne() {
  const avail = page.locator('button:not([disabled])').filter({ hasText: /^\d{1,2}$/ });
  const n = await avail.count();
  if (n === 0) return false;
  await avail.first().click();
  await page.waitForTimeout(250);
  return true;
}

// 人类资本家出价：在出价输入弹窗填入金额并确认
async function humanBid(amount) {
  await page.locator('[role="dialog"] input').fill(String(amount));
  await page.click('[role="dialog"] button:has-text("确认出价")');
  await page.waitForTimeout(400);
}

await page.goto(BASE + '/playground/games/box-battle', { waitUntil: 'commit' });
await page.waitForTimeout(4000);

// 双方默认人类；2 轮
await page.click('button:has-text("2轮")');
await page.click('button:has-text("开始游戏")');
await page.waitForTimeout(600);

await page.locator('button', { hasText: /^1$/ }).first().click();
await page.waitForTimeout(400);

// 开箱至第一个出价节点
let guard = 0;
while (!(await page.$('[role="dialog"]')) && guard < 30) {
  if (!(await openOne())) break;
  guard++;
  await page.waitForTimeout(150);
}
await page.waitForTimeout(800);
// 人类资本家出价弹窗
await humanBid(50000);
let s = await snap();
console.log(`[1] 决策弹窗：出价=${s.amount}，按钮=${JSON.stringify(s.modalBtns.map(b => b.text))}`);

// ---- 路径 A：拒绝出价 → 继续开箱 ----
await page.click('[role="dialog"] button:has-text("拒绝")');
await page.waitForTimeout(400);
const beforeA = (await snap()).opened;
await openOne();
await page.waitForTimeout(300);
const afterA = await snap();
console.log(`[2] 拒绝出价后继续开箱：开箱数 ${beforeA} → ${afterA.opened}，可点箱=${afterA.avail}`);
await page.screenshot({ path: `${AFTER}/P0-2-box-reject-continue.png` });
const rejectContinueOk = afterA.opened > beforeA;

// 继续开到下一个出价节点（11）
guard = 0;
while (!(await page.$('[role="dialog"]')) && guard < 30) {
  if (!(await openOne())) break;
  guard++;
  await page.waitForTimeout(150);
}
await page.waitForTimeout(800);
await humanBid(60000);
s = await snap();
const secondOffer = s.amount;
console.log(`[3] 第二个决策弹窗：出价=${secondOffer}`);

// ---- P2-18：议价弹窗显示真实出价 ----
await page.click('[role="dialog"] button:has-text("议价")');
await page.waitForTimeout(300);
s = await snap();
console.log(`[4] 议价弹窗提示：${s.hint}（真实出价=${secondOffer}）`);
await page.screenshot({ path: `${AFTER}/P2-18-box-negotiate-hint.png` });
const offerNum = Number(String(secondOffer).replace(/[^0-9.]/g, ''));
const hintShowsReal = s.hint != null && secondOffer != null && s.hint.replace(/[^0-9]/g, '') === String(offerNum);

// 下限校验：低于真实出价应被拦截，弹窗不关闭
const lowBid = Math.max(0, offerNum - 100);
await page.locator('[role="dialog"] input').fill(String(lowBid));
await page.click('[role="dialog"] button:has-text("提交议价")');
await page.waitForTimeout(250);
const stillOpenAfterLow = !!(await page.$('[role="dialog"]'));
console.log(`[5] 低于出价 ${lowBid} 提交被拦截：弹窗仍打开=${stillOpenAfterLow}`);

// 提交高于出价的议价 → 资本家决策弹窗（人类资本家）
await page.locator('[role="dialog"] input').fill(String(offerNum + 1000));
await page.click('[role="dialog"] button:has-text("提交议价")');
await page.waitForTimeout(400);
s = await snap();
console.log(`[6] 议价提交后资本家弹窗：${s.modalText.slice(0, 60)}，按钮=${JSON.stringify(s.modalBtns.map(b => b.text))}`);

// ---- 路径 B：拒绝议价 → 继续开箱 ----
await page.click('[role="dialog"] button:has-text("拒绝议价")');
await page.waitForTimeout(400);
const beforeB = (await snap()).opened;
await openOne();
await page.waitForTimeout(300);
const afterB = await snap();
console.log(`[7] 拒绝议价后继续开箱：开箱数 ${beforeB} → ${afterB.opened}，可点箱=${afterB.avail}`);
await page.screenshot({ path: `${AFTER}/P0-2-box-reject-negotiate-continue.png` });
const rejectNegContinueOk = afterB.opened > beforeB;

// ---- BB-03：宽屏栅格列数 ----
const gridInfo = await page.evaluate(() => {
  const grid = document.querySelector('.grid-cols-7');
  if (!grid) return { cols: 0, cls: '' };
  const cols = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
  return { cols, cls: grid.className };
});
console.log(`[8] 箱子栅格 computed 列数=${gridInfo.cols}，class=${gridInfo.cls}`);
await page.screenshot({ path: `${AFTER}/BB-03-box-grid-13.png` });

console.log('\n==== 结论 ====');
console.log('拒绝出价后可继续开箱:', rejectContinueOk);
console.log('议价提示显示真实出价:', hintShowsReal);
console.log('低于出价被拦截:', stillOpenAfterLow);
console.log('拒绝议价后可继续开箱:', rejectNegContinueOk);
console.log('宽屏 13 列:', gridInfo.cols === 13);
console.log('console errors:', consoleMsgs.filter(m => m.type === 'error').length, 'pageerrors:', pageErrors.length);
for (const e of pageErrors) console.log('  [pageerror]', e);

await browser.close();
