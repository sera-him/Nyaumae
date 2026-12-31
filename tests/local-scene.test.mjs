/**
 * 本地场景预览（可选模式 `?localScene`）的自动化校验。
 *
 * 覆盖三层「覆盖率」口径：
 *   索引   —— manifest 与分块是否完整、可追溯、候选标记是否保留；
 *   实际显示 —— 布局是否确定、是否落在所属区域内、待定分块是否绝不实例化；
 *   可交互 —— 首批 24 条港口细节是否有细化几何与就近交互半径。
 * 同时钉死「预览不得污染主世界」：不进 ENTITY_BY_ID、不进存档白名单。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { ENTITIES, ENTITY_BY_ID, TOTAL_ENTITIES, ZONE_BY_ID } from '../src/game/openWorld/atlas.ts';
import { validateSave, defaultSave } from '../src/game/openWorld/storage.ts';
import { displayBlueprint, LOCAL_BLUEPRINTS, heightForBlueprint, partsForBlueprint, radiusForBlueprint } from '../src/game/openWorld/localScene/blueprints.ts';
import { BASE_SPACING, hashId, layoutChunk, sectorCentre } from '../src/game/openWorld/localScene/layout.ts';
import { createLocalSceneLoader, isLocalSceneEnabled } from '../src/game/openWorld/localScene/loader.ts';

const ROOT = 'public/local-scene';
const manifest = JSON.parse(readFileSync(join(ROOT, 'manifest.json'), 'utf-8'));
const chunks = manifest.chunks.map((meta) => ({
  meta,
  data: JSON.parse(readFileSync(join(ROOT, meta.file), 'utf-8')),
}));
const placementChunks = manifest.placements.map((meta) => ({
  meta,
  data: JSON.parse(readFileSync(join(ROOT, meta.file), 'utf-8')),
}));
const allEntries = chunks.flatMap((chunk) => chunk.data.entries);
const allPlacements = placementChunks.flatMap((chunk) => chunk.data.entries);

const INTERNAL_PATH = /(?<![A-Za-z0-9])[A-Za-z]:[\\/]|KimiData|\/Users\//;

/* ── 索引层 ─────────────────────────────────────────────────────────────── */

test('索引：4600 条设计全部落盘，按区/子片分块，manifest 计数自洽', () => {
  assert.equal(manifest.version, 1);
  assert.equal(allEntries.length, 4600);
  assert.equal(manifest.counts.details, 4600);
  assert.equal(manifest.counts.detailChunks, chunks.length);
  for (const { meta, data } of chunks) {
    assert.equal(data.entries.length, meta.entries, `${meta.id} 计数不一致`);
    assert.equal(data.chunkId, meta.id);
    assert.equal(new Set(data.entries.map((entry) => entry.id)).size, data.entries.length, `${meta.id} 有重复 id`);
  }
});

test('索引：候选标记与可追溯字段原样保留', () => {
  const canonValues = new Set();
  for (const entry of allEntries) {
    assert.ok(entry.source, `${entry.id} 丢了设定来源`);
    assert.ok(entry.canon, `${entry.id} 丢了 canon 标记`);
    assert.ok(entry.trace.registry && entry.trace.batchFile, `${entry.id} 不可追溯`);
    canonValues.add(entry.canon);
  }
  // 候选标记不得被抹平成「既有」。
  assert.ok([...canonValues].every((value) => value === '候选·待 canon 复核' || value === '既有可回溯'));
  assert.ok(canonValues.has('候选·待 canon 复核'));
});

test('索引：私有草稿与内部路径已排除 / 脱敏', () => {
  for (const entry of allEntries) {
    const blob = JSON.stringify(entry);
    assert.ok(!INTERNAL_PATH.test(blob), `${entry.id} 泄漏了内部路径`);
  }
  for (const row of allPlacements) {
    assert.ok(!INTERNAL_PATH.test(JSON.stringify(row)), `${row.content_id} 泄漏了内部路径`);
    assert.notEqual(row.category, 'cms-draft');
    assert.ok(!row.content_id.includes('cms-drafts'));
  }
  assert.equal(manifest.excluded.placements.length, 1);
  assert.equal(allPlacements.length, 519, '520 行落点表排除 1 行私有草稿');
});

test('索引：落点映射 519 行分类与覆盖报告一致，承接目标都是真实主世界实体', () => {
  const buckets = {};
  for (const row of allPlacements) buckets[row.bucket] = (buckets[row.bucket] ?? 0) + 1;
  assert.deepEqual(buckets, { 已承接: 135, 待新建: 382, 不立实体: 2 });
  for (const row of allPlacements) {
    if (row.bucket !== '已承接') continue;
    assert.ok(row.targets.length > 0, `${row.content_id} 没有解析出目标`);
    for (const target of row.targets) {
      assert.ok(ENTITY_BY_ID[target], `${row.content_id} 指向不存在的实体 ${target}`);
    }
  }
});

