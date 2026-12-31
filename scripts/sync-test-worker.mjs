// Local-only fixture. Use the same module, KV and SQLite Durable Object as Wrangler.
import * as miniflare from 'miniflare';
import { fileURLToPath } from 'node:url';

export function startSyncWorker() {
  const options = {
    modules: true,
    scriptPath: fileURLToPath(new URL('../cloud/sync-worker/worker.mjs', import.meta.url)),
    compatibilityDate: '2026-09-01',
    kvNamespaces: ['SYNC_KV'],
    durableObjects: { SYNC_SNAPSHOTS: { className: 'SyncSnapshot', useSQLite: true } },
    host: '127.0.0.1', port: 0,
  };
  return new miniflare.Miniflare(miniflare.convertV4MiniflareOptions?.(options) ?? options);
}
