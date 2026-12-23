/**
 * 浏览器权重的持久化仓库：让模型只在第一次真正走网络，之后直接从本机读。
 *
 * 为什么不用 HTTP 缓存：
 *   HTTP 缓存只是一层加速，浏览器在磁盘吃紧、长时间不访问、或者用户点一次
 *   「清除缓存」时会整块丢掉。100 MB 级别的权重几乎必然被丢，于是每次刷新都
 *   要从 CDN 重新拉一遍。
 *
 * 这里做四件事：
 *   1. 权重按分片存进 IndexedDB（站点自有存储），刷新、关标签、重启浏览器都还在；
 *   2. 首次加载顺手申请 navigator.storage.persist()，让浏览器承诺不在存储压力下清理；
 *   3. 缓存键 = 分片的完整地址 + 登记的字节数。换版本时 URL 带 ?v=2、换权重时大小变化，
 *      键都会跟着变，不会读到旧权重；
 *   4. 同一份权重再加载时逐片比对，只补缺失或损坏的片，不用整包重来。
 *
 * 边界：用户主动「清除站点数据」、换浏览器、换设备、无痕窗口，任何网页方案都会被清空。
 * 这里保证的是正常使用、刷新、重启浏览器、磁盘紧张时不丢。
 */

const DB_NAME = 'nyaumae-weights';
const DB_VERSION = 1;
const SHARD_STORE = 'shards';
const OWNER_STORE = 'owners';

export interface WeightsCacheProgress {
  loadedBytes: number;
  totalBytes: number | null;
  ratio: number | null;
  /** 本次从本机存储读到的字节数。 */
  cachedBytes: number;
  /** 本次真正走网络的字节数。 */
  downloadedBytes: number;
}

export type WeightsProgressHandler = (progress: WeightsCacheProgress) => void;

export interface WeightsResult {
  buffer: ArrayBuffer;
  cachedBytes: number;
  downloadedBytes: number;
  /** 整份权重都来自本机存储时为 true。 */
  fromCache: boolean;
  /** 浏览器是否承诺不自动清理本站在用的存储。 */
  persistent: boolean;
}

export interface WeightsCacheInfo {
  cachedBytes: number;
  complete: boolean;
  persistent: boolean;
}

interface StoredShard {
  key: string;
  owner: string;
  index: number;
  size: number;
  blob: Blob;
  url: string;
  savedAt: number;
}

interface StoredOwner {
  owner: string;
  firstUrl: string;
  totalBytes: number;
  shards: number;
  complete: boolean;
  savedAt: number;
}

/* ------------------------------------------------------------------ */
/* IndexedDB 基础                                                      */
/* ------------------------------------------------------------------ */

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function transactionDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

let databasePromise: Promise<IDBDatabase | null> | null = null;

/** 打不开（无痕模式、被策略禁用）时返回 null，调用方退化成纯网络加载。 */
function openDatabase(): Promise<IDBDatabase | null> {
  if (databasePromise) return databasePromise;
  databasePromise = new Promise<IDBDatabase | null>((resolve) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    let request: IDBOpenDBRequest;
    try {
      request = indexedDB.open(DB_NAME, DB_VERSION);
    } catch {
      resolve(null);
      return;
    }
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(SHARD_STORE)) {
        const shards = db.createObjectStore(SHARD_STORE, { keyPath: 'key' });
        shards.createIndex('owner', 'owner');
      }
      if (!db.objectStoreNames.contains(OWNER_STORE)) {
        const owners = db.createObjectStore(OWNER_STORE, { keyPath: 'owner' });
        owners.createIndex('firstUrl', 'firstUrl');
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve(null);
    request.onblocked = () => resolve(null);
  });
  return databasePromise;
}

async function readShard(db: IDBDatabase, key: string): Promise<StoredShard | undefined> {
  return requestResult(db.transaction(SHARD_STORE, 'readonly').objectStore(SHARD_STORE).get(key) as IDBRequest<StoredShard | undefined>);
}

async function writeShard(db: IDBDatabase, record: StoredShard): Promise<void> {
  const store = db.transaction(SHARD_STORE, 'readwrite').objectStore(SHARD_STORE);
  await requestResult(store.put(record));
}

async function readOwner(db: IDBDatabase, owner: string): Promise<StoredOwner | undefined> {
  return requestResult(db.transaction(OWNER_STORE, 'readonly').objectStore(OWNER_STORE).get(owner) as IDBRequest<StoredOwner | undefined>);
}

async function writeOwner(db: IDBDatabase, record: StoredOwner): Promise<void> {
  const store = db.transaction(OWNER_STORE, 'readwrite').objectStore(OWNER_STORE);
  await requestResult(store.put(record));
}

