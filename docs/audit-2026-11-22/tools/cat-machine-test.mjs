import { chromium } from 'playwright-core';
import fs from 'node:fs';

const SHOT = 'E:\\app\\docs\\audit-2026-11-22\\shots';
const OUT = 'E:\\app\\docs\\audit-2026-11-22\\tools\\cat-machine-result.json';
const SAVE_KEY = 'cat-machine:incremental-save:v1';
const errors = [];
const result = { steps: [], errors, saveSnapshots: {} };
const record = (s, x = {}) => result.steps.push({ s, ...x });

const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--no-proxy-server'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('console', (m) => { if (m.type() === 'error') errors.push(`[error] ${m.text()}`); });
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));

const snap = async (n) => { await page.screenshot({ path: `${SHOT}\\${n}` }); console.log('shot', n); };
const text = async (s) => { const el = await page.$(s); return el ? (await el.innerText()).replace(/\s+/g, ' ').trim() : null; };
const readSave = async () => page.evaluate((k) => localStorage.getItem(k), SAVE_KEY);

async function playOneShift(label) {
  // Change a station: click first inactive station button in row 1
  const stationBtns = await page.$$('.cm-station-switcher button:not(.is-active)');
  let stationChanged = false;
  if (stationBtns.length > 0) { await stationBtns[0].click({ force: true }); stationChanged = true; }
  await page.waitForTimeout(300);
  // Swap two adjacent cats: select cat 0 then cat 1 (horizontal neighbors)
  const cats = await page.$$('.cm-cat-card');
  let swapped = false;
  if (cats.length >= 2) {
    await cats[0].click({ force: true });
    await page.waitForTimeout(200);
    await cats[1].click({ force: true });
    swapped = true;
  }
  await page.waitForTimeout(300);
  // Ring bell
  const bell = await page.$('.cm-lever');
  if (bell) await bell.click({ force: true });
  record(`shift-${label}-actions`, { stationChanged, swapped, bellClicked: !!bell });
  // Wait for result modal
  await page.waitForSelector('.cm-result-modal', { timeout: 8000 });
  await page.waitForTimeout(600);
  const resultText = await text('.cm-result-modal');
  record(`shift-${label}-result`, { resultText });
  await snap(`cat-0${label === '1' ? '2' : '3'}-result-shift${label}.png`);
}

try {
  await page.goto('http://127.0.0.1:5173/playground/games/cat-machine', { waitUntil: 'commit' });
  await page.waitForTimeout(5000);
  await snap('cat-01-guide.png');
  result.saveSnapshots.beforeStart = await readSave();
  record('guide-loaded', { guideText: await text('.cm-guide-modal'), saveBefore: result.saveSnapshots.beforeStart });

  // Start / continue
  const startBtn = await page.$('.cm-guide-modal button');
  if (startBtn) { await startBtn.click({ force: true }); record('start-clicked'); }
  await page.waitForTimeout(1200);

  // Shift 1
  await playOneShift('1');
  // Continue to next shift
  const nextBtn1 = await page.$('.cm-result-modal button');
  if (nextBtn1) await nextBtn1.click({ force: true });
  await page.waitForTimeout(1200);

  // Shift 2
  await playOneShift('2');

  result.saveSnapshots.afterShift2 = await readSave();
  record('scoreboard-after-2', {
    board: await text('.cm-scoreboard'),
    save: result.saveSnapshots.afterShift2,
  });

  // Continue through shift 3 to trigger module upgrade (round 3 % 3 === 0)
  const nextBtn2 = await page.$('.cm-result-modal button');
  if (nextBtn2) await nextBtn2.click({ force: true });
  await page.waitForTimeout(1200);
  await playOneShift('3');
  result.saveSnapshots.afterShift3 = await readSave();
  const upgradeVisible = await page.$('.cm-upgrade-modal') !== null;
  record('shift3-upgrade', { upgradeVisible, board: await text('.cm-scoreboard') });
  if (upgradeVisible) {
    await snap('cat-04-upgrade.png');
    const choiceBtns = await page.$$('.cm-upgrade-grid button');
    record('upgrade-choices', { count: choiceBtns.length });
    if (choiceBtns.length > 0) { await choiceBtns[0].click({ force: true }); record('module-chosen'); }
    await page.waitForTimeout(1000);
  }

  // Refresh restore test
  await page.reload({ waitUntil: 'commit' });
  await page.waitForTimeout(5000);
  await snap('cat-05-after-refresh.png');
  result.saveSnapshots.afterRefresh = await readSave();
  const guideAfter = await text('.cm-guide-modal');
  record('after-refresh', { guideAfter, save: result.saveSnapshots.afterRefresh, board: await text('.cm-scoreboard') });

  // Click continue on guide
  const contBtn = await page.$('.cm-guide-modal button');
  if (contBtn) await contBtn.click({ force: true });
  await page.waitForTimeout(1200);
  record('after-refresh-continue', { board: await text('.cm-scoreboard'), phase: await page.$('.cat-machine')?.getAttribute('data-phase') });

  // Toolbar restart: confirm dialog; cat-machine save persists by game rules
  const resetBtn = await page.$('[data-action="reset"]');
  if (resetBtn) { await resetBtn.click({ force: true }); record('toolbar-reset-clicked'); await page.waitForTimeout(500); }
  const dialogText = await text('.game-session-dialog');
  record('restart-dialog', { dialogText });
  const confirm = await page.$('.game-session-dialog button');
  const confirmBtns = await page.$$('.game-session-dialog button');
  for (const b of confirmBtns) { const t = (await b.innerText()); if (/确认|Reset/.test(t)) { await b.click({ force: true }); break; } }
  await page.waitForTimeout(1500);
  await snap('cat-06-after-restart.png');
  result.saveSnapshots.afterRestart = await readSave();
  record('after-restart', { save: result.saveSnapshots.afterRestart, guide: await text('.cm-guide-modal'), board: await text('.cm-scoreboard') });
} catch (err) {
  errors.push(`fatal: ${err.message}`);
  record('exception', { message: err.message, stack: String(err.stack).slice(0, 800) });
} finally {
  fs.writeFileSync(OUT, JSON.stringify(result, null, 2), 'utf8');
  console.log('WRITTEN', OUT, 'errors', errors.length);
  await browser.close();
}
