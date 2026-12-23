/**
 * 本站自研浏览器模型（Nyaumae-Gibberisher / Nyaumae-Storyteller）的统一入口。
 * 组件和适配器只跟这里打交道，具体权重格式由各自的 runtime 负责。
 */
import { charLstmDisplayName, isCharLstmModelName, loadCharLstmModel, preloadCharLstmModel } from './charlstmRuntime.ts';
import type { ModelDownloadProgress, ModelDownloadProgressHandler } from './modelDownload.ts';
import { clearModelWeights, modelWeightsCacheInfo, type WeightsCacheInfo } from './modelStore.ts';
import { isNyauGptModelName, loadNyauGptModel, normalizeNyauGptModelName, nyauGptDisplayName, nyauGptPartPaths, preloadNyauGptModel } from './nyauGptRuntime.ts';

export type SiteModelStage = 'fetch' | 'parse' | 'ready';
export type SiteModelProgress = ModelDownloadProgress;
export type SiteModelProgressHandler = ModelDownloadProgressHandler;

export interface SiteModel {
  readonly name: string;
  generate(seed: string, options: {
    maxChars: number;
    temperature: number;
    topP?: number;
    repetitionPenalty?: number;
    signal?: AbortSignal;
    onChar?: (char: string) => void;
    onStage?: (stage: 'warm' | 'write') => void;
  }): Promise<string>;
}

export type SiteModelFamily = 'gibberisher' | 'storyteller';

export function siteModelFamily(model: string): SiteModelFamily | null {
  if (isCharLstmModelName(model)) return 'gibberisher';
  if (isNyauGptModelName(model)) return 'storyteller';
  return null;
}

/** 是否本站自研、可在浏览器里直接跑的模型。 */
export function isSiteBrowserModel(model: string): boolean {
  return siteModelFamily(model) !== null;
}

export function siteModelProvider(model: string): string {
  const family = siteModelFamily(model);
  if (family === 'storyteller') return 'Nyaumae-Storyteller';
  if (family === 'gibberisher') return 'Nyaumae-Gibberisher';
  return model;
}

export function siteModelDisplayName(model: string): string {
  if (isNyauGptModelName(model)) return nyauGptDisplayName(model);
  if (isCharLstmModelName(model)) return charLstmDisplayName(model);
  return model;
}

/** 已知权重的精确字节数；服务器没有回传 Content-Length 时用它兜底显示百分比。 */
const SITE_MODEL_BYTES: Record<string, number> = {
  'nyaumae-charlstm-0.56m': 2_102_610,
  'nyaumae-charlstm-1.25m': 4_639_794,
  'nyaumae-gpt-storyteller-0.94m': 3_490_273,
  'nyaumae-v1': 15_020_239,
  'nyaumae-v1.1': 147_992_380,
  'nyaumae-gpt-storyteller-5m': 18_604_091,
};

export function siteModelBytes(model: string): number | null {
  return SITE_MODEL_BYTES[model] ?? SITE_MODEL_BYTES[normalizeNyauGptModelName(model)] ?? null;
}

/** 权重在站点里的相对路径（用于下载链接）。 */
export function siteModelWeightsPath(model: string): string | null {
  if (isNyauGptModelName(model)) return `models/nyaumae-gpt/${normalizeNyauGptModelName(model)}.npz`;
  if (isCharLstmModelName(model)) return `models/nyaumae-charlstm/${model}.npz`;
  return null;
}

/** 权重的全部相对路径：分片模型会返回多个分片，普通模型只有一个文件。 */
export function siteModelWeightsUrls(model: string): string[] | null {
  if (isNyauGptModelName(model)) {
    const parts = nyauGptPartPaths(model);
    if (parts) return parts;
  }
  const single = siteModelWeightsPath(model);
  return single ? [single] : null;
}

/** 拼上部署路径后的真实地址；缓存仓库就是按这组地址认权重的。 */
export function siteModelWeightsAbsoluteUrls(model: string): string[] {
  const base = import.meta.env.BASE_URL || '/';
  return (siteModelWeightsUrls(model) ?? []).map((path) => `${base}${path}`);
}

/** 这份权重在本机存了没有；null 表示当前环境没有可用的本机存储。 */
export function siteModelCacheInfo(model: string): Promise<WeightsCacheInfo | null> {
  const urls = siteModelWeightsAbsoluteUrls(model);
  if (!urls.length) return Promise.resolve(null);
  return modelWeightsCacheInfo(urls, siteModelBytes(model));
}

/** 清掉这份权重占的本机空间，下次打开会重新下载一次。 */
export function clearSiteModelCache(model: string): Promise<boolean> {
  const urls = siteModelWeightsAbsoluteUrls(model);
  return clearModelWeights(urls);
}

export function loadSiteModel(
  model: string,
  onStage?: (stage: SiteModelStage) => void,
  onProgress?: SiteModelProgressHandler,
  signal?: AbortSignal,
): Promise<SiteModel> {
  const bytes = siteModelBytes(model) ?? undefined;
  if (isNyauGptModelName(model)) return loadNyauGptModel(model, onStage, onProgress, bytes, signal);
  if (isCharLstmModelName(model)) return loadCharLstmModel(model, onStage, onProgress, bytes, signal);
  return Promise.reject(new Error(`不是本站的浏览器模型：${model}`));
}

export function preloadSiteModel(model: string): void {
  const bytes = siteModelBytes(model) ?? undefined;
  if (isNyauGptModelName(model)) preloadNyauGptModel(model, bytes);
  else if (isCharLstmModelName(model)) preloadCharLstmModel(model, bytes);
}
