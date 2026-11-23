import { chromium } from 'playwright-core';
const BASE = 'http://127.0.0.1:5173';
const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--no-proxy-server'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const out = {};

for (const route of ['/playground/games', '/playground/scratch', '/playground/rules', '/world/overview', '/miia/world', '/miia/math', '/miia/poems', '/other']) {
  await page.goto(BASE + route, { waitUntil: 'commit' });
  await page.waitForTimeout(3800);
  out[route] = await page.evaluate(() => {
    const cards = Array.from(document.querySelectorAll('.playground-aurora-card, .pg-lab-frame, .other-select-card, .character-aurora-card')).map(c => c.innerText.trim().slice(0, 60));
    const internal = Array.from(document.querySelectorAll('a[href^="/"]')).map(a => a.getAttribute('href'));
    return { cardCount: cards.length, cards: cards.slice(0, 20), internalLinks: [...new Set(internal)].slice(0, 20), bodyLen: document.body.innerText.length };
  });
}
console.log(JSON.stringify(out, null, 2));
await browser.close();
