import { chromium } from 'playwright-core';

const BASE = 'http://127.0.0.1:5173';
const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--no-proxy-server'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });

async function gotoEn(route, wait = 2000) {
  await page.goto(BASE + route, { waitUntil: 'commit' });
  await page.waitForTimeout(700);
  await page.evaluate(() => {
    localStorage.setItem('nc:locale:v1', JSON.stringify('en'));
    window.dispatchEvent(new Event('nc:locale-change'));
  });
  await page.goto(BASE + route, { waitUntil: 'commit' });
  await page.waitForTimeout(wait);
}

await gotoEn('/characters');
const roster = await page.evaluate(() => {
  const tables = [...document.querySelectorAll('table')];
  return tables.map((t) => [...t.querySelectorAll('tr')].slice(0, 6).map((r) => r.textContent.trim().replace(/\s+/g, ' ')));
});
console.log('ROSTER TABLES:', JSON.stringify(roster, null, 2));

await gotoEn('/okcomputer');
const headings = await page.evaluate(() =>
  [...document.querySelectorAll('h1,h2,h3,button,span,label,select,option')]
    .map((e) => e.textContent.trim())
    .filter((t) => t && /[\u4e00-\u9fff]/.test(t))
    .slice(0, 60),
);
console.log('OKCOMPUTER CHROME CJK:', JSON.stringify(headings, null, 2));

await browser.close();
