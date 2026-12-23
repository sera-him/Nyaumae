/**
 * 在浏览器里直接运行 Nyaumae-Storyteller（字符级 GPT）权重（.npz）。
 *
 * 权重来自 public/models/nyaumae-gpt/*.npz：ZIP 里装 .npy 数组，由 npzReader 解析。
 * 架构与训练脚本一致：pre-LN Transformer，GELU MLP，权重绑定，可学习位置嵌入。
 * 0.94M 与 5.0M 档位都由配置驱动；5.0M 检查点额外保存了线性层偏置，运行时按需叠加。
 */

import { arrayOf, decodeUcs4, extractEntry, parseNpy, parseZipEntries, type NpyArray } from './npzReader.ts';
import type { ModelDownloadProgress, ModelDownloadProgressHandler } from './modelDownload.ts';
import { readModelWeights } from './modelStore.ts';

const MODEL_PATH = 'models/nyaumae-gpt';

/**
 * 超过 Cloudflare Pages 单文件 25 MiB 上限的权重，按固定大小切片存放，
 * 文件名形如 nyaumae-v1.1.npz.part0；加载时按顺序拼接还原。
 */
const CHUNKED_MODELS: Record<string, { parts: number; totalBytes: number; version: string }> = {
  // version 会拼进分片 URL：同名覆盖权重时必须改这个值，否则浏览器会一直用缓存的旧分片。
  'nyaumae-v1.1': { parts: 6, totalBytes: 147_992_380, version: '1' },
};

export type NyauGptStage = 'fetch' | 'parse' | 'ready';

export class NyauGptError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NyauGptError';
  }
}

interface GptConfig {
  vocab_size: number;
  block_size: number;
  n_layer: number;
  n_head: number;
  n_embd: number;
}

interface LayerWeights {
  ln1w: Float32Array;
  ln1b: Float32Array;
  qkv: Float32Array;
  qkvBias?: Float32Array;
  attnProj: Float32Array;
  attnProjBias?: Float32Array;
  ln2w: Float32Array;
  ln2b: Float32Array;
  fc: Float32Array;
  fcBias?: Float32Array;
  mlpProj: Float32Array;
  mlpProjBias?: Float32Array;
  kCache: Float32Array;
  vCache: Float32Array;
}

/** out[r] = bias[r] + Σ_c w[r][c] * x[c]（PyTorch Linear 的权重布局）。 */
function matvec(w: Float32Array, rows: number, cols: number, x: Float32Array, out: Float32Array, bias?: Float32Array): void {
  for (let row = 0; row < rows; row += 1) {
    let sum = bias ? bias[row] : 0;
    const offset = row * cols;
    for (let c = 0; c < cols; c += 1) sum += w[offset + c] * x[c];
    out[row] = sum;
  }
}

/** PyTorch LayerNorm（eps=1e-5，逐位置）。 */
function layerNorm(x: Float32Array, weight: Float32Array, bias: Float32Array, out: Float32Array): void {
  const n = x.length;
  let mean = 0;
  for (let i = 0; i < n; i += 1) mean += x[i];
  mean /= n;
  let variance = 0;
  for (let i = 0; i < n; i += 1) {
    const diff = x[i] - mean;
    variance += diff * diff;
  }
  variance /= n;
  const inv = 1 / Math.sqrt(variance + 1e-5);
  for (let i = 0; i < n; i += 1) out[i] = (x[i] - mean) * inv * weight[i] + bias[i];
}

