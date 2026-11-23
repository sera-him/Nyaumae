import { chromium } from 'playwright-core';
import fs from 'node:fs';
const OUT = 'E:/app/docs/audit-2026-11-22/shots';
const BASE = 'http://127.0.0.1:5173';
const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--no-proxy-server'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const report = {};
const wait = () => page.waitForTimeout(3800);

// characters en: scroll bottom then dump roster
await page.goto(BASE + '/characters', { waitUntil: 'commit' }); await wait();
await page.evaluate(async () => { window.scrollTo(0, document.body.scrollHeight); await new Promise(r => setTimeout(r, 800)); });
await page.evaluate(() => document.querySelector('button[data-no-translate]')?.click());
await page.waitForTimeout(1300);
report.charactersEn = await page.evaluate(() => {
  const rows = Array.from(document.querySelectorAll('.characters-roster-section tbody tr')).map(tr => Array.from(tr.querySelectorAll('td')).map(td => td.innerText.trim()));
  const cjk = rows.flat().filter(t => /[\u3400-\u9fff]/.test(t));
  return { rowCount: rows.length, cjkSample: [...new Set(cjk)].slice(0, 20), firstRows: rows.slice(0, 3) };
});
await page.screenshot({ path: OUT + '/site-characters-roster-en.png', fullPage: false });

// nctb en screenshot + residual dump
await page.goto(BASE + '/nctb', { waitUntil: 'commit' }); await wait();
await page.evaluate(() => document.querySelector('button[data-no-translate]')?.click());
await page.waitForTimeout(1300);
report.nctbEn = await page.evaluate(() => {
  const text = document.body.innerText;
  const cjk = [...new Set(text.match(/[\u3400-\u9fff][\u3400-\u9fff·/、，。；：（）]*/g) || [])];
  return { cjk: cjk.slice(0, 30) };
});
await page.screenshot({ path: OUT + '/site-nctb-en.png', fullPage: false });

// okcomputer en screenshot + residual dump
await page.goto(BASE + '/okcomputer', { waitUntil: 'commit' }); await wait();
await page.evaluate(() => document.querySelector('button[data-no-translate]')?.click());
await page.waitForTimeout(1300);
report.okEn = await page.evaluate(() => {
  const text = document.body.innerText;
  const cjk = [...new Set(text.match(/[\u3400-\u9fff][\u3400-\u9fff·/、，。；：（）]*/g) || [])];
  return { cjk: cjk.slice(0, 30) };
});
await page.screenshot({ path: OUT + '/site-okcomputer-en.png', fullPage: false });

// scratch detail external anchor target
await page.goto(BASE + '/playground/scratch/dont-touch-cat-2', { waitUntil: 'commit' }); await wait();
report.scratchDetail = await page.evaluate(() => {
  const a = document.querySelector('a[href*="haohaodada"]');
  return { href: a?.href, target: a?.target, rel: a?.rel, text: a?.innerText.trim() };
});

// math zh h1 screenshot
await page.goto(BASE + '/math/fsiii', { waitUntil: 'commit' }); await wait();
await page.screenshot({ path: OUT + '/site-math-mathmodels-h1.png', fullPage: false });
report.mathH1 = await page.evaluate(() => document.querySelector('h1')?.innerText.trim());

fs.writeFileSync('E:/app/docs/audit-2026-11-22/tools/followup2.json', JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
await browser.close();
