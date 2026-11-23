import { launchAudit, gotoAudit, report, SHOTS } from './lib.mjs';

const { browser, page, consoleMsgs, pageErrors } = await launchAudit();

async function readSave() {
  return page.evaluate(() => {
    const active = localStorage.getItem('nc_stellar_active_key');
    let data = null;
    if (active) { const raw = localStorage.getItem('nc_save_' + active); data = raw ? JSON.parse(raw) : null; }
    return {
      active,
      matter: data?.playerState?.universalResource,
      currentStage: data?.playerState?.currentStage,
      stageProgress: data?.stageProgress,
      invCount: data?.weaponInventory?.length,
      weaponLevels: data?.weaponInventory?.map(w => ({ id: w.id, level: w.level, tier: w.tier })),
      quickBar: data?.quickBar,
      runeCount: data?.runeInventory?.length,
      menuBtn: document.body.innerText.match(/(开始战线|继续 Stage \d+)/)?.[0] ?? '',
    };
  });
}

await gotoAudit(page, '/playground/games/stellar');
await page.waitForTimeout(1000);
const before = await readSave();
console.log('BEFORE reload save:', JSON.stringify(before, null, 1));
await page.screenshot({ path: `${SHOTS}/stellar-07-menu-after-win.png` });

// Reload (tab refresh equivalent)
await page.reload({ waitUntil: 'commit' });
await page.waitForTimeout(5000);
const after = await readSave();
console.log('AFTER reload save:', JSON.stringify(after, null, 1));
await page.screenshot({ path: `${SHOTS}/stellar-08-after-reload.png` });

// Enter campaign -> stage select, verify stage 1 cleared star and stage 2 unlocked
await page.click('button:has-text("继续"), button:has-text("开始战线")');
await page.waitForTimeout(800);
const stages = await page.evaluate(() => document.body.innerText);
console.log('stage select contains 01 cleared stars:', /★/.test(stages));
await page.screenshot({ path: `${SHOTS}/stellar-09-stage-select-reloaded.png` });

report(consoleMsgs, pageErrors, 'stellar reload');
await browser.close();
