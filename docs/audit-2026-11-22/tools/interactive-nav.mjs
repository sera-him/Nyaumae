import { chromium } from 'playwright-core';
import fs from 'node:fs';

const OUT = 'E:/app/docs/audit-2026-11-22/shots';
fs.mkdirSync(OUT, { recursive: true });
const BASE = 'http://127.0.0.1:5173';

const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--no-proxy-server'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const logs = [];
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') logs.push(`[${m.type()}] ${m.text()}`); });
page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));

const report = {};
const wait = () => page.waitForTimeout(4200);

// 1. Home + nav primary links
await page.goto(BASE + '/', { waitUntil: 'commit' }); await wait();
report.homeTitle = await page.title();
report.navPrimary = await page.evaluate(() => Array.from(document.querySelectorAll('.aurora-primary-links a')).map(a => ({
  text: a.innerText.trim(), href: a.getAttribute('href'), active: a.classList.contains('is-active'), ariaCurrent: a.getAttribute('aria-current'),
})));
report.footerAnchors = await page.evaluate(() => Array.from(document.querySelectorAll('footer a[href]')).map(a => ({
  text: a.innerText.trim(), href: a.getAttribute('href'), target: a.getAttribute('target'), rel: a.getAttribute('rel'),
})));

// 2. Hamburger open/close
const burger = page.locator('.aurora-menu-button');
report.burgerVisible = await burger.isVisible();
await burger.click();
await page.waitForTimeout(600);
report.menuOpen = await page.evaluate(() => {
  const panel = document.getElementById('aurora-navigation-panel');
  return { visible: !!panel, linkCount: panel ? panel.querySelectorAll('a[href]').length : 0, links: panel ? Array.from(panel.querySelectorAll('a[href]')).map(a => a.getAttribute('href')) : [] };
});
await page.screenshot({ path: OUT + '/site-nav-menu-open.png' });
await page.locator('.aurora-menu-button').click();
await page.waitForTimeout(600);
report.menuClosed = await page.evaluate(() => !document.getElementById('aurora-navigation-panel'));

// 3. Search via "/" key
await page.keyboard.press('/');
await page.waitForTimeout(900);
report.searchOpenBySlash = await page.evaluate(() => {
  const modal = document.querySelector('.site-search-overlay');
  const input = document.querySelector('.site-search-panel input');
  return { modalPresent: !!modal, inputVisible: !!input && input.offsetParent !== null, inputPlaceholder: input?.placeholder };
});
await page.screenshot({ path: OUT + '/site-search-open.png' });

await page.keyboard.type('喵呜');
await page.waitForTimeout(1400);
report.searchResultsMiaowu = await page.evaluate(() => {
  const items = Array.from(document.querySelectorAll('.site-search-result'));
  return { count: items.length, items: items.slice(0, 8).map(a => a.innerText.trim().slice(0, 80)) };
});
await page.screenshot({ path: OUT + '/site-search-results.png' });

// click first result, verify navigation
const firstCount = await page.locator('.site-search-result').count();
if (firstCount > 0) {
  await page.locator('.site-search-result').first().click();
  await page.waitForTimeout(1200);
  report.afterFirstResultClick = { url: page.url(), modalGone: !(await page.locator('.site-search-overlay').count()) };
}

// 4. Search via nav button
await page.locator('.aurora-nav-search').click();
await page.waitForTimeout(900);
report.searchOpenByButton = await page.evaluate(() => !!document.querySelector('.site-search-overlay'));
await page.keyboard.type('猫');
await page.waitForTimeout(1400);
report.searchResultsCat = await page.evaluate(() => {
  const items = Array.from(document.querySelectorAll('.site-search-result'));
  return { count: items.length, items: items.slice(0, 8).map(a => a.innerText.trim().slice(0, 80)) };
});
await page.keyboard.press('Escape');
await page.waitForTimeout(400);

// 5. Active highlight on several routes
const activeCheck = [];
for (const route of ['/stories', '/characters?group=yin', '/miia/world', '/math/fla', '/codex', '/world/overview', '/playground/games']) {
  await page.goto(BASE + route, { waitUntil: 'commit' }); await wait();
  const row = await page.evaluate(() => Array.from(document.querySelectorAll('.aurora-primary-links a')).map(a => ({
    text: a.innerText.trim(), href: a.getAttribute('href'), active: a.classList.contains('is-active'),
  })).filter(a => a.active));
  activeCheck.push({ route, active: row });
}
report.activeByRoute = activeCheck;

report.logs = logs.slice(0, 20);
fs.writeFileSync('E:/app/docs/audit-2026-11-22/tools/interactive-nav.json', JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
await browser.close();
