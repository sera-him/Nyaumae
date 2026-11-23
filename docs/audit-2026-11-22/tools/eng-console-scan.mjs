import { chromium } from 'playwright-core';
import fs from 'node:fs';

const BASE = 'http://127.0.0.1:5173';
const OUT_SHOTS = 'E:/app/docs/audit-2026-11-22/shots';
const OUT_JSON = 'E:/app/docs/audit-2026-11-22/tools/eng-console-results.json';
fs.mkdirSync(OUT_SHOTS, { recursive: true });

const routes = [
  { slug: 'home', path: '/' },
  { slug: 'world-settings', path: '/world/settings' },
  { slug: 'characters', path: '/characters' },
  { slug: 'character-detail', path: '/characters/high-school-student' },
  { slug: 'stories', path: '/stories' },
  { slug: 'story-reader', path: '/stories/mia-world/chapters/1' },
  { slug: 'miia-world', path: '/miia/world' },
  { slug: 'math-fsiii', path: '/math/fsiii' },
  { slug: 'codex', path: '/codex' },
  { slug: 'nctb', path: '/nctb' },
  { slug: 'analytics', path: '/analytics' },
  { slug: 'okcomputer', path: '/okcomputer' },
  { slug: 'other', path: '/other' },
  { slug: 'playground-games', path: '/playground/games' },
  { slug: 'playground-scratch', path: '/playground/scratch' },
  { slug: 'playground-rules', path: '/playground/rules' },
  { slug: 'game-cat-machine', path: '/playground/games/cat-machine' },
  { slug: 'game-city-builder', path: '/playground/games/city-builder' },
  { slug: 'game-stellar', path: '/playground/games/stellar' },
  { slug: 'game-compound-chess', path: '/playground/games/compound-chess' },
  { slug: 'game-box-battle', path: '/playground/games/box-battle' },
  { slug: 'game-super-24', path: '/playground/games/super-24' },
  { slug: 'game-skill-tic-tac-toe', path: '/playground/games/skill-tic-tac-toe' },
  { slug: 'game-hell-maze-vi', path: '/playground/games/hell-maze-vi' },
  { slug: 'game-cunning-rabbit', path: '/playground/games/cunning-rabbit' },
  { slug: 'game-fractal-echo', path: '/playground/games/fractal-echo' },
  { slug: 'game-neural-echo', path: '/playground/games/neural-echo' },
  { slug: 'game-neural-clash', path: '/playground/games/neural-clash' },
  { slug: 'game-cat-mouse', path: '/playground/games/cat-mouse' },
  { slug: 'game-giant-catch', path: '/playground/games/giant-catch' },
];

const RESOURCE_TRACK = new Set(['home', 'game-giant-catch']);
const results = [];

const browser = await chromium.launch({
  channel: 'msedge',
  headless: true,
  args: ['--no-proxy-server'],
});
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await context.newPage();

function makeCollector() {
  const logs = [];
  page.on('console', (m) => {
    const t = m.type();
    if (t === 'error' || t === 'warning') {
      const loc = m.location && m.location().url ? ` @ ${m.location().url}:${m.location().lineNumber}` : '';
      logs.push({ type: t, text: m.text(), loc });
    }
  });
  page.on('pageerror', (e) => logs.push({ type: 'pageerror', text: e.message, loc: '' }));
  return logs;
}

for (const r of routes) {
  const logs = makeCollector();
  let status = null;
  let respErr = null;
  try {
    const resp = await page.goto(BASE + r.path, { waitUntil: 'commit' });
    status = resp ? resp.status() : null;
  } catch (e) {
    respErr = String(e);
  }
  await page.waitForTimeout(5000);

  const info = await page.evaluate(() => {
    const bodyText = document.body ? document.body.innerText : '';
    const title = document.title;
    const metaDesc = document.querySelector('meta[name="description"]')?.getAttribute('content') ?? null;
    const hasBoundary = /LOCAL RECOVERY|暂时无法显示|资源版本不一致/.test(bodyText);
    const has404 = /404 \/ NOT FOUND/.test(bodyText);
    const hasLoading = /正在建立神经连接/.test(bodyText);
    const resources = performance.getEntriesByType('resource').map((e) => ({
      name: e.name.replace(location.origin, ''),
      initiatorType: e.initiatorType,
      encodedBodySize: e.encodedBodySize,
      decodedBodySize: e.decodedBodySize,
      transferSize: e.transferSize,
      duration: Math.round(e.duration),
    }));
    return {
      title,
      metaDesc,
      textLen: bodyText.length,
      textHead: bodyText.slice(0, 120).replace(/\s+/g, ' '),
      hasBoundary,
      has404,
      hasLoading,
      resources,
    };
  });

  const shot = `${OUT_SHOTS}/eng-${r.slug}.png`;
  await page.screenshot({ path: shot });

  const errors = logs.filter((l) => l.type === 'error' || l.type === 'pageerror');
  const warnings = logs.filter((l) => l.type === 'warning');

  results.push({
    slug: r.slug,
    path: r.path,
    status,
    respErr,
    title: info.title,
    metaDesc: info.metaDesc,
    textLen: info.textLen,
    textHead: info.textHead,
    hasBoundary: info.hasBoundary,
    has404: info.has404,
    stillLoading: info.hasLoading,
    errorCount: errors.length,
    warningCount: warnings.length,
    errors,
    warnings,
    shot: shot.replace(OUT_SHOTS + '/', 'shots/'),
    resources: RESOURCE_TRACK.has(r.slug) ? info.resources : undefined,
  });
  console.log(
    JSON.stringify({
      slug: r.slug,
      status,
      errors: errors.length,
      warnings: warnings.length,
      boundary: info.hasBoundary,
      loading: info.hasLoading,
      textLen: info.textLen,
      title: info.title,
    })
  );
}

// 404 route check
const logs404 = makeCollector();
let status404 = null;
try {
  const resp = await page.goto(BASE + '/eng-nonexistent-route-xyz', { waitUntil: 'commit' });
  status404 = resp ? resp.status() : null;
} catch (e) {
  logs404.push({ type: 'pageerror', text: String(e), loc: '' });
}
await page.waitForTimeout(5000);
const info404 = await page.evaluate(() => {
  const bodyText = document.body ? document.body.innerText : '';
  return {
    title: document.title,
    metaDesc: document.querySelector('meta[name="description"]')?.getAttribute('content') ?? null,
    textLen: bodyText.length,
    has404: /404 \/ NOT FOUND/.test(bodyText),
    textHead: bodyText.slice(0, 120).replace(/\s+/g, ' '),
  };
});
results.push({
  slug: 'notfound-route',
  path: '/eng-nonexistent-route-xyz',
  status: status404,
  title: info404.title,
  metaDesc: info404.metaDesc,
  textLen: info404.textLen,
  has404: info404.has404,
  textHead: info404.textHead,
  errorCount: logs404.filter((l) => l.type !== 'warning').length,
  warningCount: logs404.filter((l) => l.type === 'warning').length,
  errors: logs404.filter((l) => l.type !== 'warning'),
  warnings: logs404.filter((l) => l.type === 'warning'),
  shot: 'shots/eng-notfound-route.png',
});
await page.screenshot({ path: `${OUT_SHOTS}/eng-notfound-route.png` });
console.log(JSON.stringify({ slug: 'notfound-route', status: status404, ...info404 }));

fs.writeFileSync(OUT_JSON, JSON.stringify(results, null, 2));
await browser.close();
console.log('DONE ->', OUT_JSON);
