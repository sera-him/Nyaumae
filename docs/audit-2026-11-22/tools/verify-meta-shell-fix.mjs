// Verification for P2-1 / P2-2 / P2-3 / P2-4 / ENG-04 / ENG-08 (shell & metadata cluster).
// Run: node "E:\app\docs\audit-2026-11-22\tools\verify-meta-shell-fix.mjs"
import { chromium } from 'playwright-core';
import fs from 'node:fs';

const BASE = 'http://127.0.0.1:5173';
const SHOT_DIR = 'E:\\app\\docs\\audit-2026-11-22\\after-fix';
fs.mkdirSync(SHOT_DIR, { recursive: true });

const CJK_RE = /[　-〿㐀-䶿一-鿿＀-￯]/;

const browser = await chromium.launch({
  channel: 'msedge',
  headless: true,
  args: ['--no-proxy-server'],
});

async function openPage(path, { locale } = {}) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const consoleMsgs = [];
  page.on('console', (msg) => {
    if (msg.type() === 'warning' || msg.type() === 'error') consoleMsgs.push(`[${msg.type()}] ${msg.text()}`);
  });
  const pageErrors = [];
  page.on('pageerror', (err) => pageErrors.push(String(err)));

  await page.goto(BASE + '/', { waitUntil: 'commit' });
  await page.waitForTimeout(300);
  await page.evaluate((loc) => {
    if (loc === 'en') localStorage.setItem('nc:locale:v1', JSON.stringify('en'));
    else localStorage.removeItem('nc:locale:v1');
  }, locale ?? 'zh-CN');

  await page.goto(BASE + path, { waitUntil: 'commit' });
  await page.waitForTimeout(4000);

  const meta = await page.evaluate(() => ({
    title: document.title,
    robots: document.querySelector('meta[name="robots"]')?.getAttribute('content') ?? null,
    desc: document.querySelector('meta[name="description"]')?.getAttribute('content') ?? null,
    bodyText: document.body.innerText,
    stateTitle: document.querySelector('.aurora-state__copy h1')?.innerText ?? '',
    stateDesc: document.querySelector('.aurora-state__description')?.innerText ?? '',
    heroPreloads: [...document.head.querySelectorAll('link[rel="preload"][as="image"]')]
      .map((l) => l.getAttribute('href')),
  }));
  return { page, meta, consoleMsgs, pageErrors };
}

const results = [];
function record(id, pass, detail) {
  results.push({ id, pass, detail });
  console.log(`${pass ? 'PASS' : 'FAIL'} ${id} — ${detail}`);
}

// ── P2-3 / P2-4 / ENG-08: metadata (ZH default) ──────────────────────────────

const metaTargets = [
  {
    path: '/okcomputer',
    id: 'P2-3',
    expectTitle: '自我观察档案 — Neural Connection',
    expectRobots: 'index,follow',
    descIncludes: '46',
  },
  {
    path: '/playground/rules',
    id: 'P2-4-list',
    expectTitle: '游戏规则 — Neural Connection',
    expectRobots: 'index,follow',
    descIncludes: '规则',
  },
  {
    path: '/playground/rules/reach-finish',
    id: 'P2-4-detail',
    expectTitle: '到达终点｜游戏规则 — Neural Connection',
    expectRobots: 'index,follow',
    descIncludes: '规则',
  },
  {
    path: '/playground/rules/compound-chess',
    id: 'P2-4-detail-cross',
    expectTitle: '复合象棋｜游戏规则 — Neural Connection',
    expectRobots: 'index,follow',
    descIncludes: '规则',
  },
  {
    path: '/characters',
    id: 'ENG-08-characters',
    expectTitle: '角色档案 — Neural Connection',
    expectRobots: 'index,follow',
  },
  {
    path: '/codex',
    id: 'ENG-08-codex',
    expectTitle: '全站搜索 — Neural Connection',
    expectRobots: 'index,follow',
  },
];

