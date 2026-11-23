import { launchAudit, gotoAudit, report, SHOTS } from './lib.mjs';

const { browser, page, consoleMsgs, pageErrors } = await launchAudit();

async function hud() {
  return page.evaluate(() => {
    const header = document.querySelector('header, .relative.overflow-hidden.rounded-2xl')?.parentElement;
    const body = document.body.innerText;
    const weapons = [...document.querySelectorAll('.grid.grid-cols-10 button')].map(b => ({
      name: b.textContent.trim(), disabled: b.disabled, active: b.className.includes('border-cyan-300'),
    }));
    const matter = (body.match(/([\d.,KMBTQaQiSxSpOcNoDc]+)\s*MATTER/) ?? [])[1] ?? '';
    const stage = (body.match(/STAGE\s*\d+/) ?? [])[0] ?? '';
    const alive = (body.match(/目标\s*(\d+)/) ?? [])[1] ?? '';
    const hp = (body.match(/(\d+)\s*$/) ?? [])[1] ?? '';
    const flow = (body.match(/(FLOW\s*×\d+|STELLAR\s*[\d.]+s)/) ?? [])[1] ?? '';
    const elapsed = (body.match(/([\d.]+)s/) ?? [])[1] ?? '';
    return { weapons, matter, stage, alive, hp, flow, elapsed };
  });
}

// Clean any prior stellar save for a fresh start
await gotoAudit(page, '/playground/games/stellar');
await page.evaluate(() => {
  Object.keys(localStorage).filter(k => k.startsWith('nc_stellar') || k.startsWith('nc_save_')).forEach(k => localStorage.removeItem(k));
});
await page.reload({ waitUntil: 'commit' });
await page.waitForTimeout(5000);

let menuText = await page.evaluate(() => document.body.innerText);
console.log('MENU contains 十把武器:', menuText.includes('十把武器'), '| 十武器:', menuText.includes('十武器'));
await page.screenshot({ path: `${SHOTS}/stellar-01-menu.png` });

// Start campaign
await page.click('button:has-text("开始战线"), button:has-text("继续")');
await page.waitForTimeout(800);
let s = await page.evaluate(() => ({
  cards: [...document.querySelectorAll('button')].filter(b => /STAGE/.test(b.textContent)).length,
  text: document.body.innerText.slice(0, 400),
}));
console.log('stages view cards:', s.cards);
await page.screenshot({ path: `${SHOTS}/stellar-02-stages.png` });

// Enter stage 1 loadout
await page.click('button:has-text("01"), button:has-text("STAGE 1")');
await page.waitForTimeout(800);
const loadout = await page.evaluate(() => {
  const roster = [...document.querySelectorAll('.flex.flex-wrap.gap-2 div')].map(d => d.textContent.trim()).filter(Boolean);
  const inv = [...document.querySelectorAll('button')].filter(b => b.textContent.includes('Lv.')).map(b => b.textContent.trim().replace(/\s+/g, ' '));
  const slots = [...document.querySelectorAll('.grid.sm\\:grid-cols-5 button, .grid.grid-cols-2 button')].map(b => b.textContent.trim().replace(/\s+/g, ' '));
  return { roster, invCount: inv.length, inv, slots };
});
console.log('loadout roster:', JSON.stringify(loadout.roster));
console.log('inventory weapon count:', loadout.invCount, JSON.stringify(loadout.inv));
console.log('quickbar slots:', JSON.stringify(loadout.slots));
await page.screenshot({ path: `${SHOTS}/stellar-03-loadout.png` });

// Enter battle
await page.click('button:has-text("进入战场")');
await page.waitForTimeout(1000);
let h = await hud();
console.log('battle start HUD:', JSON.stringify(h));
await page.screenshot({ path: `${SHOTS}/stellar-04-battle-start.png` });

// Hold fire at center, drift mouse, observe ~15s
const canvas = page.getByRole('application', { name: 'Stellar 战场' });
const box = await canvas.boundingBox();
await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
await page.mouse.down();
for (let i = 0; i < 5; i++) {
  await page.waitForTimeout(3000);
  await page.mouse.move(box.x + Math.random() * box.width, box.y + Math.random() * box.height);
  h = await hud();
  console.log(`t=${(i + 1) * 3}s HUD:`, JSON.stringify({ alive: h.alive, hp: h.hp, flow: h.flow, elapsed: h.elapsed, stage: h.stage }));
}
await page.mouse.up();
await page.screenshot({ path: `${SHOTS}/stellar-05-battle-mid.png` });

// Pause / resume only if still in battle
const pauseBtn = page.locator('button[aria-label="暂停"], button[aria-label="Pause"]');
if (await pauseBtn.count()) {
  await pauseBtn.first().click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${SHOTS}/stellar-06-paused.png` });
  const resume = page.locator('button:has-text("继续战斗")');
  if (await resume.count()) { await resume.first().click(); await page.waitForTimeout(500); }
} else {
  console.log('battle already ended; victory/defeat screen shown');
}

// Inspect localStorage save
const save = await page.evaluate(() => {
  const active = localStorage.getItem('nc_stellar_active_key');
  let data = null;
  if (active) { const raw = localStorage.getItem('nc_save_' + active); data = raw ? JSON.parse(raw) : null; }
  return { active, matter: data?.playerState?.universalResource, stageProgress: data?.stageProgress, invCount: data?.weaponInventory?.length, quickBar: data?.quickBar };
});
console.log('localStorage save:', JSON.stringify(save));

// Reload and check recovery
await page.reload({ waitUntil: 'commit' });
await page.waitForTimeout(5000);
const afterReload = await page.evaluate(() => {
  const active = localStorage.getItem('nc_stellar_active_key');
  let data = null;
  if (active) { const raw = localStorage.getItem('nc_save_' + active); data = raw ? JSON.parse(raw) : null; }
  return {
    text: document.body.innerText.slice(0, 300),
    matter: data?.playerState?.universalResource,
    stageProgress: data?.stageProgress,
    invCount: data?.weaponInventory?.length,
  };
});
console.log('after reload save matter:', JSON.stringify(afterReload.matter), 'inv:', afterReload.invCount, 'progress:', JSON.stringify(afterReload.stageProgress));
console.log('after reload text head:', afterReload.text.replace(/\n+/g, ' | ').slice(0, 250));
await page.screenshot({ path: `${SHOTS}/stellar-07-after-reload.png` });

report(consoleMsgs, pageErrors, 'stellar');
await browser.close();
