import { launchAudit, gotoAudit, SHOTS } from './lib.mjs';

const { browser, page, consoleMsgs, pageErrors } = await launchAudit();

await gotoAudit(page, '/playground/games/super-24');
await page.waitForTimeout(500);

const nums = await page.evaluate(() => [...document.querySelectorAll('.w-14.h-14')].map(d => Number(d.textContent.trim())));
console.log('numbers:', nums);

// Build sqrt of a negative difference using two numbers, rest joined by +
const sorted = [...nums].sort((a, b) => a - b);
const lo = sorted[0], hi = sorted[sorted.length - 1];
const rest = nums.filter(n => n !== lo && n !== hi);
// remove only one occurrence each
const restCopy = [...nums];
restCopy.splice(restCopy.indexOf(lo), 1);
restCopy.splice(restCopy.indexOf(hi), 1);
const expr = `√(${lo}-${hi})+${restCopy.join('+')}`;
console.log('expr:', expr);

await page.fill('input', expr);
await page.click('button:has-text("提交")');
await page.waitForTimeout(400);
let res = await page.evaluate(() => document.querySelector('.super24-result')?.textContent.trim() ?? '');
console.log('negative-sqrt result:', res);
await page.screenshot({ path: `${SHOTS}/s24-08-negative-sqrt.png` });

// Factorial of a non-integer: √(4)! style — use sqrt of a number then factorial
const n2 = nums[0];
const expr2 = `√(${n2})!+${nums.slice(1).join('+')}`;
await page.fill('input', expr2);
await page.click('button:has-text("提交")');
await page.waitForTimeout(400);
res = await page.evaluate(() => document.querySelector('.super24-result')?.textContent.trim() ?? '');
console.log(`factorial-of-sqrt [${expr2}] =>`, res);

// Divide two equal numbers to make 0, then divide by that zero, if a duplicate exists
const dup = nums.find((n, i) => nums.indexOf(n) !== i);
if (dup !== undefined) {
  const rest3 = [...nums];
  rest3.splice(rest3.indexOf(dup), 1);
  rest3.splice(rest3.indexOf(dup), 1);
  const expr3 = `(${dup}-${dup})/(${dup}-${dup})+${rest3.join('+')}`;
  await page.fill('input', expr3);
  await page.click('button:has-text("提交")');
  await page.waitForTimeout(400);
  res = await page.evaluate(() => document.querySelector('.super24-result')?.textContent.trim() ?? '');
  console.log(`div-zero [${expr3}] =>`, res);
} else {
  console.log('no duplicate number in pool; div-zero path not exercised in browser');
}

console.log('console errors:', consoleMsgs.filter(m => m.type === 'error').map(m => m.text));
console.log('pageerrors:', pageErrors);
await browser.close();
