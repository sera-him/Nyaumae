import { chromium } from 'playwright-core';

const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--no-proxy-server'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto('http://127.0.0.1:5173/playground/games/cat-mouse', { waitUntil: 'commit' });
await page.waitForTimeout(5000);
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
console.log(JSON.stringify(geo, null, 2));
await page.screenshot({ path: 'E:/app/docs/audit-2026-11-22/shots/cm-02-方向键被图例遮挡.png' });
await browser.close();
