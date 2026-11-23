import { chromium } from 'playwright-core';

const BASE = 'http://127.0.0.1:5173';
const AFTER = 'E:/app/docs/audit-2026-11-22/after-fix';

const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--no-proxy-server'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const consoleMsgs = [];
const pageErrors = [];
page.on('console', (m) => consoleMsgs.push({ type: m.type(), text: m.text() }));
page.on('pageerror', (e) => pageErrors.push(String(e)));

await page.goto(BASE + '/playground/games/neural-echo', { waitUntil: 'commit' });
await page.waitForTimeout(4000);

// 记录 confirm 调用；返回 false（取消），避免真的清空
await page.evaluate(() => {
  window.__confirmCalls = 0;
  window.confirm = (msg) => { window.__confirmCalls += 1; window.__lastConfirm = String(msg); return false; };
});

// 完成一次生长：点己方生长点 → 选一个子枝 → 确认生长（发光动画导致元素不稳定，强制点击）
await page.click('.active-tip', { force: true });
await page.waitForTimeout(300);
await page.click('.fractal-preview circle', { force: true });
await page.waitForTimeout(300);
await page.click('.fractal-confirm-button');
await page.waitForTimeout(500);

const turnAfterGrowth = await page.evaluate(() => {
  const m = document.querySelector('.fractal-round-card strong')?.textContent ?? '';
  return m;
});
console.log('生长后回合轮次:', turnAfterGrowth);

// 点重新开始 → 应弹确认
await page.click('button[aria-label="重新开始"]');
await page.waitForTimeout(300);

const confirmInfo = await page.evaluate(() => ({
  calls: window.__confirmCalls,
  last: window.__lastConfirm ?? null,
}));
console.log('重开确认调用次数:', confirmInfo.calls, '| 文案:', confirmInfo.last);

await page.screenshot({ path: `${AFTER}/CHASE-06-echo-restart-confirm.png` });

console.log('\n==== 结论 ====');
console.log('有进度时重开弹确认:', confirmInfo.calls >= 1);
console.log('console errors:', consoleMsgs.filter(m => m.type === 'error').length, 'pageerrors:', pageErrors.length);
for (const e of pageErrors) console.log('  [pageerror]', e);

await browser.close();
