import { chromium } from 'playwright-core';

const BASE = 'http://127.0.0.1:5173';
const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--no-proxy-server'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });

await page.goto(BASE + '/playground/games/cunning-rabbit', { waitUntil: 'commit' });
await page.waitForTimeout(800);
await page.evaluate(() => {
  localStorage.setItem('nc:locale:v1', JSON.stringify('en'));
  window.dispatchEvent(new Event('nc:locale-change'));
});
await page.goto(BASE + '/playground/games/cunning-rabbit', { waitUntil: 'commit' });
await page.waitForTimeout(1800);

// Start the default puzzle
await page.click('button:has-text("Start game"), button:has-text("开始游戏")');
await page.waitForTimeout(1000);

const cjk = await page.evaluate(() => {
  const lines = document.body.innerText.split('\n').map((s) => s.trim()).filter(Boolean);
  return [...new Set(lines.filter((l) => /[\u4e00-\u9fff]/.test(l)))];
});
console.log('RABBIT IN-GAME CJK:', JSON.stringify(cjk, null, 2));
await page.screenshot({ path: 'E:\\app\\docs\\audit-2026-11-22\\after-fix\\P2-1-cunning-rabbit-ingame.png', fullPage: false });
await browser.close();
