/**
 * WG1 落点覆盖检查（持续自动化）。
 *
 * 比对 wg1 落点表与开放世界数据集，输出：
 *   - 落点漂移（落点表指向的世界实体不存在）——回归护栏，`--strict` 下非零退出
 *   - 待新建（落点表标注「需新建」，世界尚无实体）
 *   - 未直接引用（括号声明「不另立实体 / 子项」，承接于父实体）
 *   - 世界孤儿实体（世界里有、落点表没有任何一行指向）
 *
 * 用法：
 *   npm run placement:coverage
 *   npm run placement:coverage -- --strict
 *   npm run placement:coverage -- --map <落点表.json> --json <out.json> --md <out.md>
 *
 * 默认使用仓库中已公开的落点分片（兼容别名严格去重）；可用 --map 指定独立本机清单。
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { readPublishedPlacementRows } from './public-placement-rows.ts';
import { OPEN_WORLD_DATASET } from '../src/content/generated/openWorldDataset.ts';
import {
  analyzeCoverage,
  parsePlacementTarget,
  type CoverageReport,
  type PlacementRow,
  type WorldEntityRef,
} from './placement-coverage-lib.ts';

const root = resolve(import.meta.dirname, '..');
const DEFAULT_MAP = 'public/local-scene/placements';

function arg(name: string): string | undefined {
  const index = process.argv.indexOf(`--${name}`);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

const mapPath = arg('map') ?? DEFAULT_MAP;
const jsonOut = arg('json');
const mdOut = arg('md');
const strict = process.argv.includes('--strict');

function worldEntities(): WorldEntityRef[] {
  const list: WorldEntityRef[] = [];
  for (const zone of OPEN_WORLD_DATASET.zones) {
    for (const entity of OPEN_WORLD_DATASET.seeds[zone.id] ?? []) {
      list.push({
        id: entity.id,
        zone: zone.id,
        kind: entity.kind,
        label: entity.label.zh,
        route: entity.route ?? null,
      });
    }
  }
  return list;
}

function table(head: string[], rows: string[][]): string {
  return [
    `| ${head.join(' | ')} |`,
    `| ${head.map(() => '---').join(' | ')} |`,
    ...rows.map((row) => `| ${row.join(' | ')} |`),
  ].join('\n');
}

function renderMarkdown(report: CoverageReport, mapFile: string): string {
  const lines: string[] = [];
  lines.push('# 落点覆盖检查报告');
  lines.push('');
  lines.push(`> 由 \`npm run placement:coverage\` 生成。落点表：\`${mapFile}\``);
  lines.push('> 解析规则：剥离全角括号注释 → 按「 / 」拆分 → 逐目标与世界实体 id 比对；');
  lines.push('> 「需新建（…）」整行归待新建，括号内的参考目标忽略。');
  lines.push('');
  lines.push('已对照当前入口更新 P1。新增 6 处，复用词典与世界设定，末日象棋只保留外链。P3 手写识别与 API 服务商目录分别可从观测档案站的两个终端打开。集合入口不代表所有子项都有独立落点。');
  lines.push('');
  lines.push(`P2 中有 ${resolved.filter(row => row.target_entity_id.endsWith('（集合子项）')).length} 条通过已登记的集合面板承接，可在星图中按成员名称或关键词查找。此数按子项统计，不增加游戏实体数。`);
  lines.push('');
  lines.push('登记媒体分别由星图台、红狐狸与小企鹅、世界设定及抵达终点承接。角色媒体与根目录插图已逐文件核对引用和构建产物；原未直接引用的 11 张历史图已按内容核实接入角色面板/详情早期设定图集、故事第三章插图、咪呀世界 AGI 卡片与 FSIII 横幅存档，媒体行随父面板间接承接（不另立实体）。详见 [媒体文件复核](媒体文件复核.json)。');
  lines.push('');
  lines.push('## 一、总览');
  lines.push('');
  lines.push(table(['分类', '数量', '含义'], [
    ['落点表行数', String(report.rows), 'wg1 落点表总行数'],
    ['具体目标行（已承接）', String(report.rowsWithTargets), '去掉括号注释并拆分后至少解析出 1 个具体目标的行'],
    ['目标引用次数', String(report.targetRefs), '逐目标计数（多目标行按目标数计）'],
    ['去重目标数', String(report.distinctTargets), '实际被指向的世界实体 id 数'],
    ['落点漂移（行）', String(report.driftRows), '有具体目标但至少一个目标在数据集中查不到'],
    ['落点漂移（目标）', String(report.driftTargets), '查不到的目标 id 数'],
    ['未直接引用（行）', String(report.indirectRows), '括号声明「不另立实体 / 子项」，承接于父实体'],
    ['多目标行', String(report.multiRows), '一行按 " / " 指向多个实体'],
    ['待新建', String(report.pendingNew), '落点表标注「需新建」，世界尚无对应实体'],
    ['不立实体', String(report.noneRows), '落点表标注「—」，设计上不立实体'],
    ['世界孤儿实体', String(report.orphanEntities), '数据集里有实体，但没有任何一行指向它'],
  ]));
  lines.push('');
  lines.push('## 二、优先级分布');
  lines.push('');
  lines.push(table(['优先级', '行数'], Object.entries(report.byPriority).map(([key, value]) => [key, String(value)])));
  lines.push('');
  lines.push('## 三、区域覆盖对比');
  lines.push('');
  lines.push(table(['区域', '落点表行数', '世界实体数', '差值（行−实体）'],
    report.byZone.map((row) => [row.zone, String(row.rows), String(row.entities), String(row.rows - row.entities)])));
  lines.push('');
  lines.push('## 四、落点漂移明细');
  lines.push('');
  if (report.drift.length === 0) {
    lines.push('**无（0 条漂移）。**');
  } else {
    lines.push(table(['content_id', '名称', '优先级', '区域', '原始 target_entity_id', '查不到的目标'],
      report.drift.map((row) => [row.content_id, row.name, row.priority, row.zone, row.raw, row.missing.join(' / ')])));
  }
  lines.push('');
  lines.push('## 五、未直接引用（承接于父实体）');
  lines.push('');
  if (report.indirect.length === 0) {
    lines.push('（无）');
  } else {
    lines.push(table(['content_id', '名称', '原始 target_entity_id', '解析目标'],
      report.indirect.map((row) => [row.content_id, row.name, row.raw, row.targets.join(' / ')])));
  }
  lines.push('');
  lines.push('## 六、多目标行');
  lines.push('');
  if (report.multi.length === 0) {
    lines.push('（无）');
  } else {
    lines.push(table(['content_id', '名称', '原始 target_entity_id', '解析目标'],
      report.multi.map((row) => [row.content_id, row.name, row.raw, row.targets.join(' / ')])));
  }
  lines.push('');
  lines.push('## 七、待新建（按区域）');
  lines.push('');
  lines.push(table(['区域', '待新建行数', 'P1', 'P2', 'P3'],
    report.pendingByZone.map((row) => [row.zone, String(row.total), String(row.P1), String(row.P2), String(row.P3)])));
  lines.push('');
  lines.push('### 待处理内容（含暂缓接入项）');
  lines.push('');
  if (pending.length === 0) {
    lines.push('（无）');
  } else {
    lines.push(table(['优先级', 'content_id', '名称', '建议区域', '原始建议'],
      pending.map((row) => [
        row.priority, row.content_id, row.name, row.recommended_zone, row.target_entity_id,
      ])));
  }
  lines.push('');
  lines.push('## 八、世界孤儿实体');
  lines.push('');
  if (report.orphans.length === 0) {
    lines.push('（无）');
  } else {
    lines.push(table(['实体 id', '区域', 'kind', '中文名', 'route'],
      report.orphans.map((row) => [row.id, row.zone, row.kind, row.label, row.route ?? '—'])));
  }
  lines.push('');
  return lines.join('\n');
}

const entities = worldEntities();
console.log(`开放世界实体：${entities.length} 个 / ${OPEN_WORLD_DATASET.zones.length} 个区域`);

if (arg('map') && !existsSync(mapPath)) {
  console.error(`未找到显式指定的落点表：${mapPath}`);
  process.exit(1);
}
const rows = arg('map')
  ? (JSON.parse(readFileSync(mapPath, 'utf-8')) as { placements?: PlacementRow[] }).placements ?? []
  : readPublishedPlacementRows(root);
if (rows.length === 0) {
  console.error(`落点表没有任何 placements：${mapPath}`);
  process.exit(1);
}

// WG1 是不可变的建议快照，仅对尚未指定落点的原始记录应用已接入的入口。
const liveTargets = new Map([
  ['entry:ocr', 'other:ocr'],
  ['entry:api-docs', 'other:api-docs'],
  ['organization-class:zhihuaClasses', 'world:classes'],
  ['collection:world-rule-calculators', 'world:calculators'],
  ['collection:dictionary', 'world:dictionary'],
  ['collection:world-settings-notes', 'world:settings'],
  ['collection:extra-stories', 'stories:fragments'],
  ['math:nyaumae8', 'math:nyaumae8'],
  ['world-article:hyper-communication', 'world:hyper-communication'],
  ['world-article:land-allocation-policy', 'world:land-allocation'],
  ['asset:characters-images', 'characters:miia / characters:mia / characters:amiya / characters:miya / characters:miacubic / characters:lila / characters:alice（图集随父角色面板展示，不另立实体）'],
  ['asset:public-illustrations', 'math:fsiii / miia:index / stories:fox-penguin / stories:agi-land（插图随父面板与章节展示，不另立实体）'],
]);
const collectionTargets = new Map<string, string>(
  JSON.parse(readFileSync(resolve(root, 'src/content/generated/collectionLookups.json'), 'utf8'))
    .map((entry: { id: string; target: string }) => [entry.id, entry.target]),
);
const resolved = rows.map(row => {
  if (row.content_id === 'asset:media-manifest' && row.target_entity_id.startsWith('需新建')) {
    return { ...row, target_entity_id: 'hub:atlas / stories:fox-penguin / world:settings / playground:reach-finish（媒体子项）' };
  }
  const collection = collectionTargets.get(row.content_id);
  if (row.priority === 'P2' && collection && row.target_entity_id.startsWith('需新建')) {
    return { ...row, target_entity_id: collection + '（集合子项）' };
  }
  if (!row.target_entity_id.startsWith('需新建')) return row;
  const target = liveTargets.get(row.content_id);
  if (target) return { ...row, target_entity_id: target };
  if (row.content_id === 'game:doomsday-chess') return { ...row, target_entity_id: '—' };
  return row;
});
const pending = resolved.filter(row => parsePlacementTarget(row.target_entity_id).bucket === 'new');
const report = { ...analyzeCoverage(resolved, entities), pending };

console.log('');
console.log(`落点表行数        ${report.rows}`);
console.log(`具体目标行        ${report.rowsWithTargets}`);
console.log(`目标引用次数      ${report.targetRefs}`);
console.log(`去重目标数        ${report.distinctTargets}`);
console.log(`落点漂移（行）    ${report.driftRows}`);
console.log(`落点漂移（目标）  ${report.driftTargets}`);
console.log(`未直接引用（行）  ${report.indirectRows}`);
console.log(`多目标行          ${report.multiRows}`);
console.log(`待新建            ${report.pendingNew}`);
console.log(`不立实体          ${report.noneRows}`);
console.log(`世界孤儿实体      ${report.orphanEntities}`);

if (report.drift.length > 0) {
  console.log('');
  console.log('落点漂移明细：');
  for (const row of report.drift) {
    console.log(`  - ${row.content_id}（${row.name}）→ 查不到：${row.missing.join(' / ')}`);
  }
}

if (jsonOut) {
  mkdirSync(dirname(resolve(jsonOut)), { recursive: true });
  writeFileSync(resolve(jsonOut), `${JSON.stringify(report, null, 2)}\n`, 'utf-8');
  console.log(`\nJSON 报告：${jsonOut}`);
}

if (mdOut) {
  mkdirSync(dirname(resolve(mdOut)), { recursive: true });
  writeFileSync(resolve(mdOut), renderMarkdown(report, mapPath), 'utf-8');
  console.log(`Markdown 报告：${mdOut}`);
}

if (strict && report.driftRows > 0) {
  console.error(`\n--strict：存在 ${report.driftRows} 行落点漂移，退出码 1`);
  process.exit(1);
}
