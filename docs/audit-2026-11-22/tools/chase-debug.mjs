import { chromium } from 'playwright-core';

const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--no-proxy-server'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto('http://127.0.0.1:5173/playground/games/cat-mouse', { waitUntil: 'commit' });
await page.waitForTimeout(5000);
await page.getByRole('button', { name: '快速局' }).click();
await page.waitForTimeout(200);
await page.getByRole('button', { name: '开始追逐' }).click();
await page.waitForTimeout(1200);

const snap = async (label) => {
  const d = await page.evaluate(() => ({
    coord: document.querySelector('.cm-coordinate')?.textContent.trim(),
    confirmDis: [...document.querySelectorAll('.cm-controls .cm-primary')].map(b => b.disabled),
    msg: document.querySelector('.cm-message p')?.textContent.trim(),
    upExists: !!document.querySelector('[aria-label="目标向上移动半格"]'),
    upVisible: (() => { const el = document.querySelector('[aria-label="目标向上移动半格"]'); if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; })(),
  }));
  console.log(label, JSON.stringify(d));
};
await snap('before up');
await page.$eval('[aria-label="目标向上移动半格"]', el => el.click());
await page.waitForTimeout(200);
await snap('after up x1');
await page.$eval('[aria-label="目标向上移动半格"]', el => el.click());
await page.waitForTimeout(200);
await snap('after up x2');

// 直接点棋盘 SVG 上猫附近
const svg = await page.$('.cm-board');
const box = await svg.boundingBox();
console.log('svg box', box);
await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2, { force: true });
await page.waitForTimeout(200);
await snap('after svg center click');
await browser.close();
