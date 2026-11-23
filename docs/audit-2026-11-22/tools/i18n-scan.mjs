import { chromium } from 'playwright-core';
import fs from 'node:fs';

const OUT = 'E:/app/docs/audit-2026-11-22/tools/i18n-scan.json';
const BASE = 'http://127.0.0.1:5173';

const routes = [
  '/', '/world/settings', '/world/overview', '/world/qet', '/world/timeline',
  '/world/organizations', '/world/dictionary', '/world/prime-focus', '/world/pacific-islands',
  '/characters', '/stories', '/stories/mia-world/chapters/1',
  '/stories/little-girl-in-giant-country/parts/1/chapters/1',
  '/miia/world', '/miia/math', '/miia/poems',
  '/math/fsiii', '/math/fla', '/math/height-weight',
  '/codex', '/nctb', '/analytics', '/okcomputer', '/other',
  '/playground/games', '/playground/scratch', '/playground/rules',
];

const CHROME = [
  'nav.aurora-site-navigation', '.aurora-simple-hero', '.aurora-content-hero', '.portal-hero',
  '.other-select-hero', '.analytics-hero', '.analytics-section-heading', '.aurora-section-head',
  '.aurora-reader-heading', '.story-reader-heading', '.pg-experiment-bar', '.story-reader-tools',
  '.characters-filter-panel', '.aurora-tabs', '.analytics-archive-card', '.other-select-workbench',
  '.other-select-foot', '.story-reader-nav-area', '.characters-roster-section',
  '.nctb-hero, .nctb-header, [class*="nctb"]', 'footer',
];

const collectChrome = (chromeSelectors) => {
  const set = new Set();
  for (const sel of chromeSelectors) {
    document.querySelectorAll(sel).forEach(el => {
      el.innerText.split(/\n/).map(s => s.trim()).filter(Boolean).forEach(t => set.add(t));
    });
  }
  return [...set];
};

