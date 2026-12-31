// 权重缓存冒烟测试：证明「刷新一次不会重新下载权重」这件事真的成立。
//
// 做法：把站点模型运行时打包成 ESM，在一个假域名（https://local.test）上由
// Playwright 拦截请求，直接喂仓库里真实的 .npz。浏览器是真实 Chromium，
// IndexedDB 也是真的，只是没有 HTTP 服务器。
//
// 用法：node scripts/weights-cache-smoke.mjs
//   BROWSER_PATH=/path/to/chrome 可指定浏览器；默认找 Edge / Chrome。
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as esbuild from 'esbuild';
import { chromium } from 'playwright-core';

const ORIGIN = 'https://local.test';
const SINGLE_MODEL = 'nyaumae-gpt-storyteller-0.94m';
const SINGLE_PATH = `public/models/nyaumae-gpt/${SINGLE_MODEL}.npz`;
const SPLIT_PATH = 'public/models/nyaumae-charlstm/nyaumae-charlstm-0.56m.npz';

function findBrowser() {
  if (process.env.BROWSER_PATH) return process.env.BROWSER_PATH;
  const candidates = [
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ];
  const found = candidates.find((candidate) => existsSync(candidate));
  if (!found) throw new Error('找不到 Chromium 系浏览器，请用 BROWSER_PATH 指定。');
  return found;
}

async function bundle(entryPoints) {
  const result = await esbuild.build({
    entryPoints,
    bundle: true,
    format: 'esm',
    write: false,
    // write:false 时不落盘，这里只是为了满足 esbuild 对多入口的要求。
    outdir: 'out',
    define: {
      'import.meta.env.BASE_URL': '"/"',
      'import.meta.env.DEV': 'false',
      'import.meta.env.PROD': 'true',
      'import.meta.env.MODE': '"production"',
    },
  });
  return new Map(result.outputFiles.map((file) => [file.path.split(/[\\/]/).pop(), file.text]));
}

const bundles = await bundle(['src/conversation/siteModels.ts', 'src/conversation/modelStore.ts']);
const storeSource = bundles.get('modelStore.js');
const siteModelsSource = bundles.get('siteModels.js');
const singleWeights = readFileSync(SINGLE_PATH);
const splitWeights = readFileSync(SPLIT_PATH);
const splitShardSize = 700_000;
const splitShards = [
  splitWeights.subarray(0, splitShardSize),
  splitWeights.subarray(splitShardSize, splitShardSize * 2),
  splitWeights.subarray(splitShardSize * 2),
];
const splitDigest = createHash('sha256').update(splitWeights).digest('hex');

const browser = await chromium.launch({ executablePath: findBrowser(), headless: true });
const context = await browser.newContext();
await context.route('**/*', (route) => {
  const { pathname } = new URL(route.request().url());
  if (pathname === '/') {
    return route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: '<!doctype html><meta charset="utf-8"><title>weights</title>' });
  }
  if (pathname === '/siteModels.js') {
    return route.fulfill({ status: 200, contentType: 'text/javascript; charset=utf-8', body: siteModelsSource });
  }
  if (pathname === '/modelStore.js') {
    return route.fulfill({ status: 200, contentType: 'text/javascript; charset=utf-8', body: storeSource });
  }
  if (pathname === `/models/nyaumae-gpt/${SINGLE_MODEL}.npz`) {
    return route.fulfill({ status: 200, contentType: 'application/octet-stream', body: singleWeights });
  }
  const shard = /^\/split\/part(\d)$/.exec(pathname);
  if (shard && splitShards[Number(shard[1])]) {
    return route.fulfill({ status: 200, contentType: 'application/octet-stream', body: splitShards[Number(shard[1])] });
  }
  return route.fulfill({ status: 404, body: 'not found' });
});

const page = await context.newPage();
const failures = [];
page.on('pageerror', (error) => console.log('[pageerror]', error.message));
await page.goto(`${ORIGIN}/`);

