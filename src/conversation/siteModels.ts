/**
 * 本站自研浏览器模型（Nyaumae-Gibberisher / Nyaumae-Storyteller）的统一入口。
 * 组件和适配器只跟这里打交道，具体权重格式由各自的 runtime 负责。
 */
import { charLstmDisplayName, isCharLstmModelName, loadCharLstmModel, preloadCharLstmModel } from './charlstmRuntime.ts';
import type { ModelDownloadProgress, ModelDownloadProgressHandler } from './modelDownload.ts';
import { isNyauGptModelName, loadNyauGptModel, nyauGptDisplayName, preloadNyauGptModel } from './nyauGptRuntime.ts';

export type SiteModelStage = 'fetch' | 'parse' | 'ready';
export type SiteModelProgress = ModelDownloadProgress;
export type SiteModelProgressHandler = ModelDownloadProgressHandler;

export interface SiteModel {
  readonly name: string;
  generate(seed: string, options: {
    maxChars: number;
    temperature: number;
    topP?: number;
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
  'nyaumae-gpt-storyteller-5m': 18_604_091,
};

export function siteModelBytes(model: string): number | null {
  return SITE_MODEL_BYTES[model] ?? null;
}

/** 权重在站点里的相对路径（用于下载链接）。 */
export function siteModelWeightsPath(model: string): string | null {
  if (isNyauGptModelName(model)) return `models/nyaumae-gpt/${model}.npz`;
  if (isCharLstmModelName(model)) return `models/nyaumae-charlstm/${model}.npz`;
  return null;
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
