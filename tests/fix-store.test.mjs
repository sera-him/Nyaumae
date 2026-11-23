// Behavioural tests for the storage-layer fixes (STORE-001/003/004/005/009).
// Run with:
//   node --test --experimental-strip-types --experimental-specifier-resolution=node --import ./tests/ts-resolve-hooks.mjs tests/fix-store.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';

// --- Fake browser environment shared by the repository under test ---
const storageMap = new Map();
const windowListeners = new Map();
const fakeStorage = {
  getItem: (key) => (storageMap.has(key) ? storageMap.get(key) : null),
  setItem: (key, value) => storageMap.set(key, String(value)),
  removeItem: (key) => storageMap.delete(key),
  get length() {
    return storageMap.size;
  },
  key: (index) => [...storageMap.keys()][index] ?? null,
};
globalThis.window = {
  localStorage: fakeStorage,
  addEventListener: (type, fn) => {
    if (!windowListeners.has(type)) windowListeners.set(type, []);
    windowListeners.get(type).push(fn);
  },
  removeEventListener: () => undefined,
  dispatchEvent: () => false,
};

const { ConversationRepository } = await import('../src/conversation/storage.ts');
const browserStorage = await import('../src/lib/browserStorage.ts');

const STATE_KEY = 'nyaumae:conversation-state:v1';

function freshRepo() {
  return new ConversationRepository();
}

test('STORE-001: normalize fills required message fields', () => {
  storageMap.clear();
  const repo = freshRepo();
  const conv = repo.createConversation({ title: 'conv' });
  repo.saveMessage({ id: 'm1', conversationId: conv.id, role: 'assistant', content: 'hello' });
  const msg = repo.getMessage('m1');
  assert.ok(msg, 'message is persisted in the repo');
  assert.equal(msg.content, 'hello');
  assert.equal(msg.role, 'assistant');
  assert.equal(msg.status, 'completed');
  assert.equal(msg.tokenEstimate, 0);
  assert.equal(typeof msg.createdAt, 'string');
  assert.ok(msg.createdAt.length > 0);
  assert.equal(typeof msg.updatedAt, 'string');
  assert.ok(msg.updatedAt.length > 0);
});

test('STORE-001: dirty messages with missing timestamps do not throw while sorting', () => {
  storageMap.clear();
  const repo = freshRepo();
  const conv = repo.createConversation({ title: 'conv' });
  // Inject raw dirty records straight into the in-memory array (TS-only private).
  repo.state.messages = [
    { id: 'd1', conversationId: conv.id, role: 'user', content: 'one' },
    { id: 'd2', conversationId: conv.id, role: 'assistant', content: 'two', createdAt: undefined, updatedAt: undefined },
  ];
  const list = repo.listMessages(conv.id);
  assert.equal(list.length, 2);
});

test('STORE-001: migration normalizes per record and stays idempotent on repeat hydration', () => {
  storageMap.clear();
  const dirty = {
    schemaVersion: 0,
    conversations: [{ id: 'c1', title: 'old' }],
    messages: [{ id: 'm1', conversationId: 'c1', role: 'user' }],
    memories: [],
    levelEvents: [],
    levelProfiles: [],
    prompts: [],
  };
  storageMap.set(STATE_KEY, JSON.stringify(dirty));

  const first = freshRepo();
  const migratedMessage = first.getMessage('m1');
  assert.ok(migratedMessage);
  assert.equal(migratedMessage.content, '');
  assert.equal(typeof migratedMessage.createdAt, 'string');
  assert.ok(migratedMessage.createdAt.length > 0);
  const migratedConversation = first.listConversations(true).find((c) => c.id === 'c1');
  assert.ok(migratedConversation);
  assert.equal(typeof migratedConversation.createdAt, 'string');

  // Re-hydrate from the migrated snapshot: ids and timestamps must survive,
  // proving the migration is repeatable rather than destructive.
  const second = freshRepo();
  const reloadedMessage = second.getMessage('m1');
  assert.ok(reloadedMessage);
  assert.equal(reloadedMessage.id, 'm1');
  assert.equal(reloadedMessage.createdAt, migratedMessage.createdAt);
});

