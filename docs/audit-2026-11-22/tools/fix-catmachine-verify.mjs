import { chromium } from 'playwright-core';

const BASE = 'http://127.0.0.1:5173';
const AFTER = 'E:/app/docs/audit-2026-11-22/after-fix';
const SAVE_KEY = 'cat-machine:incremental-save:v1';

const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--no-proxy-server'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const consoleMsgs = [];
const pageErrors = [];
page.on('console', (m) => consoleMsgs.push({ type: m.type(), text: m.text() }));
page.on('pageerror', (e) => pageErrors.push(String(e)));

await page.addInitScript((k) => { try { localStorage.removeItem(k); } catch { /* noop */ } }, SAVE_KEY);

await page.goto(BASE + '/playground/games/cat-machine', { waitUntil: 'commit' });
await page.waitForTimeout(4000);

// 关闭引导弹窗进入营业
const guideBtn = await page.$('.cm-guide-modal button');
if (guideBtn) { await guideBtn.click(); await page.waitForTimeout(1200); }

const fishBefore = await page.evaluate(() => Number(document.querySelector('.cm-fish-stat strong')?.textContent ?? NaN));
const buyBtn = page.locator('.cm-buy-paw');
const btnTextBefore = (await buyBtn.textContent())?.replace(/\s+/g, ' ').trim();
console.log('购买前鱼干:', fishBefore, '| 按钮文案:', btnTextBefore);

await buyBtn.click();
await page.waitForTimeout(400);

const fishAfter = await page.evaluate(() => Number(document.querySelector('.cm-fish-stat strong')?.textContent ?? NaN));
const btnTextAfter = (await buyBtn.textContent())?.replace(/\s+/g, ' ').trim();
console.log('购买后鱼干:', fishAfter, '| 按钮文案:', btnTextAfter);

await page.screenshot({ path: `${AFTER}/CM-01-catmachine-paw-price.png` });

const deducted = fishBefore - fishAfter;
console.log('\n==== 结论 ====');
console.log('扣减鱼干数:', deducted, '(应为 2)');
console.log('价格文案为 2:', /2 鱼干|2 fish/.test(btnTextBefore ?? ''));
console.log('console errors:', consoleMsgs.filter(m => m.type === 'error').length, 'pageerrors:', pageErrors.length);
for (const e of pageErrors) console.log('  [pageerror]', e);

await browser.close();
