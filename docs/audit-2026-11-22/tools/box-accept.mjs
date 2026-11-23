import { launchAudit, gotoAudit, report, SHOTS } from './lib.mjs';

const { browser, page, consoleMsgs, pageErrors } = await launchAudit();

async function state() {
  return page.evaluate(() => {
    const modal = document.querySelector('[role="dialog"]');
    const modalText = modal?.textContent.trim() ?? '';
    const logs = [...document.querySelectorAll('[class*="max-h"] div')].map(d => d.textContent.trim()).filter(t => t.startsWith('['));
    const scores = [...document.querySelectorAll('div')].filter(d => d.textContent.includes('总净收益')).map(d => d.textContent.trim());
    const round = document.body.innerText.match(/第\s*\d+\s*\/\s*\d+\s*轮/)?.[0] ?? '';
    return { modalText: modalText.slice(0, 100), logs: logs.slice(-8), scores: scores.slice(0, 2), round };
  });
}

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
let s = await state();
console.log('offer modal:', s.modalText);

// Bid as human capitalist
if (await page.locator('[role="dialog"] input').count()) {
  await page.locator('[role="dialog"] input').fill('40000');
  await page.click('[role="dialog"] button:has-text("确认出价")');
  await page.waitForTimeout(300);
}
s = await state();
console.log('decision modal:', s.modalText);
await page.screenshot({ path: `${SHOTS}/box-04-decision.png` });

// Accept the deal
await page.click('[role="dialog"] button:has-text("接受")');
await page.waitForTimeout(1000);
s = await state();
console.log('post-deal:', JSON.stringify(s, null, 1));
await page.screenshot({ path: `${SHOTS}/box-05-accept-deal.png` });

// Wait for round transition (2.5s end + 3s transition)
await page.waitForTimeout(6500);
s = await state();
console.log('after transition:', JSON.stringify(s, null, 1));
await page.screenshot({ path: `${SHOTS}/box-06-round2.png` });

report(consoleMsgs, pageErrors, 'box-battle accept flow');
await browser.close();