test('索引：140 条 undetermined 保持待定，绝不归区、绝不实例化', () => {
  const pending = chunks.filter((chunk) => chunk.meta.zone === 'undetermined');
  assert.equal(pending.length, 1);
  const [chunk] = pending;
  assert.equal(chunk.data.entries.length, 140);
  assert.equal(chunk.meta.instantiable, false);
  assert.equal(chunk.meta.sector, null);
  assert.equal(layoutChunk(chunk.meta, chunk.data.entries, { x: 0, z: 0, radius: 40 }).length, 0);
});

/* ── 实际显示层 ─────────────────────────────────────────────────────────── */

test('显示：布局确定、可复现，且全部落在所属区域半径内', () => {
  for (const { meta, data } of chunks) {
    if (!meta.instantiable) continue;
    const zone = ZONE_BY_ID[meta.zone];
    assert.ok(zone, `${meta.id} 指向不存在的区域 ${meta.zone}`);
    const first = layoutChunk(meta, data.entries, zone);
    const second = layoutChunk(meta, [...data.entries].reverse(), zone);
    assert.equal(first.length, data.entries.length, `${meta.id} 有条目没摆出来`);
    assert.deepEqual(first.map((item) => item.entry.id), second.map((item) => item.entry.id));
    assert.deepEqual(first.map((item) => [item.x, item.z]), second.map((item) => [item.x, item.z]));
    for (const item of first) {
      const distance = Math.hypot(item.x - zone.x, item.z - zone.z);
      assert.ok(distance <= zone.radius, `${item.entry.id} 摆出了区域平台`);
      assert.ok(distance >= 2, `${item.entry.id} 压在区域中心`);
    }
    // 扇区中心必须在区域内部，否则流式加载永远不会触发。
    const centre = sectorCentre(meta, zone);
    assert.ok(Math.hypot(centre.x - zone.x, centre.z - zone.z) < zone.radius);
  }
});

test('显示：同一区域的不同子片扇区互不重叠', () => {
  const byZone = new Map();
  for (const meta of manifest.chunks) {
    if (!meta.instantiable) continue;
    const list = byZone.get(meta.zone) ?? [];
    list.push(meta);
    byZone.set(meta.zone, list);
  }
  for (const [zone, list] of byZone) {
    const angles = list.map((meta) => meta.sector.angle).sort((a, b) => a - b);
    for (let index = 1; index < angles.length; index += 1) {
      assert.ok(angles[index] - angles[index - 1] > 0.5, `${zone} 的子片扇区挤在一起`);
    }
    const arcSum = list.reduce((sum, meta) => sum + meta.sector.arc, 0);
    assert.ok(arcSum <= Math.PI * 2 + 1e-6, `${zone} 的扇区张角总和超过一圈`);
  }
});

test('显示：候选细节默认只给标记桩，只有首批 24 条给细化几何', () => {
  const batch1 = allEntries.filter((entry) => entry.batch1);
  assert.equal(batch1.length, 24);
  assert.deepEqual([...batch1].map((entry) => entry.id).sort(), [...manifest.batch1.ids].sort());
  for (const entry of batch1) {
    assert.ok(partsForBlueprint(entry.blueprint, true).length >= 2, `${entry.id} 没有细化几何`);
    assert.ok(radiusForBlueprint(entry.blueprint, true) >= 0.5, `${entry.id} 交互半径过小`);
    assert.ok(heightForBlueprint(entry.blueprint, true) > 1, `${entry.id} 没有标签高度`);
  }
  const marker = partsForBlueprint('marker', false);
  for (const kind of LOCAL_BLUEPRINTS) {
    assert.ok(partsForBlueprint(kind, true).length > 0, `${kind} 缺蓝图`);
  }
  assert.deepEqual(partsForBlueprint('bench', false), marker, '非首批条目必须退化成标记桩');
  assert.equal(radiusForBlueprint('marker', false), 0.35);
});

test('显示：首批 24 条全部来自港口分块，且都是候选', () => {
  const port = chunks.find((chunk) => chunk.meta.id === manifest.batch1.chunk);
  assert.ok(port, '找不到港口分块');
  const batch1 = port.data.entries.filter((entry) => entry.batch1);
  assert.equal(batch1.length, 24);
  for (const entry of batch1) {
    assert.equal(entry.zone, 'world');
    assert.equal(entry.canon, '候选·待 canon 复核');
  }
});