const cjkRe = /[\u3400-\u9fff\u3000-\u303f\uff00-\uffef]+/;
// Latin words length>=4, allow decorative eyebrow tokens handled later
const latinRe = /[A-Za-z][A-Za-z]{3,}/g;
const EYEBROW_BLACKLIST = new Set([
  'NEURAL', 'CONNECTION', 'MIIA', 'WORLD', 'STORIES', 'CHARACTERS', 'MATH', 'PLAYGROUND',
  'AI', 'CHAT', 'OTHER', 'DIRECTORY', 'STORY', 'READER', 'POPULATION', 'LIFESPAN', 'CREATOR',
  'ATLAS', 'ARCHIVE', 'OVERVIEW', 'PERSPECTIVES', 'VISUAL', 'ARCHIVE', 'TOOL', 'HOME',
  'ACTIVE', 'SPACE', 'INNER', 'FLOW', 'INDEX', 'ONLINE', 'FIRST', 'CONTINUE', 'LAST',
  'VIEWED', 'LORE', 'CANON', 'NETWORK', 'MEET', 'SEARCH', 'COGNITION', 'MODELS', 'GAME',
  'RULES', 'GAMES', 'SCRATCH', 'EXPERIMENT', 'PLAYABLE', 'PAGE', 'SITE', 'CONTROL',
  'DIRECTORY', 'ENTRIES', 'ESC', 'CONTENTS', 'READING', 'PROGRESS', 'BACK', 'NEXT',
  'PREVIOUS', 'CHAPTER', 'CHAPTERS', 'MINDS', 'SIGNALS', 'CHARACTER', 'SUPPLEMENTARY',
  'RELATIONSHIP', 'MAP', 'ROSTER', 'GLANCE', 'GENDER', 'AGE', 'OCCUPATION', 'NAME',
  'TIME', 'SHARE', 'DAILY', 'FLOW', 'PART', 'HOUR', 'RECENT', 'PATH', 'TOP', 'PAGES',
  'COMMON', 'TRANSITIONS', 'SEARCH', 'MEMORY', 'ARCHIVE', 'RESTORE', 'EMAIL', 'ANALYTICS',
  'LOCAL', 'OBSERVATORY', 'OVERVIEW', 'YEAR', 'TOTAL', 'POPULATION', 'AVERAGE',
  'START', 'END', 'PRELOAD', 'USE', 'RESOURCE', 'PRELOADED', 'WITHIN', 'SECONDS',
  'LOAD', 'EVENT', 'MAKE', 'SURE', 'APPROPRIATE', 'VALUE', 'INTENTIONALLY',
  'STELLAR', 'FLOW', 'THUE', 'MORSE', 'DEAL', 'NO', 'BOSS', 'PDD', 'QET', 'FSIII',
  'FLA', 'NCTB', 'AGI', 'API', 'SYSTEM', 'AI', 'NEURAL', 'ECHO', 'CLASH', 'CHESS',
  'KNIFE', 'ARCHER', 'ROYAL', 'CHESS', 'KLOTSKI', 'BRAIN', 'RED', 'BLUE', 'TOWER',
  'WELCOME', 'HONEYCOMB', 'MAZE', 'SIMULATOR', 'REACH', 'FINISH', 'CAT', 'MOUSE',
  'GIANT', 'CATCH', 'CITY', 'BUILDER', 'MACHINE', 'SPACE', 'GAME', 'BOX', 'BATTLE',
  'SUPER', 'HELL', 'RABBIT', 'FRACTAL', 'SUPER', 'TIC', 'TAC', 'TOE', 'PROBLEMS',
  'QUIZ', 'CUBIC', 'QUADRATIC', 'OXFORD', 'POLYNOMIAL', 'COMPOSITE', 'CONSTRAINED',
  'LINEAR', 'BIAS', 'UNCONSTRAINED', 'MIA', 'BABY', 'DON', 'TOUCH', 'OTHER', 'EDGE',
  'KNIFE', 'VS', 'ARCHER', 'NUMBER', 'KLOTSKI', 'SUPER', 'BRAIN', 'RED', 'VS', 'BLUE',
  'TOXIC', 'ZONE', 'KITTEN', 'WORLD', 'WELCOME', 'CAT', 'MOUSE', 'HONEYCOMB',
  'REINFORCEMENT', 'SIMULATOR', 'SCALE', 'GAME', 'RULE', 'RULES',
]);

const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--no-proxy-server'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const logs = [];
page.on('console', (m) => { if (m.type() === 'error') logs.push(`[${m.type()}] ${m.text()}`); });

const report = [];
for (const route of routes) {
  await page.goto(BASE + route, { waitUntil: 'commit' });
  await page.waitForTimeout(4200);
  const zh = await page.evaluate(collectChrome, CHROME);
  // switch to en
  await page.evaluate(() => { const b = document.querySelector('button[data-no-translate]'); b?.click(); });
  await page.waitForTimeout(1400);
  const en = await page.evaluate(collectChrome, CHROME);
  const lang = await page.evaluate(() => document.documentElement.lang);
  // residual CJK in en chrome
  const enResidual = en.filter(t => cjkRe.test(t));
  // residual Latin in zh chrome
  const zhResidual = zh.filter(t => !cjkRe.test(t)).map(t => ({
    text: t,
    words: (t.match(latinRe) || []).filter(w => !EYEBROW_BLACKLIST.has(w.toUpperCase())),
  })).filter(x => x.words.length > 0);
  report.push({ route, lang, zhCount: zh.length, enCount: en.length, enResidual, zhResidual });
  console.log(JSON.stringify({ route, lang, enResidual: enResidual.slice(0, 10), zhResidual: zhResidual.slice(0, 6) }));
  // switch back to zh
  await page.evaluate(() => { const b = document.querySelector('button[data-no-translate]'); b?.click(); });
  await page.waitForTimeout(900);
}

fs.writeFileSync(OUT, JSON.stringify({ report, logs: logs.slice(0, 20) }, null, 2));
await browser.close();
console.log('DONE');