for (const t of metaTargets) {
  const { page, meta } = await openPage(t.path);
  const titleOk = meta.title === t.expectTitle;
  const robotsOk = meta.robots === t.expectRobots;
  const descOk = !t.descIncludes || (meta.desc ?? '').includes(t.descIncludes);
  const noDup = !/Neural Connection — Neural Connection|角色档案｜角色档案/.test(meta.title);
  record(`${t.id} ${t.path}`, titleOk && robotsOk && descOk && noDup,
    `title=${JSON.stringify(meta.title)} robots=${meta.robots} desc=${JSON.stringify(meta.desc)}`);
  if (t.id === 'P2-3') await page.screenshot({ path: `${SHOT_DIR}\\P2-3-okcomputer-meta.png`, fullPage: false });
  if (t.id === 'P2-4-list') await page.screenshot({ path: `${SHOT_DIR}\\P2-4-rules-meta.png`, fullPage: false });
  await page.close();
}

// ── P2-2: preload only on home, no unused warning on sub-routes ──────────────

const sub = await openPage('/world/settings');
const heroOnSub = sub.meta.heroPreloads.filter((h) => h && h.includes('hero-bg'));
const unusedWarning = sub.consoleMsgs.find((m) => m.includes('preloaded using link preload but not used'));
record('P2-2 subroute preload', heroOnSub.length === 0 && !unusedWarning,
  `heroPreloads=${JSON.stringify(heroOnSub)} unusedWarning=${unusedWarning ? 'PRESENT' : 'none'} console=${JSON.stringify(sub.consoleMsgs)}`);
await sub.page.screenshot({ path: `${SHOT_DIR}\\P2-2-preload.png`, fullPage: false });
await sub.page.close();

const home = await openPage('/');
const heroOnHome = home.meta.heroPreloads.filter((h) => h && h.includes('hero-bg'));
const homeUnused = home.consoleMsgs.find((m) => m.includes('preloaded using link preload but not used'));
record('P2-2 home preload kept', heroOnHome.length === 2 && !homeUnused,
  `heroPreloads=${JSON.stringify(home.meta.heroPreloads)} unusedWarning=${homeUnused ? 'PRESENT' : 'none'}`);
await home.page.close();

// ── P2-1: 404 EN body must contain no Chinese ───────────────────────────────

const en404 = ['/this-does-not-exist', '/world/not-a-section', '/stories/not-a-story', '/stories/mia-world/chapters/99'];
let enShotTaken = false;
for (const path of en404) {
  const { page, meta, consoleMsgs, pageErrors } = await openPage(path, { locale: 'en' });
  const stateText = `${meta.stateTitle} ${meta.stateDesc}`;
  const cjk = CJK_RE.test(stateText);
  const descEn = /does not exist/i.test(meta.stateDesc);
  record(`P2-1 404 EN ${path}`, !cjk && descEn && pageErrors.length === 0,
    `stateTitle=${JSON.stringify(meta.stateTitle)} stateDesc=${JSON.stringify(meta.stateDesc)} cjk=${cjk} console=${JSON.stringify(consoleMsgs)} errors=${JSON.stringify(pageErrors)}`);
  if (!enShotTaken) {
    await page.screenshot({ path: `${SHOT_DIR}\\P2-1-404-en.png`, fullPage: false });
    enShotTaken = true;
  }
  await page.close();
}

// ── P2-1: 404 ZH copy unchanged ────────────────────────────────────────────

const zh404 = ['/this-does-not-exist', '/world/not-a-section'];
for (const path of zh404) {
  const { page, meta } = await openPage(path);
  const descZh = /中不存在这条内容路径|这条内容路径暂时不存在/.test(meta.stateDesc);
  const titleZh = /页面未找到|没有找到这个页面|世界领域未找到/.test(meta.stateTitle);
  record(`P2-1 404 ZH ${path}`, descZh && titleZh,
    `stateTitle=${JSON.stringify(meta.stateTitle)} stateDesc=${JSON.stringify(meta.stateDesc)}`);
  await page.close();
}

await browser.close();

const failed = results.filter((r) => !r.pass);
console.log(`\n=== ${results.length - failed.length}/${results.length} passed ===`);
if (failed.length) {
  console.log('FAILED:', failed.map((f) => f.id).join(', '));
  process.exit(1);
}
