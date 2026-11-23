import { chromium } from 'playwright-core';
const BASE = 'http://127.0.0.1:5173';
const routes = [
  '/playground/games',
  '/playground/scratch',
  '/playground/games/cat-machine',
  '/playground/scratch/dont-touch-cat-2',
  '/playground/rules',
  '/playground/rules/reach-finish',
  '/playground/rules/compound-chess',
  '/playground/scratch/cat-machine', // mismatched cross-category -> expect noindex
  '/characters?group=mia-family',
];
const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--no-proxy-server'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
for (const path of routes) {
  await page.goto(BASE + path, { waitUntil: 'commit' });
  await page.waitForTimeout(2500);
  const meta = await page.evaluate(() => ({
    title: document.title,
    robots: document.querySelector('meta[name="robots"]')?.getAttribute('content') ?? null,
    desc: document.querySelector('meta[name="description"]')?.getAttribute('content') ?? null,
  }));
  console.log(path, JSON.stringify(meta));
}
await browser.close();
