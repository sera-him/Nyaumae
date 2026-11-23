import { chromium } from 'playwright-core';
const BASE = 'http://127.0.0.1:5173';
const targets = ['/okcomputer', '/playground/rules', '/playground/games', '/'];
const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--no-proxy-server'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
for (const t of targets) {
  await page.goto(BASE + t, { waitUntil: 'commit' });
  await page.waitForTimeout(4000);
  const meta = await page.evaluate(() => ({
    title: document.title,
    robots: document.querySelector('meta[name="robots"]')?.getAttribute('content') ?? null,
    desc: document.querySelector('meta[name="description"]')?.getAttribute('content') ?? null,
    canonical: document.querySelector('link[rel="canonical"]')?.getAttribute('href') ?? null,
  }));
  console.log(t, JSON.stringify(meta));
}
await browser.close();
