import { chromium } from 'playwright-core';
import fs from 'node:fs';

const SHOT = 'E:\\app\\docs\\audit-2026-11-22\\shots';
const OUT = 'E:\\app\\docs\\audit-2026-11-22\\tools\\cat-machine-upgrade-result.json';
const SAVE_KEY = 'cat-machine:incremental-save:v1';
const errors = [];
const result = { steps: [], errors, save: {} };
const record = (s, x = {}) => result.steps.push({ s, ...x });

const CAT_IDS = ['ju-bao','mo-mo','nai-tang','hua-juan','dou-bao','tuan-zhang','bai-wa','zhi-ma','bu-ding'];
const NEEDS = ['snack','play','nap'];

const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--no-proxy-server'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('console', (m) => { if (m.type() === 'error') errors.push(`[error] ${m.text()}`); });
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));

const text = async (s) => { const el = await page.$(s); return el ? (await el.innerText()).replace(/\s+/g, ' ').trim() : null; };
const readSave = async () => page.evaluate((k) => localStorage.getItem(k), SAVE_KEY);

try {
  await page.goto('http://127.0.0.1:5173/playground/games/cat-machine', { waitUntil: 'commit' });
  await page.waitForTimeout(4000);

  const payload = {
    version: 1, savedAt: Date.now(), round: 2,
    cats: CAT_IDS.map((id, i) => ({ id, need: NEEDS[i % 3] })),
    stations: ['snack', 'play', 'nap'],
    score: 28, fish: 4, energy: 45, streak: 0, moduleIds: [],
  };
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [SAVE_KEY, JSON.stringify(payload)]);
  record('seeded-save', { payload });

  await page.reload({ waitUntil: 'commit' });
  await page.waitForTimeout(5000);
  result.save.afterReload = await readSave();
  record('after-reload', { guide: await text('.cm-guide-modal'), board: await text('.cm-scoreboard') });

  // Continue into arrange
  const cont = await page.$('.cm-guide-modal button');
  if (cont) await cont.click({ force: true });
  await page.waitForTimeout(1200);
  record('entered-arrange', { phase: await page.evaluate(() => document.querySelector('.cat-machine')?.getAttribute('data-phase')), board: await text('.cm-scoreboard') });

  // Try buying an extra paw (fish 4, price 4)
  const buyPaw = await page.$('.cm-buy-paw');
  let pawBought = false;
  if (buyPaw && !(await buyPaw.isDisabled())) { await buyPaw.click({ force: true }); pawBought = true; }
  record('extra-paw', { pawBought, board: await text('.cm-scoreboard') });

  // Actions: station switch + adjacent swap, then bell (shift A = round 2)
  const doActionsAndBell = async () => {
    const stationBtns = await page.$$('.cm-station-switcher button:not(.is-active)');
    if (stationBtns.length > 0) await stationBtns[0].click({ force: true });
    await page.waitForTimeout(300);
    const cats = await page.$$('.cm-cat-card');
    if (cats.length >= 2) { await cats[0].click({ force: true }); await page.waitForTimeout(200); await cats[1].click({ force: true }); }
    await page.waitForTimeout(300);
    const bell = await page.$('.cm-lever');
    if (bell) await bell.click({ force: true });
    await page.waitForSelector('.cm-result-modal', { timeout: 8000 });
    await page.waitForTimeout(600);
  };

  await doActionsAndBell();
  record('shiftA-result', { result: await text('.cm-result-modal') });
  let nextBtn = await page.$('.cm-result-modal button');
  if (nextBtn) await nextBtn.click({ force: true });
  await page.waitForTimeout(1000);

  // Second shift (round 3): complete it, then continue -> upgrade modal
  await doActionsAndBell();
  record('shiftB-result', { result: await text('.cm-result-modal') });
  nextBtn = await page.$('.cm-result-modal button');
  if (nextBtn) await nextBtn.click({ force: true });
  await page.waitForTimeout(1000);
  const upgradeVisible = await page.$('.cm-upgrade-modal') !== null;
  record('upgrade-modal-after-continue', { upgradeVisible });
  if (upgradeVisible) {
    await page.screenshot({ path: `${SHOT}\\cat-04-upgrade.png` });
    const choices = await page.$$('.cm-upgrade-grid button');
    record('upgrade-choices', { count: choices.length, labels: await Promise.all(choices.map((c) => c.innerText())) });
    if (choices.length > 0) await choices[0].click({ force: true });
    await page.waitForTimeout(1000);
  }
  result.save.afterModuleChoice = await readSave();
  record('after-module-choice', { board: await text('.cm-scoreboard'), save: result.save.afterModuleChoice });

  // Toolbar restart: confirm; save should persist per game rules
  const resetBtn = await page.$('[data-action="reset"]');
  if (resetBtn) { await resetBtn.click({ force: true }); record('reset-clicked'); await page.waitForTimeout(500); }
  record('restart-dialog', { dialog: await text('.game-session-dialog') });
  const confirmBtns = await page.$$('.game-session-dialog button');
  for (const b of confirmBtns) { const t = await b.innerText(); if (/确认|Reset/.test(t)) { await b.click({ force: true }); break; } }
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${SHOT}\\cat-06-after-restart.png` });
  result.save.afterRestart = await readSave();
  record('after-restart', { guide: await text('.cm-guide-modal'), board: await text('.cm-scoreboard'), save: result.save.afterRestart });
} catch (err) {
  errors.push(`fatal: ${err.message}`);
  record('exception', { message: err.message, stack: String(err.stack).slice(0, 800) });
} finally {
  fs.writeFileSync(OUT, JSON.stringify(result, null, 2), 'utf8');
  console.log('WRITTEN', OUT, 'errors', errors.length);
  await browser.close();
}
