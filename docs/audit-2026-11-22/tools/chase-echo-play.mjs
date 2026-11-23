import { chromium } from 'playwright-core';
import fs from 'node:fs';

const SHOT = 'E:/app/docs/audit-2026-11-22/shots';
const OUT = 'E:/app/docs/audit-2026-11-22/tools/chase-echo-log.json';
const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--no-proxy-server'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const msgs = [];
page.on('console', m => { if (['error','warning'].includes(m.type())) msgs.push(`[${m.type()}] ${m.text()}`); });
page.on('pageerror', e => msgs.push(`[pageerror] ${e.message}`));

const state = () => page.evaluate(() => {
  const cards = [...document.querySelectorAll('.fractal-player-card')].map(c => ({
    label: c.querySelector('.fractal-player-label')?.textContent.trim(),
    score: c.querySelector('strong')?.textContent.trim(),
    meta: c.querySelector('small')?.textContent.trim(),
  }));
  const round = document.querySelector('.fractal-round-card strong')?.textContent.trim();
  const notice = document.querySelector('.fractal-notice')?.textContent.trim();
  const active = document.querySelector('.fractal-round-card p')?.textContent.trim();
  return { cards, round, notice, active, finished: !!document.querySelector('.fractal-result') };
});

const clickByEval = async (fn) => page.evaluate(fn);

await page.goto('http://127.0.0.1:5173/playground/games/neural-echo', { waitUntil: 'commit' });
await page.waitForTimeout(5000);
await page.screenshot({ path: `${SHOT}/echo-01-开局.png` });

const log = { turns: [], console: msgs, replenish: [] };
let prevEcho = { A: 1, B: 1 };

for (let i = 0; i < 36; i++) {
  const s = await state();
  const echoMatch = s.cards.map(c => c.meta.match(/(\d+) 回声/));
  const echoes = { A: Number(echoMatch[0]?.[1]), B: Number(echoMatch[1]?.[1]) };
  const activeCt = s.cards.map(c => c.meta.match(/(\d+) \/ 16/));
  log.turns.push({ i, round: s.round, active: s.active, echoes, activeCt: activeCt.map(m => Number(m?.[1])), notice: s.notice, finished: s.finished });
  if (echoes.A > prevEcho.A || echoes.B > prevEcho.B) log.replenish.push({ afterTurn: i, round: s.round, echoes, prev: prevEcho });
  prevEcho = echoes;
  if (s.finished) break;

  // 选第一个己方生长点
  await clickByEval(() => {
    const btns = [...document.querySelectorAll('.fractal-buttons button')];
    const tip = btns.find(b => b.textContent.trim().startsWith('生长点'));
    if (tip) tip.click();
  });
  await page.waitForTimeout(150);
  // 若默认已选子枝直接确认；否则选第一个子枝
  const hasChild = await page.evaluate(() => [...document.querySelectorAll('.fractal-buttons button')].some(b => b.textContent.trim().startsWith('子枝') && b.classList.contains('is-on')));
  if (!hasChild) {
    await clickByEval(() => { const b = [...document.querySelectorAll('.fractal-buttons button')].find(x => x.textContent.trim().startsWith('子枝')); if (b) b.click(); });
    await page.waitForTimeout(120);
  }
  await clickByEval(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.includes('确认生长')); if (b && !b.disabled) b.click(); });
  await page.waitForTimeout(350);
}

log.end = await state();
await page.screenshot({ path: `${SHOT}/echo-10-第17轮后.png` });

// 规则面板文案核对
log.rulesText = await page.evaluate(() => [...document.querySelectorAll('.fractal-rules p')].map(p => p.textContent.trim()));

fs.writeFileSync(OUT, JSON.stringify(log, null, 2));
console.log('LAST:', JSON.stringify(log.end));
console.log('REPLENISH:', JSON.stringify(log.replenish));
console.log('RULES:', JSON.stringify(log.rulesText, null, 1));
console.log('CONSOLE:', msgs.join('\n') || '(none)');
await browser.close();
