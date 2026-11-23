import { chromium } from 'playwright-core';
import fs from 'node:fs';

const SHOT = 'E:/app/docs/audit-2026-11-22/shots';
const targets = [
  ['cm-entry', 'http://127.0.0.1:5173/cat-mouse'],
  ['cm-00', 'http://127.0.0.1:5173/playground/games/cat-mouse'],
  ['giant-00', 'http://127.0.0.1:5173/playground/games/giant-catch'],
  ['echo-00', 'http://127.0.0.1:5173/playground/games/neural-echo'],
];

const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--no-proxy-server'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const logs = {};

for (const [key, url] of targets) {
  const msgs = [];
  page.on('console', m => { if (['error', 'warning'].includes(m.type())) msgs.push(`[${m.type()}] ${m.text()}`); });
  page.on('pageerror', e => msgs.push(`[pageerror] ${e.message}`));
  await page.goto(url, { waitUntil: 'commit' });
  await page.waitForTimeout(5000);
  logs[key] = { url: page.url(), msgs, title: await page.title() };
  await page.screenshot({ path: `${SHOT}/${key}-probe.png`, fullPage: false });
  console.log('===', key, page.url());
  console.log(msgs.join('\n') || '(no error/warning)');
}
fs.writeFileSync('E:/app/docs/audit-2026-11-22/tools/chase-probe.json', JSON.stringify(logs, null, 2));
await browser.close();
