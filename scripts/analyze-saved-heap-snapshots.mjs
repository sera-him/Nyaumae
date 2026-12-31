// Re-analyze saved .heapsnapshot files with exact dominator retained sizes and cross-snapshot object-ID retained deltas.
import fs from 'node:fs';
import { parseHeapSnapshot, computeDominatorsAndRetained, retainerPathToRoot } from './lib/heap-dominator.mjs';
import assert from 'node:assert/strict';

const labels = ['S0-baseline', 'L1-leave-cycle1', 'L2-leave-cycle2', 'L3-leave-cycle3', 'L4-leave-cycle4'];
const summaries = [];
const compact = [];
let lastGraphInfo = null;

for (const label of labels) {
  const raw = fs.readFileSync(`tmp/memory/${label}.heapsnapshot`, 'utf8');
  const parsed = parseHeapSnapshot(raw);
  const r = computeDominatorsAndRetained(parsed);
  const rootRetSum = r.retainedSize[parsed.rootIndex];
  const totalSelfSum = parsed.selfSize.reduce((a, b) => a + b, 0);
  const selfByKind = new Map(), retByKind = new Map(), cntByKind = new Map();
  let detachedCount = 0, detachedSelf = 0;
  const byId = new Map();
  for (let i = 0; i < parsed.nodeCount; i += 1) {
    if (r.idom[i] === -1) continue;
    const kind = `${parsed.types[i]}:${parsed.names[i]}`;
    selfByKind.set(kind, (selfByKind.get(kind) || 0) + parsed.selfSize[i]);
    retByKind.set(kind, (retByKind.get(kind) || 0) + r.retainedSize[i]);
    cntByKind.set(kind, (cntByKind.get(kind) || 0) + 1);
    if (parsed.names[i].includes('Detached')) { detachedCount += 1; detachedSelf += parsed.selfSize[i]; }
    byId.set(parsed.nodeIds[i], { self: parsed.selfSize[i], ret: r.retainedSize[i], name: parsed.names[i], type: parsed.types[i] });
  }
  // Find specific THREE classes/constructors by name patterns
  const threeStats = {};
  for (const term of ['Mesh', 'BufferGeometry', 'Geometry', 'Material', 'Texture', 'WebGLRenderer', 'Scene', 'Group', 'WebGLTexture', 'WebGLBuffer']) {
    let c = 0, retSum = 0;
    for (const [k, v] of cntByKind) if (k === 'object:' + term || k === 'native:' + term || k.endsWith(':' + term)) { c += v; retSum += retByKind.get(k) || 0; }
    threeStats[term] = { count: c, retainedSumBytes: retSum };
  }
  summaries.push({
    label, rootIndex: parsed.rootIndex, totalNodes: parsed.nodeCount, reachableNodes: r.reachableCount,
    totalSelfMB: +(totalSelfSum / 1048576).toFixed(3), rootRetainedMB: +(rootRetSum / 1048576).toFixed(3),
    unreachableAfterRoot: parsed.nodeCount - r.reachableCount, detachedCount, detachedSelfBytes: detachedSelf, threeStats,
  });
  compact.push({ label, selfByKind, retByKind, cntByKind, byId, totalSelf: totalSelfSum, rootRet: rootRetSum, detachedCount });
  if (label === 'L4-leave-cycle4') lastGraphInfo = { parsed, r };
  console.log('analyzed', label, summaries[summaries.length - 1]);
}

function kindDiff(cur, prev) {
  const keys = new Set([...cur.selfByKind.keys(), ...prev.selfByKind.keys()]);
  const arr = [];
  for (const k of keys) arr.push({
    kind: k,
    dCount: (cur.cntByKind.get(k) || 0) - (prev.cntByKind.get(k) || 0),
    dSelf: (cur.selfByKind.get(k) || 0) - (prev.selfByKind.get(k) || 0),
    dRetSum: (cur.retByKind.get(k) || 0) - (prev.retByKind.get(k) || 0),
  });
  return arr;
}

