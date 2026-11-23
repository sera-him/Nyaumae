import { chromium } from 'playwright-core';
const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--no-proxy-server'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const urls = ['cat-mouse', 'giant-catch', 'neural-echo'];
const out = {};
for (const g of urls) {
  await page.goto(`http://127.0.0.1:5173/playground/games/${g}`, { waitUntil: 'commit' });
  await page.waitForTimeout(4000);
  // 切到 EN
  const en = await page.evaluate(() => {
    const b = [...document.querySelectorAll('button')].find(x => x.getAttribute('aria-label')?.includes('English') || x.textContent.trim() === 'EN');
    if (b) { b.click(); return true; } return false;
  });
  await page.waitForTimeout(2500);
  const sample = await page.evaluate(() => document.querySelector('main, .cm-page, .giant-catch, .fractal-game, section')?.innerText?.slice(0, 400));
  out[g] = { enClicked: en, bodySample: sample };
}
console.log(JSON.stringify(out, null, 2));
await browser.close();
