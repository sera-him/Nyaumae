import type { CloudAdapter } from './cloudSync';

// Remote CloudAdapter that talks to the sync worker (cloud/sync-worker).
// Payloads are encrypted client-side with AES-GCM keyed from the sync key
// (PBKDF2), so the server only ever stores ciphertext. The sync key itself
// never leaves the device except as a bearer credential over HTTPS, and the
// worker namespaces data by its SHA-256 hash.

export interface RemoteSyncEnvelope<T = unknown> {
  v: 1;
  updatedAt: string;
  payload: T;
}

export interface RemoteCloudAdapterOptions {
  baseUrl: string;
  syncKey: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  signal?: AbortSignal;
}

const MAX_BLOB_BYTES = 4 * 1024 * 1024;
const TOO_LARGE = '加密后的同步数据超过 4 MiB。请先导出需要保留的对话，再精简记录后重试。';
const INVALID_DATA = '同步数据格式无效，已停止写入。';

const PBKDF2_ITERATIONS = 150_000;
const KEY_SALT = 'nyaumae-sync-v1';

function base64FromBytes(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function bytesFromBase64(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

async function deriveAesKey(syncKey: string): Promise<CryptoKey> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) throw new Error('当前环境不支持 WebCrypto，无法启用加密同步。');
  const material = await subtle.importKey('raw', new TextEncoder().encode(syncKey), 'PBKDF2', false, ['deriveKey']);
  return subtle.deriveKey(
    { name: 'PBKDF2', salt: new TextEncoder().encode(KEY_SALT), iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

export async function encryptEnvelope<T>(syncKey: string, envelope: RemoteSyncEnvelope<T>): Promise<string> {
  const plain = new TextEncoder().encode(JSON.stringify(envelope));
  // Base64 of the 12-byte IV, plaintext and 16-byte GCM authentication tag.
  if (4 * Math.ceil((plain.byteLength + 12 + 16) / 3) > MAX_BLOB_BYTES) throw new Error(TOO_LARGE);
  const key = await deriveAesKey(syncKey);
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const cipher = new Uint8Array(await globalThis.crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plain));
  const packed = new Uint8Array(iv.length + cipher.length);
  packed.set(iv, 0);
  packed.set(cipher, iv.length);
  return base64FromBytes(packed);
}

export async function decryptEnvelope<T>(syncKey: string, blob: string): Promise<RemoteSyncEnvelope<T>> {
  const key = await deriveAesKey(syncKey);
  const packed = bytesFromBase64(blob);
  const iv = packed.slice(0, 12);
  const cipher = packed.slice(12);
  const plain = await globalThis.crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, cipher);
  const parsed = JSON.parse(new TextDecoder().decode(plain)) as RemoteSyncEnvelope<T>;
  if (parsed?.v !== 1 || typeof parsed.updatedAt !== 'string' || !Number.isFinite(Date.parse(parsed.updatedAt))
      || !('payload' in parsed)) throw new Error(INVALID_DATA);
  return parsed;
}

// A '*' version is an observed missing snapshot. No version means a
// pre-conditional Worker, which must not receive the new CORS request headers.
export interface RemoteSnapshot<T> {
  envelope: RemoteSyncEnvelope<T> | null;
  version?: string;
}

export class SyncConflictError extends Error {
  constructor() { super('另一台设备也在保存。已保留本机更改，请稍后重试。'); }
}

async function exchange(
  options: RemoteCloudAdapterOptions, key: string, body?: string, version?: string,
) {
  const base = options.baseUrl.trim().replace(/\/+$/, '');
  if (!base || !options.syncKey.trim()) throw new Error('同步地址或同步密钥为空。');
  const controller = new AbortController();
  const cancel = () => controller.abort();
  options.signal?.throwIfAborted();
  options.signal?.addEventListener('abort', cancel, { once: true });
  const timer = setTimeout(cancel, options.timeoutMs ?? 15_000);
  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${options.syncKey}`,
    };
    if (version) headers[version === '*' ? 'If-None-Match' : 'If-Match'] = version;
    const response = await (options.fetchImpl ?? fetch)(`${base}/sync/${encodeURIComponent(key)}`, {
      method: body ? 'PUT' : 'GET', headers, body,
      signal: controller.signal, cache: 'no-store', redirect: 'error',
    });
    if (response.status === 412 && body && version) throw new SyncConflictError();
    if (response.status === 413) throw new Error(TOO_LARGE);
    if (!response.ok && (body || response.status !== 404)) throw new Error(`同步服务返回 ${response.status}`);
    const data = await response.json() as { blob?: unknown; error?: unknown; ok?: unknown };
    const conditional = response.headers.get('X-Nyaumae-Sync') === 'conditional-v1';
    const etag = response.headers.get('ETag');
    if (body) {
      if (data?.ok !== true || (version && (!conditional || !etag))) throw new Error(INVALID_DATA);
      return { blob: null, version: etag ?? undefined };
    }
    if (response.status === 404 && data?.error === 'not-found') {
      return { blob: null, version: conditional ? '*' : undefined };
    }
    if (typeof data?.blob !== 'string' || !data.blob || (conditional && !etag)) throw new Error(INVALID_DATA);
    if (data.blob.length > MAX_BLOB_BYTES) throw new Error(TOO_LARGE);
    return { blob: data.blob, version: conditional ? etag! : undefined };
  } catch (error) {
    if (controller.signal.aborted) throw new Error('同步已取消或超时，请检查网络连接。');
    if (error instanceof SyntaxError) throw new Error(INVALID_DATA);
    throw error;
  } finally {
    clearTimeout(timer);
    options.signal?.removeEventListener('abort', cancel);
  }
}

export async function readSnapshot<T>(options: RemoteCloudAdapterOptions, key: string): Promise<RemoteSnapshot<T>> {
  const { blob, version } = await exchange(options, key);
  if (!blob) return { envelope: null, version };
  const envelope = await decryptEnvelope<T>(options.syncKey, blob);
  options.signal?.throwIfAborted();
  return { envelope, version };
}

export async function pullEnvelope<T>(options: RemoteCloudAdapterOptions, key: string): Promise<RemoteSyncEnvelope<T> | null> {
  return (await readSnapshot<T>(options, key)).envelope;
}

export async function pushEnvelope<T>(
  options: RemoteCloudAdapterOptions, key: string, envelope: RemoteSyncEnvelope<T>, version?: string,
): Promise<void> {
  options.signal?.throwIfAborted();
  const blob = await encryptEnvelope(options.syncKey, envelope);
  await exchange(options, key, JSON.stringify({ blob }), version);
}

export function createRemoteCloudAdapter(options: RemoteCloudAdapterOptions): CloudAdapter {
  if (!options.baseUrl.trim() || !options.syncKey.trim()) throw new Error('同步地址或同步密钥为空。');
  const versions = new Map<string, string | undefined>();
  return {
    async push(key, value) {
      const blob = await encryptEnvelope(options.syncKey, { v: 1, updatedAt: new Date().toISOString(), payload: value });
      const response = await exchange(options, key, JSON.stringify({ blob }), versions.get(key));
      if (response.version) versions.set(key, response.version);
    },
    async pull(key) {
      const { envelope, version } = await readSnapshot(options, key);
      if (version) versions.set(key, version);
      return envelope?.payload ?? null;
    },
  };
}
