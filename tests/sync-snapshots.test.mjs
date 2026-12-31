import assert from 'node:assert/strict';
import test from 'node:test';
import { ConversationRepository, UNCHANGED_AT } from '../src/conversation/storage.ts';
import { LevelSystem } from '../src/conversation/levelSystem.ts';
import { exportSafeAiConfig, sanitizeImportedConfig, withLocalCredentials } from '../src/conversation/privacy.ts';
import { mergeConversationStates } from '../src/conversation/mergeState.ts';
import { syncSnapshots } from '../src/conversation/syncSnapshots.ts';
import {
  createRemoteCloudAdapter, encryptEnvelope, decryptEnvelope, SyncConflictError,
} from '../src/lib/remoteCloudAdapter.ts';
import { getLikes, setCloudAdapter } from '../src/lib/cloudSync.ts';

const baseUrl = 'https://fixtures.invalid';
const syncKey = 'local-test-sync';
const early = '2025-01-01T00:00:00.000Z';
const late = '2025-02-01T00:00:00.000Z';
const empty = () => new ConversationRepository().getStateSnapshot();
const conversation = (id, updatedAt = early) => ({
  id, mode: 'website-assistant', title: id, createdAt: early, updatedAt, isDeleted: false, metadata: {},
});
const message = (id, conversationId, updatedAt = early) => ({
  id, conversationId, role: 'user', content: id, createdAt: updatedAt, updatedAt,
});
const ids = items => items.map(item => item.id).sort();
const response = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), { status, headers });
const missing = () => response({ error: 'not-found' }, 404);
const encrypted = async (payload, updatedAt = early) => encryptEnvelope(syncKey, { v: 1, updatedAt, payload });

test('a new device starts without a local edit and imports earlier cloud data without a write', async () => {
  const repo = new ConversationRepository();
  assert.equal(repo.getStateUpdatedAt(), UNCHANGED_AT);
  assert.equal(repo.getAiConfig().updatedAt, UNCHANGED_AT);
  const cloud = { ...empty(), conversations: [conversation('old')], updatedAt: early };
  const stateBlob = await encrypted(cloud);
  const configBlob = await encrypted({ ...repo.getAiConfig(), model: 'saved', updatedAt: early });
  const events = [];
  repo.subscribe((state, fromSync) => events.push([state.conversations.length, fromSync]));
  repo.subscribeAiConfig((config, fromSync) => events.push([config.model, fromSync, config.updatedAt]));
  const options = { baseUrl, syncKey, fetchImpl: async (url, init) => {
    assert.equal(init.method, 'GET');
    return response({ blob: url.endsWith('ai-config') ? configBlob : stateBlob });
  } };
  assert.equal(await syncSnapshots(repo, options), false, 'existing KV-only service stays compatible');
  assert.deepEqual(ids(repo.listConversations()), ['old']);
  assert.deepEqual(events, [[1, true], ['saved', true, early]]);
});

test('a later edit to one thread cannot replace other threads, messages, prompt versions or reversals', () => {
  const a = {
    ...empty(), updatedAt: late, conversations: [conversation('a'), conversation('shared', late)],
    messages: [message('a1', 'shared', late)], prompts: [{ id: 'p', version: 2, updatedAt: late }],
    levelEvents: [{ id: 'e', createdAt: early, isReverted: true, metadata: {} }],
  };
  const b = {
    ...empty(), updatedAt: early, conversations: [conversation('b'), conversation('shared')],
    messages: [message('b1', 'shared')], prompts: [{ id: 'p', version: 1, updatedAt: early }],
    levelEvents: [{ id: 'e', createdAt: early, isReverted: false, metadata: {} }],
  };
  for (const [local, server] of [[a, b], [b, a]]) {
    const state = mergeConversationStates(local, server);
    assert.deepEqual(ids(state.conversations), ['a', 'b', 'shared']);
    assert.deepEqual(state.messages.map(m => m.id), ['b1', 'a1']);
    assert.equal(state.conversations.find(c => c.id === 'shared').updatedAt, late);
    assert.deepEqual(state.prompts.map(p => p.version).sort(), [1, 2]);
    assert.equal(state.levelEvents.length, 1);
    assert.equal(state.levelEvents[0].isReverted, true);
    assert.deepEqual(mergeConversationStates(state, state), state);
  }
});

