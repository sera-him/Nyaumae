import { chromium } from 'playwright-core';
import fs from 'node:fs';

const SHOT = 'E:\\app\\docs\\audit-2026-11-22\\shots';
const OUT = 'E:\\app\\docs\\audit-2026-11-22\\tools\\city-builder-result.json';
const logs = [];
const errors = [];

const browser = await chromium.launch({
  channel: 'msedge',
  headless: true,
  args: ['--no-proxy-server'],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

page.on('console', (msg) => {
  const line = `[${msg.type()}] ${msg.text()}`;
  logs.push(line);
  if (msg.type() === 'error' || msg.type() === 'warning') errors.push(line);
});
page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));

const snap = async (name) => {
  await page.screenshot({ path: `${SHOT}\\${name}`, fullPage: false });
  console.log('shot', name);
};
const text = async (sel) => {
  const el = await page.$(sel);
  return el ? (await el.innerText()).replace(/\s+/g, ' ').trim() : null;
};
const result = { steps: [], errors, logs: logs.slice(-100) };
const record = (step, extra = {}) => result.steps.push({ step, ...extra });

try {
  await page.goto('http://127.0.0.1:5173/playground/games/city-builder', { waitUntil: 'commit' });
  await page.waitForTimeout(5000);
  await snap('city-01-setup.png');

  // Any leftover dialog? cancel it
  const cancel = await page.$('.game-session-dialog button:has-text("取消")');
  if (cancel) await cancel.click();

  // Pick 快速 6 分钟
  const durButtons = await page.$$('button');
  for (const b of durButtons) {
    const t = (await b.innerText()).replace(/\s+/g, ' ');
    if (/快速|6 分钟/.test(t)) { await b.click(); record('duration-picked', { t }); break; }
  }
  await page.waitForTimeout(300);

  // Start: exact label 启动城市群
  await page.locator('button:has-text("启动城市群")').first().click();
  record('start-clicked');
  await page.waitForSelector('.city-clock', { timeout: 8000 });
  await page.waitForTimeout(5000);
  await snap('city-02-running.png');

  record('header-readout', {
    clock: await text('.city-clock'),
    liveScore: await text('.city-live-score'),
    leaderboard: await text('.city-leaderboard'),
  });
  record('resource-board', { text: (await text('.city-resource-board'))?.slice(0, 500) });

  // Pause freeze check
  const pauseBtn = page.locator('.city-game-controls button').filter({ hasText: /暂停|Pause/ }).first();
  const clockBefore = await text('.city-clock');
  await pauseBtn.click();
  record('pause-clicked');
  await page.waitForTimeout(2500);
  const clockAfterPause = await text('.city-clock');
  await snap('city-03-paused.png');
  record('pause-freeze-check', { clockBefore, clockAfterPause, frozen: clockBefore === clockAfterPause });

  // Resume: the local pause dialog owns the resume button
  await page.locator('.city-local-pause button, .city-dialog button').filter({ hasText: /继续运行|继续|Resume/ }).first().click();
  record('resume-clicked');
  await page.waitForTimeout(1500);

  // Poll for project / event settlement window
  let panel = '';
  for (let i = 0; i < 12; i += 1) {
    await page.waitForTimeout(5000);
    panel = await text('.city-network-panel') || '';
    if (/预警|响应剩余|募资剩余|贡献|防御/.test(panel)) {
      record('project-or-event-detected', { panel: panel.slice(0, 900), poll: i });
      break;
    }
  }
  await snap('city-04-event-or-project.png');
  record('network-panel-final', { panel: panel.slice(0, 1200) });
  record('activity-log', { text: (await text('.city-activity'))?.slice(0, 600) });

  // Check localStorage: city-builder should write no save key
  const storageKeys = await page.evaluate(() => Object.keys(localStorage));
  record('localStorage-keys-before-refresh', { storageKeys });

  // Refresh test: expect back to setup (note: 当前局仅在本页保留)
  await page.reload({ waitUntil: 'commit' });
  await page.waitForTimeout(5000);
  await snap('city-05-after-refresh.png');
  const afterRefresh = await text('main') || '';
  record('after-refresh', {
    text: afterRefresh.slice(0, 500),
    looksLikeSetup: !/施工槽|实时预测|城市轨/.test(afterRefresh),
  });

  // Restart flow from setup: start then toolbar reset
  await page.locator('button:has-text("启动城市群")').first().click();
  await page.waitForSelector('.city-clock', { timeout: 8000 });
  await page.waitForTimeout(1500);
  await page.locator('[data-action="reset"]').first().click();
  await page.waitForTimeout(500);
  const dialogText = await text('.game-session-dialog');
  record('restart-dialog', { dialogText });
  await page.locator('.game-session-dialog button').filter({ hasText: /确认重新开始|Reset/ }).first().click();
  record('restart-confirmed');
  await page.waitForTimeout(2500);
  await snap('city-06-after-restart.png');
  const afterRestart = await text('main') || '';
  record('after-restart', {
    text: afterRestart.slice(0, 500),
    looksLikeSetup: !/施工槽|实时预测|城市轨/.test(afterRestart),
  });

  // Open rulebook for capture
  await page.locator('.city-game-controls button').filter({ hasText: /规则/ }).first().click();
  await page.waitForTimeout(800);
  await snap('city-07-rulebook.png');
} catch (err) {
  errors.push(`fatal: ${err.message}`);
  record('exception', { message: err.message, stack: String(err.stack).slice(0, 800) });
} finally {
  fs.writeFileSync(OUT, JSON.stringify(result, null, 2), 'utf8');
  console.log('RESULT WRITTEN', OUT);
  console.log('ERRORS:', errors.length);
  await browser.close();
}
