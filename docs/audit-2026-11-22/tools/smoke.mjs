import { chromium } from 'playwright-core';
import fs from 'node:fs';

const OUT = 'E:/app/docs/audit-2026-11-22/shots';
fs.mkdirSync(OUT, { recursive: true });

const targets = [
  { url: 'http://127.0.0.1:5173/', name: 'smoke-home' },
  { url: 'http://127.0.0.1:5173/playground/games/compound-chess', name: 'smoke-chess' },
];

const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--no-proxy-server'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

const logs = [];
page.on('console', (m) => {
  if (m.type() === 'error' || m.type() === 'warning') logs.push(`[${m.type()}] ${m.text()}`);
});
page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));

for (const t of targets) {
  logs.length = 0;
  await page.goto(t.url, { waitUntil: 'commit' });
  await page.waitForTimeout(5000);
  const title = await page.title();
  const shot = `${OUT}/${t.name}.png`;
  await page.screenshot({ path: shot });
  const len = fs.statSync(shot).size;
  console.log(JSON.stringify({ name: t.name, title, shotBytes: len, logs: logs.slice(0, 12) }, null, 2));
}

await browser.close();
