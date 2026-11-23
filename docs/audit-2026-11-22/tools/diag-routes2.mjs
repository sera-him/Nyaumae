import { chromium } from 'playwright-core';
const BASE = 'http://127.0.0.1:5173';
const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--no-proxy-server'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const routes = [
  '/playground/games/quiz',
  '/playground/rules/reach-finish',
  '/characters/mimi',
  '/characters/xiaohe',
  '/characters/xiaogu',
  '/stories/star-child',
  '/miia',
  '/math',
  '/world',
  '/characters/all',
];
for (const r of routes) {
  await page.goto(BASE + r, { waitUntil: 'commit' });
  await page.waitForTimeout(3600);
  const s = await page.evaluate(() => ({
    url: location.pathname + location.search,
    is404: /404 \/ NOT FOUND/.test(document.body.innerText.slice(0, 500)),
    h1: document.querySelector('h1')?.innerText.trim().slice(0, 30),
    len: document.body.innerText.length,
  }));
  console.log(JSON.stringify({ route: r, ...s }));
}
await browser.close();