test('reading an empty profile is not an edit and parallel awards merge once per trigger', () => {
  const first = new ConversationRepository();
  const second = new ConversationRepository();
  const a = new LevelSystem(first);
  const b = new LevelSystem(second);
  assert.equal(a.getProfile().interactionPoints, 0);
  assert.equal(first.getStateUpdatedAt(), UNCHANGED_AT);
  a.applyEvent({ eventType: 'valid-interaction', reason: 'common', triggeredBy: 'same' });
  b.applyEvent({ eventType: 'valid-interaction', reason: 'common', triggeredBy: 'same' });
  const award = a.applyEvent({
    eventType: 'trust-gained', reason: 'a', triggeredBy: 'turn-a', relationshipCharacterId: 'a',
    trustDelta: 4, storyNodeId: 'door', reversible: true,
  });
  b.applyEvent({ eventType: 'complete-test', reason: 'b', triggeredBy: 'nctb', explorationId: 'nctb', explorationDelta: 10 });
  const merged = first.mergeStateFromSync(second.getStateSnapshot());
  assert.equal(merged.levelEvents.length, 3);
  assert.equal(a.getProfile().interactionPoints, 46);
  assert.equal(a.getProfile().aiLevel, 2);
  assert.equal(a.getProfile().trust.a, 4);
  assert.equal(a.getProfile().explorationProgress.nctb, 10);
  assert.deepEqual(a.getProfile().unlockedStoryNodes, ['door']);
  second.mergeStateFromSync(merged);
  assert.deepEqual(a.getProfile(), b.getProfile());
  a.revertEvent(award.id);
  assert.equal(a.revertEvent(award.id), undefined);
  second.mergeStateFromSync(first.getStateSnapshot());
  assert.equal(b.getProfile().interactionPoints, 34);
  assert.deepEqual(b.getProfile().unlockedStoryNodes, []);
  assert.equal(second.listLevelEvents().length, 3);
});

test('undo, edit, clear, soft delete, restore and purge do not revive discarded messages from another device', () => {
  for (const action of ['remove', 'edit', 'clear', 'delete', 'restore', 'purge', 'reset']) {
    const repo = new ConversationRepository();
    repo.replaceStateFromSync({
      ...empty(), updatedAt: late, conversations: [conversation('c')],
      messages: [message('first', 'c'), { ...message('reply', 'c', late), content: 'discard this body' }],
      memories: [{ id: 'memo', sourceId: 'c', scope: 'conversation', updatedAt: early }],
    });
    const stale = repo.getStateSnapshot();
    if (action === 'remove') repo.removeMessage('reply');
    if (action === 'edit') repo.removeMessagesAfter('c', 'first');
    if (action === 'clear') repo.clearConversationMessages('c');
    if (action === 'delete' || action === 'restore') repo.softDeleteConversation('c');
    if (action === 'restore') repo.restoreConversation('c');
    if (action === 'purge') repo.purgeConversation('c');
    if (action === 'reset') repo.clearAllConversationData();
    const merged = repo.mergeStateFromSync(stale);
    assert.deepEqual(ids(merged.messages), ['remove', 'edit'].includes(action) ? ['first'] : [], action);
    assert.ok(!JSON.stringify(merged).includes('discard this body'));
    if (action === 'delete') assert.equal(repo.listMemories().length, 0);
    if (action === 'purge' || action === 'reset') {
      assert.equal(merged.conversations.length, 0);
      assert.equal(merged.memories.length, 0);
    }
    const other = new ConversationRepository();
    other.replaceStateFromSync(stale);
    assert.deepEqual(ids(other.mergeStateFromSync(merged).messages), ids(merged.messages), action);
  }
});