let weightRequests = [];
page.on('request', (request) => {
  if (request.url().includes('/models/')) weightRequests.push(request.url());
});

const check = (name, ok, detail) => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures.push(name);
};

const loadSiteModel = () => page.evaluate(async (model) => {
  const site = await import('/siteModels.js');
  const stages = [];
  const started = performance.now();
  const loaded = await site.loadSiteModel(model, (stage) => stages.push(stage));
  // WG6-S01：这里必须用贪心解码（temperature ≤ 0.01 → argmax）。
  // 之前写的是 0.7，`nyauGptRuntime.sample` 在该温度下走 Math.random 采样，
  // 于是下面「刷新后结果一致」这条断言是在比较两次随机抽样 —— 只要两次抽样
  // 不巧不同，冒烟就会误报失败，而缓存本身并没有问题。
  const text = await loaded.generate('夏', { maxChars: 12, temperature: 0 });
  return { stages, ms: Math.round(performance.now() - started), sample: text, cache: await site.siteModelCacheInfo(model) };
}, SINGLE_MODEL);

weightRequests = [];
const firstLoad = await loadSiteModel();
const firstRequests = weightRequests.length;
await page.reload();
weightRequests = [];
const secondLoad = await loadSiteModel();
check('首次加载走网络取权重', firstRequests === 1, `请求 ${firstRequests} 次`);
check('首次解析成功并出字', firstLoad.stages.includes('ready') && firstLoad.sample.length > 0, `${firstLoad.ms} ms`);
check('刷新后不再请求权重文件', weightRequests.length === 0, `请求 ${weightRequests.length} 次`);
check('刷新后照样出字且结果一致（贪心解码，确定性）', secondLoad.sample === firstLoad.sample, `${secondLoad.ms} ms`);
check('刷新后本机存储标记完整', secondLoad.cache?.complete === true && secondLoad.cache.cachedBytes === singleWeights.length);

const splitUrls = [0, 1, 2].map((index) => `${ORIGIN}/split/part${index}`);
const readSplit = () => page.evaluate(async ({ urls, bytes }) => {
  const store = await import('/modelStore.js');
  const result = await store.readModelWeights({ urls, expectedBytes: bytes });
  const digest = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', result.buffer)))
    .map((byte) => byte.toString(16).padStart(2, '0')).join('');
  return { length: result.buffer.byteLength, downloadedBytes: result.downloadedBytes, digest };
}, { urls: splitUrls, bytes: splitWeights.length });

const firstSplit = await readSplit();
await page.reload();
const secondSplit = await readSplit();
const dropped = await page.evaluate(async ({ origin }) => {
  const db = await new Promise((resolve, reject) => {
    const request = indexedDB.open('nyaumae-weights');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  const keys = await new Promise((resolve, reject) => {
    const request = db.transaction('shards', 'readonly').objectStore('shards').getAllKeys();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  // 删掉第 2 片，模拟「上次下到一半断在这里」。
  const target = keys.find((key) => String(key).includes(origin) && String(key).endsWith('#1'));
  await new Promise((resolve, reject) => {
    const tx = db.transaction('shards', 'readwrite');
    tx.objectStore('shards').delete(target);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
  return Boolean(target);
}, { origin: ORIGIN });
await page.reload();
const thirdSplit = await readSplit();

check('三片拼回完整权重', firstSplit.length === splitWeights.length && firstSplit.digest === splitDigest);
check('刷新后三片全部命中', secondSplit.downloadedBytes === 0 && secondSplit.digest === splitDigest);
check('缺片时只补那一片', dropped && thirdSplit.downloadedBytes === splitShards[1].length,
  `补了 ${thirdSplit.downloadedBytes} 字节`);
check('补完内容仍然一致', thirdSplit.digest === splitDigest && thirdSplit.length === splitWeights.length);

await browser.close();

if (failures.length) {
  console.log(`\n${failures.length} 项未通过。`);
  process.exit(1);
}
console.log('\n全部通过。');