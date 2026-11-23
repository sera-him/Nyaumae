import { launchAudit, gotoAudit, SHOTS } from './lib.mjs';

const { browser, page, consoleMsgs, pageErrors } = await launchAudit();

await gotoAudit(page, '/playground/games/box-battle');
await page.click('button:has-text("2轮")');
await page.click('button:has-text("开始游戏")');
await page.waitForTimeout(500);
await page.locator('button', { hasText: /^1$/ }).first().click();
await page.waitForTimeout(300);

async function openOne() {
  const avail = page.locator('button:not([disabled])').filter({ hasText: /^\d{1,2}$/ });
  if ((await avail.count()) === 0) return false;
  await avail.first().click();
  await page.waitForTimeout(300);
  return true;
}
let guard = 0;
while (!(await page.$('[role="dialog"]')) && guard < 12) { await openOne(); guard++; }
await page.waitForTimeout(1200);

// Bid
await page.locator('[role="dialog"] input').fill('40000');
await page.click('[role="dialog"] button:has-text("确认出价")');
await page.waitForTimeout(300);

// Open negotiate modal
await page.click('[role="dialog"] button:has-text("议价")');
await page.waitForTimeout(300);
const modalText = await page.evaluate(() => document.querySelector('[role="dialog"]')?.textContent.trim() ?? '');
console.log('negotiate modal:', modalText);
await page.screenshot({ path: `${SHOTS}/box-07-negotiate-hint.png` });

// Submit a negotiate value and screenshot capitalist decision
await page.locator('[role="dialog"] input').fill('60000');
await page.click('[role="dialog"] button:has-text("提交议价")');
await page.waitForTimeout(300);
const capText = await page.evaluate(() => document.querySelector('[role="dialog"]')?.textContent.trim() ?? '');
console.log('cap decision modal:', capText);
await page.screenshot({ path: `${SHOTS}/box-08-cap-decide.png` });

console.log('console errors:', consoleMsgs.filter(m => m.type === 'error').map(m => m.text));
console.log('pageerrors:', pageErrors);
await browser.close();
