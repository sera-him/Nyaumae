import { chromium } from 'playwright-core';
const BASE = 'http://127.0.0.1:5173';
const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--no-proxy-server'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(BASE + '/nctb', { waitUntil: 'commit' });
await page.waitForTimeout(4000);
await page.evaluate(() => document.querySelector('button[data-no-translate]')?.click());
await page.waitForTimeout(3000);
const dump = await page.evaluate(() => {
  const groups = Array.from(document.querySelectorAll('.nctb-trial-group')).map(g => g.innerText.trim());
  const cards = Array.from(document.querySelectorAll('.nctb-trial-card')).map(c => c.innerText.trim());
  const cjk = (t) => (t.match(/[\u3400-\u9fff][\u3400-\u9fff·/、，。；：（）]*/g) || []);
  return {
    groups: groups.map(g => ({ text: g, cjk: cjk(g) })),
    cards: cards.slice(0, 10).map(c => ({ text: c, cjk: cjk(c) })),
  };
});
console.log(JSON.stringify(dump, null, 2));
await browser.close();
