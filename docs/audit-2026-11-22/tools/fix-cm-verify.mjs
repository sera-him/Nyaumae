import { chromium } from 'playwright-core';

const BASE = 'http://127.0.0.1:5173';
const AFTER = 'E:/app/docs/audit-2026-11-22/after-fix';

const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--no-proxy-server'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const consoleMsgs = [];
const pageErrors = [];
page.on('console', (m) => consoleMsgs.push({ type: m.type(), text: m.text() }));
page.on('pageerror', (e) => pageErrors.push(String(e)));

await page.goto(BASE + '/playground/games/cat-mouse', { waitUntil: 'commit' });
await page.waitForTimeout(4000);
await page.getByRole('button', { name: '快速局' }).click();
await page.waitForTimeout(200);
await page.getByRole('button', { name: '开始追逐' }).click();
await page.waitForTimeout(1200);

const geo = await page.evaluate(() => {
  const legend = document.querySelector('.cm-board-legend');
  const up = document.querySelector('[aria-label="目标向上移动半格"]');
  const left = document.querySelector('[aria-label="目标向左移动半格"]');
  const r = el => { if (!el) return null; const b = el.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height, right: b.right, bottom: b.bottom }; };
  const lb = r(legend), ub = r(up), lf = r(left);
  const overlap = (a, b) => a && b && !(a.right <= b.x || b.right <= a.x || a.bottom <= b.y || b.bottom <= a.y);
  return { legend: lb, up: ub, left: lf, legendCoversUp: overlap(lb, ub), legendCoversLeft: overlap(lb, lf) };
});
console.log('几何:', JSON.stringify(geo, null, 2));

const coordText = () => page.evaluate(() => document.querySelector('.cm-coordinate')?.textContent.trim() ?? '');

// 真实坐标点击 ↑（不使用 DOM .click()）
const upBox = await page.locator('[aria-label="目标向上移动半格"]').boundingBox();
const before = await coordText();
await page.mouse.click(upBox.x + upBox.width / 2, upBox.y + upBox.height / 2);
await page.waitForTimeout(300);
const after1 = await coordText();
await page.mouse.click(upBox.x + upBox.width / 2, upBox.y + upBox.height / 2);
await page.waitForTimeout(300);
const after2 = await coordText();

console.log('坐标文本 before:', before);
console.log('坐标文本 after ↑×1:', after1);
console.log('坐标文本 after ↑×2:', after2);

// 真实坐标点击 ←
const leftBox = await page.locator('[aria-label="目标向左移动半格"]').boundingBox();
await page.mouse.click(leftBox.x + leftBox.width / 2, leftBox.y + leftBox.height / 2);
await page.waitForTimeout(300);
const afterLeft = await coordText();
console.log('坐标文本 after ←:', afterLeft);

await page.screenshot({ path: `${AFTER}/P2-11-cm-legend-no-overlap.png` });

console.log('\n==== 结论 ====');
console.log('图例不遮挡 ↑:', !geo.legendCoversUp);
console.log('图例不遮挡 ←:', !geo.legendCoversLeft);
console.log('↑ 真实点击生效（目标被选中）:', after1 !== before);
console.log('↑ 第二次点击坐标变化:', after2 !== after1);
console.log('← 真实点击生效:', afterLeft !== after2);
console.log('console errors:', consoleMsgs.filter(m => m.type === 'error').length, 'pageerrors:', pageErrors.length);
for (const e of pageErrors) console.log('  [pageerror]', e);

await browser.close();
