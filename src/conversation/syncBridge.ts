import { conversationRepository } from './storage.ts';
import { syncSnapshots } from './syncSnapshots.ts';
import { setCloudAdapter } from '../lib/cloudSync.ts';
import { createRemoteCloudAdapter, type RemoteCloudAdapterOptions } from '../lib/remoteCloudAdapter.ts';
import { readJsonStorage, removeStorageValue, writeJsonStorage } from '../lib/browserStorage.ts';

export interface SyncConfig {
  enabled: boolean;
  baseUrl: string;
  syncKey?: string;
  updatedAt: string;
}

export type SyncStatus =
  | { state: 'disabled' }
  | { state: 'idle'; lastSyncAt: string; conditional: boolean }
  | { state: 'syncing' }
  | { state: 'error'; message: string };

export const SYNC_CONFIG_KEY = 'nyaumae:sync-config:v1';
const PUSH_DEBOUNCE_MS = 2_500;

const DEFAULT_SYNC_CONFIG: SyncConfig = { enabled: false, baseUrl: '', updatedAt: new Date(0).toISOString() };

export function getSyncConfig(): SyncConfig {
  const stored = readJsonStorage<Partial<SyncConfig>>(SYNC_CONFIG_KEY, {});
  // Never revive a key that another tab removed. The generic storage
  // fallback can still contain an older in-memory copy of a missing value.
  const value = stored.value;
  if (stored.status !== 'ok' || typeof value?.baseUrl !== 'string' ||
      typeof value.enabled !== 'boolean' || (value.syncKey !== undefined && typeof value.syncKey !== 'string')) {
    return { ...DEFAULT_SYNC_CONFIG };
  }
  return { ...DEFAULT_SYNC_CONFIG, ...value };
}

// STORE-007 (design trade-off): like the BYOK apiKey, the syncKey must persist
// on this device to authenticate offline sync, so it is stored in plaintext in
// localStorage. The original design is unchanged; only the risk surface is
// reduced: a single dedicated key, `clearSyncConfig()` as the one-click wipe,
// and the settings UI must disclose that the key is kept in plaintext here.
export function saveSyncConfig(config: SyncConfig): SyncConfig {
  const next = { ...config, baseUrl: config.baseUrl.trim().replace(/\/+$/, ''), syncKey: config.syncKey?.trim(), updatedAt: new Date().toISOString() };
  if (next.enabled) syncOptions(next);
  if (!writeJsonStorage(SYNC_CONFIG_KEY, next).persisted) {
    stopSession();
    throw new Error('同步设置未能保存。请检查浏览器存储空间。');
  }
  stopSession();
  return next;
}

export function clearSyncConfig(): void {
  stopSession();
  if (!removeStorageValue(SYNC_CONFIG_KEY).persisted && typeof window !== 'undefined') {
    setStatus({ state: 'error', message: '本页已停止同步，但未能移除已保存的密钥。请检查浏览器存储权限并重试。' });
    return;
  }
  setStatus({ state: 'disabled' });
}

let status: SyncStatus = { state: 'disabled' };
const statusListeners = new Set<(next: SyncStatus) => void>();

function setStatus(next: SyncStatus): void {
  status = next;
  for (const listener of statusListeners) {
    try {
      listener(next);
    } catch {
      /* UI listener failures must not break sync */
    }
  }
}

export function getSyncStatus(): SyncStatus {
  return status;
}

export function subscribeSyncStatus(listener: (next: SyncStatus) => void): () => void {
  statusListeners.add(listener);
  return () => statusListeners.delete(listener);
}

interface SyncSession {
  controller: AbortController;
  unsubscribe: () => void;
  options: RemoteCloudAdapterOptions;
  timer?: ReturnType<typeof setTimeout>;
  pending?: Promise<void>;
  requested: boolean;
}

let active: SyncSession | undefined;
let initialized = false;

