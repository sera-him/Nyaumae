import { chromium } from 'playwright-core';
import fs from 'node:fs';

const OUT = 'E:/app/docs/audit-2026-11-22/tools/content-checks.json';
const BASE = 'http://127.0.0.1:5173';
const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--no-proxy-server'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const logs = [];
page.on('console', (m) => { if (m.type() === 'error') logs.push(`[${m.type()}] ${m.text()}`); });

const report = { stories: [], characters: {}, analytics: {}, logs };
const wait = () => page.waitForTimeout(3800);

// ---------- Part 1: story chapter navigation ----------
const stories = [
  { id: 'mia-world', n: 3 },
  { id: 'fox-penguin', n: 9 },
  { id: 'zhenhai-refining', n: 8 },
  { id: 'agi-land', n: 1 },
  { id: 'star-child', n: 1 },
  { id: 'delan-succession', n: 5 },
];

for (const s of stories) {
  const entry = { id: s.id, expectedChapters: s.n };
  // chapter 1
  await page.goto(`${BASE}/stories/${s.id}/chapters/1`, { waitUntil: 'commit' });
  await wait();
  const ch1 = await page.evaluate(() => {
    const tabs = Array.from(document.querySelectorAll('.story-reader-chapter-tabs a, .story-reader-chapter-tabs button')).map(t => ({ text: t.innerText.trim(), href: t.getAttribute('href') }));
    const prev = !!Array.from(document.querySelectorAll('.story-reader-nav')).find(b => /上一章|Previous/.test(b.innerText));
    const next = !!Array.from(document.querySelectorAll('.story-reader-nav')).find(b => /下一章|Next/.test(b.innerText));
    const h2 = document.querySelector('h2')?.innerText.trim();
    return { tabs, prev, next, h2, url: location.pathname };
  });
  entry.ch1 = ch1;
  // next click -> ch2
  if (s.n > 1) {
    const nextBtn = page.locator('.story-reader-nav', { hasText: /下一章|Next/ }).first();
    await nextBtn.click({ noWaitAfter: true });
    await page.waitForTimeout(1800);
    entry.afterNextClick = { url: page.url().replace(BASE, '') };
    const prevBtn = page.locator('.story-reader-nav', { hasText: /上一章|Previous/ }).first();
    await prevBtn.click({ noWaitAfter: true });
    await page.waitForTimeout(1800);
    entry.afterPrevClick = { url: page.url().replace(BASE, '') };
  }
  // last chapter
  await page.goto(`${BASE}/stories/${s.id}/chapters/${s.n}`, { waitUntil: 'commit' });
  await wait();
  const last = await page.evaluate(() => {
    const prev = !!Array.from(document.querySelectorAll('.story-reader-nav')).find(b => /上一章|Previous/.test(b.innerText));
    const next = !!Array.from(document.querySelectorAll('.story-reader-nav')).find(b => /下一章|Next/.test(b.innerText));
    const h2 = document.querySelector('h2')?.innerText.trim();
    return { prev, next, h2 };
  });
  entry.last = last;
  report.stories.push(entry);
  console.log(JSON.stringify({ id: s.id, tabs: ch1.tabs.length, prev1: ch1.prev, next1: ch1.next, lastPrev: last.prev, lastNext: last.next }));
}

// ---------- Part 1b: contentSource story ----------
await page.goto(`${BASE}/stories/little-girl-in-giant-country/parts/1/chapters/1`, { waitUntil: 'commit' });
await wait();
report.giant = await page.evaluate(() => {
  const navs = Array.from(document.querySelectorAll('.story-reader-nav, .reader-part-nav a, .reader-part-nav button')).map(b => b.innerText.trim());
  const h1 = document.querySelector('h1')?.innerText.trim();
  const h2 = document.querySelector('h2')?.innerText.trim();
  const bodyLen = document.body.innerText.length;
  return { url: location.pathname, h1, h2, navs, bodyLen };
});
console.log('giant', JSON.stringify(report.giant));

