import { chromium } from 'playwright-core';

const BASE = 'http://127.0.0.1:5173';
const AFTER = 'E:/app/docs/audit-2026-11-22/after-fix';
const CJK = /[\u3400-\u9fff\uf900-\ufaff]/;

const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--no-proxy-server'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const consoleMsgs = [];
const pageErrors = [];
page.on('console', (m) => consoleMsgs.push({ type: m.type(), text: m.text() }));
page.on('pageerror', (e) => pageErrors.push(String(e)));

await page.addInitScript(() => { try { localStorage.setItem('nc:locale:v1', JSON.stringify('en')); } catch { /* noop */ } });

// 猫鼠标题
await page.goto(BASE + '/playground/games/cat-mouse', { waitUntil: 'commit' });
await page.waitForTimeout(4000);
const cmTitle = await page.evaluate(() => document.querySelector('.cm-header h2')?.textContent.trim() ?? '');
const cmHero = await page.evaluate(() => document.querySelector('.cm-hero-copy h2')?.textContent.trim() ?? '');
console.log('猫鼠标题:', JSON.stringify(cmTitle));
console.log('猫鼠标语:', JSON.stringify(cmHero));
await page.screenshot({ path: `${AFTER}/P2-1-catmouse-en-title.png` });

// 大人国 kicker + 开局日志
await page.goto(BASE + '/playground/games/giant-catch', { waitUntil: 'commit' });
await page.waitForTimeout(4000);
const gcKicker = await page.evaluate(() => document.querySelector('.gc-kicker')?.textContent.trim() ?? '');
const gcFirstLog = await page.evaluate(() => document.querySelector('.gc-log-list li span')?.textContent.trim() ?? '');
console.log('大人国 kicker:', JSON.stringify(gcKicker));
console.log('大人国首条日志:', JSON.stringify(gcFirstLog));
await page.screenshot({ path: `${AFTER}/P2-1-giant-en-locale.png` });

// 神经回响阵营 / 阶段 / 行动提示
await page.goto(BASE + '/playground/games/neural-echo', { waitUntil: 'commit' });
await page.waitForTimeout(4000);
const echoLabels = await page.evaluate(() => [...document.querySelectorAll('.fractal-player-label')].map(e => e.textContent.trim()));
const echoPhases = await page.evaluate(() => [...document.querySelectorAll('.fractal-phase-track span')].map(e => e.textContent.trim()));
const echoAction = await page.evaluate(() => document.querySelector('.fractal-round-card p')?.textContent.trim() ?? '');
console.log('神经回响阵营:', JSON.stringify(echoLabels));
console.log('神经回响阶段:', JSON.stringify(echoPhases));
console.log('神经回响行动提示:', JSON.stringify(echoAction));
await page.screenshot({ path: `${AFTER}/P2-1-neural-echo-en-locale.png` });

console.log('\n==== 结论 ====');
console.log('猫鼠标题无中文且含空格:', !CJK.test(cmTitle) && /Cat & Mouse \S/.test(cmTitle));
console.log('猫鼠标语无中文:', !CJK.test(cmHero));
console.log('大人国 kicker 为真实 &:', gcKicker.includes('GIANT & TINY') && !gcKicker.includes('&amp;'));
console.log('大人国首条日志英文:', !CJK.test(gcFirstLog));
console.log('神经回响阵营英文:', echoLabels.every(t => !CJK.test(t)));
console.log('神经回响阶段英文:', echoPhases.every(t => !CJK.test(t)));
console.log('神经回响行动提示英文:', !CJK.test(echoAction) && echoAction.includes('to move'));
console.log('console errors:', consoleMsgs.filter(m => m.type === 'error').length, 'pageerrors:', pageErrors.length);
for (const e of pageErrors) console.log('  [pageerror]', e);

await browser.close();
