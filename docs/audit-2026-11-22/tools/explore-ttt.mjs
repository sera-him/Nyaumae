import { chromium } from 'playwright-core';
import fs from 'node:fs';

const OUT = 'E:/app/docs/audit-2026-11-22/shots';
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--no-proxy-server'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const logs = [];
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') logs.push(`[${m.type()}] ${m.text()}`); });
page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));

await page.goto('http://127.0.0.1:5173/playground/games/skill-tic-tac-toe', { waitUntil: 'commit' });
await page.waitForTimeout(5000);

const dump = await page.evaluate(() => {
  const btns = [...document.querySelectorAll('button')].map((b, i) => ({ i, text: (b.textContent || '').trim().slice(0, 30), disabled: b.disabled, cls: b.className.slice(0, 40) }));
  return { url: location.href, title: document.title, btnCount: btns.length, btns: btns.slice(0, 60) };
});
console.log(JSON.stringify(dump, null, 1));
console.log('LOGS', logs.slice(0, 20));
await page.screenshot({ path: `${OUT}/ttt-01-开局.png` });
await browser.close();
