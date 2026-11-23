import { chromium } from 'playwright-core';

const BASE = 'http://127.0.0.1:5173';
const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--no-proxy-server'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });

const keyWarns = [];
page.on('console', (m) => { if (/same key|two children/i.test(m.text())) keyWarns.push(m.text()); });

await page.goto(BASE + '/characters', { waitUntil: 'commit' });
await page.waitForTimeout(1200);
await page.goto(BASE + '/stories', { waitUntil: 'commit' });
await page.waitForTimeout(1200);
await page.goto(BASE + '/math/fsiii', { waitUntil: 'commit' });
await page.waitForTimeout(1200);
await page.evaluate(() => {
  localStorage.setItem('nc:locale:v1', JSON.stringify('en'));
  window.dispatchEvent(new Event('nc:locale-change'));
});
await page.goto(BASE + '/analytics', { waitUntil: 'commit' });
await page.waitForTimeout(2200);

const transitionRows = await page.$$eval('.analytics-transition-list > div', (els) => els.map((e) => e.textContent.trim()));
console.log('TRANSITION ROWS:', JSON.stringify(transitionRows, null, 2));
console.log('KEY WARNINGS:', keyWarns.length, keyWarns);
await page.screenshot({ path: 'E:\\app\\docs\\audit-2026-11-22\\after-fix\\P2-1-analytics-transitions.png', fullPage: false });
await browser.close();
