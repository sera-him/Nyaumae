import assert from 'node:assert/strict';
import test from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';

// The bridge is a singleton. Keep the same JS environment as the user turns
// synchronization on, switches services, goes offline and disables it again.
test('sync settings take effect without a reload and stale work cannot outlive a session', async t => {
  const local = new Map();
  const events = new Map();
  const originalFetch = globalThis.fetch;
  globalThis.window = {
    localStorage: {
      getItem: k => local.get(k) ?? null,
      setItem: (k, v) => local.set(k, v),
      removeItem: k => local.delete(k),
    },
    addEventListener: (name, fn) => events.set(name, [...(events.get(name) ?? []), fn]),
    dispatchEvent: () => true,
  };
  const { conversationRepository: repo } = await import('../src/conversation/storage.ts');
  const bridge = await import('../src/conversation/syncBridge.ts');
  t.after(() => {
    bridge.clearSyncConfig();
    globalThis.fetch = originalFetch;
    delete globalThis.window;
  });
  function waitUntil(predicate) {
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => { off(); reject(new Error('sync did not finish')); }, 12_000);
      const off = bridge.subscribeSyncStatus(status => {
        if (predicate(status)) { off(); clearTimeout(timeout); resolve(); }
      });
    });
  }
  const config = { enabled: true, syncKey: 'fake-secret-123', baseUrl: 'https://first.invalid' };
  const calls = [];
  const missing = () => Response.json({ error: 'not-found' }, { status: 404 });
  const fetchOk = async (url, init) => {
    calls.push([new URL(url).host, init.method, new URL(url).pathname]);
    return init.method === 'GET' ? missing() : Response.json({ ok: true });
  };
  globalThis.fetch = fetchOk;
  bridge.initSyncBridge();
  assert.equal(bridge.getSyncStatus().state, 'disabled');
  assert.throws(() => bridge.saveSyncConfig({ ...config, syncKey: 'tiny' }));
  assert.throws(() => bridge.saveSyncConfig({ ...config, baseUrl: 'http://unsafe.invalid' }));
  assert.equal(calls.length, 0);
  bridge.saveSyncConfig(config);
  await bridge.restartSyncBridge();
  assert.equal(bridge.getSyncStatus().state, 'idle');
  assert.equal(calls.filter(c => c[1] === 'PUT').length, 0, 'empty defaults are not edits');
  const saved = waitUntil(status => status.state === 'idle');
  repo.createConversation({ title: 'first real change' });
  await saved;
  assert.equal(calls.filter(c => c[1] === 'PUT').length, 1);

  let resume, oldSignal;
  globalThis.fetch = async (url, init) => {
    if (!url.startsWith(config.baseUrl)) return fetchOk(url, init);
    oldSignal = init.signal;
    return new Promise(resolve => { resume = () => resolve(missing()); });
  };
  const oldSync = bridge.syncNow();
  assert.equal(bridge.getSyncStatus().state, 'syncing');
  bridge.saveSyncConfig({ ...config, baseUrl: 'https://second.invalid', syncKey: 'another-test-key' });
  assert.ok(oldSignal.aborted);
  await bridge.restartSyncBridge();
  const latest = bridge.getSyncStatus();
  resume();
  await oldSync;
  assert.equal(bridge.getSyncStatus(), latest);
  assert.equal(calls.filter(c => c[0] === 'first.invalid' && c[1] === 'PUT').length, 1);
  assert.equal(calls.filter(c => c[0] === 'second.invalid' && c[1] === 'PUT').length, 1);

  globalThis.fetch = async () => { throw new TypeError('network error, do not echo another-test-key'); };
  await bridge.syncNow();
  assert.equal(bridge.getSyncStatus().state, 'error');
  assert.ok(!bridge.getSyncStatus().message.includes('another-test-key'));
  globalThis.fetch = fetchOk;
  const recovered = waitUntil(s => s.state === 'idle');
  for (const listener of events.get('online')) listener();
  await recovered;
  const count = calls.length;
  repo.createConversation();
  // A second tab clears the persisted setting. Its storage event must
  // cancel this tab's timer even though an old memory fallback still exists.
  local.delete(bridge.SYNC_CONFIG_KEY);
  for (const listener of events.get('storage')) listener({ key: bridge.SYNC_CONFIG_KEY, newValue: null });
  await delay(2800);
  assert.equal(calls.length, count, 'pending debounced writes were canceled');
  assert.equal(bridge.getSyncStatus().state, 'disabled');
  assert.ok(!local.has(bridge.SYNC_CONFIG_KEY));
  assert.equal(repo.listConversations().length, 2);

  await t.test('a full disk is reported even after a cloud write and retry persists the original edits', async () => {
    bridge.saveSyncConfig(config);
    await bridge.restartSyncBridge();
    const key = 'nyaumae:ai-config:v1';
    const stateKey = 'nyaumae:conversation-state:v1';
    repo.saveAiConfig({ ...repo.getAiConfig(), model: 'old-value' });
    const storage = globalThis.window.localStorage;
    const normal = storage.setItem;
    storage.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); };
    const savedConfig = repo.saveAiConfig({ ...repo.getAiConfig(), model: 'new-value' });
    const chat = repo.createConversation({ title: 'latest edit' });
    await bridge.syncNow();
    assert.equal(bridge.getSyncStatus().state, 'error');
    assert.match(bridge.getSyncStatus().message, /本机未能保存/);
    assert.equal(repo.isPersisted(), false);
    assert.equal(repo.isAiConfigPersisted(), false);
    assert.equal(JSON.parse(local.get(key)).model, 'old-value');
    assert.equal(repo.getAiConfig().model, 'new-value');
    storage.setItem = normal;
    await bridge.syncNow();
    assert.equal(bridge.getSyncStatus().state, 'idle');
    assert.ok(repo.isPersisted() && repo.isAiConfigPersisted());
    assert.deepEqual(JSON.parse(local.get(key)), savedConfig);
    assert.ok(JSON.parse(local.get(stateKey)).conversations.some(c => c.id === chat.id));
    repo.saveAiConfig({ ...savedConfig, apiKey: 'test-only-local-key' });
    local.delete(key);
    for (const listener of events.get('storage')) listener({ storageArea: storage, key, newValue: null });
    assert.equal(repo.getAiConfig().apiKey, undefined);
  });

  await t.test('failed key removal cannot be reported as a successful wipe', () => {
    const storage = globalThis.window.localStorage;
    const normal = storage.removeItem;
    storage.removeItem = () => { throw new Error('storage blocked'); };
    bridge.clearSyncConfig();
    assert.match(bridge.getSyncStatus().message, /未能移除/);
    assert.ok(local.has(bridge.SYNC_CONFIG_KEY));
    storage.removeItem = normal;
    bridge.clearSyncConfig();
    assert.equal(bridge.getSyncStatus().state, 'disabled');
    assert.equal(local.has(bridge.SYNC_CONFIG_KEY), false);
  });
});
