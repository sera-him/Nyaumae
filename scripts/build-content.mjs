/**
 * 统一内容数据源 → 下游产物的构建脚本。
 *
 *   npm run content:build     校验内容并重新生成 src/content/generated/*
 *   npm run content:check     只校验，不写文件；生成物过期时以非零退出
 *
 * 产物：
 *   src/content/generated/openWorldDataset.ts   开放世界数据接口（渲染引擎只读这份）
 *   src/content/generated/contentManifest.json  内容清单（各类条目数、版本号）
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { collectContentRecords } from '../src/content/registry.ts';
import { CONTENT_SCHEMA_VERSION, validateContentRecords } from '../src/content/schema.ts';
import { buildOpenWorldDataset } from '../src/content/openWorldSeeds.ts';

const ROOT = path.resolve(import.meta.dirname, '..');
const GENERATED_DIR = path.join(ROOT, 'src', 'content', 'generated');
const DATASET_FILE = path.join(GENERATED_DIR, 'openWorldDataset.ts');
const MANIFEST_FILE = path.join(GENERATED_DIR, 'contentManifest.json');
const CHECK_ONLY = process.argv.includes('--check');

const errors = [];

/* ─── 1. 内容记录校验 ─────────────────────────────────────────────────────── */

const zhRecords = collectContentRecords('zh');
const enRecords = collectContentRecords('en');

for (const locale of ['zh', 'en']) {
  const records = locale === 'zh' ? zhRecords : enRecords;
  if (records.length === 0) errors.push(`${locale}: 没有收集到任何内容记录`);
  for (const message of validateContentRecords(records)) errors.push(`${locale}: ${message}`);
}

const zhIds = new Set(zhRecords.map((record) => record.id));
const enIds = new Set(enRecords.map((record) => record.id));

for (const id of zhIds) {
  if (!enIds.has(id)) errors.push(`英文镜像缺少记录 ${id}`);
}
for (const id of enIds) {
  if (!zhIds.has(id)) errors.push(`中文源缺少记录 ${id}`);
}
for (const record of enRecords) {
  if (!record.title.trim()) errors.push(`en: ${record.id} 缺少英文标题`);
}

/* ─── 2. 开放世界数据接口校验 ─────────────────────────────────────────────── */

const dataset = buildOpenWorldDataset();
const ZONE_IDS = ['hub', 'miia', 'world', 'stories', 'characters', 'math', 'playground', 'ai', 'other'];

if (dataset.zones.length !== ZONE_IDS.length) errors.push(`开放世界区域数应为 ${ZONE_IDS.length}，实际 ${dataset.zones.length}`);
for (const zoneId of ZONE_IDS) {
  if (!dataset.zones.some((zone) => zone.id === zoneId)) errors.push(`缺少区域定义 ${zoneId}`);
  if (!Array.isArray(dataset.seeds[zoneId])) errors.push(`缺少区域实体列表 ${zoneId}`);
}

const PANEL_RECORD_PREFIX = {
  character: 'character:',
  story: 'story:',
  'miia-text': 'miia-text:',
  'timeline-event': 'timeline:',
  organization: 'organization:',
  game: 'game:',
  scratch: 'game:',
};

const entityIds = new Set();
for (const [zoneId, seeds] of Object.entries(dataset.seeds)) {
  for (const seed of seeds) {
    if (!seed.id) { errors.push(`${zoneId}: 实体缺少 id`); continue; }
    if (entityIds.has(seed.id)) errors.push(`实体 id 重复：${seed.id}`);
    entityIds.add(seed.id);
    if (!seed.label?.zh || !seed.label?.en) errors.push(`实体 ${seed.id} 缺少中英文标签`);
    if (!seed.hint?.zh || !seed.hint?.en) errors.push(`实体 ${seed.id} 缺少中英文提示`);
    if (!seed.caption) errors.push(`实体 ${seed.id} 缺少 caption`);
    if (seed.route !== undefined && !seed.route.startsWith('/')) errors.push(`实体 ${seed.id} 的 route 必须以 / 开头`);
    const prefix = PANEL_RECORD_PREFIX[seed.panel?.type];
    if (prefix) {
      const recordId = `${prefix}${seed.panel.id}`;
      if (!zhIds.has(recordId)) errors.push(`实体 ${seed.id} 指向不存在的内容记录 ${recordId}`);
    }
  }
}

/* ─── 3. 生成产物 ─────────────────────────────────────────────────────────── */

const HEADER = [
  '// 本文件由 scripts/build-content.mjs 自动生成，请勿手动修改。',
  '// 修改内容后运行 `npm run content:build` 重新生成。',
  '',
].join('\n');

const datasetSource = `${HEADER}import type { OpenWorldDataset } from '../openWorldTypes';

export const OPEN_WORLD_DATASET: OpenWorldDataset = ${JSON.stringify(dataset, null, 2)};
`;

const collectionCounts = {};
for (const record of zhRecords) {
  const key = `${record.kind}`;
  collectionCounts[key] = (collectionCounts[key] ?? 0) + 1;
}

const manifest = {
  schemaVersion: CONTENT_SCHEMA_VERSION,
  openWorldDataVersion: dataset.version,
  locales: { zh: zhRecords.length, en: enRecords.length },
  collections: collectionCounts,
  openWorld: {
    zones: dataset.zones.length,
    entities: entityIds.size,
  },
};
const manifestSource = `${JSON.stringify(manifest, null, 2)}\n`;

if (errors.length > 0) {
  console.error(`内容校验失败，共 ${errors.length} 个问题：`);
  for (const message of errors) console.error(`  - ${message}`);
  process.exit(1);
}

if (CHECK_ONLY) {
  const stale = [];
  if (!existsSync(DATASET_FILE) || readFileSync(DATASET_FILE, 'utf8') !== datasetSource) stale.push(DATASET_FILE);
  if (!existsSync(MANIFEST_FILE) || readFileSync(MANIFEST_FILE, 'utf8') !== manifestSource) stale.push(MANIFEST_FILE);
  if (stale.length > 0) {
    console.error('生成物已过期，请运行 `npm run content:build`：');
    for (const file of stale) console.error(`  - ${path.relative(ROOT, file)}`);
    process.exit(1);
  }
  console.log(`内容校验通过：中文 ${zhRecords.length} 条，英文 ${enRecords.length} 条，开放世界 ${entityIds.size} 个实体。`);
  process.exit(0);
}

mkdirSync(GENERATED_DIR, { recursive: true });
writeFileSync(DATASET_FILE, datasetSource, 'utf8');
writeFileSync(MANIFEST_FILE, manifestSource, 'utf8');
console.log(`已生成开放世界数据：${dataset.zones.length} 个区域，${entityIds.size} 个实体；内容记录 中文 ${zhRecords.length} 条，英文 ${enRecords.length} 条。`);
for (const [kind, count] of Object.entries(collectionCounts)) console.log(`  ${kind}: ${count}`);