const diffs = [];
for (let i = 2; i < compact.length; i += 1) {
  const prev = compact[i - 1], cur = compact[i];
  const ds = kindDiff(cur, prev);
  const appOnly = ds.filter((d) => !/system \/|heap number|code:|synthetic:\(/.test(d.kind) && d.kind !== 'string:' && !d.kind.startsWith('string:'));
  diffs.push({
    pair: `${prev.label} -> ${cur.label}`,
    dTotalSelfBytes: cur.totalSelf - prev.totalSelf,
    dRootRetainedBytes: cur.rootRet - prev.rootRet,
    dDetachedCount: cur.detachedCount - prev.detachedCount,
    topAppSelfDelta: appOnly.slice().sort((a, b) => b.dSelf - a.dSelf).slice(0, 12),
    topRetSumDelta: appOnly.slice().sort((a, b) => b.dRetSum - a.dRetSum).slice(0, 12),
  });
}

const l1 = compact[1], l4 = compact[compact.length - 1];
const grown = [];
let common = 0;
for (const [id, v1] of l1.byId) {
  const v4 = l4.byId.get(id);
  if (!v4) continue;
  common += 1;
  const dSelf = v4.self - v1.self, dRet = v4.ret - v1.ret;
  if (dRet > 8192) grown.push({ id, name: v4.name, type: v4.type, selfL1: v1.self, selfL4: v4.self, dSelf, retL1: v1.ret, retL4: v4.ret, dRet });
}
grown.sort((a, b) => b.dRet - a.dRet);

const retainerSamples = grown.slice(0, 12).map((it) => {
  const info = l4.byId.get(it.id);
  // Find node index by walking parsed nodes matching id? byId only stored name/type/self/ret, so use helper byId map index lookup:
  return { ...it };
});
// Re-map id to index for path lookup efficiently
const idToIndex = new Map();
for (let i = 0; i < lastGraphInfo.parsed.nodeCount; i += 1) idToIndex.set(lastGraphInfo.parsed.nodeIds[i], i);
const paths = grown.slice(0, 12).map((it) => {
  const idx = idToIndex.get(it.id);
  const steps = retainerPathToRoot(lastGraphInfo.parsed, idx).map((s) => `${lastGraphInfo.parsed.types[s.index]}:${s.name}`);
  return { id: it.id, name: it.name, dRetBytes: it.dRet, pathFromRoot: steps.slice(0, 25) };
});

const report = {
  generatedAt: new Date().toISOString(),
  algorithm: 'V8 strong-edge graph from GC root id=1; Cooper-Harvey-Kennedy dominator tree; retained size = sum of self_size in dominator subtree; weak edges excluded.',
  snapshots: summaries,
  diffs,
  survivingAcrossAllFourLeaves: { commonObjectIds: common, objectsGrownOver8KiBRetained: grown.length, topRetainedGrowth: grown.slice(0, 20) },
  retainerPathsForTopGrowth: paths,
  l1ToL4Totals: {
    dTotalSelfBytes: l4.totalSelf - l1.totalSelf,
    dRootRetainedBytes: l4.rootRet - l1.rootRet,
  },
};

fs.writeFileSync('tmp/memory/heap-retained-diff-summary.json', JSON.stringify(report, null, 2));

const md = [
  '# WG6-L02 完整堆快照 retained-diff 摘要（本地验收）', '',
  `生成时间：${report.generatedAt}。浏览器为 Edge headless，每轮在返回首页「/」、OpenWorld 已卸载（stopOpenWorld 删除测试钩子）后执行两次 HeapProfiler.collectGarbage 再导出完整 .heapsnapshot（未裁剪对象），用真实 GC 根 id=1 和强边支配树计算精确 retained 字节（弱引用不计保持）。`, '',
  '## 一、五份快照（S0 基线 + 4 轮离开态，满足 3+1 协议并加 1 轮）', '',
  '| 快照 | 根索引 | 快照节点数 | 从 GC 根可达节点 | self_size 合计 MiB | 根 retained MiB | Detached 节点数 |',
  '|---|---:|---:|---:|---:|---:|---:|',
  ...summaries.map((s) => `| ${s.label} | ${s.rootIndex} | ${s.totalNodes} | ${s.reachableNodes} | ${s.totalSelfMB} | ${s.rootRetainedMB} | ${s.detachedCount} |`),
  '', '## 二、相邻离开态差值（排除首次懒加载缓存 L1-S0）', '',
  ...diffs.map((d) => `- ${d.pair}：self_size 变化 **${(d.dTotalSelfBytes / 1048576).toFixed(3)} MiB**，根 retained 变化 **${(d.dRootRetainedBytes / 1048576).toFixed(3)} MiB**，Detached 节点变化 ${d.dDetachedCount}。`),
  '', `## 三、跨全部 4 轮离开快照仍存活的同一对象（按 V8 稳定 node.id 匹配）`, '',
  `- 共同存活对象数：${common}。L1→L4 retained 增长超过 8 KiB 的对象：${grown.length} 个。`,
  ...paths.slice(0, 8).map((p) => `- id=${p.id} (${p.name}) retained 增加 ${(p.dRetBytes / 1024).toFixed(1)} KiB；引用链：${p.pathFromRoot.join(' → ')}`),
  '', '## 四、应用类对象（THREE / 渲染器）计数快照', '',
  ...summaries.slice(1).map((s) => `- ${s.label}：Mesh=${s.threeStats.Mesh.count}，BufferGeometry=${s.threeStats.BufferGeometry.count}，Geometry=${s.threeStats.Geometry.count}，Material=${s.threeStats.Material.count}，Texture=${s.threeStats.Texture.count}，WebGLRenderer=${s.threeStats.WebGLRenderer.count}`),
  '', '完整数值、逐类 self/retained 差值与快照文件见 `tmp/memory/heap-retained-diff-summary.json` 与 `tmp/memory/*.heapsnapshot`（均留在本地 tmp，不进 `public`）。',
];
fs.writeFileSync('docs/堆快照retained-diff摘要.md', md.join('\n'));
console.log('Rewrote summary and markdown successfully.');
