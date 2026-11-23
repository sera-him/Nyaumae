import { chromium } from 'playwright-core';

const BASE = 'http://127.0.0.1:5173';
const OUT = 'E:\\app\\docs\\audit-2026-11-22\\after-fix';

const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--no-proxy-server'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });

const targets = [
  ['/okcomputer', 'P2-1-okcomputer-top.png'],
  ['/characters', 'P2-1-characters-top.png'],
  ['/math/fsiii', 'P2-1-math-top.png'],
  ['/analytics', 'P2-1-analytics-top.png'],
  ['/playground/games/fractal-echo', 'P2-1-fractal-echo-top.png'],
  ['/playground/games/hell-maze-vi', 'P2-1-hell-maze-top.png'],
  ['/playground/games/cunning-rabbit', 'P2-1-cunning-rabbit-top.png'],
];

for (const [route, file] of targets) {
  await page.goto(BASE + route, { waitUntil: 'commit' });
  await page.waitForTimeout(800);
  await page.evaluate(() => {
    localStorage.setItem('nc:locale:v1', JSON.stringify('en'));
    window.dispatchEvent(new Event('nc:locale-change'));
  });
  await page.goto(BASE + route, { waitUntil: 'commit' });
  await page.waitForTimeout(route === '/nctb' ? 3200 : 2000);
  await page.screenshot({ path: `${OUT}\\${file}`, fullPage: false });
  console.log(file);
}
await browser.close();