test('a stale conditional upload refetches and merges, including a local edit made during the request', async () => {
  const repo = new ConversationRepository();
  const local = repo.createConversation({ title: 'local' });
  const winner = { ...empty(), updatedAt: early, conversations: [conversation('remote')] };
  const winnerBlob = await encrypted(winner);
  const guarded = { 'X-Nyaumae-Sync': 'conditional-v1' };
  let pulls = 0, puts = 0, intervening, accepted;
  const options = { baseUrl, syncKey, fetchImpl: async (url, init) => {
    if (url.endsWith('ai-config')) return response({ error: 'not-found' }, 404, guarded);
    if (init.method === 'GET') {
      if (++pulls === 1) return response({ error: 'not-found' }, 404, guarded);
      return response({ blob: winnerBlob }, 200, { ...guarded, ETag: '"new"' });
    }
    if (++puts === 1) {
      assert.equal(init.headers['If-None-Match'], '*');
      intervening = repo.createConversation({ title: 'still typing' });
      return response({}, 412);
    }
    assert.equal(init.headers['If-Match'], '"new"');
    accepted = (await decryptEnvelope(syncKey, JSON.parse(init.body).blob)).payload;
    return response({ ok: true }, 200, { ...guarded, ETag: '"final"' });
  } };
  assert.equal(await syncSnapshots(repo, options), true);
  assert.equal(pulls, 2);
  assert.equal(puts, 2);
  assert.deepEqual(ids(accepted.conversations), [local.id, intervening.id, 'remote'].sort());
  assert.deepEqual(ids(repo.listConversations()), ids(accepted.conversations));
});

test('simultaneous model edits converge to the committed version even on a millisecond tie', async () => {
  const repo = new ConversationRepository();
  let config = { ...repo.getAiConfig(), model: 'local', updatedAt: late };
  const blob = await encrypted({ ...config, model: 'already-committed' }, late);
  let pulls = 0, writes = 0, applied = 0;
  repo.getAiConfig = () => config;
  repo.saveAiConfigFromSync = next => { applied++; config = next; };
  const guarded = { 'X-Nyaumae-Sync': 'conditional-v1' };
  const options = { baseUrl, syncKey, fetchImpl: async (url, init) => {
    if (url.endsWith('conversation-state')) return response({ error: 'not-found' }, 404, guarded);
    if (init.method === 'PUT') {
      writes++;
      assert.equal(init.headers['If-None-Match'], '*');
      return response({}, 412, guarded);
    }
    if (++pulls === 1) return response({ error: 'not-found' }, 404, guarded);
    return response({ blob }, 200, { ...guarded, ETag: '"committed"' });
  } };
  await syncSnapshots(repo, options);
  assert.equal(config.model, 'already-committed');
  await syncSnapshots(repo, options);
  assert.deepEqual({ pulls, writes, applied }, { pulls: 3, writes: 1, applied: 1 });
});

test('persistent conflicts have a retry limit and keep the local copy', async () => {
  const repo = new ConversationRepository();
  const local = repo.createConversation();
  let puts = 0;
  const options = { baseUrl, syncKey, fetchImpl: async (_, init) => {
    if (init.method === 'GET') return response({ error: 'not-found' }, 404, { 'X-Nyaumae-Sync': 'conditional-v1' });
    puts++;
    return response({}, 412);
  } };
  await assert.rejects(syncSnapshots(repo, options), SyncConflictError);
  assert.equal(puts, 4);
  assert.ok(repo.getConversation(local.id));
});

test('invalid, newer-schema or undecipherable remote data cannot be overwritten', async () => {
  const repo = new ConversationRepository();
  const local = repo.createConversation();
  for (const invalid of [
    { bad: true }, { blob: 'x' }, { blob: await encrypted({ ...empty(), schemaVersion: 2 }) },
    { blob: await encrypted({ ...empty(), conversations: [{}] }) },
    { blob: await encrypted({ ...empty(), removedMessageIds: 'bad' }) },
  ]) {
    let writes = 0;
    await assert.rejects(syncSnapshots(repo, { baseUrl, syncKey, fetchImpl: async (_, init) => {
      if (init.method !== 'GET') writes++;
      return response(invalid);
    } }));
    assert.equal(writes, 0);
    assert.deepEqual(ids(repo.listConversations()), [local.id]);
  }
});