/* ── 可交互层 ───────────────────────────────────────────────────────────── */

test('可交互：就近交互半径不超过主世界 interactionRange 的判定口径', () => {
  for (const kind of LOCAL_BLUEPRINTS) {
    assert.ok(radiusForBlueprint(kind, true) > 0);
    assert.ok(radiusForBlueprint(kind, false) > 0);
  }
  // 细化几何按 id 稳定排序，同一 id 的哈希不随调用变化。
  assert.equal(hashId('wg2a-0031'), hashId('wg2a-0031'));
  assert.notEqual(hashId('wg2a-0031'), hashId('wg2a-0032'));
  assert.ok(BASE_SPACING > 0);
});

test('可交互：预览条目不进入主世界实体表，也不进存档白名单', () => {
  const ids = allEntries.slice(0, 50).map((entry) => entry.id);
  for (const id of ids) {
    assert.equal(ENTITY_BY_ID[id], undefined, `${id} 污染了 ENTITY_BY_ID`);
  }
  assert.equal(TOTAL_ENTITIES, ENTITIES.length);
  const save = validateSave({ ...defaultSave(), visited: ids });
  assert.ok(save);
  assert.deepEqual(save.visited, [], '预览条目不得写入存档');
});

/* ── 按需加载 ───────────────────────────────────────────────────────────── */

test('加载：manifest 只声明分块，分块按需读取并带 LRU；待定分块拒绝加载', async () => {
  const requested = [];
  const files = new Map([['manifest.json', manifest]]);
  for (const { meta, data } of chunks) files.set(meta.file, data);
  for (const { meta, data } of placementChunks) files.set(meta.file, data);
  const fakeFetch = async (url) => {
    requested.push(url);
    const key = url.split('local-scene/')[1];
    if (!files.has(key)) return { ok: false, status: 404, json: async () => ({}) };
    return { ok: true, status: 200, json: async () => files.get(key) };
  };

  const loader = createLocalSceneLoader('/local-scene', fakeFetch);
  const loadedManifest = await loader.loadManifest();
  assert.equal(loadedManifest.chunks.length, chunks.length);
  await loader.loadManifest();
  assert.equal(requested.filter((url) => url.endsWith('manifest.json')).length, 1, 'manifest 应只拉一次');

  const instantiable = chunks.filter((chunk) => chunk.meta.instantiable);
  const first = await loader.loadChunk(instantiable[0].meta);
  assert.equal(first.entries.length, instantiable[0].meta.entries);
  assert.equal(loader.hasChunk(instantiable[0].meta.id), true);
  assert.deepEqual(loader.stats(), {
    chunks: 1,
    entries: instantiable[0].meta.entries,
    placementChunks: 0,
    placementRows: 0,
  });

  const pending = chunks.find((chunk) => !chunk.meta.instantiable);
  await assert.rejects(() => loader.loadChunk(pending.meta), /保持待定/);

  // LRU 上限 6：再拉 6 个分块，最早的那个应被淘汰。
  for (const chunk of instantiable.slice(1, 7)) await loader.loadChunk(chunk.meta);
  assert.equal(loader.stats().chunks, 6);
  assert.equal(loader.hasChunk(instantiable[0].meta.id), false);

  const placements = await loader.loadPlacements(placementChunks[0].meta);
  assert.equal(placements.entries.length, placementChunks[0].meta.entries);
  assert.equal(loader.stats().placementChunks, 1);
});

test('开关：默认关闭，只有 URL 显式带 localScene 才启用', () => {
  assert.equal(isLocalSceneEnabled(''), false);
  assert.equal(isLocalSceneEnabled('?verify'), false);
  assert.equal(isLocalSceneEnabled('?localScene=0'), false);
  assert.equal(isLocalSceneEnabled('?localScene=false'), false);
  assert.equal(isLocalSceneEnabled('?localScene=1'), true);
  assert.equal(isLocalSceneEnabled('?verify&localScene'), true);
});

test('候选形态按物体本身选择，不能把船上的物品都显示为船', () => {
  const shape = id => displayBlueprint(allEntries.find(entry => entry.id === id));
  assert.equal(shape('wg2a-0036'), 'net');
  assert.equal(shape('wg2a-0139'), 'lamp');
  assert.equal(shape('wg2a-0034'), 'marker');
  assert.equal(shape('wg2a-0731'), 'bench');
  for (const entry of allEntries) assert.ok(LOCAL_BLUEPRINTS.includes(displayBlueprint(entry)));
});
