/**
 * 本地场景预览（可选模式）的数据契约。
 *
 * 数据由 WG7 交付目录的 `build_local_scene.py` 生成，落在
 * `public/local-scene/`：manifest + 按「区 / 子片」分块的细节 JSON +
 * 按区分块的落点映射 JSON。全部落位为**候选**，source / canon 标记原样保留。
 *
 * 约束（与主世界解耦）：
 *  - 这些条目**不进入** `atlas.ts` 的 `ENTITIES` / `ENTITY_BY_ID` / `TOTAL_ENTITIES`；
 *  - **不写入存档**（`storage.ts` 的 `validateSave` 只认主世界实体 id）；
 *  - `undetermined` 分块保持待定，**不归区、不实例化**；
 *  - 落点映射分块只作可追溯数据，**不实例化几何、不提供目录式入口**。
 */

export type LocalBlueprint =
  | 'bench'
  | 'crate'
  | 'switch'
  | 'sign'
  | 'gangway'
  | 'canopy'
  | 'lamp'
  | 'vessel'
  | 'net'
  | 'marker';

export interface LocalSceneEntry {
  id: string;
  zone: string;
  subarea: string;
  theme: string;
  name: string;
  scene: string;
  interaction: string;
  /** 原始设定来源标记（既有 / 候选 / 既有+候选），不得抹掉。 */
  source: string;
  /** canon 复核状态，原样保留。 */
  canon: string;
  batch: string;
  appearance: string;
  purpose: string;
  implementation: string;
  blueprint: LocalBlueprint;
  /** 首批 24 个港口细节之一：使用细化几何。 */
  batch1: boolean;
  trace: { registry: string; batchFile: string };
}

export interface LocalSector {
  /** 扇区中心角（弧度），相对区域中心。 */
  angle: number;
  /** 扇区张角（弧度）。 */
  arc: number;
  /** 内 / 外半径，占区域半径的比例。 */
  inner: number;
  outer: number;
}

export interface LocalSceneChunkMeta {
  id: string;
  zone: string;
  subarea: string;
  file: string;
  entries: number;
  batch1: number;
  /** false 表示保持待定（undetermined），运行时永不加载几何。 */
  instantiable: boolean;
  sector: LocalSector | null;
}

export interface LocalPlacementChunkMeta {
  zone: string;
  file: string;
  entries: number;
  instantiable: false;
  note: string;
}

export interface LocalSceneManifest {
  version: number;
  generatedBy: string;
  disclaimer: string;
  counts: {
    details: number;
    detailChunks: number;
    placements: number;
    placementChunks: number;
    undetermined: number;
    batch1: number;
  };
  batch1: { chunk: string; ids: string[] };
  chunks: LocalSceneChunkMeta[];
  placements: LocalPlacementChunkMeta[];
  excluded: { placements: Array<Record<string, string>>; reason: string };
}

export interface LocalSceneChunk {
  chunkId: string;
  zone: string;
  subarea: string;
  entryCount: number;
  instantiable: boolean;
  entries: LocalSceneEntry[];
}

export interface LocalPlacementRow {
  content_id: string;
  name: string;
  category: string;
  priority: string;
  zone: string;
  bucket: string;
  targets: string[];
  targetRaw: string;
  interaction: string;
  notes: string;
}

export interface LocalPlacementChunk {
  zone: string;
  entryCount: number;
  entries: LocalPlacementRow[];
}

/** 预览层的运行期统计：索引 / 已加载 / 已实例化 / 可交互 四层分开计。 */
export interface LocalSceneStats {
  enabled: boolean;
  indexedChunks: number;
  indexedEntries: number;
  loadedChunks: number;
  loadedEntries: number;
  instantiated: number;
  interactable: number;
  batch1Instantiated: number;
  pendingChunks: number;
  placementChunksLoaded: number;
  placementRowsLoaded: number;
  error: string | null;
}

export interface LocalSceneSnapshot {
  enabled: boolean;
  targetId: string | null;
  targetName: string | null;
  targetCanon: string | null;
  panelId: string | null;
  seated: boolean;
  switchedOn: boolean;
  atHarbor: boolean;
  stats: LocalSceneStats;
}
