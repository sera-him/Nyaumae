/**
 * WG1 落点覆盖检查的回归护栏。
 *
 * 早期覆盖报告把 13 行误报成「落点漂移」，根因是直接整串比对 `target_entity_id`：
 * 括号注释（现有实体说明 / 不另立实体）与「 / 」多目标写法都被当成了 id 的一部分。
 * 这里锁定解析规则，并断言公开落点分片对当前世界数据集零漂移。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { readPublishedPlacementRows } from '../scripts/public-placement-rows.ts';
import {
  analyzeCoverage,
  parsePlacementTarget,
} from '../scripts/placement-coverage-lib.ts';
import { OPEN_WORLD_DATASET } from '../src/content/generated/openWorldDataset.ts';

const root = resolve(import.meta.dirname, '..');

function worldEntities() {
  const list = [];
  for (const zone of OPEN_WORLD_DATASET.zones) {
    for (const entity of OPEN_WORLD_DATASET.seeds[zone.id] ?? []) {
      list.push({ id: entity.id, zone: zone.id, kind: entity.kind, label: entity.label.zh, route: entity.route ?? null });
    }
  }
  return list;
}

function row(overrides) {
  return {
    content_id: 'x:1',
    name: '样例',
    category: 'sample',
    recommended_zone: 'world',
    target_entity_id: 'world:settings',
    interaction: '',
    priority: 'P0',
    notes: '',
    ...overrides,
  };
}

test('解析规则：普通 id 原样通过', () => {
  const parsed = parsePlacementTarget('characters:linmo');
  assert.equal(parsed.bucket, 'targets');
  assert.deepEqual(parsed.targets, ['characters:linmo']);
  assert.equal(parsed.indirect, false);
  assert.equal(parsed.multi, false);
});

test('解析规则：括号注释被剥离，不算进 id（早期 13 条误报的根因）', () => {
  assert.deepEqual(parsePlacementTarget('miia:poems（现有诗歌碎片碑）').targets, ['miia:poems']);
  assert.deepEqual(parsePlacementTarget('characters:network（现有关系星图终端）').targets, ['characters:network']);
});

test('解析规则：括号声明「不另立实体 / 子项」记为间接承接', () => {
  const parsed = parsePlacementTarget('math:nctb（现有认知实验室终端；维度为报告子项，不另立实体）');
  assert.equal(parsed.bucket, 'targets');
  assert.deepEqual(parsed.targets, ['math:nctb']);
  assert.equal(parsed.indirect, true);
});

test('解析规则：一行多目标按「 / 」拆分', () => {
  const parsed = parsePlacementTarget('ai:ocean / ai:sweet / ai:aurora（现有三座对话舱）');
  assert.deepEqual(parsed.targets, ['ai:ocean', 'ai:sweet', 'ai:aurora']);
  assert.equal(parsed.multi, true);
  assert.equal(parsed.indirect, false);
});

test('解析规则：「需新建（…）」整行归待新建，括号内参考目标不算落点', () => {
  const parsed = parsePlacementTarget('需新建（班级展牌位，邻接 world:organizations 终端）');
  assert.equal(parsed.bucket, 'new');
  assert.deepEqual(parsed.targets, []);
  assert.match(parsed.note, /world:organizations/);
});

test('解析规则：「—」与带注释的「—」都归不立实体', () => {
  assert.equal(parsePlacementTarget('—').bucket, 'none');
  assert.equal(parsePlacementTarget('—（归档，不立实体）').bucket, 'none');
  assert.equal(parsePlacementTarget('—（不立实体，引擎/派生数据）').bucket, 'none');
});

test('覆盖统计：漂移 / 间接 / 多目标 / 待新建 / 孤儿分开计数', () => {
  const entities = [
    { id: 'world:settings', zone: 'world', kind: 'stele', label: '世界设定', route: '/world/settings' },
    { id: 'math:nctb', zone: 'math', kind: 'terminal', label: '认知实验室', route: null },
    { id: 'ai:ocean', zone: 'ai', kind: 'pod', label: '海洋舱', route: null },
    { id: 'ai:sweet', zone: 'ai', kind: 'pod', label: '甜梦舱', route: null },
    { id: 'hub:atlas', zone: 'hub', kind: 'index', label: '星图台', route: null },
  ];
  const rows = [
    row({ content_id: 'a', target_entity_id: 'world:settings' }),
    row({ content_id: 'b', target_entity_id: 'math:nctb（现有认知实验室终端；维度为报告子项，不另立实体）' }),
    row({ content_id: 'c', target_entity_id: 'ai:ocean / ai:sweet（现有两座对话舱）' }),
    row({ content_id: 'd', target_entity_id: 'world:missing（现有但其实不存在）', priority: 'P1' }),
    row({ content_id: 'e', target_entity_id: '需新建（规则碑林，world 区）', priority: 'P2' }),
    row({ content_id: 'f', target_entity_id: '—（归档，不立实体）', priority: 'P3' }),
  ];
  const report = analyzeCoverage(rows, entities);

  assert.equal(report.rows, 6);
  assert.equal(report.rowsWithTargets, 4);
  assert.equal(report.targetRefs, 5);
  assert.equal(report.distinctTargets, 4);
  assert.equal(report.driftRows, 1);
  assert.equal(report.driftTargets, 1);
  assert.deepEqual(report.drift[0].missing, ['world:missing']);
  assert.equal(report.indirectRows, 1);
  assert.equal(report.multiRows, 1);
  assert.equal(report.pendingNew, 1);
  assert.equal(report.noneRows, 1);
  assert.deepEqual(report.orphans.map((item) => item.id), ['hub:atlas']);
  assert.deepEqual(report.byPriority, { P0: 3, P1: 1, P2: 1, P3: 1 });
});

test('已公开的 519 个唯一落点对当前真实世界数据集零漂移', () => {
  const rows = readPublishedPlacementRows(root);
  assert.equal(rows.length, 519);
  assert.equal(new Set(rows.map(r=>r.content_id)).size,519);
  const report = analyzeCoverage(rows, worldEntities());
  assert.equal(report.rows, 519);
  assert.equal(report.driftRows, 0, `落点漂移：${JSON.stringify(report.drift.slice(0, 5))}`);
  assert.equal(report.driftTargets, 0);
  assert.equal(report.indirectRows, 10);
  assert.equal(report.multiRows, 1);
  assert.equal(report.noneRows, 2);
  assert.ok(report.rowsWithTargets > 0);
  assert.ok(report.pendingNew > 0);
});

test('世界实体 id 唯一（落点比对的前提）', () => {
  const ids = worldEntities().map((entity) => entity.id);
  assert.equal(new Set(ids).size, ids.length);
});