function syncOptions(config: SyncConfig): RemoteCloudAdapterOptions {
  const baseUrl = config.baseUrl?.trim();
  const syncKey = config.syncKey?.trim();
  if (!baseUrl || !syncKey) throw new Error('请先填写同步地址和同步密钥。');
  if (!/^[ -~]{8,256}$/.test(syncKey)) throw new Error('请使用 8 至 256 位英文、数字或符号作为同步密钥。');
  let url: URL;
  try { url = new URL(baseUrl); } catch { throw new Error('请检查同步地址。'); }
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if ((url.protocol !== 'https:' && !(local && url.protocol === 'http:')) ||
      url.username || url.password || url.search || url.hash) {
    throw new Error('请使用可信的 HTTPS 同步地址，不要包含账号或查询参数。');
  }
  return { baseUrl, syncKey };
}

function stopSession() {
  if (active) {
    clearTimeout(active.timer);
    active.unsubscribe();
    active.controller.abort();
    active = undefined;
  }
  setCloudAdapter(null);
}

function fail(error: unknown) {
  // Never surface server response text, URLs or credentials in status messages.
  const message = error instanceof Error && /^[\u4e00-\u9fff]/.test(error.message)
    ? error.message : '同步失败，请检查网络、同步地址和密钥。';
  setStatus({ state: 'error', message });
}

async function runSync(session: SyncSession): Promise<void> {
  if (session !== active) return;
  clearTimeout(session.timer);
  session.requested = true;
  if (session.pending) return session.pending;
  session.pending = (async () => {
    try {
      do {
        session.requested = false;
        setStatus({ state: 'syncing' });
        const conditional = await syncSnapshots(conversationRepository, session.options);
        if (session !== active) return;
        if (!conversationRepository.retryLocalWrites()) {
          throw new Error('云端已同步，但本机未能保存全部更改。请勿关闭页面，释放浏览器存储空间后重试。');
        }
        if (!session.requested) setStatus({ state: 'idle', lastSyncAt: new Date().toISOString(), conditional });
      } while (session.requested && session === active);
    } catch (error) {
      if (session === active) fail(error);
    } finally {
      session.pending = undefined;
    }
  })();
  return session.pending;
}

function schedulePush(_: unknown, fromSync: boolean): void {
  const session = active;
  if (fromSync || !session) return;
  clearTimeout(session.timer);
  session.timer = setTimeout(() => void runSync(session), PUSH_DEBOUNCE_MS);
}

function subscribeOnce(): void {
  if (initialized) return;
  initialized = true;
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', event => {
      if (event.key === SYNC_CONFIG_KEY || event.key === null) void restartSyncBridge();
    });
    window.addEventListener('online', () => { if (active) void runSync(active); });
  }
}

export function initSyncBridge(): void {
  if (!initialized) void restartSyncBridge();
}

export async function restartSyncBridge(): Promise<void> {
  subscribeOnce();
  stopSession();
  const config = getSyncConfig();
  if (!config.enabled) {
    setStatus({ state: 'disabled' });
    return;
  }
  try {
    const controller = new AbortController();
    const options = { ...syncOptions(config), signal: controller.signal };
    // Subscribe on enable, including after a disabled startup. Unsubscribe
    // on disable so an offline-only chat never clones snapshots for sync.
    const stopChats = conversationRepository.subscribe(schedulePush);
    const stopConfig = conversationRepository.subscribeAiConfig(schedulePush);
    active = {
      controller, options, requested: false,
      unsubscribe() { stopChats(); stopConfig(); },
    };
    setCloudAdapter(createRemoteCloudAdapter(options));
    await runSync(active);
  } catch (error) {
    fail(error);
  }
}

export async function syncNow(): Promise<void> {
  if (active) return runSync(active);
  if (getSyncConfig().enabled) return restartSyncBridge();
  setStatus({ state: 'error', message: '请先启用并保存同步设置。' });
}