/** 删掉一份权重的全部分片与汇总记录。 */
async function dropOwner(db: IDBDatabase, owner: string): Promise<void> {
  const shardKeys = await requestResult(
    db.transaction(SHARD_STORE, 'readonly').objectStore(SHARD_STORE).index('owner').getAllKeys(owner),
  );
  if (shardKeys.length) {
    const store = db.transaction(SHARD_STORE, 'readwrite').objectStore(SHARD_STORE);
    for (const key of shardKeys) store.delete(key);
    await transactionDone(store.transaction);
  }
  const owners = db.transaction(OWNER_STORE, 'readwrite').objectStore(OWNER_STORE);
  owners.delete(owner);
  await transactionDone(owners.transaction);
}

/** 同一份权重换了版本（或换了大小）后，把旧版本占的空间收回来。 */
async function dropOtherVersions(db: IDBDatabase, firstUrl: string, keepOwner: string): Promise<void> {
  const owners = await requestResult(
    db.transaction(OWNER_STORE, 'readonly').objectStore(OWNER_STORE).index('firstUrl').getAll(firstUrl),
  );
  for (const record of owners as StoredOwner[]) {
    if (record.owner === keepOwner) continue;
    await dropOwner(db, record.owner);
  }
}

/* ------------------------------------------------------------------ */
/* 存储授权                                                            */
/* ------------------------------------------------------------------ */

let persistPromise: Promise<boolean> | null = null;

/**
 * 申请持久化存储。返回 true 表示浏览器已承诺「存储压力下不自动清理本站数据」。
 * Chrome 依据站点互动度授予（安装成 PWA 基本必得），Firefox 会弹窗询问。
 */
export function requestPersistentStorage(): Promise<boolean> {
  if (!persistPromise) {
    persistPromise = (async () => {
      if (typeof navigator === 'undefined' || !navigator.storage) return false;
      try {
        if (navigator.storage.persisted && (await navigator.storage.persisted())) return true;
        if (navigator.storage.persist) return await navigator.storage.persist();
      } catch {
        // 非安全上下文（http 页面）里调用会直接抛错，当作没拿到。
      }
      return false;
    })();
  }
  return persistPromise;
}

/** 配额与已用量，用来判断这台设备放不放得下这份权重。 */
export async function weightsStorageEstimate(): Promise<{ usage: number; quota: number } | null> {
  if (typeof navigator === 'undefined' || !navigator.storage?.estimate) return null;
  try {
    const estimate = await navigator.storage.estimate();
    return { usage: estimate.usage ?? 0, quota: estimate.quota ?? 0 };
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------ */
/* 缓存键                                                              */
/* ------------------------------------------------------------------ */

/**
 * 缓存键由「分片地址 + 登记字节数」组成：
 *   - 换权重版本 → 分片地址里的 ?v= 变了 → 键变 → 自动重新下载；
 *   - 同名覆盖权重 → 字节数变了 → 键变 → 自动重新下载。
 * 两者都没变却换了内容的情况无法自动识别，此时手动点「清除本机权重」即可。
 */
export function weightsCacheKey(urls: string[], expectedBytes?: number | null): string {
  const size = expectedBytes && expectedBytes > 0 ? expectedBytes : 0;
  return `${urls.join('|')}#${size}`;
}

function shardKey(owner: string, index: number): string {
  return `${owner}#${index}`;
}

/* ------------------------------------------------------------------ */
/* 读取                                                                */
/* ------------------------------------------------------------------ */

async function fetchShardBlob(
  url: string,
  onBytes: (loaded: number, total: number | null) => void,
  signal: AbortSignal | undefined,
  errorPrefix: string,
): Promise<Blob> {
  // force-cache 让「有 HTTP 缓存」时少跑一趟网络；真正的持久化靠下面的 IndexedDB。
  const response = await fetch(url, { cache: 'force-cache', signal });
  if (!response.ok) throw new Error(`${errorPrefix}（HTTP ${response.status}）。`);
  const headerLength = Number(response.headers.get('content-length'));
  const total = Number.isFinite(headerLength) && headerLength > 0 ? headerLength : null;

  if (!response.body || typeof response.body.getReader !== 'function') {
    const blob = await response.blob();
    onBytes(blob.size, total ?? blob.size);
    return blob;
  }

  const reader = response.body.getReader();
  const chunks: BlobPart[] = [];
  let loaded = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!value) continue;
    chunks.push(value);
    loaded += value.byteLength;
    onBytes(loaded, total ?? loaded);
  }
  const blob = new Blob(chunks, { type: 'application/octet-stream' });
  if (total !== null && blob.size !== total) {
    throw new Error(`${errorPrefix}：文件不完整（已收到 ${blob.size} / ${total} 字节），请重试。`);
  }
  return blob;
}

export interface ReadWeightsOptions {
  /** 按顺序排列的分片地址；单文件权重就是长度 1 的数组。 */
  urls: string[];
  /** 权重总字节数，用来校验完整性；服务端给了 Content-Length 时可以不传。 */
  expectedBytes?: number | null;
  onProgress?: WeightsProgressHandler;
  signal?: AbortSignal;
  errorPrefix?: string;
}

