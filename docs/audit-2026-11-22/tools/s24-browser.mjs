import { launchAudit, gotoAudit, report, SHOTS } from './lib.mjs';

const { browser, page, consoleMsgs, pageErrors } = await launchAudit();

async function readState() {
  return page.evaluate(() => {
    const tiles = [...document.querySelectorAll('.w-14.h-14')].map(d => d.textContent.trim());
    const target = document.querySelector('[style*="ffcc00"]')?.textContent.trim() ?? '';
    const result = document.querySelector('.super24-result')?.textContent.trim() ?? '';
    const score = document.querySelector('.text-4xl.font-bold')?.textContent.trim() ?? '';
    return { tiles, target, result, score };
  });
}

async function submitExpr(expr) {
  await page.fill('input', expr);
  await page.click('button:has-text("提交")');
  await page.waitForTimeout(400);
  return readState();
}

await gotoAudit(page, '/playground/games/super-24');
await page.screenshot({ path: `${SHOTS}/s24-01-initial.png` });
let st = await readState();
console.log('initial:', JSON.stringify(st));

// Reveal official answer
await page.click('button:has-text("查看答案")');
await page.waitForTimeout(300);
const answer = await page.evaluate(() => {
  const divs = [...document.querySelectorAll('div')];
  const ans = divs.find(d => d.textContent.includes('精确答案'));
  return ans?.textContent.trim() ?? '';
});
console.log('answer panel:', answer);
await page.screenshot({ path: `${SHOTS}/s24-02-answer.png` });

// Submit the official hidden expression -> expect perfect 100
const hiddenExpr = (answer.match(/精确答案:\s*([^\n≈]+)/) ?? [])[1]?.trim();
console.log('hiddenExpr parsed:', hiddenExpr);
if (hiddenExpr) {
  st = await submitExpr(hiddenExpr);
  console.log('after correct submit:', JSON.stringify(st));
  await page.screenshot({ path: `${SHOTS}/s24-03-correct.png` });
}

// New game
await page.click('button:has-text("新游戏")');
await page.waitForTimeout(400);
const st2 = await readState();
console.log('after new game:', JSON.stringify(st2));
await page.screenshot({ path: `${SHOTS}/s24-04-newgame.png` });

const nums = st2.tiles.map(Number);
// Illegal 1: duplicate the first number (multiset mismatch)
const dup = `${nums[0]}+${nums[0]}`;
let r = await submitExpr(dup);
console.log(`illegal [${dup}] =>`, r.result);
await page.screenshot({ path: `${SHOTS}/s24-05-illegal-dup.png` });

// Illegal 2: division by zero
r = await submitExpr('1/0');
console.log('illegal [1/0] =>', r.result);

// Illegal 3: huge power
r = await submitExpr('999^999');
console.log('illegal [999^999] =>', r.result);

// Illegal 4: negative sqrt
r = await submitExpr('√(-9)');
console.log('illegal [√(-9)] =>', r.result);

// Illegal 5: two bare numbers concatenated with space
r = await submitExpr(`${nums[0]} ${nums[1]}`);
console.log(`illegal ["${nums[0]} ${nums[1]}"] =>`, r.result);
await page.screenshot({ path: `${SHOTS}/s24-06-illegal.png` });

// Second correct answer on this puzzle: reveal again
await page.click('button:has-text("查看答案")');
await page.waitForTimeout(300);
const answer2 = await page.evaluate(() => {
  const divs = [...document.querySelectorAll('div')];
  const ans = divs.find(d => d.textContent.includes('精确答案'));
  return ans?.textContent.trim() ?? '';
});
const hidden2 = (answer2.match(/精确答案:\s*([^\n≈]+)/) ?? [])[1]?.trim();
console.log('answer2:', answer2);
if (hidden2) {
  r = await submitExpr(hidden2);
  console.log('second correct submit:', JSON.stringify(r));
  await page.screenshot({ path: `${SHOTS}/s24-07-correct2.png` });
}

report(consoleMsgs, pageErrors, 'super-24');
await browser.close();
