/**
 * 本地场景数据的按需加载器（可注入 fetch，便于单测）。
 *
 * 只加载 manifest 里声明的分块；`instantiable === false` 的分块
 * （undetermined 待定）**永不加载几何**，落点映射分块只在进入对应区域时
 * 读取一次并缓存，供追溯使用，不产生任何可见入口。
 */

import type {
  LocalPlacementChunk,
  LocalPlacementChunkMeta,
  LocalSceneChunk,
  LocalSceneChunkMeta,
  LocalSceneManifest,
} from './types';

export type FetchLike = (input: string) => Promise<{ ok: boolean; status: number; json: () => Promise<unknown> }>;

export interface LocalSceneLoader {
  loadManifest(): Promise<LocalSceneManifest>;
  loadChunk(meta: LocalSceneChunkMeta): Promise<LocalSceneChunk>;
  loadPlacements(meta: LocalPlacementChunkMeta): Promise<LocalPlacementChunk>;
  /** 已加载的分块数与条目数，用于覆盖率统计。 */
  stats(): { chunks: number; entries: number; placementChunks: number; placementRows: number };
  hasChunk(id: string): boolean;
  reset(): void;
}

const MAX_CACHED_CHUNKS = 6;

function joinUrl(base: string, file: string): string {
  const trimmed = base.endsWith('/') ? base.slice(0, -1) : base;
  return `${trimmed}/${file}`;
}

export function createLocalSceneLoader(baseUrl: string, fetchImpl: FetchLike): LocalSceneLoader {
  let manifestPromise: Promise<LocalSceneManifest> | null = null;
  const chunks = new Map<string, LocalSceneChunk>();
  const inFlight = new Map<string, Promise<LocalSceneChunk>>();
  const placements = new Map<string, LocalPlacementChunk>();

  const request = async <T>(url: string): Promise<T> => {
    const response = await fetchImpl(url);
    if (!response.ok) throw new Error(`local-scene ${url} → HTTP ${response.status}`);
    return (await response.json()) as T;
  };

  const loader: LocalSceneLoader = {
    loadManifest() {
      if (!manifestPromise) manifestPromise = request<LocalSceneManifest>(joinUrl(baseUrl, 'manifest.json'));
      return manifestPromise;
    },

    async loadChunk(meta) {
      if (!meta.instantiable) throw new Error(`分块 ${meta.id} 保持待定，不参与实例化`);
      const cached = chunks.get(meta.id);
      if (cached) {
        // 刷新 LRU 顺序。
        chunks.delete(meta.id);
        chunks.set(meta.id, cached);
        return cached;
      }
      const pending = inFlight.get(meta.id);
      if (pending) return pending;
      const promise = request<LocalSceneChunk>(joinUrl(baseUrl, meta.file))
        .then((chunk) => {
          chunks.set(meta.id, chunk);
          inFlight.delete(meta.id);
          while (chunks.size > MAX_CACHED_CHUNKS) {
            const oldest = chunks.keys().next();
            if (oldest.done) break;
            chunks.delete(oldest.value);
          }
          return chunk;
        })
        .catch((reason) => {
          inFlight.delete(meta.id);
          throw reason;
        });
      inFlight.set(meta.id, promise);
      return promise;
    },

    async loadPlacements(meta) {
      const cached = placements.get(meta.zone);
      if (cached) return cached;
      const chunk = await request<LocalPlacementChunk>(joinUrl(baseUrl, meta.file));
      placements.set(meta.zone, chunk);
      return chunk;
    },

    stats() {
      let entries = 0;
      for (const chunk of chunks.values()) entries += chunk.entries.length;
      let placementRows = 0;
      for (const chunk of placements.values()) placementRows += chunk.entries.length;
      return { chunks: chunks.size, entries, placementChunks: placements.size, placementRows };
    },

    hasChunk(id) {
      return chunks.has(id);
    },

    reset() {
      manifestPromise = null;
      chunks.clear();
      inFlight.clear();
      placements.clear();
    },
  };

  return loader;
}

/** 预览模式开关：默认关闭，仅在 URL 带 `localScene` 时启用。 */
export function isLocalSceneEnabled(search: string): boolean {
  if (!search) return false;
  const value = new URLSearchParams(search).get('localScene');
  return value !== null && value !== '0' && value !== 'false';
}
