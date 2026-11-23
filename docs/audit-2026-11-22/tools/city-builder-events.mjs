import { chromium } from 'playwright-core';
import fs from 'node:fs';

const SHOT = 'E:\\app\\docs\\audit-2026-11-22\\shots';
const OUT = 'E:\\app\\docs\\audit-2026-11-22\\tools\\city-builder-events-result.json';
const errors = [];
const result = { steps: [], errors };

const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--no-proxy-server'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('console', (m) => { if (m.type() === 'error') errors.push(`[error] ${m.text()}`); });
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));

const snap = async (n) => { await page.screenshot({ path: `${SHOT}\\${n}` }); console.log('shot', n); };
const text = async (s) => { const el = await page.$(s); return el ? (await el.innerText()).replace(/\s+/g, ' ').trim() : null; };
const record = (s, x = {}) => result.steps.push({ s, ...x });

try {
  await page.goto('http://127.0.0.1:5173/playground/games/city-builder', { waitUntil: 'commit' });
  await page.waitForTimeout(5000);
  // pick quick duration
  for (const b of await page.$$('button')) {
    const t = (await b.innerText()).replace(/\s+/g, ' ');
    if (/快速|6 分钟/.test(t)) { await b.click(); break; }
  }
  await page.locator('button:has-text("启动城市群")').first().click();
  await page.waitForSelector('.city-clock', { timeout: 8000 });

  // Try placing a T1 tech building on first unlocked empty tile
  await page.waitForTimeout(2000);
  // select 创客工坊 card (first T1 in tech color already default selected)
  const emptyTile = await page.$('.city-empty-tile:not(.is-unavailable)');
  if (emptyTile) {
    await emptyTile.click();
    record('tile-clicked', {});
    await page.waitForTimeout(800);
  } else { record('no-empty-tile'); }
  await snap('city-08-build-attempt.png');
  record('after-build', { log: await text('.city-activity'), resources: (await text('.city-resource-board'))?.slice(0, 300) });

  // Poll for active project / event
  let projectActive = false, eventActive = false;
  for (let i = 0; i < 14; i += 1) {
    await page.waitForTimeout(5000);
    projectActive = await page.$('.city-project-card.is-active') !== null;
    eventActive = await page.$('.city-event-card.is-active') !== null;
    if (projectActive || eventActive) { record('active-detected', { poll: i, projectActive, eventActive }); break; }
  }
  await snap('city-09-active-panel.png');
  record('active-panel', { text: (await text('.city-network-panel'))?.slice(0, 1000) });

  // Interact: contribute to project if buttons enabled
  if (projectActive) {
    const contribBtns = await page.$$('.city-project-card .city-requirement-list button:not([disabled])');
    record('contrib-buttons-enabled', { count: contribBtns.length });
    if (contribBtns.length > 0) { await contribBtns[0].click(); record('contributed'); await page.waitForTimeout(1000); }
  }
  // Respond to event if response buttons enabled
  if (eventActive) {
    const respBtns = await page.$$('.city-event-card .city-event-actions button:not([disabled])');
    record('response-buttons-enabled', { count: respBtns.length });
    if (respBtns.length > 0) { await respBtns[0].click(); record('responded'); await page.waitForTimeout(1000); }
  }

  // Wait for a settlement (project close / event resolve)
  for (let i = 0; i < 10; i += 1) {
    await page.waitForTimeout(5000);
    const log = await text('.city-activity') || '';
    if (/完成|未能完成|结束|守住|退回/.test(log)) { record('settlement-observed', { log }); break; }
  }
  await snap('city-10-settlement.png');
  record('final-log', { log: await text('.city-activity') });
  record('final-leaderboard', { text: await text('.city-leaderboard') });
} catch (err) {
  errors.push(`fatal: ${err.message}`);
  record('exception', { message: err.message });
} finally {
  fs.writeFileSync(OUT, JSON.stringify(result, null, 2), 'utf8');
  console.log('WRITTEN', OUT, 'errors', errors.length);
  await browser.close();
}
