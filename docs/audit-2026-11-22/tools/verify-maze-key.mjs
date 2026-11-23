import { chromium } from 'playwright-core';

const BASE = 'http://127.0.0.1:5173';
const OUT = 'E:\\app\\docs\\audit-2026-11-22\\after-fix';

const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--no-proxy-server'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });

const logs = [];
page.on('console', (m) => logs.push(`[${m.type()}] ${m.text()}`));
page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));

await page.goto(BASE + '/playground/games/hell-maze-vi', { waitUntil: 'commit' });
await page.waitForTimeout(800);
await page.evaluate(() => {
  localStorage.setItem('nc:locale:v1', JSON.stringify('en'));
  window.dispatchEvent(new Event('nc:locale-change'));
});
await page.goto(BASE + '/playground/games/hell-maze-vi', { waitUntil: 'commit' });
await page.waitForTimeout(1800);

// Inspect difficulty options
const options = await page.$$eval('select option', (els) => els.map((e) => e.textContent));
console.log('OPTIONS:', JSON.stringify(options, null, 2));

// Start game
await page.click('button:has-text("Start challenge"), button:has-text("开始挑战")');
await page.waitForTimeout(800);

const feedbackLabels = await page.$$eval('.maze-feedback .text-xs, .maze-feedback div', (els) => els.map((e) => e.textContent.trim()).filter(Boolean));
console.log('FEEDBACK LABELS:', JSON.stringify(feedbackLabels));

// Keyboard: forward once
const stepsBefore = await page.evaluate(() => document.body.innerText.match(/(\d+)\s*steps|步数\s*(\d+)/)?.[0]);
await page.keyboard.press('ArrowUp');
await page.waitForTimeout(300);
await page.keyboard.press('ArrowLeft');
await page.waitForTimeout(300);
await page.keyboard.press('ArrowRight');
await page.waitForTimeout(300);
console.log('KEYBOARD OK; logs:', logs.filter((l) => /error|pageerror|key/i.test(l)));

await page.screenshot({ path: `${OUT}\\P2-1-hell-maze-ingame.png`, fullPage: false });
await browser.close();
