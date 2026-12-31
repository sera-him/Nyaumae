import { readSnapshot, pushEnvelope, SyncConflictError, type RemoteCloudAdapterOptions, type RemoteSyncEnvelope } from '../lib/remoteCloudAdapter.ts';
import { exportSafeAiConfig, hasModelCredentials, sameModelEndpoint, sanitizeImportedConfig } from './privacy.ts';
import { UNCHANGED_AT, type ConversationRepository, type ConversationState } from './storage.ts';
import type { AiConfigExport } from './types.ts';

// Only retry an explicit failed precondition. A transport error may have
// happened after a successful write, so the next sync always starts with GET.
async function reconcile<T extends { updatedAt: string }>(
  options: RemoteCloudAdapterOptions,
  key: string,
  select: (remote: RemoteSyncEnvelope<T> | null) => T | null,
): Promise<boolean> {
  for (let attempt = 0; attempt < 4; attempt++) {
    const { envelope, version } = await readSnapshot<T>(options, key);
    options.signal?.throwIfAborted();
    const payload = select(envelope);
    if (!payload) return Boolean(version);
    try {
      await pushEnvelope(options, key, { v: 1, payload, updatedAt: payload.updatedAt }, version);
      return Boolean(version);
    } catch (error) {
      if (!(error instanceof SyncConflictError)) throw error;
    }
  }
  throw new SyncConflictError();
}

export async function syncSnapshots(repo: ConversationRepository, options: RemoteCloudAdapterOptions): Promise<boolean> {
  const conversations = await reconcile<ConversationState>(options, 'conversation-state', remote => {
    if (!remote) {
      const state = repo.getStateSnapshot();
      return state.updatedAt === UNCHANGED_AT ? null : state;
    }
    const merged = repo.mergeStateFromSync(remote.payload);
    return JSON.stringify(merged) === JSON.stringify(remote.payload) ? null : merged;
  });

  const config = await reconcile<AiConfigExport>(options, 'ai-config', remote => {
    const local = repo.getAiConfig();
    if (remote) {
      const value = remote.payload;
      if (!value || typeof value.model !== 'string' || typeof value.baseUrl !== 'string' ||
          !['local', 'browser', 'openai-compatible'].includes(value.provider)) {
        throw new Error('云端模型设置格式不兼容，已停止写入。');
      }
      if (Date.parse(remote.updatedAt) >= Date.parse(local.updatedAt)) {
        const imported = sanitizeImportedConfig(value, local);
        // A key saved for one provider must never follow a changed remote URL.
        if (hasModelCredentials(local) && !sameModelEndpoint(imported, local)) {
          throw new Error('云端模型地址已更改。为保护本机 API Key，请核对本机模型设置后再保存。');
        }
        // Two clocks may produce the same timestamp for different edits.
        // On a tie accept the committed public settings without echoing them.
        imported.updatedAt = remote.updatedAt;
        if (JSON.stringify(exportSafeAiConfig(imported)) !== JSON.stringify(exportSafeAiConfig(local))) {
          repo.saveAiConfigFromSync(imported);
        }
        return null;
      }
    }
    return local.updatedAt === UNCHANGED_AT ? null : exportSafeAiConfig(local);
  });

  return conversations && config;
}
