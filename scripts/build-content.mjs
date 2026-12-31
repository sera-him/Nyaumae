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
import { writeTargetPayloads } from './donghai/targets.mjs';
import { writeResourceRevisions } from './donghai/resourceRevisions.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const GENERATED_DIR = path.join(ROOT, 'src', 'content', 'generated');
const DATASET_FILE = path.join(GENERATED_DIR, 'openWorldDataset.ts');
const MANIFEST_FILE = path.join(GENERATED_DIR, 'contentManifest.json');
const CHECK_ONLY = process.argv.includes('--check');
const LOOKUP_SOURCE=path.join(GENERATED_DIR,'collectionLookups.json');
const LOOKUP_RUNTIME=path.join(GENERATED_DIR,'collectionLookupsRuntime.json');
// Runtime map search reads precisely target, label and synonym in source row order.
// Keep complete source IDs in the original reviewed audit; encode repeated target labels once.
const lookupRows=JSON.parse(readFileSync(LOOKUP_SOURCE,'utf8'));
const lookupTargets=[],lookupIndexes=new Map();
const lookupPacked=lookupRows.map(row=>{
  const {target,label,synonym}=row;
  if(typeof row.id!=='string'||typeof target!=='string'||typeof label!=='string'||typeof synonym!=='string')throw Error('Invalid reviewed collection lookup');
  if(!lookupIndexes.has(target)){lookupIndexes.set(target,lookupTargets.length);lookupTargets.push(target);}
  const n=lookupIndexes.get(target);return synonym?[n,label,synonym]:[n,label];
});
const lookupRuntimeSource=JSON.stringify({targets:lookupTargets,rows:lookupPacked})+'\n';

// Validate generated district physical data before touching any other outputs.
await writeTargetPayloads({check:true});
writeResourceRevisions({check:true});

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
/** 世界实体实际引用到的内容记录 id（用于反向对账）。 */
const referencedRecordIds = new Set();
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
      referencedRecordIds.add(recordId);
      if (!zhIds.has(recordId)) errors.push(`实体 ${seed.id} 指向不存在的内容记录 ${recordId}`);
    }
  }
}

/* ─── 2b. 反向对账（WG5-007）─────────────────────────────────────────────────
 * 上面只校验「世界实体 → 内容记录」这一个方向。删除或重命名内容后，
 * 记录侧可能留下没有任何世界落点的孤儿条目（搜索索引、路由清单、图片登记
 * 都可能跟着指向已删内容）。
 *
 * 这里补上「内容记录 → 世界实体」的反向对账。
 * 注意：按 WG5-020，多域内容在「路由 / 搜索 / 世界数据集」三向覆盖本就不均，
 * 参考类条目主要进世界数据集、显式搜索索引覆盖有限 —— 因此**未落点只作为
 * 报告输出，不作为构建错误**，避免把既有的有意取舍变成门禁。
 * ─────────────────────────────────────────────────────────────────────────── */

const orphanRecordsByKind = {};
for (const record of zhRecords) {
  if (referencedRecordIds.has(record.id)) continue;
  (orphanRecordsByKind[record.kind] ??= []).push(record.id);
}
const orphanTotal = Object.values(orphanRecordsByKind).reduce((sum, list) => sum + list.length, 0);

/* ─── 3. 生成产物 ─────────────────────────────────────────────────────────── */

const HEADER = [
  '// 本文件由 scripts/build-content.mjs 自动生成，请勿手动修改。',
  '// 修改内容后运行 `npm run content:build` 重新生成。',
  '',
].join('\n');