/** Abramowitz–Stegun 7.1.26，误差 < 1.5e-7，足够还原 F.gelu 的精确版。 */
function erf(x: number): number {
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * ax);
  const poly = ((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592;
  return sign * (1 - poly * t * Math.exp(-ax * ax));
}

function gelu(x: number): number {
  return 0.5 * x * (1 + erf(x * 0.7071067811865476));
}

function yieldToUi(): Promise<void> {
  return new Promise((resolve) => globalThis.setTimeout(resolve, 0));
}

export class NyauGptModel {
  readonly name: string;
  readonly vocab: string[];
  readonly vocabSize: number;
  readonly parameters: number;
  private readonly stoi: Map<string, number>;
  private readonly eosId: number | undefined;
  private readonly cfg: GptConfig;
  private readonly wte: Float32Array;
  private readonly wpe: Float32Array;
  private readonly lnfW: Float32Array;
  private readonly lnfB: Float32Array;
  private readonly layers: LayerWeights[];
  private readonly x: Float32Array;
  private readonly h: Float32Array;
  private readonly qkvOut: Float32Array;
  private readonly att: Float32Array;
  private readonly projOut: Float32Array;
  private readonly fcOut: Float32Array;
  private readonly scores: Float32Array;
  private readonly logits: Float32Array;
  private readonly probs: Float32Array;
  private readonly order: Int32Array;
  private readonly blockedTokens: Uint8Array;
  private pos = 0;

  constructor(name: string, vocab: string[], cfg: GptConfig, arrays: Record<string, Float32Array>) {
    const emb = cfg.n_embd;
    this.name = name;
    this.vocab = vocab;
    this.vocabSize = vocab.length;
    this.stoi = new Map(vocab.map((char, index) => [char, index]));
    this.eosId = this.stoi.get('<|eos|>');
    this.cfg = cfg;
    this.wte = arrays.wte;
    this.wpe = arrays.wpe;
    this.lnfW = arrays.ln_f_w;
    this.lnfB = arrays.ln_f_b;
    this.layers = [];
    let paramCount = this.wte.length + this.wpe.length + this.lnfW.length + this.lnfB.length;
    for (let i = 0; i < cfg.n_layer; i += 1) {
      const layer: LayerWeights = {
        ln1w: arrays[`${i}_ln1_w`],
        ln1b: arrays[`${i}_ln1_b`],
        qkv: arrays[`${i}_attn_qkv_w`],
        qkvBias: arrays[`${i}_attn_qkv_b`],
        attnProj: arrays[`${i}_attn_proj_w`],
        attnProjBias: arrays[`${i}_attn_proj_b`],
        ln2w: arrays[`${i}_ln2_w`],
        ln2b: arrays[`${i}_ln2_b`],
        fc: arrays[`${i}_mlp_fc_w`],
        fcBias: arrays[`${i}_mlp_fc_b`],
        mlpProj: arrays[`${i}_mlp_proj_w`],
        mlpProjBias: arrays[`${i}_mlp_proj_b`],
        kCache: new Float32Array(cfg.n_head * cfg.block_size * (emb / cfg.n_head)),
        vCache: new Float32Array(cfg.n_head * cfg.block_size * (emb / cfg.n_head)),
      };
      for (const key of ['ln1w', 'ln1b', 'qkv', 'attnProj', 'ln2w', 'ln2b', 'fc', 'mlpProj'] as const) {
        if (!layer[key]) throw new NyauGptError(`模型缺少第 ${i} 层的 ${key} 权重。`);
        paramCount += layer[key].length;
      }
      for (const key of ['qkvBias', 'attnProjBias', 'fcBias', 'mlpProjBias'] as const) {
        if (layer[key]) paramCount += layer[key].length;
      }
      this.layers.push(layer);
    }
    this.parameters = paramCount;

    this.x = new Float32Array(emb);
    this.h = new Float32Array(emb);
    this.qkvOut = new Float32Array(emb * 3);
    this.att = new Float32Array(emb);
    this.projOut = new Float32Array(emb);
    this.fcOut = new Float32Array(emb * 4);
    this.scores = new Float32Array(cfg.block_size);
    this.logits = new Float32Array(cfg.vocab_size);
    this.probs = new Float32Array(cfg.vocab_size);
    this.order = new Int32Array(cfg.vocab_size);
    this.blockedTokens = new Uint8Array(cfg.vocab_size);
    for (let index = 0; index < vocab.length; index += 1) {
      if (/^<\|[^|]+\|>$/.test(vocab[index]) && vocab[index] !== '<|eos|>') this.blockedTokens[index] = 1;
    }
  }

  private reset(): void {
    this.pos = 0;
  }

  /** 前进一步：输入 token，写入 KV cache，返回下一个位置的 logits。 */
  private step(token: number): Float32Array {
    const emb = this.cfg.n_embd;
    const heads = this.cfg.n_head;
    const headDim = emb / heads;
    const block = this.cfg.block_size;
    const position = this.pos;
    if (position >= block) throw new NyauGptError('上下文已满，请重新开始生成。');

    const tokenOffset = token * emb;
    const posOffset = position * emb;
    for (let i = 0; i < emb; i += 1) this.x[i] = this.wte[tokenOffset + i] + this.wpe[posOffset + i];

    for (const layer of this.layers) {
      layerNorm(this.x, layer.ln1w, layer.ln1b, this.h);
      matvec(layer.qkv, emb * 3, emb, this.h, this.qkvOut, layer.qkvBias);
      const qOffset = 0;
      const kOffset = emb;
      const vOffset = emb * 2;

      for (let head = 0; head < heads; head += 1) {
        const headOffset = head * headDim;
        const cacheBase = (head * block + position) * headDim;
        for (let d = 0; d < headDim; d += 1) {
          layer.kCache[cacheBase + d] = this.qkvOut[kOffset + headOffset + d];
          layer.vCache[cacheBase + d] = this.qkvOut[vOffset + headOffset + d];
        }
        const scale = 1 / Math.sqrt(headDim);
        let maxScore = -Infinity;
        for (let t = 0; t <= position; t += 1) {
          const base = (head * block + t) * headDim;
          let dot = 0;
          for (let d = 0; d < headDim; d += 1) dot += this.qkvOut[qOffset + headOffset + d] * layer.kCache[base + d];
          const score = dot * scale;
          this.scores[t] = score;
          if (score > maxScore) maxScore = score;
        }
        let sum = 0;
        for (let t = 0; t <= position; t += 1) {
          const value = Math.exp(this.scores[t] - maxScore);
          this.scores[t] = value;
          sum += value;
        }
        for (let d = 0; d < headDim; d += 1) this.att[headOffset + d] = 0;
        for (let t = 0; t <= position; t += 1) {
          const weight = this.scores[t] / sum;
          const base = (head * block + t) * headDim;
          for (let d = 0; d < headDim; d += 1) this.att[headOffset + d] += weight * layer.vCache[base + d];
        }
      }

      matvec(layer.attnProj, emb, emb, this.att, this.projOut, layer.attnProjBias);
      for (let i = 0; i < emb; i += 1) this.x[i] += this.projOut[i];

      layerNorm(this.x, layer.ln2w, layer.ln2b, this.h);
      matvec(layer.fc, emb * 4, emb, this.h, this.fcOut, layer.fcBias);
      for (let i = 0; i < emb * 4; i += 1) this.fcOut[i] = gelu(this.fcOut[i]);
      matvec(layer.mlpProj, emb, emb * 4, this.fcOut, this.projOut, layer.mlpProjBias);
      for (let i = 0; i < emb; i += 1) this.x[i] += this.projOut[i];
    }

    layerNorm(this.x, this.lnfW, this.lnfB, this.h);
    matvec(this.wte, this.vocabSize, emb, this.h, this.logits);
    this.pos += 1;
    return this.logits;
  }

  private sample(
    temperature: number,
    topP: number,
    allowEos: boolean,
    history: number[] = [],
    repetitionPenalty = 1,
  ): number {
    // 重复惩罚：最近 64 个 token 里出现过的字，概率按 penalty 压低。
    // 这是为了压住"小猴子"、"夏天"这种同一个词反复刷屏，而不是禁止正常的复沓。
    if (repetitionPenalty > 1 && history.length) {
      const seen = new Set<number>();
      const start = Math.max(0, history.length - 64);
      for (let index = start; index < history.length; index += 1) {
        const id = history[index];
        if (seen.has(id)) continue;
        seen.add(id);
        const value = this.logits[id];
        this.logits[id] = value > 0 ? value / repetitionPenalty : value * repetitionPenalty;
      }
    }
    if (temperature <= 0.01) {
      let best = -1;
      let bestLogit = -Infinity;
      for (let index = 0; index < this.vocabSize; index += 1) {
        if (!this.blockedTokens[index] && (allowEos || index !== this.eosId) && this.logits[index] > bestLogit) {
          best = index;
          bestLogit = this.logits[index];
        }
      }
      return best >= 0 ? best : 0;
    }

    let maxLogit = -Infinity;
    for (let index = 0; index < this.vocabSize; index += 1) {
      if (!this.blockedTokens[index] && (allowEos || index !== this.eosId) && this.logits[index] > maxLogit) {
        maxLogit = this.logits[index];
      }
    }
    let total = 0;
    for (let index = 0; index < this.vocabSize; index += 1) {
      if (this.blockedTokens[index] || (!allowEos && index === this.eosId)) {
        this.probs[index] = 0;
        continue;
      }
      const value = Math.exp((this.logits[index] - maxLogit) / temperature);
      this.probs[index] = value;
      total += value;
    }

    if (topP >= 0.999 || topP <= 0) {
      const target = Math.random() * total;
      let cumulative = 0;
      for (let index = 0; index < this.vocabSize; index += 1) {
        cumulative += this.probs[index];
        if (cumulative >= target) return index;
      }
      return this.vocabSize - 1;
    }

    for (let index = 0; index < this.vocabSize; index += 1) this.order[index] = index;
    this.order.sort((a, b) => this.probs[b] - this.probs[a]);
    let cumulative = 0;
    let keep = this.vocabSize;
    for (let index = 0; index < this.vocabSize; index += 1) {
      cumulative += this.probs[this.order[index]];
      if (cumulative >= topP * total) {
        keep = index + 1;
        break;
      }
    }
    const target = Math.random() * cumulative;
    let acc = 0;
    for (let index = 0; index < keep; index += 1) {
      acc += this.probs[this.order[index]];
      if (acc >= target) return this.order[index];
    }
    return this.order[keep - 1];
  }

  async generate(seed: string, options: {
    maxChars: number;
    temperature: number;
    topP?: number;
    repetitionPenalty?: number;
    signal?: AbortSignal;
    onChar?: (char: string) => void;
    onStage?: (stage: 'warm' | 'write') => void;
  }): Promise<string> {
    const { maxChars, temperature, topP = 0.9, repetitionPenalty = 1.2, signal, onChar, onStage } = options;
    const block = this.cfg.block_size;
    const fallback = this.stoi.get('她') ?? 0;
    const eosId = this.stoi.get('<|eos|>');

    let ids = Array.from(seed).map((char) => this.stoi.get(char)).filter((value): value is number => typeof value === 'number');
    if (!ids.length) ids = [fallback];
    const bosId = this.stoi.get('<|bos|>');
    if (typeof bosId === 'number') ids = [bosId, ...ids];
    // 留出至少 48 个字符的生成空间；超长提示只保留最近的一段。
    const maxPrompt = Math.max(1, block - 49);
    if (ids.length > maxPrompt) ids = ids.slice(-maxPrompt);
    const limit = Math.max(0, Math.min(maxChars, block - ids.length - 1));
    const history = ids.slice();

    this.reset();
    onStage?.('warm');
    let logits: Float32Array | null = null;
    for (let index = 0; index < ids.length; index += 1) {
      logits = this.step(ids[index]);
      if (index % 32 === 0) {
        await yieldToUi();
        if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
      }
    }
    if (!logits) logits = this.step(fallback);

    onStage?.('write');
    let text = '';
    for (let index = 0; index < limit; index += 1) {
      const next = this.sample(temperature, topP, text.length >= 16, history, repetitionPenalty);
      if (eosId !== undefined && next === eosId && text.length >= 16) break;
      if (eosId !== undefined && next === eosId) continue;
      const char = this.vocab[next] ?? '';
      text += char;
      history.push(next);
      onChar?.(char);
      if (index + 1 >= limit) break;
      this.step(next);
      if (index % 8 === 0) {
        await yieldToUi();
        if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
      }
    }
    return text;
  }
}

export async function parseNyauGptNpz(name: string, buffer: ArrayBuffer, onStage?: (stage: NyauGptStage) => void): Promise<NyauGptModel> {
  onStage?.('parse');
  const entries = parseZipEntries(buffer);
  const byName = new Map(entries.map((entry) => [entry.name, entry]));
  const readArray = async (arrayName: string): Promise<NpyArray> => {
    const entry = byName.get(`${arrayName}.npy`);
    if (!entry) throw new NyauGptError(`模型缺少 ${arrayName} 数组。`);
    return parseNpy(await extractEntry(buffer, entry));
  };

  const configEntry = await readArray('config_json');
  if (!(configEntry.data instanceof Uint8Array)) throw new NyauGptError('模型配置格式不正确。');
  const cfg = JSON.parse(decodeUcs4(configEntry.data)) as GptConfig;
  if (!cfg.vocab_size || !cfg.block_size || !cfg.n_layer || !cfg.n_head || !cfg.n_embd) {
    throw new NyauGptError('模型配置不完整。');
  }

  const vocabEntry = await readArray('vocab_json');
  if (!(vocabEntry.data instanceof Uint8Array)) throw new NyauGptError('词表数据格式不正确。');
  const vocab = JSON.parse(decodeUcs4(vocabEntry.data)) as string[];

  const arrays: Record<string, Float32Array> = {};
  const readFloat = async (arrayName: string): Promise<Float32Array> => arrayOf(await readArray(arrayName));
  const readOptionalFloat = async (arrayName: string): Promise<Float32Array | undefined> => (
    byName.has(`${arrayName}.npy`) ? readFloat(arrayName) : undefined
  );
  arrays.wte = await readFloat('wte');
  arrays.wpe = await readFloat('wpe');
  arrays.ln_f_w = await readFloat('ln_f_w');
  arrays.ln_f_b = await readFloat('ln_f_b');
  for (let i = 0; i < cfg.n_layer; i += 1) {
    arrays[`${i}_ln1_w`] = await readFloat(`${i}_ln1_w`);
    arrays[`${i}_ln1_b`] = await readFloat(`${i}_ln1_b`);
    arrays[`${i}_attn_qkv_w`] = await readFloat(`${i}_attn_qkv_w`);
    arrays[`${i}_attn_proj_w`] = await readFloat(`${i}_attn_proj_w`);
    arrays[`${i}_ln2_w`] = await readFloat(`${i}_ln2_w`);
    arrays[`${i}_ln2_b`] = await readFloat(`${i}_ln2_b`);
    arrays[`${i}_mlp_fc_w`] = await readFloat(`${i}_mlp_fc_w`);
    arrays[`${i}_mlp_proj_w`] = await readFloat(`${i}_mlp_proj_w`);
    const optionalBiases = ['attn_qkv_b', 'attn_proj_b', 'mlp_fc_b', 'mlp_proj_b'] as const;
    for (const suffix of optionalBiases) {
      const bias = await readOptionalFloat(`${i}_${suffix}`);
      if (bias) arrays[`${i}_${suffix}`] = bias;
    }
  }

  if (vocab.length !== cfg.vocab_size) {
    throw new NyauGptError(`词表大小 ${vocab.length} 与配置的 ${cfg.vocab_size} 不一致。`);
  }
  onStage?.('ready');
  return new NyauGptModel(name, vocab, cfg, arrays);
}

/** 改名前的旧标识：老的本地配置里存的是这些名字，映射到新名字后照常加载。 */
const LEGACY_MODEL_ALIASES: Record<string, string> = {
  'nyaumae-gpt-storyteller-4m': 'nyaumae-v1',
};

/** 自研故事模型标识规则：新版 nyaumae-v1 / nyaumae-v1.1，兼容旧版 nyaumae-gpt-storyteller-*。 */
const NYAU_GPT_MODEL_PATTERN = /^nyaumae-(v[0-9]+(?:\.[0-9]+)?|gpt-storyteller-[0-9a-z.]+)$/i;

export function normalizeNyauGptModelName(model: string): string {
  return LEGACY_MODEL_ALIASES[model.toLowerCase()] ?? model;
}

function modelUrl(modelName: string): string {
  const name = normalizeNyauGptModelName(modelName);
  if (!NYAU_GPT_MODEL_PATTERN.test(name)) {
    throw new NyauGptError('模型名称不合法。');
  }
  const base = import.meta.env.BASE_URL || '/';
  return `${base}${MODEL_PATH}/${name}.npz`;
}

/** 分片权重的相对路径列表；不是分片模型时返回 null。 */
export function nyauGptPartPaths(modelName: string): string[] | null {
  const name = normalizeNyauGptModelName(modelName);
  const chunked = CHUNKED_MODELS[name];
  if (!chunked) return null;
  return Array.from(
    { length: chunked.parts },
    (_, index) => `${MODEL_PATH}/${name}.npz.part${index}?v=${chunked.version}`,
  );
}

async function readModel(
  modelName: string,
  onStage?: (stage: NyauGptStage) => void,
  onProgress?: ModelDownloadProgressHandler,
  expectedBytes?: number,
  signal?: AbortSignal,
): Promise<NyauGptModel> {
  onStage?.('fetch');
  const chunked = CHUNKED_MODELS[normalizeNyauGptModelName(modelName)];
  const partPaths = chunked ? nyauGptPartPaths(modelName) : null;
  const base = import.meta.env.BASE_URL || '/';
  const urls = partPaths && chunked
    ? partPaths.map((path) => `${base}${path}`)
    : [modelUrl(modelName)];
  // 权重先过一遍本机仓库：存过就直接读，缺的片才走网络，刷新页面不会重下 148 MB。
  const { buffer } = await readModelWeights({
    urls,
    expectedBytes: expectedBytes ?? chunked?.totalBytes ?? null,
    errorPrefix: '权重下载失败',
    signal,
    onProgress: (progress) => onProgress?.({
      loadedBytes: progress.loadedBytes,
      totalBytes: progress.totalBytes,
      ratio: progress.ratio,
      stage: 'fetch',
    }),
  });
  onStage?.('parse');
  onProgress?.({ loadedBytes: buffer.byteLength, totalBytes: buffer.byteLength, ratio: 1, stage: 'parse' });
  const model = await parseNyauGptNpz(modelName, buffer, onStage);
  onProgress?.({ loadedBytes: buffer.byteLength, totalBytes: buffer.byteLength, ratio: 1, stage: 'ready' });
  return model;
}

interface ModelCacheEntry {
  promise: Promise<NyauGptModel>;
  listeners: Set<ModelDownloadProgressHandler>;
  latest: ModelDownloadProgress | null;
}

const cache = new Map<string, ModelCacheEntry>();

function subscribeProgress(entry: ModelCacheEntry, handler?: ModelDownloadProgressHandler): void {
  if (!handler) return;
  entry.listeners.add(handler);
  if (entry.latest) handler(entry.latest);
}

/** 同一页内复用已解析的权重；切换会话不会重新下载。 */
export function loadNyauGptModel(
  modelName: string,
  onStage?: (stage: NyauGptStage) => void,
  onProgress?: ModelDownloadProgressHandler,
  expectedBytes?: number,
  signal?: AbortSignal,
): Promise<NyauGptModel> {
  const existing = cache.get(modelName);
  if (existing) {
    subscribeProgress(existing, onProgress);
    void existing.promise.then(() => onStage?.('ready'), () => undefined);
    return existing.promise;
  }

  const listeners = new Set<ModelDownloadProgressHandler>();
  const state: { latest: ModelDownloadProgress | null } = { latest: null };
  const pending = readModel(modelName, onStage, (progress) => {
    state.latest = progress;
    for (const listener of listeners) listener(progress);
  }, expectedBytes, signal).catch((error: unknown) => {
    cache.delete(modelName);
    throw error;
  });
  const entry: ModelCacheEntry = { promise: pending, listeners, latest: state.latest };
  cache.set(modelName, entry);
  subscribeProgress(entry, onProgress);
  void pending.then(
    () => listeners.clear(),
    () => listeners.clear(),
  );
  return pending;
}

/** 页面空闲时预先抓取并解析权重，用户点按钮时直接可用；失败不提示。 */
export function preloadNyauGptModel(modelName: string, expectedBytes?: number): void {
  void loadNyauGptModel(modelName, undefined, undefined, expectedBytes).catch(() => undefined);
}

export function isNyauGptModelName(model: string): boolean {
  return NYAU_GPT_MODEL_PATTERN.test(normalizeNyauGptModelName(model));
}

/** nyaumae-v1 → Nyaumae V1；nyaumae-v1.1 → Nyaumae V1.1；旧名nyaumae-gpt-storyteller-0.94m → Nyaumae-Storyteller 0.94M。 */
export function nyauGptDisplayName(model: string): string {
  const name = normalizeNyauGptModelName(model);
  if (!NYAU_GPT_MODEL_PATTERN.test(name)) return model;
  const version = /^nyaumae-v([0-9]+(?:\.[0-9]+)?)$/i.exec(name);
  if (version) return `Nyaumae V${version[1]}`;
  const rest = name.replace(/^nyaumae-gpt-/i, '');
  const [family, ...sizeParts] = rest.split('-');
  const rawSize = sizeParts.join('-');
  const familyName = family ? family.charAt(0).toUpperCase() + family.slice(1) : 'Model';
  if (!rawSize) return `Nyaumae-${familyName}`;
  if (rawSize.toLowerCase().endsWith('m')) {
    const millions = Number(rawSize.slice(0, -1));
    if (Number.isFinite(millions)) {
      const label = Number.isInteger(millions) ? millions.toFixed(1) : String(millions);
      return `Nyaumae-${familyName} ${label}M`;
    }
  }
  return `Nyaumae-${familyName} ${rawSize.toUpperCase()}`;
}

/** 本站两个自研系列的统一入口：Chat/设置页只需问“这是不是浏览器可跑的自研模型”。 */
export function isSiteBrowserModel(model: string): boolean {
  return isNyauGptModelName(model) || /^nyaumae-charlstm-[0-9a-z.]+$/i.test(model);
}
