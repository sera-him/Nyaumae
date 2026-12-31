import { test } from 'node:test';
import assert from 'node:assert/strict';

import { collectContentRecords } from '../src/content/registry.ts';
import { validateContentRecords } from '../src/content/schema.ts';
import { GAME_CATALOG } from '../src/content/games.ts';
import { buildOpenWorldDataset } from '../src/content/openWorldSeeds.ts';
import { OPEN_WORLD_DATASET } from '../src/content/generated/openWorldDataset.ts';
import { ENTITIES, ENTITY_BY_ID, GAMES, SCRATCH_GAMES, TOTAL_ENTITIES, ZONES } from '../src/game/openWorld/atlas.ts';

const zhRecords = collectContentRecords('zh');
const enRecords = collectContentRecords('en');

test('统一内容数据源：中英文记录均通过 schema 校验', () => {
  assert.ok(zhRecords.length > 50, `中文记录数 ${zhRecords.length}`);
  assert.equal(validateContentRecords(zhRecords).length, 0);
  assert.equal(validateContentRecords(enRecords).length, 0);
  for (const kind of ['character', 'story', 'timeline', 'organization', 'miia-text', 'game']) {
    assert.ok(zhRecords.some((record) => record.kind === kind), `缺少内容类型 ${kind}`);
  }
});

test('统一内容数据源：中英文记录一一对应且标题非空', () => {
  const zhIds = zhRecords.map((record) => record.id).sort();
  const enIds = enRecords.map((record) => record.id).sort();
  assert.deepEqual(enIds, zhIds);
  for (const record of enRecords) {
    assert.ok(record.title.trim(), `英文记录缺少标题：${record.id}`);
    assert.ok(record.summary.trim(), `英文记录缺少摘要：${record.id}`);
  }
  // 额外角色「零」与主角组同 id，注册表里用独立 id 区分，不再互相覆盖。
  assert.ok(zhIds.includes('character:zero'));
  assert.ok(zhIds.includes('character:extra:zero'));
});

test('统一内容数据源：中英文正文与摘要无空值，路径合法', () => {
  for (const record of [...zhRecords, ...enRecords]) {
    assert.ok(record.route.startsWith('/'), `${record.id} 路由非法`);
    assert.ok(record.body.trim(), `${record.id} 正文为空`);
    assert.ok(record.source.startsWith('src/'), `${record.id} 缺少来源`);
  }
});

test('游戏目录是唯一来源：中文页、英文页与开放世界读到的名称一致', () => {
  const ids = GAME_CATALOG.map((game) => game.id);
  assert.equal(new Set(ids).size, ids.length, '游戏目录存在重复 id');
  for (const game of GAME_CATALOG) {
    assert.ok(game.name.zh.trim() && game.name.en.trim(), `${game.id} 缺少中英文名称`);
    assert.ok(game.desc.zh.trim() && game.desc.en.trim(), `${game.id} 缺少中英文简介`);
    if (game.category === 'scratch') assert.ok(Number.isInteger(game.scratchId), `${game.id} 缺少 scratchId`);
  }
  const playable = GAME_CATALOG.filter((game) => game.category === 'games' && !game.externalUrl).map((game) => game.id);
  assert.deepEqual(GAMES.map((game) => game.id), playable);
  const scratch = GAME_CATALOG.filter((game) => game.category === 'scratch').map((game) => game.id);
  assert.deepEqual(SCRATCH_GAMES.map((game) => game.id), scratch);
  for (const game of GAMES) {
    const source = GAME_CATALOG.find((entry) => entry.id === game.id);
    assert.deepEqual(game.name, source.name);
    assert.deepEqual(game.desc, source.desc);
  }
});

test('开放世界数据接口：生成物与当前内容源一致（未过期）', () => {
  const fresh = buildOpenWorldDataset();
  assert.equal(OPEN_WORLD_DATASET.version, fresh.version);
  assert.deepEqual(OPEN_WORLD_DATASET, JSON.parse(JSON.stringify(fresh)));
});

test('开放世界数据接口：实体 id 唯一、双语齐全、面板引用可解析', () => {
  const dataset = buildOpenWorldDataset();
  const zhIds = new Set(zhRecords.map((record) => record.id));
  const entityIds = new Set();
  const prefixOfPanel = {
    character: 'character:',
    story: 'story:',
    'miia-text': 'miia-text:',
    'timeline-event': 'timeline:',
    organization: 'organization:',
    game: 'game:',
    scratch: 'game:',
  };
  for (const [zoneId, seeds] of Object.entries(dataset.seeds)) {
    assert.ok(seeds.length > 0, `区域 ${zoneId} 没有实体`);
    for (const seed of seeds) {
      assert.ok(!entityIds.has(seed.id), `实体 id 重复：${seed.id}`);
      entityIds.add(seed.id);
      assert.ok(seed.label.zh && seed.label.en, `${seed.id} 缺少双语标签`);
      assert.ok(seed.hint.zh && seed.hint.en, `${seed.id} 缺少双语提示`);
      const prefix = prefixOfPanel[seed.panel.type];
      if (prefix) assert.ok(zhIds.has(`${prefix}${seed.panel.id}`), `${seed.id} 指向不存在的内容记录`);
    }
  }
  assert.equal(entityIds.size, new Set(ENTITIES.map((entity) => entity.id)).size, '布局后实体 id 出现重复');
});

test('开放世界数据接口：角色面板不张冠李戴（撞 id 的额外角色用 extra: 前缀）', () => {
  const dataset = buildOpenWorldDataset();
  const seeds = Object.values(dataset.seeds).flat();
  const extraZero = seeds.find((seed) => seed.id === 'characters:extra:zero');
  assert.ok(extraZero, '缺少额外角色「零」的世界实体');
  // 回归护栏：曾经这里传的是裸 id 'zero'，面板会静默显示主角组的零，
  // 而注册表里真正的额外角色记录 character:extra:zero 成了没有落点的孤儿。
  assert.equal(extraZero.panel.type, 'character');
  assert.equal(extraZero.panel.id, 'extra:zero');

  // 通用护栏：不允许两个不同的角色实体指向同一条内容记录。
  const seen = new Map();
  for (const seed of seeds) {
    if (seed.panel.type !== 'character') continue;
    const key = seed.panel.id;
    assert.ok(!seen.has(key), `实体 ${seen.get(key)} 与 ${seed.id} 指向同一条角色记录 ${key}`);
    seen.set(key, seed.id);
  }
});

test('开放世界渲染层只消费数据接口：布局与区域完整', () => {
  assert.equal(ZONES.length, 9);
  assert.equal(TOTAL_ENTITIES, ENTITIES.length);
  assert.ok(TOTAL_ENTITIES >= 120, `实体数 ${TOTAL_ENTITIES}`);
  for (const entity of ENTITIES) {
    assert.ok(ENTITY_BY_ID[entity.id], `缺少 ${entity.id}`);
    assert.ok(Number.isFinite(entity.x) && Number.isFinite(entity.z), `${entity.id} 坐标非法`);
  }
});