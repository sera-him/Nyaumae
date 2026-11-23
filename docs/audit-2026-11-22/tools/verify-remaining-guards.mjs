import { chromium } from 'playwright-core';
const BASE = 'http://127.0.0.1:5173';
const CJK_RE = /[　-〿㐀-䶿一-鿿＀-￯]/;
const routes = [
  '/miia/not-a-section',
  '/math/not-a-section',
  '/characters/not-a-character',
  '/playground/rules/not-a-rule',
  '/playground/scratch/not-a-game',
  '/api/not-a-provider',
  '/stories/mia-world/parts/abc',
];
const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--no-proxy-server'] });

for (const locale of ['en', 'zh-CN']) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(BASE + '/', { waitUntil: 'commit' });
  await page.waitForTimeout(300);
  await page.evaluate((loc) => {
    if (loc === 'en') localStorage.setItem('nc:locale:v1', JSON.stringify('en'));
    else localStorage.removeItem('nc:locale:v1');
  }, locale);
  for (const path of routes) {
    await page.goto(BASE + path, { waitUntil: 'commit' });
    await page.waitForTimeout(2500);
    const meta = await page.evaluate(() => ({
      title: document.querySelector('.aurora-state__copy h1')?.innerText ?? '',
      desc: document.querySelector('.aurora-state__description')?.innerText ?? '',
    }));
    const cjk = CJK_RE.test(`${meta.title} ${meta.desc}`);
    console.log(`${locale} ${path} cjk=${cjk} title=${JSON.stringify(meta.title)} desc=${JSON.stringify(meta.desc)}`);
  }
  await page.close();
}
await browser.close();
