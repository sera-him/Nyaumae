import { chromium } from 'playwright-core';
import fs from 'node:fs';

const OUT = 'E:/app/docs/audit-2026-11-22/shots';
fs.mkdirSync(OUT, { recursive: true });
const BASE = 'http://127.0.0.1:5173';
const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--no-proxy-server'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const logs = [];
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') logs.push(`[${m.type()}] ${m.text()}`); });
const report = {};
const wait = () => page.waitForTimeout(3800);

// 1. 404 back flow: home -> characters -> 404 -> back
await page.goto(BASE + '/', { waitUntil: 'commit' }); await wait();
await page.goto(BASE + '/characters', { waitUntil: 'commit' }); await wait();
await page.goto(BASE + '/this-does-not-exist', { waitUntil: 'commit' }); await wait();
report.notFound = await page.evaluate(() => {
  const btns = Array.from(document.querySelectorAll('button, a.aurora-button')).map(b => b.innerText.trim());
  const backBtn = Array.from(document.querySelectorAll('button')).find(b => /返回上一页|Go back/.test(b.innerText));
  return { btns, hasBack: !!backBtn };
});
// click back
await page.locator('button:has-text("返回上一页")').click({ noWaitAfter: true });
await page.waitForTimeout(1600);
report.afterBackClick = { url: page.url().replace(BASE, '') };

// 2. en mode 404 residual
await page.evaluate(() => document.querySelector('button[data-no-translate]')?.click());
await page.waitForTimeout(1200);
await page.goto(BASE + '/world/not-a-section', { waitUntil: 'commit' }); await wait();
report.en404 = await page.evaluate(() => {
  const text = document.body.innerText;
  const cjk = text.match(/[\u3400-\u9fff\uff00-\uffef]+/g) || [];
  return { cjk: [...new Set(cjk)], buttons: Array.from(document.querySelectorAll('button, a.aurora-button')).map(b => b.innerText.trim()) };
});
await page.screenshot({ path: OUT + '/site-404-en.png' });

// back to zh
await page.evaluate(() => document.querySelector('button[data-no-translate]')?.click());
await page.waitForTimeout(900);

// 3. en mode characters roster + age residual
await page.goto(BASE + '/characters', { waitUntil: 'commit' }); await wait();
await page.evaluate(() => document.querySelector('button[data-no-translate]')?.click());
await page.waitForTimeout(1300);
report.enCharacters = await page.evaluate(() => {
  const tds = Array.from(document.querySelectorAll('.characters-roster-section td')).map(t => t.innerText.trim());
  const cjk = [...new Set(tds.filter(t => /[\u3400-\u9fff]/.test(t)))];
  const cardAge = Array.from(document.querySelectorAll('.character-aurora-card-copy')).slice(0, 6).map(c => c.innerText.trim());
  return { rosterCjk: cjk, cardAge };
});
await page.screenshot({ path: OUT + '/site-characters-roster-en.png', fullPage: false });
await page.evaluate(() => document.querySelector('button[data-no-translate]')?.click());
await page.waitForTimeout(900);

// 4. playground lists: counts, scratch target/rel, rules link
await page.goto(BASE + '/playground/games', { waitUntil: 'commit' }); await wait();
report.gamesList = await page.evaluate(() => {
  const cards = Array.from(document.querySelectorAll('a[href*="/playground/games/"], .pg-game-card, [class*="game-card"]'));
  return { count: cards.length, hrefs: [...new Set(cards.map(c => c.getAttribute('href')))] };
});
await page.goto(BASE + '/playground/scratch', { waitUntil: 'commit' }); await wait();
report.scratchList = await page.evaluate(() => {
  const links = Array.from(document.querySelectorAll('a[href*="haohaodada"], a[href*="scratch"]'));
  return links.map(a => ({ href: a.getAttribute('href'), target: a.getAttribute('target'), rel: a.getAttribute('rel'), text: a.innerText.trim().slice(0, 30) }));
});
await page.goto(BASE + '/playground/rules', { waitUntil: 'commit' }); await wait();
report.rulesList = await page.evaluate(() => ({
  text: document.body.innerText.slice(0, 300),
  links: Array.from(document.querySelectorAll('a[href]')).map(a => ({ href: a.getAttribute('href'), text: a.innerText.trim().slice(0, 30) })).filter(l => l.href && l.href.startsWith('/')),
}));

// 5. stories list count + titles
await page.goto(BASE + '/stories', { waitUntil: 'commit' }); await wait();
report.storiesList = await page.evaluate(() => {
  const links = Array.from(document.querySelectorAll('a[href^="/stories/"]')).map(a => ({ href: a.getAttribute('href'), text: a.innerText.trim().slice(0, 40) }));
  return { count: links.length, links: [...new Map(links.map(l => [l.href, l])).values()] };
});

// 6. codex search box
await page.goto(BASE + '/codex', { waitUntil: 'commit' }); await wait();
report.codex = await page.evaluate(() => {
  const input = document.querySelector('input[type="search"], input[placeholder], input');
  return { hasInput: !!input, placeholder: input?.placeholder, bodyLen: document.body.innerText.length };
});

report.logs = logs.slice(0, 15);
fs.writeFileSync('E:/app/docs/audit-2026-11-22/tools/followup.json', JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
await browser.close();