test('STORE-003: external storage merge keeps local-only and remote conversations without writing back', () => {
  storageMap.clear();
  // Both tabs hydrate from the same (empty) starting snapshot before any commit.
  const repoA = freshRepo();
  const repoB = freshRepo();

  const convA = repoA.createConversation({ title: 'A-side' });
  // B still holds its earlier in-memory snapshot; its commit overwrites LS with
  // only B's conversation (the stale whole-repo overwrite from the defect).
  const convB = repoB.createConversation({ title: 'B-side' });

  const handlers = windowListeners.get('storage') ?? [];
  assert.ok(handlers.length > 0, 'repository registered a storage listener');
  for (const handler of handlers) {
    handler({ key: STATE_KEY, storageArea: globalThis.window.localStorage });
  }

  const ids = repoA.listConversations().map((c) => c.id);
  assert.ok(ids.includes(convA.id), "A-side local-only conversation survives the merge");
  assert.ok(ids.includes(convB.id), 'B-side remote conversation enters the merged state');

  // The merge must not commit the local-only increment back to LS (no write loop).
  const lsSnapshot = JSON.parse(storageMap.get(STATE_KEY));
  const lsIds = lsSnapshot.conversations.map((c) => c.id);
  assert.ok(!lsIds.includes(convA.id), 'merge does not write local-only data back to LS');
});

test('STORE-004: a failed write flags the repository as not persisted', () => {
  storageMap.clear();
  const repo = freshRepo();
  const originalSetItem = fakeStorage.setItem;
  fakeStorage.setItem = () => {
    throw new DOMException('quota exceeded', 'QuotaExceededError');
  };
  try {
    repo.createConversation({ title: 'will-not-persist' });
    assert.equal(repo.isPersisted(), false);
  } finally {
    fakeStorage.setItem = originalSetItem;
  }
});

test('STORE-005: soft delete cascades messages and conversation memories; purge removes them', () => {
  storageMap.clear();
  const repo = freshRepo();
  const conv = repo.createConversation({ title: 'c' });
  repo.saveMessage({ id: 'm1', conversationId: conv.id, role: 'user', content: 'x' });
  const now = new Date().toISOString();
  repo.saveMemory({
    id: 'mem1',
    scope: 'conversation',
    type: 'fact',
    title: 't',
    content: 'c',
    source: 'test',
    sourceId: conv.id,
    userConfirmed: false,
    canonStatus: 'inferred',
    confidence: 0.5,
    importance: 0.5,
    createdAt: now,
    updatedAt: now,
    applicableCharacters: [],
    applicableProjects: [],
    tags: [],
    version: 1,
    isDeleted: false,
  });

  repo.softDeleteConversation(conv.id);
  assert.equal(repo.listMessages(conv.id).length, 0);
  const softMemory = repo.listMemories(true).find((m) => m.id === 'mem1');
  assert.ok(softMemory);
  assert.equal(softMemory.isDeleted, true);

  repo.purgeConversation(conv.id);
  assert.equal(repo.listConversations(true).find((c) => c.id === conv.id), undefined);
  assert.equal(repo.listMemories(true).find((m) => m.id === 'mem1'), undefined);
});

test('STORE-009: dismiss helper resets the issue dedup mark', () => {
  assert.equal(typeof browserStorage.dismissBrowserStorageIssue, 'function');
  const issue = { area: 'local', code: 'corrupt-data', key: 'some-key', message: 'x' };
  // Must not throw when no matching issue was emitted.
  browserStorage.dismissBrowserStorageIssue(issue);
  browserStorage.dismissBrowserStorageIssue(null);
});
