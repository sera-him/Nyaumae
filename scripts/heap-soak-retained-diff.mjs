// WG6-L02: full V8 HeapProfiler snapshots across same-context SPA mount/unmount soak of OpenWorld,
// computing exact dominator-tree retained sizes, cross-snapshot object-ID retained deltas and retainer paths.
// Run: node --max-old-space-size=6144 scripts/heap-soak-retained-diff.mjs

import { preview } from 'vite';
import { chromium } from 'playwright-core';
import { parseHeapSnapshot, computeDominatorsAndRetained, retainerPathToRoot } from './lib/heap-dominator.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import net from 'node:net';

async function freePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.once('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

function analyzeSnapshot(raw, label) {
  const parsed = parseHeapSnapshot(raw);
  const dom = computeDominatorsAndRetained(parsed);
  const selfByKind = new Map();
  const retByKind = new Map();
  const cntByKind = new Map();
  let detachedCount = 0, detachedSelf = 0, detachedRet = 0;
  for (let i = 0; i < parsed.nodeCount; i += 1) {
    if (dom.idom[i] === -1) continue; // unreachable (already GC'd, snapshot shouldn't include, keep guard)
    const kind = `${parsed.types[i]}:${parsed.names[i]}`;
    selfByKind.set(kind, (selfByKind.get(kind) || 0) + parsed.selfSize[i]);
    retByKind.set(kind, (retByKind.get(kind) || 0) + dom.retainedSize[i]);
    cntByKind.set(kind, (cntByKind.get(kind) || 0) + 1);
    if (parsed.names[i].includes('Detached')) {
      detachedCount += 1;
      detachedSelf += parsed.selfSize[i];
    }
  }
  // Retained bytes attributable per ID for exact object tracking across snapshots
  const byId = new Map();
  for (let i = 0; i < parsed.nodeCount; i += 1) {
    if (dom.idom[i] === -1) continue;
    byId.set(parsed.nodeIds[i], { self: parsed.selfSize[i], ret: dom.retainedSize[i], index: i, name: parsed.names[i], type: parsed.types[i] });
  }
  return {
    label, rawBytes: raw.length, totalNodes: parsed.nodeCount, totalSelf: parsed.selfSize.reduce((a, b) => a + b, 0),
    reachableCount: dom.reachableCount, rootRetained: dom.retainedSize[dom.rpo[0]],
    detachedCount, detachedSelf, detachedRet,
    selfByKind, retByKind, cntByKind, byId, parsed, dom,
  };
}

function kindDeltas(cur, prev) {
  const keys = new Set([...cur.selfByKind.keys(), ...prev.selfByKind.keys()]);
  const out = [];
  for (const k of keys) {
    out.push({
      kind: k,
      dCount: (cur.cntByKind.get(k) || 0) - (prev.cntByKind.get(k) || 0),
      dSelf: (cur.selfByKind.get(k) || 0) - (prev.selfByKind.get(k) || 0),
      dRetSum: (cur.retByKind.get(k) || 0) - (prev.retByKind.get(k) || 0),
    });
  }
  return out;
}

function topBy(arr, field, n = 12) {
  return arr.slice().sort((a, b) => b[field] - a[field]).slice(0, n);
}

const port = await freePort();
const server = await preview({ build: { outDir: process.argv[2] || 'dist' }, preview: { host: '127.0.0.1', port, open: false, strictPort: true }, logLevel: 'error' });
let browser;
const report = { startedAt: new Date().toISOString(), snapshots: [], diffs: [], retainerSamples: [], pageErrors: [] };
try {
  const base = server.resolvedUrls.local[0];
  browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--enable-unsafe-swiftshader', '--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.setDefaultTimeout(120000);
  page.on('pageerror', (e) => { report.pageErrors.push(e.message); console.log('PAGEERROR', e.message); });

  const cdp = await page.context().newCDPSession(page);
  await cdp.send('HeapProfiler.enable');
  await cdp.send('HeapProfiler.collectGarbage');

  mkdirSync('tmp/memory', { recursive: true });

  async function snap(label) {
    await cdp.send('HeapProfiler.collectGarbage');
    await new Promise((r) => setTimeout(r, 400));
    await cdp.send('HeapProfiler.collectGarbage');
    const chunks = [];
    const onChunk = (ev) => chunks.push(ev.chunk);
    cdp.on('HeapProfiler.addHeapSnapshotChunk', onChunk);
    await cdp.send('HeapProfiler.takeHeapSnapshot', { reportProgress: false, captureNumericValue: false, includeObjectsCollectedByMajorGC: false });
    cdp.off('HeapProfiler.addHeapSnapshotChunk', onChunk);
    const raw = chunks.join('');
    writeFileSync(`tmp/memory/${label}.heapsnapshot`, raw, 'utf8');
    const domInfo = await page.evaluate(() => ({ pathname: location.pathname, canvases: document.querySelectorAll('canvas').length, domNodes: document.getElementsByTagName('*').length }));
    const analyzed = analyzeSnapshot(raw, label);
    const summary = {
      label, domInfo, rawBytes: analyzed.rawBytes, totalNodes: analyzed.totalNodes,
      totalSelfMB: Number((analyzed.totalSelf / 1048576).toFixed(3)),
      reachableCount: analyzed.reachableCount,
      rootRetainedMB: Number((analyzed.rootRetained / 1048576).toFixed(3)),
      detachedCount: analyzed.detachedCount,
      detachedSelfMB: Number((analyzed.detachedSelf / 1048576).toFixed(4)),
    };
    console.log('SNAP', JSON.stringify(summary));
    report.snapshots.push(summary);
    // Earlier snapshots need only aggregate counters and the first leave's ID map.
    // Each graph otherwise keeps millions of adjacency lists alive.
    if (label !== 'L4-leave-cycle4') {
      delete analyzed.parsed;
      delete analyzed.dom;
      if (label !== 'L1-leave-cycle1') delete analyzed.byId;
    }
    return analyzed;
  }

  async function spaGo(pathnameAndSearch) {
    await page.evaluate((target) => {
      window.history.pushState({}, '', target);
      window.dispatchEvent(new PopStateEvent('popstate', { state: window.history.state }));
    }, pathnameAndSearch);
  }

  // Baseline: neutral route before OpenWorld ever loaded in this document.
  await page.goto(`${base}`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2000);
  const snaps = [];
  snaps.push(await snap('S0-baseline'));

  const panelIds = ['world:calculators', 'world:classes', 'world:settings', 'characters:miia', 'stories:fox-penguin', 'other:api-docs'];

  for (let cycle = 1; cycle <= 4; cycle += 1) {
    await spaGo(`/open-world?localScene=1&verify=heap${cycle}`);
    await page.waitForFunction(() => window.__openWorldTest && window.__openWorldTest.snapshot().phase !== undefined, { timeout: 120000 });
    await page.evaluate(() => window.__openWorldTest.startNew());
    await page.waitForTimeout(700);
    for (const id of panelIds) {
      await page.evaluate((pid) => window.__openWorldTest.open(pid), id);
      await page.waitForTimeout(80);
      await page.evaluate(() => window.__openWorldTest.closePanel());
    }
    if (cycle % 2 === 0) {
      await page.evaluate(() => window.__openWorldTest.travel('world:city-donghai-port'));
    } else {
      await page.evaluate(() => window.__openWorldTest.travel('world:calculators'));
    }
    await page.waitForTimeout(1200);
    await spaGo('/');
    await page.waitForFunction(() => !window.__openWorldTest && !window.__openWorldProbe && location.pathname === '/', { timeout: 60000 });
    await page.waitForTimeout(1200);
    snaps.push(await snap(`L${cycle}-leave-cycle${cycle}`));
  }

  // Compute consecutive diffs among leave snapshots (L1..L4), avoiding first-load module cache noise from L1-S0.
  for (let i = 2; i < snaps.length; i += 1) {
    const prev = snaps[i - 1], cur = snaps[i];
    const ds = kindDeltas(cur, prev);
    report.diffs.push({
      pair: `${prev.label} -> ${cur.label}`,
      totalNodesDelta: cur.totalNodes - prev.totalNodes,
      totalSelfDeltaBytes: cur.totalSelf - prev.totalSelf,
      rootRetainedDeltaBytes: cur.rootRetained - prev.rootRetained,
      detachedCountDelta: cur.detachedCount - prev.detachedCount,
      topKindSelfDelta: topBy(ds, 'dSelf', 10),
      topKindRetSumDelta: topBy(ds, 'dRetSum', 10),
    });
  }

  // Surviving object IDs common to all four leave snapshots L1..L4 (exact retained growth on same objects).
  const l1 = snaps[1], l4 = snaps[snaps.length - 1];
  let commonIds = 0;
  const grown = [];
  for (const [id, v1] of l1.byId) {
    const v4 = l4.byId.get(id);
    if (!v4) continue;
    commonIds += 1;
    const dSelf = v4.self - v1.self;
    const dRet = v4.ret - v1.ret;
    if (dRet > 4096 || dSelf > 1024) {
      grown.push({ id, name: v4.name, type: v4.type, selfL1: v1.self, selfL4: v4.self, dSelf, retL1: v1.ret, retL4: v4.ret, dRet });
    }
  }
  grown.sort((a, b) => b.dRet - a.dRet);
  report.survivingAcrossAllLeaves = {
    commonObjectIds: commonIds,
    grownCountOver4KBRetained: grown.length,
    topSurvivingRetainedGrowth: grown.slice(0, 20),
  };

  for (const item of grown.slice(0, 12)) {
    const info = l4.byId.get(item.id);
    const path = retainerPathToRoot(l4.parsed, info.index).map((s) => `${l4.parsed.types[s.index]}:${s.name}`);
    report.retainerSamples.push({ id: item.id, name: item.name, dRet: item.dRet, pathFromRoot: path.slice(0, 30) });
  }

  // Also THREE / WebGL geometry/material/texture specific counts per leave snapshot
  report.threeCounters = snaps.slice(1).map((s) => {
    const pick = (substr) => {
      let c = 0;
      for (const [k, v] of s.cntByKind) if (k.includes(substr)) c += v;
      return c;
    };
    return {
      label: s.label,
      WebGLTexture: s.cntByKind.get('native:WebGLTexture') || 0,
      WebGLBuffer: s.cntByKind.get('native:WebGLBuffer') || 0,
      WebGLContext: s.cntByKind.get('native:WebGL2RenderingContext') || 0,
      Mesh: pick('Mesh'), Geometry: pick('Geometry'), Material: pick('Material'), Texture: pick('Texture'),
      InstancedMesh: pick('InstancedMesh'), WebGLRenderer: pick('WebGLRenderer'),
    };
  });

  assert.deepEqual(report.pageErrors, [], 'no browser page errors during heap soak');
  report.finishedAt = new Date().toISOString();
  // Strip heavy Maps/parsed from report (report only plain summary fields pushed into report already).
  writeFileSync('tmp/memory/heap-retained-diff-summary.json', JSON.stringify(report, null, 2));

  const md = [
    '# WG6-L02 完整堆快照 retained-diff 摘要（本地验收，非部署）', '',
    `生成时间：${report.finishedAt}；浏览器：Edge headless + CDP HeapProfiler.collectGarbage / takeHeapSnapshot；retained 采用可达图强边支配树计算，弱引用不计保持。`, '',
    '## 快照序列（每次均在回到 `/` 且 `stopOpenWorld` 删除测试钩子、卸载 OpenWorld 之后强制两次 GC 后采样）', '',
    '| 快照 | 路径 | canvas 数 | 可达节点数 | 自身字节合计 MiB | Detached 节点数 |',
    '|---|---|---:|---:|---:|---:|',
    ...report.snapshots.map((s) => `| ${s.label} | ${s.domInfo.pathname} | ${s.domInfo.canvases} | ${s.reachableCount} | ${s.totalSelfMB} | ${s.detachedCount} |`),
    '', '## 相邻离开态差值（避开首次懒加载模块缓存 L1-S0）', '',
    ...report.diffs.map((d) => `- ${d.pair}：节点数 ${d.totalNodesDelta >= 0 ? '+' : ''}${d.totalNodesDelta}，self_size ${(d.totalSelfDeltaBytes / 1048576).toFixed(3)} MiB，根 retained 差 ${(d.rootRetainedDeltaBytes / 1048576).toFixed(3)} MiB，Detached 增量 ${d.detachedCountDelta}。`),
    '', `## L1 与 L4 共同存活对象 ID：${commonIds} 个；retained 增量超过 4KB 的对象 ${grown.length} 个`, '',
    ...report.retainerSamples.slice(0, 6).map((r) => `- 对象 id=${r.id} (${r.name}) retained 增量 ${(r.dRet / 1024).toFixed(1)} KiB，根引用链：${r.pathFromRoot.join(' → ')}`),
    '', '详细逐类差值与 THREE 计数见 `tmp/memory/heap-retained-diff-summary.json`，完整快照文件保存在 `tmp/memory/*.heapsnapshot`（不入 public）。',
  ];
  writeFileSync('docs/堆快照retained-diff摘要.md', md.join('\n'));
  console.log('Heap retained-diff soak completed and written.');
} finally {
  await browser?.close().catch(() => {});
  server.httpServer.closeAllConnections();
  server.httpServer.close();
}
