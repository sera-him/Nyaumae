import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { GAME_CATALOG, PLAYABLE_GAMES, SCRATCH_GAMES } from '../src/content/games.ts';
import { exportPlaygroundItems, exportAliasMap } from '../src/lib/routeManifest.ts';
import { OPEN_WORLD_DATASET } from '../src/content/generated/openWorldDataset.ts';
import { collectContentRecords } from '../src/content/registry.ts';

const repoFile = (relative) => fileURLToPath(new URL(`../${relative}`, import.meta.url));

// 遗留别名/保留项：不在 GAME_CATALOG 目录内，但路由清单保留以兼容旧链接。
const LEGACY_MANIFEST_IDS = new Set(['quiz']);

const catalog = new Map(GAME_CATALOG.map((g) => [g.id, g]));
const manifest = exportPlaygroundItems();
const manifestIds = Object.keys(manifest);

const worldSeeds = Object.values(OPEN_WORLD_DATASET.seeds).flat();
const worldArcadeIds = worldSeeds
  .filter((s) => s.kind === 'arcade')
  .map((s) => s.id.replace(/^playground:/, ''));

const normalize = (text) => (text ?? '').replace(/[（]/g, '(').replace(/[）]/g, ')').replace(/\s+/g, ' ').trim();
const set = (arr) => new Set(arr);
const diff = (a, b) => [...set(a).difference(set(b))];

// 预期进开放世界：目录内、非外链（与 atlas.ts 及 SCRATCH_GAMES 播种一致）。
const expectedWorldIds = GAME_CATALOG
  .filter((g) => !g.externalUrl)
  .map((g) => g.id);

test('游戏目录 ↔ 路由清单：目录条目都在清单中（除遗留白名单）', () => {
  const missing = diff([...catalog.keys()], manifestIds);
  assert.deepEqual(missing, [], `目录有但清单缺: ${missing.join(', ')}`);
});

test('游戏目录 ↔ 路由清单：清单条目都能在目录找到（除遗留白名单）', () => {
  const orphan = diff(manifestIds, [...catalog.keys()]).filter((id) => !LEGACY_MANIFEST_IDS.has(id));
  assert.deepEqual(orphan, [], `清单孤儿条目: ${orphan.join(', ')}`);
});

test('游戏目录 ↔ 开放世界数据集：双向 id 一致（外链除外）', () => {
  const inWorldNotExpected = diff(worldArcadeIds, expectedWorldIds);
  const inExpectedNotWorld = diff(expectedWorldIds, worldArcadeIds);
  assert.deepEqual(inWorldNotExpected, [], `世界多出: ${inWorldNotExpected.join(', ')}`);
  assert.deepEqual(inExpectedNotWorld, [], `世界缺漏: ${inExpectedNotWorld.join(', ')}`);
});

test('清单分类与目录分类一致', () => {
  const mismatches = manifestIds
    .filter((id) => catalog.has(id) && manifest[id].category !== catalog.get(id).category)
    .map((id) => ({ id, manifest: manifest[id].category, catalog: catalog.get(id).category }));
  assert.deepEqual(mismatches, []);
});

test('清单标签与目录中文名一致（归一化全/半角括号后）', () => {
  const mismatches = manifestIds
    .filter((id) => catalog.has(id) && normalize(manifest[id].label) !== normalize(catalog.get(id).name.zh))
    .map((id) => ({ id, manifest: manifest[id].label, catalog: catalog.get(id).name.zh }));
  assert.deepEqual(mismatches, []);
});

test('可玩/scratch 派生集合与目录过滤一致', () => {
  assert.deepEqual(PLAYABLE_GAMES.map((g) => g.id).sort(),
    GAME_CATALOG.filter((g) => g.category === 'games').map((g) => g.id).sort());
  assert.deepEqual(SCRATCH_GAMES.map((g) => g.id).sort(),
    GAME_CATALOG.filter((g) => g.category === 'scratch').map((g) => g.id).sort());
});

/* ─── 复合象棋专项：独立存在 / 唯一性 / 真实路由 / 世界落点 ─────────────── */

const CHESS_ID = 'compound-chess';
const CHESS_ROUTE = `/playground/games/${CHESS_ID}`;
const chessSeeds = worldSeeds.filter((s) => s.id === `playground:${CHESS_ID}`);
const chessCatalogEntries = GAME_CATALOG.filter((g) => g.id === CHESS_ID);
const chessRecords = collectContentRecords('zh').filter((r) => r.id === `game:${CHESS_ID}`);

