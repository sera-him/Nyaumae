import { chromium } from 'playwright-core';
const BASE = 'http://127.0.0.1:5173';
const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--no-proxy-server'] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
await page.addInitScript(() => { localStorage.setItem('nc:locale:v1', '"en"'); });
for (const r of ['/', '/characters', '/stories', '/world/settings', '/codex']) {
  await page.goto(BASE + r, { waitUntil: 'commit' });
  await page.waitForTimeout(1200);
}
await page.goto(BASE + '/analytics', { waitUntil: 'commit' });
await page.waitForTimeout(4000);
const cjk = await page.evaluate(() => {
  const out = [];
  document.querySelectorAll('article.analytics-card, .analytics-metric-grid > *').forEach(el => {
    const t = el.innerText;
    if (/[\u3400-\u9fff]/.test(t)) out.push(t.replace(/\n+/g, ' | ').slice(0, 160));
  });
  return out;
});
console.log(JSON.stringify(cjk, null, 2));
await browser.close();
