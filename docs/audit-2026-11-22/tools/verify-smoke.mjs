import { chromium } from 'playwright-core';

const BASE = 'http://127.0.0.1:5173';
const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--no-proxy-server'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });

const errors = [];
page.on('console', (m) => { if (/error|warning/i.test(m.type())) errors.push(`[${m.type()}] ${m.text()}`); });
page.on('pageerror', (e) => errors.push(`[pageerror] ${e.message}`));

const routes = ['/okcomputer', '/nctb', '/characters', '/math/fsiii', '/analytics', '/playground/games/fractal-echo', '/playground/games/hell-maze-vi', '/playground/games/cunning-rabbit'];
for (const route of routes) {
  await page.goto(BASE + route, { waitUntil: 'commit' });
  await page.waitForTimeout(700);
  await page.evaluate(() => {
    localStorage.setItem('nc:locale:v1', JSON.stringify('en'));
    window.dispatchEvent(new Event('nc:locale-change'));
  });
  await page.goto(BASE + route, { waitUntil: 'commit' });
  await page.waitForTimeout(route === '/nctb' ? 3000 : 1500);
  const cjk = await page.evaluate(() => [...new Set(document.body.innerText.split('\n').map((s) => s.trim()).filter((l) => l && /[\u4e00-\u9fff]/.test(l)))]);
  console.log(route, 'CJK:', JSON.stringify(cjk));
}
console.log('ERRORS/WARNINGS:', errors.length);
for (const e of errors) console.log(' ', e);
await browser.close();
