import { launchAudit, gotoAudit, SHOTS } from './lib.mjs';

const { browser, page, consoleMsgs, pageErrors } = await launchAudit();

async function state() {
  return page.evaluate(() => {
    const hint = document.querySelector('.min-h-\\[44px\\]')?.textContent.trim() ?? '';
    const opened = [...document.querySelectorAll('button')].filter(b => /^\$/.test(b.textContent.trim())).length;
    const player = [...document.querySelectorAll('button')].filter(b => b.textContent.includes('👤')).length;
    const enabled = [...document.querySelectorAll('button:not([disabled])')].filter(b => /^\d{1,2}$/.test(b.textContent.trim())).map(b => b.textContent.trim());
    const modal = document.querySelector('[role="dialog"]');
    const modalText = modal?.textContent.trim() ?? '';
    const logs = [...document.querySelectorAll('[class*="max-h"] div')].map(d => d.textContent.trim()).filter(t => t.startsWith('['));
    return { hint, opened, player, enabled, modalText: modalText.slice(0, 80), logs: logs.slice(-6) };
  });
}

await gotoAudit(page, '/playground/games/box-battle');
await page.click('button:has-text("2轮")');
await page.click('button:has-text("开始游戏")');
await page.waitForTimeout(500);

// select own case
await page.locator('button', { hasText: /^1$/ }).first().click();
await page.waitForTimeout(300);
console.log('select:', JSON.stringify(await state()));

async function openOne() {
  const avail = page.locator('button:not([disabled])').filter({ hasText: /^\d{1,2}$/ });
  const n = await avail.count();
  if (n === 0) return 'none';
  await avail.first().click();
  await page.waitForTimeout(300);
  return 'opened';
}

for (let i = 0; i < 12; i++) {
  const r = await openOne();
  const s = await state();
  console.log(`open#${i + 1} (${r}): opened=${s.opened} enabled=[${s.enabled.join(',')}] modal=${s.modalText.slice(0, 40)} hint=${s.hint.slice(0, 50)}`);
  if (s.modalText) break;
}
await page.waitForTimeout(1000);
let s = await state();
console.log('after wait modal:', s.modalText);

// First modal may be the bid input (human capitalist); complete it first
if (s.modalText && await page.locator('[role="dialog"] input').count()) {
  await page.locator('[role="dialog"] input').fill('50000');
  await page.click('[role="dialog"] button:has-text("确认出价")');
  await page.waitForTimeout(300);
  s = await state();
  console.log('after bid:', s.modalText.slice(0, 80));
}
// Reject the offer on decision modal
if (s.modalText) {
  await page.click('[role="dialog"] button:has-text("拒绝")');
  await page.waitForTimeout(400);
  s = await state();
  console.log('after reject:', JSON.stringify(s));
}

for (let i = 0; i < 14; i++) {
  const r = await openOne();
  s = await state();
  console.log(`post-reject open#${i + 1} (${r}): opened=${s.opened} enabled=[${s.enabled.join(',')}] modal=${s.modalText.slice(0, 40)} hint=${s.hint.slice(0, 50)}`);
  if (s.modalText) break;
}
await page.screenshot({ path: `${SHOTS}/box-debug-state.png` });
console.log('logs:', JSON.stringify(s.logs, null, 1));
console.log('console errors:', consoleMsgs.filter(m => m.type === 'error').map(m => m.text));
console.log('pageerrors:', pageErrors);
await browser.close();