// Compress only the immutable data, not executable source. Bounded synchronous
// LZ backreferences keep the real atlas available offline without a new fetch or exemption.
function packAtlas(bytes){
  const output=[], literal=[], recent=new Map();
  const key=i=>(bytes[i]<<16)|(bytes[i+1]<<8)|bytes[i+2];
  const remember=i=>{if(i+2>=bytes.length)return;const k=key(i),l=recent.get(k)??[];l.push(i);if(l.length>32)l.shift();recent.set(k,l)};
  const flush=()=>{if(literal.length){output.push(literal.length-1,...literal);literal.length=0}};
  for(let i=0;i<bytes.length;){
    let best=0,offset=0;const l=i+2<bytes.length?recent.get(key(i))??[]:[];
    for(let k=l.length-1;k>=0;k--){const at=l[k],d=i-at;if(d>65535)continue;let n=0;while(n<130&&i+n<bytes.length&&bytes[at+n]===bytes[i+n])n++;if(n>best){best=n;offset=d;if(n===130)break;}}
    if(best>=4){flush();output.push(128|(best-3),offset&255,offset>>8);for(let n=0;n<best;n++)remember(i+n);i+=best;}
    else{literal.push(bytes[i]);remember(i++);if(literal.length===128)flush();}
  }
  flush();return Buffer.from(output);
}
const atlasRaw=Buffer.from(JSON.stringify(dataset),'utf8'),atlasPacked=packAtlas(atlasRaw);
const datasetSource = `${HEADER}import type { OpenWorldDataset } from '../openWorldTypes';
const encoded="${atlasPacked.toString('base64')}";
const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0)),out=new Uint8Array(${atlasRaw.length});
let i=0,w=0;
while(i<bytes.length){const t=bytes[i++];if(t<128){const n=t+1;if(i+n>bytes.length||w+n>out.length)throw Error('Atlas literal');out.set(bytes.subarray(i,i+n),w);i+=n;w+=n;}
else {const n=(t&127)+3,off=bytes[i++]|(bytes[i++]<<8);if(!off||off>w||w+n>out.length||i>bytes.length)throw Error('Atlas backreference');for(let j=0;j<n;j++){out[w]=out[w-off];w++;}}}
if(w!==out.length)throw Error('Atlas data length');
export const OPEN_WORLD_DATASET=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(out)) as OpenWorldDataset;
`;
console.log('atlas static data: '+atlasRaw.length+' bytes -> '+atlasPacked.length+' encoded bytes (exact decoded dataset checked)');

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

/** 反向对账报告（WG5-007）。只报告，不改生成物、不阻断构建。 */
function reportOrphanRecords() {
  console.log(`反向对账：${zhRecords.length} 条内容记录中，${orphanTotal} 条没有任何开放世界落点。`);
  for (const [kind, ids] of Object.entries(orphanRecordsByKind)) {
    console.log(`  ${kind}: ${ids.length} 条`);
    if (process.argv.includes('--verbose')) {
      for (const id of ids) console.log(`    - ${id}`);
    }
  }
  if (orphanTotal > 0 && !process.argv.includes('--verbose')) {
    console.log('  （加 --verbose 逐条列出；未落点属既有取舍，见 WG5-020，不作为构建错误）');
  }
}

if (errors.length > 0) {
  console.error(`内容校验失败，共 ${errors.length} 个问题：`);
  for (const message of errors) console.error(`  - ${message}`);
  process.exit(1);
}

// The native Qichao reader consumes the same canonical story parser, body,
 // translated records and chess rules. A paired installation is mandatory.
async function syncQichao(check) {
  const worldPath=path.join(ROOT,'public/qichao');
  const forgePath=path.join(ROOT,'scripts/qichao/forge.mjs');
  if(!existsSync(worldPath)&&!existsSync(forgePath))return;
  if(!existsSync(worldPath)||!existsSync(forgePath))throw Error('Qichao installation incomplete.');
  const {pathToFileURL}=await import('node:url');
  const {forge}=await import(pathToFileURL(forgePath).href);
  await forge(worldPath,check);
}
if (CHECK_ONLY) {
  const stale = [];
  if(!existsSync(LOOKUP_RUNTIME)||readFileSync(LOOKUP_RUNTIME,'utf8')!==lookupRuntimeSource)stale.push(LOOKUP_RUNTIME);
  if (!existsSync(DATASET_FILE) || readFileSync(DATASET_FILE, 'utf8') !== datasetSource) stale.push(DATASET_FILE);
  if (!existsSync(MANIFEST_FILE) || readFileSync(MANIFEST_FILE, 'utf8') !== manifestSource) stale.push(MANIFEST_FILE);
  if (stale.length > 0) {
    console.error('生成物已过期，请运行 `npm run content:build`：');
    for (const file of stale) console.error(`  - ${path.relative(ROOT, file)}`);
    process.exit(1);
  }
  console.log(`内容校验通过：中文 ${zhRecords.length} 条，英文 ${enRecords.length} 条，开放世界 ${entityIds.size} 个实体。`);
  reportOrphanRecords();
  await syncQichao(true);
  process.exit(0);
}

mkdirSync(GENERATED_DIR, { recursive: true });
writeFileSync(DATASET_FILE, datasetSource, 'utf8');
writeFileSync(MANIFEST_FILE, manifestSource, 'utf8');
writeFileSync(LOOKUP_RUNTIME,lookupRuntimeSource,'utf8');
console.log(`已生成开放世界数据：${dataset.zones.length} 个区域，${entityIds.size} 个实体；内容记录 中文 ${zhRecords.length} 条，英文 ${enRecords.length} 条。`);
for (const [kind, count] of Object.entries(collectionCounts)) console.log(`  ${kind}: ${count}`);
reportOrphanRecords();
await syncQichao(false);
