import { chromium } from 'playwright-core';

const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--no-proxy-server'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const msgs = [];
page.on('console', m => { if (['error','warning'].includes(m.type())) msgs.push(`[${m.type()}] ${m.text()}`); });
page.on('pageerror', e => msgs.push(`[pageerror] ${e.message}`));

await page.goto('http://127.0.0.1:5173/playground/games/cat-mouse', { waitUntil: 'commit' });
await page.waitForTimeout(5000);

const dump = async (label) => {
  const data = await page.evaluate(() => {
    const btns = [...document.querySelectorAll('button')].map(b => ({ t: b.textContent.trim(), dis: b.disabled, aria: b.getAttribute('aria-label') }));
    const phase = document.querySelector('.cm-phase')?.textContent.trim();
    const msg = document.querySelector('.cm-message p')?.textContent.trim();
    const dist = document.querySelector('.cm-distance b')?.textContent.trim();
    return { btns, phase, msg, dist };
  });
  console.log('---', label);
  console.log(JSON.stringify(data, null, 1));
};
await dump('setup');
await page.getByRole('button', { name: '快速局' }).click();
await page.waitForTimeout(300);
await page.getByRole('button', { name: '开始追逐' }).click();
await page.waitForTimeout(1500);
await dump('turn1 cat');
console.log('CONSOLE:', msgs.join('\n') || '(none)');
await page.screenshot({ path: 'E:/app/docs/audit-2026-11-22/shots/cm-01-turn1.png' });
await browser.close();
