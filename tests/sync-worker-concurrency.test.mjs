import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { startSyncWorker } from '../scripts/sync-test-worker.mjs';

const token = 'local-sync-regression-test';
const headers = { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' };
const BASE = 'http://localhost/sync/';
const MAX = 4 * 1024 * 1024;

test('WG5-013: the local Worker enforces atomic encrypted snapshot updates', async (t) => {
  const mf = startSyncWorker();
  t.after(() => mf.dispose());
  const get = (key, auth = headers) => mf.dispatchFetch(BASE + key, { headers: auth });
  const put = (key, blob, conditions = {}) => mf.dispatchFetch(BASE + key, {
    method: 'PUT', headers: { ...headers, ...conditions }, body: JSON.stringify({ blob }),
  });
  const first = { 'If-None-Match': '*' };

  await t.test('two creations or edits of the same revision have exactly one winner', async () => {
    const key = 'conversation-state';
    const blank = await get(key);
    assert.equal(blank.status, 404);
    assert.equal(blank.headers.get('X-Nyaumae-Sync'), 'conditional-v1');
    assert.equal((await put(key, 'blind')).status, 428);
    const race = async (condition) => {
      const results = await Promise.all(['A', 'B'].map(value => put(key, value, condition)));
      assert.deepEqual(results.map(r => r.status).sort(), [200, 412]);
      const winner = results.findIndex(r => r.status === 200);
      const after = await get(key);
      assert.equal((await after.json()).blob, ['A', 'B'][winner]);
      const tag = after.headers.get('ETag');
      assert.ok(tag && tag === results[winner].headers.get('ETag'));
      return tag;
    };
    const revision = await race(first);
    const next = await race({ 'If-Match': revision });
    assert.notEqual(next, revision);
    assert.equal((await put(key, 'stale', { 'If-Match': revision })).status, 412);
    assert.equal((await put(key, 'no-condition')).status, 428);
    assert.equal((await get(key, { Authorization: 'Bearer isolated-device' })).status, 404);
    assert.equal((await get(key)).headers.get('ETag'), next);
  });

  await t.test('existing KV ciphertext migrates once, remains backed up and cannot replace the newer version', async () => {
    const key = 'ai-config';
    const oldKey = createHash('sha256').update(token).digest('hex') + ':' + key;
    const kv = await mf.getKVNamespace('SYNC_KV');
    await kv.put(oldKey, 'legacy-ciphertext');
    assert.equal((await put(key, 'mistaken-create', first)).status, 412);
    const original = await get(key);
    assert.deepEqual(await original.json(), { blob: 'legacy-ciphertext' });
    const condition = { 'If-Match': original.headers.get('ETag') };
    assert.equal((await put(key, 'new-ciphertext', condition)).status, 200);
    assert.deepEqual(await (await get(key)).json(), { blob: 'new-ciphertext' });
    assert.equal(await kv.get(oldKey), 'legacy-ciphertext');
  });

  await t.test('multi-byte data crossing SQLite chunks survives the exact 4 MiB limit and shrink', async () => {
    const key = 'conversation-state';
    const large = 'a'.repeat(512 * 1024 - 1) + '好' + 'b'.repeat(MAX - 512 * 1024 - 2);
    const prev = (await get(key)).headers.get('ETag');
    const result = await put(key, large, { 'If-Match': prev });
    assert.equal(result.status, 200);
    assert.ok((await (await get(key)).json()).blob === large);
    const condition = { 'If-Match': result.headers.get('ETag') };
    assert.equal((await put(key, large + 'x', condition)).status, 413);
    assert.equal((await put(key, 'small', condition)).status, 200);
    assert.deepEqual(await (await get(key)).json(), { blob: 'small' });
  });

  await t.test('browser preflight exposes revisions and normal KV keys keep their old contract', async () => {
    const preflight = await mf.dispatchFetch(BASE + 'conversation-state', { method: 'OPTIONS' });
    assert.equal(preflight.status, 204);
    assert.match(preflight.headers.get('Access-Control-Allow-Headers'), /If-Match, If-None-Match/i);
    const response = await get('conversation-state');
    assert.match(response.headers.get('Access-Control-Expose-Headers'), /ETag, X-Nyaumae-Sync/i);
    assert.equal(response.headers.get('Cache-Control'), 'no-store');
    assert.equal((await put('nc:progress:v1', 'old-format')).status, 200);
    assert.deepEqual(await (await get('nc:progress:v1')).json(), { blob: 'old-format' });
  });
});
