import { chromium } from 'playwright-core';
import fs from 'node:fs';

const BASE = 'http://127.0.0.1:5173';
const OUT = 'E:\\app\\docs\\audit-2026-11-22\\after-fix';
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({
  channel: 'msedge',
  headless: true,
  args: ['--no-proxy-server'],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

const consoleLogs = [];
const keyWarnings = [];
page.on('console', (msg) => {
  const text = msg.text();
  consoleLogs.push(`[${msg.type()}] ${text}`);
  if (/same key|two children/i.test(text)) keyWarnings.push(text);
});
page.on('pageerror', (err) => consoleLogs.push(`[pageerror] ${err.message}`));

async function setEn() {
  await page.evaluate(() => {
    localStorage.setItem('nc:locale:v1', JSON.stringify('en'));
    window.dispatchEvent(new Event('nc:locale-change'));
  });
}

async function visit(path, wait = 2200) {
  await page.goto(BASE + path, { waitUntil: 'commit' });
  await page.waitForTimeout(800);
  await setEn();
  await page.goto(BASE + path, { waitUntil: 'commit' });
  await page.waitForTimeout(wait);
}

async function cjkSamples() {
  return await page.evaluate(() => {
    const lines = document.body.innerText.split('\n').map((s) => s.trim()).filter(Boolean);
    const seen = new Set();
    const out = [];
    for (const line of lines) {
      if (/[\u4e00-\u9fff]/.test(line) && !seen.has(line)) {
        seen.add(line);
        out.push(line);
      }
    }
    return out;
  });
}

const results = {};

// 1. /okcomputer
await visit('/okcomputer', 2500);
results['/okcomputer'] = await cjkSamples();
await page.screenshot({ path: `${OUT}\\P2-1-okcomputer-en.png`, fullPage: true });

// 2. /nctb (wait ~3s for re-render)
await visit('/nctb', 3200);
results['/nctb'] = await cjkSamples();
await page.screenshot({ path: `${OUT}\\P2-1-nctb-en.png`, fullPage: true });

// 3. /characters (scroll to roster table)
await visit('/characters', 2200);
await page.evaluate(() => {
  const els = [...document.querySelectorAll('table, h2, h3')];
  const target = els.find((el) => /一览|roster|Roster/i.test(el.textContent || ''));
  if (target) target.scrollIntoView({ block: 'center' });
  else window.scrollTo(0, document.body.scrollHeight);
});
await page.waitForTimeout(800);
results['/characters'] = await cjkSamples();
await page.screenshot({ path: `${OUT}\\P2-1-characters-en.png`, fullPage: true });

// 4. /math/fsiii
await visit('/math/fsiii', 2200);
results['/math/fsiii'] = await cjkSamples();
await page.screenshot({ path: `${OUT}\\P2-1-math-fsiii-en.png`, fullPage: true });

// 5. /analytics: browse two pages first, then open
await page.goto(BASE + '/characters', { waitUntil: 'commit' });
await page.waitForTimeout(1200);
await page.goto(BASE + '/stories', { waitUntil: 'commit' });
await page.waitForTimeout(1200);
await setEn();
await page.goto(BASE + '/analytics', { waitUntil: 'commit' });
await page.waitForTimeout(2200);
results['/analytics'] = await cjkSamples();
await page.screenshot({ path: `${OUT}\\P2-1-analytics-en.png`, fullPage: true });

// 6. fractal-echo
await visit('/playground/games/fractal-echo', 2200);
results['/playground/games/fractal-echo'] = await cjkSamples();
await page.screenshot({ path: `${OUT}\\P2-1-fractal-echo-en.png`, fullPage: true });

// 7. hell-maze-vi
await visit('/playground/games/hell-maze-vi', 2200);
results['/playground/games/hell-maze-vi'] = await cjkSamples();
await page.screenshot({ path: `${OUT}\\P2-1-hell-maze-en.png`, fullPage: true });

// 8. cunning-rabbit
await visit('/playground/games/cunning-rabbit', 2200);
results['/playground/games/cunning-rabbit'] = await cjkSamples();
await page.screenshot({ path: `${OUT}\\P2-1-cunning-rabbit-en.png`, fullPage: true });

fs.writeFileSync(
  'E:\\app\\docs\\audit-2026-11-22\\tools\\verify-after.json',
  JSON.stringify({ results, keyWarnings, consoleErrors: consoleLogs.filter((l) => /\[error\]|\[pageerror\]/.test(l)) }, null, 2),
  'utf-8',
);

console.log('KEY WARNINGS:', keyWarnings.length);
for (const k of keyWarnings) console.log('  ', k);
console.log('CONSOLE ERRORS:', consoleLogs.filter((l) => /\[error\]|\[pageerror\]/.test(l)).length);
for (const [route, samples] of Object.entries(results)) {
  console.log(`${route}: ${samples.length} CJK lines`);
}

await browser.close();