test('复合象棋：目录 / 清单 / 世界三处独立存在', () => {
  assert.equal(chessCatalogEntries.length, 1, 'GAME_CATALOG 应恰好有一条 compound-chess');
  const entry = chessCatalogEntries[0];
  assert.equal(entry.category, 'games');
  assert.equal(entry.name.zh, '复合象棋');
  assert.equal(entry.name.en, 'Compound Chess');
  assert.equal(entry.externalUrl, undefined, '复合象棋是站内游戏，不应带 externalUrl');

  assert.ok(manifest[CHESS_ID], '路由清单缺少 compound-chess');
  assert.equal(manifest[CHESS_ID].category, 'games');
  assert.equal(normalize(manifest[CHESS_ID].label), '复合象棋');

  assert.equal(chessSeeds.length, 1, '开放世界应恰好有一个 playground:compound-chess 落点');
  assert.ok(PLAYABLE_GAMES.some((g) => g.id === CHESS_ID), 'PLAYABLE_GAMES 应包含 compound-chess');
});

test('复合象棋：id 在目录 / 世界 / 注册表中唯一', () => {
  const dupCatalog = GAME_CATALOG.map((g) => g.id).filter((id, i, all) => all.indexOf(id) !== i);
  assert.deepEqual(dupCatalog, [], `目录 id 重复: ${dupCatalog.join(', ')}`);

  const dupWorld = worldArcadeIds.filter((id, i, all) => all.indexOf(id) !== i);
  assert.deepEqual(dupWorld, [], `世界 arcade id 重复: ${dupWorld.join(', ')}`);

  assert.equal(chessRecords.length, 1, '注册表 zh 记录应恰好一条 game:compound-chess');
});

test('复合象棋：真实路由可达（routes.tsx 注册 + 守卫分类 + 注册表路由 + 旧别名）', () => {
  const routesSource = readFileSync(repoFile('src/routes.tsx'), 'utf8');
  assert.ok(
    routesSource.includes('path="/playground/games/:game"'),
    'routes.tsx 应注册 /playground/games/:game 动态路由',
  );
  assert.ok(
    routesSource.includes('<PlaygroundGuard category="games" />'),
    'routes.tsx 应以 games 分类守卫该路由',
  );
  // 守卫要求 isKnownPlaygroundItem(game) 且分类一致，清单分类必须是 games 才不会 404。
  assert.equal(manifest[CHESS_ID].category, 'games');

  assert.equal(chessRecords[0].route, CHESS_ROUTE, '注册表路由应指向真实详情页');
  assert.equal(chessSeeds[0].route, CHESS_ROUTE, '世界落点 route 应指向真实详情页');

  const aliasMap = exportAliasMap();
  assert.equal(aliasMap['/playground/chess'], CHESS_ROUTE, '旧别名 /playground/chess 应仍指向复合象棋');
  assert.equal(aliasMap['/playground/combo-chess'], CHESS_ROUTE, '旧别名 /playground/combo-chess 应仍指向复合象棋');
});

test('复合象棋：世界落点字段完整且落在 playground 区', () => {
  const playgroundSeeds = OPEN_WORLD_DATASET.seeds.playground ?? [];
  const seed = chessSeeds[0];
  assert.ok(
    playgroundSeeds.some((s) => s.id === `playground:${CHESS_ID}`),
    '落点应位于 seeds.playground 分区',
  );
  assert.equal(seed.kind, 'arcade');
  assert.equal(seed.panel?.type, 'game');
  assert.equal(seed.panel?.id, CHESS_ID);
  assert.equal(seed.label?.zh, chessCatalogEntries[0].name.zh);
  assert.equal(seed.label?.en, chessCatalogEntries[0].name.en);
  assert.equal(normalize(seed.hint?.zh), normalize(chessCatalogEntries[0].desc.zh));
});

/* ─── candy-park：世界设定媒体资源，不得被当作游戏条目 ─────────────────── */

test('candy-park：按媒体处理，不进游戏目录 / 清单 / 开放世界', () => {
  assert.ok(!catalog.has('candy-park'), 'candy-park 是世界设定动画，不应出现在游戏目录');
  assert.ok(!manifestIds.includes('candy-park'), 'candy-park 不应出现在路由清单');
  assert.ok(!worldArcadeIds.includes('candy-park'), 'candy-park 不应作为开放世界 arcade 落点');

  for (const media of ['public/media/world/candy-park.mp4', 'public/media/world/candy-park-poster.webp']) {
    assert.ok(existsSync(repoFile(media)), `媒体文件缺失: ${media}`);
  }

  const worldSettings = readFileSync(repoFile('src/sections/WorldSettings.tsx'), 'utf8');
  assert.ok(
    worldSettings.includes('/media/world/candy-park.mp4'),
    'WorldSettings.tsx 应仍引用 candy-park 视频资源',
  );
});
