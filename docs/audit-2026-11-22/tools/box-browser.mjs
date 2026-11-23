import { launchAudit, gotoAudit, report, SHOTS } from './lib.mjs';

const { browser, page, consoleMsgs, pageErrors } = await launchAudit();

function snapshot() {
  return page.evaluate(() => {
    const boxes = [...document.querySelectorAll('button')]
      .filter(b => /^\d{1,2}$/.test(b.textContent.trim()) || b.textContent.includes('$') || b.textContent.includes('👤'))
      .map(b => ({ text: b.textContent.trim(), disabled: b.disabled }));
    const panelRows = [...document.querySelectorAll('div')].filter(d => d.querySelector('span') && /^(\$|✕|•)/.test(d.textContent.trim()) === false)
      .map(d => d.textContent.trim()).filter(t => /\$/.test(t));
    const logs = [...document.querySelectorAll('.max-h-\\[150px\\] div, [class*="max-h"] div')].map(d => d.textContent.trim()).filter(Boolean);
    const modal = document.querySelector('[role="dialog"]');
    const modalBtns = modal ? [...modal.querySelectorAll('button')].map(b => ({ text: b.textContent.trim(), disabled: b.disabled })) : [];
    const modalText = modal?.textContent.trim() ?? '';
    return { boxes: boxes.slice(0, 30), panelRows: panelRows.slice(0, 30), logs: logs.slice(-12), modalText, modalBtns };
  });
}

await gotoAudit(page, '/playground/games/box-battle');
await page.screenshot({ path: `${SHOTS}/box-01-setup.png` });
let snap = await snapshot();
console.log('setup boxes:', snap.boxes.length, 'modal:', !!snap.modalText);

// Both players default human; pick 2 rounds, start
await page.click('button:has-text("2轮")');
await page.click('button:has-text("开始游戏")');
await page.waitForTimeout(600);
snap = await snapshot();
console.log('after start, boxes:', snap.boxes.length);
await page.screenshot({ path: `${SHOTS}/box-02-select.png` });

// Pick own case: first numbered box
const firstBox = page.locator('button', { hasText: /^1$/ }).first();
await firstBox.click();
await page.waitForTimeout(400);
snap = await snapshot();
console.log('after select, logs:', snap.logs);

// Open boxes until a modal appears (offer node at 6)
async function openOne() {
  const avail = page.locator('button:not([disabled])').filter({ hasText: /^\d{1,2}$/ });
  const n = await avail.count();
  if (n === 0) return false;
  await avail.first().click();
  await page.waitForTimeout(300);
  return true;
}

let guard = 0;
while (!(await page.$('[role="dialog"]')) && guard < 30) {
  const ok = await openOne();
  if (!ok) break;
  guard++;
  await page.waitForTimeout(200);
}
await page.waitForTimeout(1200); // makeOffer setTimeout 800ms
snap = await snapshot();
console.log(`\nreached offer after ${guard} opens. modal:`, snap.modalText.slice(0, 120));
console.log('modal buttons:', JSON.stringify(snap.modalBtns));
await page.screenshot({ path: `${SHOTS}/box-03-first-offer.png` });

// Bid modal (human capitalist): input validation - try negative first
const bidInput = page.locator('[role="dialog"] input');
if (await bidInput.count()) {
  await bidInput.fill('-5');
  await page.click('[role="dialog"] button:has-text("确认出价")');
  await page.waitForTimeout(200);
  let still = await page.$('[role="dialog"]');
  console.log('negative bid blocked? modal still open:', !!still);
  await bidInput.fill('50000');
  await page.click('[role="dialog"] button:has-text("确认出价")');
  await page.waitForTimeout(300);
}
snap = await snapshot();
console.log('decision modal:', snap.modalText.slice(0, 120));
console.log('decision buttons:', JSON.stringify(snap.modalBtns));

// Negotiate: consume the 1 energy
await page.click('[role="dialog"] button:has-text("议价")');
await page.waitForTimeout(300);
snap = await snapshot();
console.log('negotiate modal:', snap.modalText.slice(0, 100));
const negInput = page.locator('[role="dialog"] input');
await negInput.fill('60000');
await page.click('[role="dialog"] button:has-text("提交议价")');
await page.waitForTimeout(400);
snap = await snapshot();
console.log('cap decide modal:', snap.modalText.slice(0, 120));
// Reject negotiation -> continue opening
await page.click('[role="dialog"] button:has-text("拒绝议价")');
await page.waitForTimeout(300);

// Continue opening to next node (11)
guard = 0;
while (!(await page.$('[role="dialog"]')) && guard < 30) {
  const ok = await openOne();
  if (!ok) break;
  guard++;
  await page.waitForTimeout(200);
}
await page.waitForTimeout(1200);
snap = await snapshot();
console.log(`\nsecond offer after ${guard} more opens. modal:`, snap.modalText.slice(0, 120));
console.log('modal buttons:', JSON.stringify(snap.modalBtns));
await page.screenshot({ path: `${SHOTS}/box-04-second-offer.png` });

// Bid (human capitalist) then contestant accepts
if (await bidInput.count()) {
  await bidInput.fill('30000');
  await page.click('[role="dialog"] button:has-text("确认出价")');
  await page.waitForTimeout(300);
}
snap = await snapshot();
console.log('accept modal:', snap.modalText.slice(0, 120));
await page.click('[role="dialog"] button:has-text("接受")');
await page.waitForTimeout(800);
snap = await snapshot();
console.log('\npost-deal logs:', JSON.stringify(snap.logs));
await page.screenshot({ path: `${SHOTS}/box-05-deal.png` });

// Snapshot final panel / scores
const final = await page.evaluate(() => {
  const text = document.body.innerText;
  const scores = [...document.querySelectorAll('div')].filter(d => d.textContent.includes('总净收益')).map(d => d.textContent.trim());
  return { scores: scores.slice(0, 2), has26boxes: document.querySelectorAll('button').length };
});
console.log('scores:', JSON.stringify(final.scores));

// Check disabled state of opened boxes
const disabledInfo = await page.evaluate(() => {
  const boxes = [...document.querySelectorAll('button')].filter(b => /\$/.test(b.textContent) || b.textContent.includes('👤'));
  return { total: boxes.length, disabled: boxes.filter(b => b.disabled).length };
});
console.log('opened/player boxes:', JSON.stringify(disabledInfo));

report(consoleMsgs, pageErrors, 'box-battle');
await browser.close();
