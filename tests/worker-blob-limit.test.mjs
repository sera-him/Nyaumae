import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../cloud/sync-worker/worker.mjs';

const MAX = 4 * 1024 * 1024;

function makeEnv() {
  const store = new Map();
  return {
    store,
    SYNC_KV: {
      async get(k) { return store.has(k) ? store.get(k) : null; },
      async put(k, v) { store.set(k, v); },
    },
  };
}

const auth = { Authorization: 'Bearer test-sync-key-1234', 'Content-Type': 'application/json' };

test('WG5-023: bound the actual stream and decode split UTF-8 without loss', async () => {
  const env = makeEnv();
  const put = (parts) => worker.fetch(new Request('https://w.test/sync/data', {
    method: 'PUT', headers: auth, duplex: 'half',
    body: new ReadableStream({
      start(controller) {
        for (const part of parts) controller.enqueue(part);
        controller.close();
      },
    }),
  }), env);
  const enc = new TextEncoder();
  const blob = enc.encode('{"blob":"海"}');
  assert.equal((await put([enc.encode(' '.repeat(MAX)), enc.encode(' '.repeat(4096)), blob])).status, 413);
  assert.equal(env.store.size, 0);
  assert.equal((await put([blob.slice(0, 10), blob.slice(10)])).status, 200);
  assert.deepEqual([...env.store.values()], ['海']);
  assert.equal((await worker.fetch(new Request('https://w.test/sync/%ZZ', { headers: auth }), env)).status, 400);
});

test('WG5-023: Content-Length 超限时在读取/解析请求体之前直接返回 413', async () => {
  let jsonCalled = 0;
  const req = {
    method: 'PUT',
    url: 'https://w.test/sync/state',
    headers: new Headers({ ...auth, 'Content-Length': String(MAX + 10_000) }),
    async json() { jsonCalled += 1; throw new Error('must not parse oversized body'); },
  };
  const env = makeEnv();
  const res = await worker.fetch(req, env);
  assert.equal(res.status, 413);
  assert.equal(jsonCalled, 0, 'request.json must not be called on Content-Length precheck');
  assert.equal(env.store.size, 0);
});

test('WG5-023: 按 UTF-8 字节而非 UTF-16 length 计上限，多字节字符串按字节拦截', async () => {
  const env = makeEnv();
  // 1.4M 汉字：UTF-16 length 远小于 4MiB，但 UTF-8 字节 > 4MiB
  const multibyte = '中'.repeat(Math.floor(MAX / 3) + 10);
  assert.ok(multibyte.length < MAX);
  assert.ok(new TextEncoder().encode(multibyte).byteLength > MAX);
  const r1 = await worker.fetch(new Request('https://w.test/sync/cn', { method: 'PUT', headers: auth, body: JSON.stringify({ blob: multibyte }) }), env);
  assert.equal(r1.status, 413);

  const exactMax = 'a'.repeat(MAX);
  const r2 = await worker.fetch(new Request('https://w.test/sync/max', { method: 'PUT', headers: auth, body: JSON.stringify({ blob: exactMax }) }), env);
  assert.equal(r2.status, 200);
  const overByOne = 'a'.repeat(MAX + 1);
  const r3 = await worker.fetch(new Request('https://w.test/sync/over', { method: 'PUT', headers: auth, body: JSON.stringify({ blob: overByOne }) }), env);
  assert.equal(r3.status, 413);
});

test('WG5-023: 正常小负载读写与原有 400/401 行为不受影响', async () => {
  const env = makeEnv();
  const small = '密文payload_abc123';
  const put = await worker.fetch(new Request('https://w.test/sync/state', { method: 'PUT', headers: auth, body: JSON.stringify({ blob: small }) }), env);
  assert.equal(put.status, 200);
  assert.deepEqual(await put.json(), { ok: true });
  const get = await worker.fetch(new Request('https://w.test/sync/state', { headers: { Authorization: auth.Authorization } }), env);
  assert.deepEqual(await get.json(), { blob: small });
  const badJson = await worker.fetch(new Request('https://w.test/sync/state', { method: 'PUT', headers: auth, body: '{bad' }), env);
  assert.equal(badJson.status, 400);
  const noAuth = await worker.fetch(new Request('https://w.test/sync/state'), env);
  assert.equal(noAuth.status, 401);
});
