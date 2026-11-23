// 复合象棋修复后真机验证（P1-2 / P2-9 / P2-10 / CHESS-09 / CHESS-10）
// 配方：Edge + playwright-core，waitUntil:'commit' + 4~6s 等待。
import { chromium } from 'playwright-core';
import fs from 'node:fs';

const OUT = 'E:/app/docs/audit-2026-11-22/after-fix';
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--no-proxy-server'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const logs = [];
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') logs.push(`[${m.type()}] ${m.text()}`); });
page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));

const idx = (r, c) => r * 12 + c;
const cells = () => page.$$('[role=gridcell]');
async function clickCell(r, c) { const els = await cells(); await els[idx(r, c)].click(); await page.waitForTimeout(300); }
async function label(r, c) { return (await cells())[idx(r, c)].getAttribute('aria-label') || ''; }
async function cellText(r, c) { return (await cells())[idx(r, c)].innerText(); }

async function tryMove(fr, fc, tr, tc, tag) {
  await clickCell(fr, fc);
  const els = await cells();
  const labels = await Promise.all(els.map(e => e.getAttribute('aria-label') || ''));
  const ok = labels.some(l => l.includes(`第 ${tr + 1} 行，第 ${tc + 1} 列`) && /可移动|可吃子/.test(l));
  if (!ok) { console.log(`[${tag}] NOT LEGAL -> ${tr},${tc}`); return false; }
  await clickCell(tr, tc);
  console.log(`[${tag}] ${fr},${fc}->${tr},${tc}`);
  return true;
}

const GOTO = 'http://127.0.0.1:5173/playground/games/compound-chess';

// ============ ③ P2-10：外壳「重新开始」回到 setup ============
await page.goto(GOTO, { waitUntil: 'commit' });
await page.waitForTimeout(5000);

await page.click('button:has-text("开始对弈")');
await page.waitForTimeout(600);
await tryMove(8, 4, 7, 4, 'W1');

await page.click('button[data-action="reset"]');
await page.waitForTimeout(300);
await page.click('button[data-action="reset"]:has-text("确认重新开始")');
await page.waitForTimeout(700);
const setupVisible = await page.locator('button:has-text("开始对弈")').count();
console.log('[P2-10] 重开后回到 setup（开始对弈按钮可见）:', setupVisible > 0);
await page.screenshot({ path: `${OUT}/P2-10-restart.png`, fullPage: true });

// ============ ② P2-9：暂停 4 秒钟面不变 ============
await page.click('button:has-text("开始对弈")');
await page.waitForTimeout(600);
const clockBefore = await page.evaluate(() => (document.body.innerText.match(/\d{1,2}:\d{2}/g) || []).join('|'));
await page.click('button:has-text("暂停")');
await page.waitForTimeout(4000);
const clockAfter = await page.evaluate(() => (document.body.innerText.match(/\d{1,2}:\d{2}/g) || []).join('|'));
console.log('[P2-9] 暂停前钟面:', clockBefore, '| 暂停4s后:', clockAfter, '| 不变:', clockBefore === clockAfter);
await page.screenshot({ path: `${OUT}/P2-9-pause-clock.png`, fullPage: true });
await page.click('button:has-text("继续")');
await page.waitForTimeout(300);

// ============ ① P1-2：象踩两层仍存活（应活到第 4 层） ============
await page.click('button[data-action="reset"]');
await page.waitForTimeout(300);
await page.click('button[data-action="reset"]:has-text("确认重新开始")');
await page.waitForTimeout(700);

await page.click('button:has-text("开始对弈")');
await page.waitForTimeout(600);
await tryMove(8, 4, 7, 4, 'W1');
await tryMove(3, 1, 4, 1, 'B1');

// 毒药 D1 落在 (8,4)
await clickCell(9, 3);
await page.click('button:has-text("下毒")');
await clickCell(8, 4);
await tryMove(4, 1, 5, 1, 'B2');

// 象 E 踩 D1 → 中毒 1
await tryMove(9, 4, 8, 4, 'W2-E+1');
console.log('E(8,4) +1 label:', await label(8, 4));
await tryMove(3, 4, 4, 4, 'B3');

// 毒药 D2 落在 (8,3)
await clickCell(9, 3);
await page.click('button:has-text("下毒")');
await clickCell(8, 3);
await tryMove(4, 4, 5, 4, 'B4');

// 象 E 踩 D2 → 中毒 2（旧代码第 2 层即移除；新代码第 4 层才移除）
await tryMove(8, 4, 8, 3, 'W3-E+2');
await page.waitForTimeout(400);
const eLabel = await label(8, 3);
const eText = await cellText(8, 3);
const eClass = await page.evaluate(([r, c]) => {
  const el = document.querySelectorAll('[role=gridcell]')[r * 12 + c]?.querySelector('span.drop-shadow-sm');
  return el?.className || '';
}, [8, 3]);
const eAlive = /E/.test(eLabel);
console.log('[P1-2] E 第2层 label:', eLabel, '| text:', JSON.stringify(eText), '| 存活:', eAlive);
console.log('[CHESS-10] E 第2层颜色 class:', eClass);
await page.screenshot({ path: `${OUT}/P1-2-poison-tier4.png`, fullPage: true });
await page.screenshot({ path: `${OUT}/CHESS-10-poison-color.png`, fullPage: true });

// ============ ④ CHESS-09：超时终局只显示胜方徽标 ============
await page.goto(GOTO, { waitUntil: 'commit' });
await page.waitForTimeout(5000);
await page.click('button:has-text("1/4+1")');
await page.waitForTimeout(200);
await page.click('button:has-text("开始对弈")');
await page.waitForTimeout(18000); // 白方 15s 基础钟自然耗尽

const status = await page.evaluate(() => document.body.innerText);
const winnerBadge = /白方获胜|黑方获胜|白方胜！|黑方胜！/.test(status);
const turnBadgeResidual = /白方走子|黑方走子/.test(status);
console.log('[CHESS-09] 终局胜方徽标存在:', winnerBadge, '| 走子徽标残留:', turnBadgeResidual);
await page.screenshot({ path: `${OUT}/CHESS-09-endbadge.png`, fullPage: true });

console.log('CONSOLE:', JSON.stringify(logs, null, 2));
await browser.close();
