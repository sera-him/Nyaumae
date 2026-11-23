import { chromium } from 'playwright-core';
import fs from 'node:fs';

const SHOT = 'E:\\app\\docs\\audit-2026-11-22\\shots';
const OUT = 'E:\\app\\docs\\audit-2026-11-22\\tools\\city-builder-build-result.json';
const errors = [];
const result = { steps: [], errors };
const record = (s, x = {}) => result.steps.push({ s, ...x });

const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--no-proxy-server'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('console', (m) => { if (m.type() === 'error') errors.push(`[error] ${m.text()}`); });
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
const text = async (s) => { const el = await page.$(s); return el ? (await el.innerText()).replace(/\s+/g, ' ').trim() : null; };

try {
  await page.goto('http://127.0.0.1:5173/playground/games/city-builder', { waitUntil: 'commit' });
  await page.waitForTimeout(5000);
  for (const b of await page.$$('button')) {
    const t = (await b.innerText()).replace(/\s+/g, ' ');
    if (/快速|6 分钟/.test(t)) { await b.click(); break; }
  }
  await page.locator('button:has-text("启动城市群")').first().click();
  await page.waitForSelector('.city-clock', { timeout: 8000 });
  await page.waitForTimeout(1500);

  const before = await text('.city-resource-board');
  // Click first buildable building card (T1 创客工坊)
  const cards = await page.$$('.city-building-cards button:not(.is-unavailable)');
  record('buildable-cards', { count: cards.length });
  if (cards.length > 0) {
    await cards[0].click();
    record('card-selected');
    await page.waitForTimeout(300);
    const tile = await page.$('.city-empty-tile:not(.is-unavailable)');
    if (tile) { await tile.click(); record('tile-clicked'); } else { record('no-tile'); }
    await page.waitForTimeout(800);
  }
  const after = await text('.city-resource-board');
  const log = await text('.city-activity');
  record('after-build', { before: before?.slice(0, 200), after: after?.slice(0, 200), log });
  await page.screenshot({ path: `${SHOT}\\city-11-build-queue.png` });

  // Try illegal: select a T2 card while prerequisites unmet -> should be disabled
  const t2cards = await page.$$('.city-building-cards button');
  const t2 = t2cards.find(async (c) => (await c.innerText()).includes('T2') || (await c.getAttribute('class'))?.includes('is-unavailable'));
  record('t2-card-count', { total: t2cards.length });
} catch (err) {
  errors.push(`fatal: ${err.message}`);
  record('exception', { message: err.message });
} finally {
  fs.writeFileSync(OUT, JSON.stringify(result, null, 2), 'utf8');
  console.log('WRITTEN', OUT, 'errors', errors.length);
  await browser.close();
}
