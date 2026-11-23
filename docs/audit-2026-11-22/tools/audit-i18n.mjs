import { chromium } from 'playwright-core';

const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--no-proxy-server'] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.addInitScript(() => { localStorage.setItem('nc:locale:v1', JSON.stringify('en')); });
const page = await ctx.newPage();

const games = [
  ['rabbit', 'http://127.0.0.1:5173/playground/games/cunning-rabbit'],
  ['maze', 'http://127.0.0.1:5173/playground/games/hell-maze-vi'],
  ['echo', 'http://127.0.0.1:5173/playground/games/fractal-echo'],
];

for (const [name, url] of games) {
  await page.goto(url, { waitUntil: 'commit' });
  await page.waitForTimeout(4500);
  // 进入一局（rabbit/maze 有开始按钮）
  if (name !== 'echo') {
    const start = page.locator('button:has-text("开始游戏"), button:has-text("开始挑战")');
    if (await start.count()) { await start.first().click().catch(() => {}); await page.waitForTimeout(1200); }
  }
  const frame = await page.locator('.pg-lab-frame').innerText().catch(() => '');
  const runs = (frame.match(/[一-鿿，。：；！？·、“”（）]/g) || []).length;
  const cjkRuns = [...new Set((frame.match(/[一-鿿]+/g) || []))];
  console.log(`\n== ${name} == CJK字符数=${runs} 残留词=${JSON.stringify(cjkRuns.slice(0, 30))}`);
  await page.screenshot({ path: `E:/app/docs/audit-2026-11-22/shots/${name}-en-locale.png` });
}
await browser.close();