// ---------- Part 2: characters ----------
await page.goto(`${BASE}/characters`, { waitUntil: 'commit' });
await wait();
report.characters.all = await page.evaluate(() => {
  const stats = Array.from(document.querySelectorAll('.aurora-stat, [class*="stat"]')).map(s => s.innerText.trim()).filter(Boolean);
  const cards = Array.from(document.querySelectorAll('.characters-aurora-grid a.character-aurora-card')).map(a => ({
    href: a.getAttribute('href'),
    name: a.querySelector('[class*="name"], strong, h3')?.innerText.trim(),
  }));
  const extra = Array.from(document.querySelectorAll('.characters-extra-section a[href], .characters-extra-grid a[href]')).map(a => a.getAttribute('href'));
  return { stats, cardCount: cards.length, cards: cards.slice(0, 12), extraCount: extra.length };
});

const groups = ['all', 'mia-family', 'zhehua', 'yin', 'delansi', 'grownup-country', 'other'];
report.characters.filters = {};
for (const g of groups) {
  await page.goto(`${BASE}/characters?group=${g}`, { waitUntil: 'commit' });
  await wait();
  report.characters.filters[g] = await page.evaluate(() => document.querySelectorAll('.characters-aurora-grid a.character-aurora-card').length);
}

// detail match: first card href -> detail name
const firstHref = report.characters.all.cards[0]?.href;
if (firstHref) {
  await page.goto(BASE + firstHref, { waitUntil: 'commit' });
  await wait();
  report.characters.detail = await page.evaluate(() => ({
    url: location.pathname,
    h1: document.querySelector('h1')?.innerText.trim(),
    bodyLen: document.body.innerText.length,
  }));
}

// en mode roster residual CJK
await page.goto(`${BASE}/characters`, { waitUntil: 'commit' });
await wait();
await page.evaluate(() => document.querySelector('button[data-no-translate]')?.click());
await page.waitForTimeout(1300);
report.characters.enResidual = await page.evaluate(() => {
  const out = [];
  document.querySelectorAll('table td, .character-detail-meta, .characters-roster-section *').forEach(el => {
    const t = (el.innerText || '').trim();
    if (/[\u3400-\u9fff]/.test(t) && t.length < 40) out.push(t);
  });
  return [...new Set(out)].slice(0, 30);
});
await page.evaluate(() => document.querySelector('button[data-no-translate]')?.click());
await page.waitForTimeout(700);

// ---------- Part 3: analytics seeded ----------
const now = Date.now();
const mkVisit = (i, category) => ({
  id: 'v' + i, sessionId: 'sess' + (i % 2), path: '/p' + i, label: 'Page ' + i, category,
  startedAt: now - i * 3600_000, durationMs: 12000 + i * 1000,
});
const visits = [mkVisit(1, '首页'), mkVisit(2, '故事'), mkVisit(3, '角色'), mkVisit(4, '世界观'), mkVisit(5, '游戏')];
const searches = [{ query: '猫', at: now - 7200_000, resultCount: 9 }, { query: '喵呜', at: now - 3600_000, resultCount: 11 }];
await page.goto(BASE + '/analytics', { waitUntil: 'commit' });
await page.waitForTimeout(1500);
await page.evaluate(({ visits, searches, now }) => {
  const data = { schemaVersion: 1, createdAt: now, updatedAt: now, visits, searches };
  localStorage.setItem('neural-connection:site-analytics:v1', JSON.stringify(data));
}, { visits, searches, now });
await page.goto(BASE + '/analytics', { waitUntil: 'commit' });
await wait();
report.analytics = await page.evaluate(() => {
  const raw = JSON.parse(localStorage.getItem('neural-connection:site-analytics:v1') || 'null');
  const panels = Array.from(document.querySelectorAll('[class*="stat"], [class*="metric"], .analytics-hero *, main *')).map(el => el.innerText?.trim()).filter(t => t && /\d/.test(t) && t.length < 60);
  return { rawVisits: raw?.visits.length, rawSearches: raw?.searches.length, panels: [...new Set(panels)].slice(0, 40) };
});

fs.writeFileSync(OUT, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report.characters.filters));
console.log('analytics', JSON.stringify(report.analytics));
await browser.close();
console.log('DONE');
