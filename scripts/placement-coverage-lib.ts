/**
 * WG1 落点覆盖检查的纯函数库。
 *
 * 落点表（`wg1_inventory/inventory_placement_map.json`）的 `target_entity_id` 有四种写法，
 * 早期覆盖报告因为直接整串比对，把 13 行误报成「落点漂移」。这里的解析规则是：
 *
 *   1. `—`（可带括号注释）        → 不立实体（none）
 *   2. `需新建（…）`               → 待新建（new），括号里的参考目标一律忽略
 *   3. 其余：先剥离全角括号注释「（…）」，再按「空格斜杠空格」拆成多个目标
 *      - 括号注释声明「不另立实体 / 子项」→ 记为「未直接引用」，承接于解析出的父实体
 *      - 拆出多于 1 个目标 → 记为「多目标行」
 *
 * 纯函数、无 IO，CLI（scripts/placement-coverage.ts）与单测共用。
 */

export type PlacementBucket = 'none' | 'new' | 'targets';

export interface ParsedTarget {
  bucket: PlacementBucket;
  /** 解析出的具体世界实体 id（new / none 为空数组）。 */
  targets: string[];
  /** 括号注释声明「不另立实体 / 子项」——承接于父实体，不单独占实体名额。 */
  indirect: boolean;
  /** 一行指向多个实体。 */
  multi: boolean;
  /** 括号里的原始注释，便于报告里回显。 */
  note: string;
}

const FULLWIDTH_NOTE = /（[^（）]*）/g;
const NONE_MARKERS = new Set(['—', '-', '–', '', '无']);
const INDIRECT_MARKERS = ['不另立实体', '子项'];

/** 解析一行的 `target_entity_id`。 */
export function parsePlacementTarget(raw: string): ParsedTarget {
  const text = (raw ?? '').trim();

  if (NONE_MARKERS.has(text)) {
    return { bucket: 'none', targets: [], indirect: false, multi: false, note: '' };
  }

  if (text.startsWith('需新建')) {
    const note = (text.match(FULLWIDTH_NOTE)?.[0] ?? '').replace(/^（|）$/g, '');
    // 括号里的「邻接 world:organizations」只是选址参考，不是落点目标。
    return { bucket: 'new', targets: [], indirect: false, multi: false, note };
  }

  const notes = text.match(FULLWIDTH_NOTE) ?? [];
  const note = notes.map((item) => item.replace(/^（|）$/g, '')).join('；');
  const indirect = INDIRECT_MARKERS.some((marker) => note.includes(marker));
  const stripped = text.replace(FULLWIDTH_NOTE, '').trim();

  if (NONE_MARKERS.has(stripped)) {
    return { bucket: 'none', targets: [], indirect: false, multi: false, note };
  }

  const targets = stripped
    .split(' / ')
    .map((item) => item.trim())
    .filter(Boolean);

  return { bucket: 'targets', targets, indirect, multi: targets.length > 1, note };
}

export interface PlacementRow {
  content_id: string;
  name: string;
  category: string;
  recommended_zone: string;
  target_entity_id: string;
  interaction: string;
  priority: string;
  notes: string;
}

export interface WorldEntityRef {
  id: string;
  zone: string;
  kind: string;
  label: string;
  route: string | null;
}

export interface DriftRow {
  content_id: string;
  name: string;
  priority: string;
  zone: string;
  raw: string;
  missing: string[];
}

export interface CoverageReport {
  rows: number;
  rowsWithTargets: number;
  targetRefs: number;
  distinctTargets: number;
  driftRows: number;
  driftTargets: number;
  indirectRows: number;
  multiRows: number;
  pendingNew: number;
  noneRows: number;
  orphanEntities: number;
  byPriority: Record<string, number>;
  byZone: { zone: string; rows: number; entities: number }[];
  pendingByZone: { zone: string; total: number; P1: number; P2: number; P3: number }[];
  pendingP1: PlacementRow[];
  drift: DriftRow[];
  indirect: { content_id: string; name: string; raw: string; targets: string[] }[];
  multi: { content_id: string; name: string; raw: string; targets: string[] }[];
  orphans: WorldEntityRef[];
}