test('a non-browser repository does not cache keys from other requests', () => {
  const repo = new ConversationRepository();
  assert.equal(typeof window, 'undefined');
  repo.saveAiConfig({ ...repo.getAiConfig(), apiKey: 'test-only-server-key' });
  assert.equal(repo.getAiConfig().apiKey, undefined);
});

test('manual imports and restored drafts can only reuse credentials for matching chat and embedding addresses', () => {
  const local = {
    ...new ConversationRepository().getAiConfig(), provider: 'openai-compatible',
    apiKey: 'fixture-secret', headers: { 'X-Auth': 'fixture-secret', Cookie: 'fixture-secret', 'X-Mode': 'public' },
  };
  const safe = exportSafeAiConfig(local);
  assert.ok(!JSON.stringify(safe).includes('fixture-secret'));
  for (const restore of [sanitizeImportedConfig, withLocalCredentials]) {
    const incoming = { ...safe, apiKey: 'discard', headers: { 'X-Auth': 'discard', 'X-Mode': 'public' } };
    const same = restore(incoming, local);
    assert.equal(same.apiKey, local.apiKey);
    assert.deepEqual(same.headers, local.headers);
    for (const field of ['baseUrl', 'embeddingBaseUrl']) {
      const moved = restore({ ...incoming, [field]: 'https://other.invalid' }, local);
      assert.equal(moved.apiKey, undefined);
      assert.deepEqual(moved.headers, { 'X-Mode': 'public' });
    }
  }
});

test('an imported URL cannot take a local API key and outgoing config excludes private headers', async () => {
  const repo = new ConversationRepository();
  const local = { ...repo.getAiConfig(), updatedAt: early, apiKey: 'fixture-secret', headers: { Authorization: 'fixture-secret', 'X-Mode': 'quiet' } };
  repo.getAiConfig = () => local;
  const moved = await encrypted({ ...local, baseUrl: 'https://different.invalid', updatedAt: late }, late);
  let saved;
  const sync = async blob => syncSnapshots(repo, { baseUrl, syncKey, fetchImpl: async (url, init) => {
    if (url.endsWith('conversation-state')) return missing();
    if (init.method === 'GET') return blob ? response({ blob }) : missing();
    saved = (await decryptEnvelope(syncKey, JSON.parse(init.body).blob)).payload;
    return response({ ok: true });
  } });
  await assert.rejects(sync(moved), /API Key/);
  assert.equal(saved, undefined);
  let incoming;
  repo.saveAiConfigFromSync = config => { incoming = config; };
  await sync(await encrypted({ ...local, headers: { Authorization: 'remote', 'X-Mode': 'new' } }, late));
  assert.equal(incoming.apiKey, local.apiKey);
  assert.deepEqual(incoming.headers, { Authorization: 'fixture-secret', 'X-Mode': 'new' });
  await sync();
  assert.deepEqual(saved.headers, { 'X-Mode': 'quiet' });
  assert.ok(!JSON.stringify(saved).includes('fixture-secret'));
});

test('client blocks oversize ciphertext before upload, rejects PUT 404, and never echoes a read', async () => {
  let calls = 0;
  const client = createRemoteCloudAdapter({ baseUrl, syncKey, fetchImpl: async () => { calls++; return missing(); } });
  await assert.rejects(client.push('k', '中'.repeat(1_050_000)), /4 MiB/);
  assert.equal(calls, 0);
  await assert.rejects(client.push('k', 1), /404/);
  assert.equal(calls, 1);
  setCloudAdapter({ pull: async () => ({ x: 1 }), push: async () => { calls++; } });
  try { assert.deepEqual(await getLikes(), { x: 1 }); } finally { setCloudAdapter(null); }
  assert.equal(calls, 1);
});
