// Performance budget: fail CI when the app shell or WebLLM chunk grows wild.
// WebLLM stays in its own lazy chunk (vite.config.ts manualChunks); this only
// guards the regression, it does not lower the intentional 7000 limit.
import { readdirSync, statSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const outDir = process.argv[2] || 'dist';
const dist = join(outDir, 'assets');
const BUDGETS = {
  entryJsKb: 900,
  entryCssKb: 350,
  webLlmChunkMb: 30,
  lazyJsKb: 700,            // 单个普通懒加载 JS 上限（豁免名单除外）
  totalNonExemptJsKb: 5120, // 豁免名单之外 JS 总量软上限
  totalCssKb: 1024,
};
// 有意懒加载的重块：不计入普通懒加载块上限与豁免外 JS 总量。
const EXEMPT_CHUNKS = ['web-llm', 'fullSearchIndex'];
const isExempt = (name) => EXEMPT_CHUNKS.some((tag) => name.includes(tag));

if (!existsSync(dist)) {
  console.error('check-budget: missing build assets', dist);
  process.exit(1);
}
const files = readdirSync(dist).map((f) => ({ f, size: statSync(join(dist, f)).size }));
const js = files.filter((x) => x.f.endsWith('.js'));
const css = files.filter((x) => x.f.endsWith('.css'));
const webllm = files.filter((x) => x.f.includes('web-llm'));
const nonExemptJs = js.filter((x) => !isExempt(x.f));
const html = readFileSync(join(outDir, 'index.html'), 'utf8');
const entryNames = new Set(Array.from(html.matchAll(/<script\b[^>]*\bsrc=["'][^"']*?assets\/([^/"']+\.js)["']/gi), m => m[1]));
const entryJs = js.filter(x => entryNames.has(x.f));
const lazyJs = nonExemptJs.filter(x => !entryNames.has(x.f));
const kb = (b) => Math.round(b / 1024);

let failed = false;

// 既有：入口 JS 上限。
// An unrelated larger WebLLM chunk must never hide a growing entry.
const biggestJs = entryJs.sort((a, b) => b.size - a.size)[0];
if (!biggestJs || entryJs.length !== entryNames.size) {
  console.error('budget fail: missing entry script');
  failed = true;
}
if (biggestJs && biggestJs.size > BUDGETS.entryJsKb * 1024) {
  console.error(`budget fail: entry ${biggestJs.f} ${kb(biggestJs.size)}KB > ${BUDGETS.entryJsKb}KB`);
  failed = true;
}

// 既有：单个 CSS 上限（保留，WG5-014 只在其之上追加总量门禁，不撤掉原有守卫）。
const biggestCss = [...css].sort((a, b) => b.size - a.size)[0];
if (biggestCss && kb(biggestCss.size) > BUDGETS.entryCssKb) {
  console.error(`budget fail: css ${biggestCss.f} ${kb(biggestCss.size)}KB > ${BUDGETS.entryCssKb}KB`);
  failed = true;
}

// 新增：单个普通懒加载 JS 上限（豁免名单除外）。
const biggestLazy = lazyJs.sort((a, b) => b.size - a.size)[0];
if (biggestLazy && kb(biggestLazy.size) > BUDGETS.lazyJsKb) {
  console.error(`budget fail: lazy ${biggestLazy.f} ${kb(biggestLazy.size)}KB > ${BUDGETS.lazyJsKb}KB`);
  failed = true;
}

// 新增：豁免名单之外 JS / CSS 总量软上限。
const totalNonExemptJs = nonExemptJs.reduce((acc, x) => acc + x.size, 0);
if (kb(totalNonExemptJs) > BUDGETS.totalNonExemptJsKb) {
  console.error(`budget fail: non-exempt JS total ${kb(totalNonExemptJs)}KB > ${BUDGETS.totalNonExemptJsKb}KB`);
  failed = true;
}

const totalCss = css.reduce((acc, x) => acc + x.size, 0);
if (kb(totalCss) > BUDGETS.totalCssKb) {
  console.error(`budget fail: css total ${kb(totalCss)}KB > ${BUDGETS.totalCssKb}KB`);
  failed = true;
}
for (const c of webllm) {
  if (c.size > BUDGETS.webLlmChunkMb * 1024 * 1024) {
    console.error(`budget fail: ${c.f} exceeds ${BUDGETS.webLlmChunkMb}MB`);
    failed = true;
  }
}
console.log(`check-budget: js=${js.length} css=${css.length} nonExemptJs=${kb(totalNonExemptJs)}KB lazyMax=${biggestLazy ? kb(biggestLazy.size) : 0}KB webllm=${webllm.length} failed=${failed}`);
process.exit(failed ? 1 : 0);
