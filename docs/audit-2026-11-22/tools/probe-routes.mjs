import { chromium } from 'playwright-core';
import fs from 'node:fs';

const OUT = 'E:/app/docs/audit-2026-11-22/shots';
fs.mkdirSync(OUT, { recursive: true });

const BASE = 'http://127.0.0.1:5173';

const routes = [
  // legal
  '/',
  '/world',
  '/world/settings',
  '/world/overview',
  '/world/qet',
  '/world/timeline',
  '/world/organizations',
  '/world/dictionary',
  '/world/prime-focus',
  '/world/pacific-islands',
  '/characters',
  '/characters/all',
  '/characters/zhehua',
  '/characters?group=mia-family',
  '/characters/gpt',
  '/characters/miiya',
  '/characters/linkmo',
  '/stories',
  '/stories/mia-world',
  '/stories/mia-world/chapters/1',
  '/stories/mia-world/chapters/3',
  '/stories/fox-penguin/chapters/9',
  '/stories/zhenhai-refining/chapters/8',
  '/stories/agi-land/chapters/1',
  '/stories/star-child/chapters/1',
  '/stories/little-girl-in-giant-country/parts/1/chapters/1',
  '/stories/delan-succession/chapters/5',
  '/miia',
  '/miia/world',
  '/miia/math',
  '/miia/poems',
  '/math',
  '/math/fsiii',
  '/math/fla',
  '/math/height-weight',
  '/codex',
  '/nctb',
  '/analytics',
  '/okcomputer',
  '/other',
  // 404s
  '/this-does-not-exist',
  '/playground/games/not-a-game',
  '/playground/scratch/not-a-game',
  '/playground/rules/not-a-game',
  '/world/not-a-section',
  '/math/not-a-section',
  '/miia/not-a-section',
  '/characters/not-a-character',
  '/stories/not-a-story',
  // invalid chapters
  '/stories/mia-world/chapters/0',
  '/stories/mia-world/chapters/abc',
  '/stories/mia-world/chapters/99',
  '/stories/little-girl-in-giant-country/parts/99/chapters/1',
  // playground lists
  '/playground/games',
  '/playground/scratch',
  '/playground/rules',
];

const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--no-proxy-server'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

const logs = [];
page.on('console', (m) => {
  if (m.type() === 'error' || m.type() === 'warning') logs.push(`[${m.type()}] ${m.text()}`);
});
page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));

const results = [];
for (const route of routes) {
  logs.length = 0;
  const url = BASE + route;
  try {
    await page.goto(url, { waitUntil: 'commit' });
    await page.waitForTimeout(4200);
    const state = await page.evaluate(() => {
      const bodyText = document.body.innerText || '';
      const eyebrow = document.querySelector('.aurora-eyebrow, [class*="eyebrow"]')?.textContent?.trim() || '';
      const h1 = document.querySelector('h1')?.textContent?.trim() || '';
      const is404 = /404|NOT FOUND/.test(bodyText.slice(0, 400));
      const loading = /正在建立神经连接|正在载入正文|Loading/i.test(bodyText.slice(0, 200));
      const backBtn = !!document.querySelector('button[data-action="back"], a[href="/"]');
      const links = Array.from(document.querySelectorAll('a[href]')).map(a => a.getAttribute('href')).filter(Boolean);
      return { finalUrl: location.href, eyebrow, h1, len: bodyText.length, is404, loading, backBtn, linkCount: links.length, bodyHead: bodyText.slice(0, 160) };
    });
    results.push({ route, ...state, logs: [...logs].slice(0, 10) });
    console.log(JSON.stringify({ route, finalUrl: state.finalUrl, h1: state.h1, len: state.len, is404: state.is404, loading: state.loading, linkCount: state.linkCount, logs: logs.slice(0, 4) }));
  } catch (e) {
    results.push({ route, error: String(e), logs: [...logs].slice(0, 10) });
    console.log(JSON.stringify({ route, error: String(e) }));
  }
}

fs.writeFileSync('E:/app/docs/audit-2026-11-22/tools/probe-routes.json', JSON.stringify(results, null, 2));
await browser.close();
console.log('DONE', results.length);