/**
 * 读出权重：命中本机存储的分片直接复用，只下载缺的那几片。
 * 返回拼好的 ArrayBuffer，调用方照旧交给 npzReader 解析。
 */
export async function readModelWeights({
  urls,
  expectedBytes = null,
  onProgress,
  signal,
  errorPrefix = '权重下载失败',
}: ReadWeightsOptions): Promise<WeightsResult> {
  if (!urls.length) throw new Error(`${errorPrefix}：没有可用的权重分片。`);
  if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');

  const totalBytes = expectedBytes && expectedBytes > 0 ? expectedBytes : null;
  const owner = weightsCacheKey(urls, totalBytes);
  const persistent = await requestPersistentStorage();
  const db = await openDatabase();

  const parts: Blob[] = [];
  let cachedBytes = 0;
  let downloadedBytes = 0;
  let lastEmit = 0;

  const emit = (force = false) => {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (!force && now - lastEmit < 16) return;
    lastEmit = now;
    const loadedBytes = cachedBytes + downloadedBytes;
    onProgress?.({
      loadedBytes,
      totalBytes,
      ratio: totalBytes ? Math.min(1, loadedBytes / totalBytes) : null,
      cachedBytes,
      downloadedBytes,
    });
  };

  emit(true);

  for (let index = 0; index < urls.length; index += 1) {
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    const url = urls[index];

    let reused: Blob | null = null;
    if (db) {
      try {
        const stored = await readShard(db, shardKey(owner, index));
        if (stored?.blob && stored.blob.size > 0) reused = stored.blob;
      } catch {
        reused = null;
      }
    }
    if (reused) {
      parts.push(reused);
      cachedBytes += reused.size;
      emit(true);
      continue;
    }

    const downloadedBefore = downloadedBytes;
    const blob = await fetchShardBlob(url, (loaded) => {
      downloadedBytes = downloadedBefore + loaded;
      emit();
    }, signal, errorPrefix);
    downloadedBytes = downloadedBefore + blob.size;
    parts.push(blob);
    emit(true);

    if (db) {
      // 存不下（配额不足）不该让本次加载失败：内存里已经有这一片了。
      try {
        await writeShard(db, {
          key: shardKey(owner, index),
          owner,
          index,
          size: blob.size,
          blob,
          url,
          savedAt: Date.now(),
        });
      } catch {
        // 忽略：下次加载会重新取这一片。
      }
    }
  }

  const buffer = await new Blob(parts).arrayBuffer();
  if (totalBytes !== null && buffer.byteLength !== totalBytes) {
    // 拼出来的总长不对：多半是本机存的上一次权重被同名覆盖了。
    // 清掉这份缓存，让用户下一次点击拿到干净的一份，而不是反复读到坏数据。
    if (db) await dropOwner(db, owner).catch(() => undefined);
    throw new Error(
      `${errorPrefix}：权重长度不符（${buffer.byteLength} / ${totalBytes} 字节），已清理本机缓存，请再点一次。`,
    );
  }

  if (db) {
    await writeOwner(db, {
      owner,
      firstUrl: urls[0],
      totalBytes: buffer.byteLength,
      shards: urls.length,
      complete: true,
      savedAt: Date.now(),
    }).catch(() => undefined);
    await dropOtherVersions(db, urls[0], owner).catch(() => undefined);
  }

  return {
    buffer,
    cachedBytes,
    downloadedBytes,
    fromCache: downloadedBytes === 0 && cachedBytes > 0,
    persistent,
  };
}

/* ------------------------------------------------------------------ */
/* 查询与清理（给设置界面用）                                          */
/* ------------------------------------------------------------------ */

/** 这份权重在本机存了没有、存了多少。db 打不开时返回 null。 */
export async function modelWeightsCacheInfo(
  urls: string[],
  expectedBytes?: number | null,
): Promise<WeightsCacheInfo | null> {
  const db = await openDatabase();
  if (!db) return null;
  const persistent = await requestPersistentStorage();
  try {
    const record = await readOwner(db, weightsCacheKey(urls, expectedBytes));
    if (!record) return { cachedBytes: 0, complete: false, persistent };
    const complete = record.complete
      && record.shards === urls.length
      && (!expectedBytes || expectedBytes <= 0 || record.totalBytes === expectedBytes);
    return { cachedBytes: complete ? record.totalBytes : 0, complete, persistent };
  } catch {
    return { cachedBytes: 0, complete: false, persistent };
  }
}

/** 清掉这份权重（含它的所有历史版本）在本机占的空间。 */
export async function clearModelWeights(urls: string[]): Promise<boolean> {
  const db = await openDatabase();
  if (!db || !urls.length) return false;
  try {
    const owners = await requestResult(
      db.transaction(OWNER_STORE, 'readonly').objectStore(OWNER_STORE).index('firstUrl').getAll(urls[0]),
    );
    const records = owners as StoredOwner[];
    if (!records.length) return false;
    for (const record of records) await dropOwner(db, record.owner);
    return true;
  } catch {
    return false;
  }
}