export function analyzeCoverage(rows: PlacementRow[], entities: WorldEntityRef[]): CoverageReport {
  const byId = new Map(entities.map((entity) => [entity.id, entity]));
  const referenced = new Set<string>();

  let rowsWithTargets = 0;
  let targetRefs = 0;
  let indirectRows = 0;
  let multiRows = 0;
  let pendingNew = 0;
  let noneRows = 0;

  const byPriority: Record<string, number> = {};
  const zoneRowCount = new Map<string, number>();
  const pendingZone = new Map<string, { total: number; P1: number; P2: number; P3: number }>();
  const drift: DriftRow[] = [];
  const indirect: CoverageReport['indirect'] = [];
  const multi: CoverageReport['multi'] = [];
  const pendingP1: PlacementRow[] = [];

  for (const row of rows) {
    byPriority[row.priority] = (byPriority[row.priority] ?? 0) + 1;
    zoneRowCount.set(row.recommended_zone, (zoneRowCount.get(row.recommended_zone) ?? 0) + 1);

    const parsed = parsePlacementTarget(row.target_entity_id);

    if (parsed.bucket === 'none') {
      noneRows += 1;
      continue;
    }

    if (parsed.bucket === 'new') {
      pendingNew += 1;
      const zone = row.recommended_zone;
      const entry = pendingZone.get(zone) ?? { total: 0, P1: 0, P2: 0, P3: 0 };
      entry.total += 1;
      if (row.priority === 'P1' || row.priority === 'P2' || row.priority === 'P3') {
        entry[row.priority] += 1;
      }
      pendingZone.set(zone, entry);
      if (row.priority === 'P1') pendingP1.push(row);
      continue;
    }

    rowsWithTargets += 1;
    targetRefs += parsed.targets.length;
    if (parsed.indirect) {
      indirectRows += 1;
      indirect.push({ content_id: row.content_id, name: row.name, raw: row.target_entity_id, targets: parsed.targets });
    }
    if (parsed.multi) {
      multiRows += 1;
      multi.push({ content_id: row.content_id, name: row.name, raw: row.target_entity_id, targets: parsed.targets });
    }

    const missing = parsed.targets.filter((target) => !byId.has(target));
    for (const target of parsed.targets) {
      if (byId.has(target)) referenced.add(target);
    }
    if (missing.length > 0) {
      drift.push({
        content_id: row.content_id,
        name: row.name,
        priority: row.priority,
        zone: row.recommended_zone,
        raw: row.target_entity_id,
        missing,
      });
    }
  }

  const driftTargets = drift.reduce((sum, row) => sum + row.missing.length, 0);
  const orphans = entities.filter((entity) => !referenced.has(entity.id));

  const entityZoneCount = new Map<string, number>();
  for (const entity of entities) {
    entityZoneCount.set(entity.zone, (entityZoneCount.get(entity.zone) ?? 0) + 1);
  }
  const zoneNames = new Set<string>([...zoneRowCount.keys(), ...entityZoneCount.keys()]);
  const byZone = [...zoneNames]
    .map((zone) => ({ zone, rows: zoneRowCount.get(zone) ?? 0, entities: entityZoneCount.get(zone) ?? 0 }))
    .sort((left, right) => right.rows - left.rows || left.zone.localeCompare(right.zone));

  const pendingByZone = [...pendingZone.entries()]
    .map(([zone, value]) => ({ zone, ...value }))
    .sort((left, right) => right.total - left.total || left.zone.localeCompare(right.zone));

  return {
    rows: rows.length,
    rowsWithTargets,
    targetRefs,
    distinctTargets: referenced.size,
    driftRows: drift.length,
    driftTargets,
    indirectRows,
    multiRows,
    pendingNew,
    noneRows,
    orphanEntities: orphans.length,
    byPriority,
    byZone,
    pendingByZone,
    pendingP1,
    drift,
    indirect,
    multi,
    orphans,
  };
}
