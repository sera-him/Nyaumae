// WG6-L01: Real browser end-to-end model tests against real HTTP endpoints and real bundled weights.
// Covers: SiteModelAdapter real weight load/generate/stream in browser, OpenAI-compatible chat complete/SSE stream,
// HTTP status error codes + secret redaction, real timeout abort, embeddings valid/malformed/timeout/cancel,
// and offline localRuntimeProbe graceful unreachable results.
import * as esbuild from 'esbuild';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';

const APP_ROOT = path.resolve(import.meta.dirname, '..');

async function bundle(entryPoints, nameOut) {
  const result = await esbuild.build({
    entryPoints: entryPoints.map((p) => path.join(APP_ROOT, p)),
    bundle: true,
    format: 'esm',
    write: false,
    outdir: 'out',
    external: ['@mlc-ai/web-llm'],
    define: {
      'import.meta.env.BASE_URL': '"/"',
      'import.meta.env.DEV': 'false',
      'import.meta.env.PROD': 'true',
      'import.meta.env.MODE': '"production"',
    },
  });
  const map = new Map(result.outputFiles.map((f) => [path.basename(f.path), f.text]));
  return map.get(nameOut);
}

const bundles = {
  '/ma.js': await bundle(['src/conversation/modelAdapters.ts'], 'modelAdapters.js'),
  '/ec.js': await bundle(['src/conversation/embeddingClient.ts'], 'embeddingClient.js'),
  '/lp.js': await bundle(['src/conversation/localRuntimeProbe.ts'], 'localRuntimeProbe.js'),
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let authHeaderSeen = false;

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1');
  const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS' };
  if (req.method === 'OPTIONS') { res.writeHead(204, cors); res.end(); return; }

  if (req.method === 'GET' && url.pathname === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end('<!doctype html><meta charset="utf-8"><title>Model E2E</title><script type="module">import * as ma from "/ma.js"; import * as ec from "/ec.js"; import * as lp from "/lp.js"; window.__mods = { ma, ec, lp };</script>');
    return;
  }
  if (req.method === 'GET' && bundles[url.pathname]) {
    res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8' });
    res.end(bundles[url.pathname]);
    return;
  }
  if (req.method === 'GET' && url.pathname.startsWith('/models/')) {
    const safe = path.normalize(url.pathname).replace(/^(\.\.[/\\])+/, '');
    const fp = path.join(APP_ROOT, 'public', safe);
    try {
      const data = await readFile(fp);
      res.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Content-Length': data.byteLength });
      res.end(data);
    } catch {
      res.writeHead(404); res.end('not found');
    }
    return;
  }

  if (req.method === 'POST' && (url.pathname === '/v1/chat/completions' || url.pathname === '/v1/embeddings')) {
    if (req.headers.authorization?.startsWith('Bearer ')) authHeaderSeen = true;
    let raw = '';
    for await (const chunk of req) raw += chunk.toString('utf8');
    let body;
    try { body = JSON.parse(raw); } catch { res.writeHead(400, cors); res.end('{"error":"bad json"}'); return; }
    const model = body.model;

    if (url.pathname === '/v1/chat/completions') {
      if (model === 'e2e-ok-chat') {
        res.writeHead(200, { 'Content-Type': 'application/json', ...cors });
        res.end(JSON.stringify({ choices: [{ message: { role: 'assistant', content: 'connection-ok' }, finish_reason: 'stop' }], usage: { prompt_tokens: 4, completion_tokens: 2, total_tokens: 6 } }));
        return;
      }
      if (model === 'e2e-stream') {
        res.writeHead(200, { 'Content-Type': 'text/event-stream', ...cors });
        res.write('data: {"choices":[{"delta":{"content":"你"}}]}\n\n');
        await sleep(60);
        res.write('data: {"choices":[{"delta":{"content":"好"}}]}\n\n');
        await sleep(60);
        res.write('data: {"choices":[{"delta":{},"finish_reason":"stop"}]}\n\ndata: [DONE]\n\n');
        res.end();
        return;
      }
      if (model === 'e2e-401') {
        res.writeHead(401, { 'Content-Type': 'application/json', ...cors });
        res.end(JSON.stringify({ error: 'Invalid API key provided: sk-testsecret-ABCDEFG1234567' }));
        return;
      }
      if (model === 'e2e-404') { res.writeHead(404, cors); res.end('{"error":"model missing"}'); return; }
      if (model === 'e2e-429') { res.writeHead(429, cors); res.end('{"error":"too many requests"}'); return; }
      if (model === 'e2e-slow-chat') {
        await sleep(2600);
        if (!res.writableEnded) {
          res.writeHead(200, { 'Content-Type': 'application/json', ...cors });
          res.end(JSON.stringify({ choices: [{ message: { content: 'late' } }] }));
        }
        return;
      }
    } else {
      if (model === 'e2e-embed-ok') {
        res.writeHead(200, { 'Content-Type': 'application/json', ...cors });
        res.end(JSON.stringify({ data: body.input.map((_, i) => ({ embedding: [i + 0.5, 1, 2, 3] })) }));
        return;
      }
      if (model === 'e2e-embed-bad') {
        res.writeHead(200, { 'Content-Type': 'application/json', ...cors });
        res.end(JSON.stringify({ data: [{ embedding: [1, 2] }, { embedding: [1, 2, 3] }] }));
        return;
      }
      if (model === 'e2e-embed-slow') {
        await sleep(6500);
        if (!res.writableEnded) { res.writeHead(200, { 'Content-Type': 'application/json', ...cors }); res.end('{"data":[]}'); }
        return;
      }
    }
  }
  res.writeHead(404, cors); res.end('not found');
});

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
const origin = `http://127.0.0.1:${port}`;
let browser;

try {
  browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  await page.goto(origin + '/', { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__mods);

  const results = await page.evaluate(async (baseOrigin) => {
    const { ma, ec, lp } = window.__mods;
    const out = [];
    const run = async (name, fn) => {
      const t0 = performance.now();
      try {
        const detail = await fn();
        out.push({ name, pass: true, ms: Math.round(performance.now() - t0), detail });
      } catch (e) {
        out.push({ name, pass: false, ms: Math.round(performance.now() - t0), error: e?.message || String(e), stack: (e?.stack || '').slice(0, 400) });
      }
    };

    const chatReq = (model, extra = {}) => ({
      messages: [{ role: 'user', content: '米娅在草地上看到了什么？' }],
      model, temperature: 0, maxTokens: 64, stream: false, timeoutMs: 15000, ...extra,
    });

    await run('SiteModelAdapter real weight complete in browser', async () => {
      const cfg = { provider: 'browser', model: 'nyaumae-gpt-storyteller-0.94m', baseUrl: '', modelLabel: '', apiKey: '', headers: {}, timeoutMs: 60000, retry: 0, temperature: 0, maxTokens: 24, topP: 0.9 };
      const adapter = ma.createModelAdapter(cfg);
      const res = await adapter.complete(chatReq(cfg.model, { maxTokens: 24, temperature: 0 }));
      if (!res.content || res.content.length < 2) throw new Error('empty model output');
      return { content: res.content.slice(0, 60), provider: res.provider };
    });

    await run('SiteModelAdapter real weight stream onToken callback', async () => {
      const cfg = { provider: 'browser', model: 'nyaumae-gpt-storyteller-0.94m', baseUrl: '', modelLabel: '', apiKey: '', headers: {}, timeoutMs: 60000, retry: 0, temperature: 0, maxTokens: 16, topP: 0.9 };
      const adapter = ma.createModelAdapter(cfg);
      const tokens = [];
      const res = await adapter.stream(chatReq(cfg.model, { maxTokens: 16, stream: true }), (ch) => tokens.push(ch));
      if (tokens.join('') !== res.content || tokens.length < 2) throw new Error('stream callback mismatch: ' + JSON.stringify([tokens.length, res.content.length]));
      return { tokens: tokens.length, sample: res.content.slice(0, 40) };
    });

    const localBase = baseOrigin + '/v1';
    const cfgFor = (model, extra = {}) => ({
      enabled: true, provider: 'local', providerLabel: 'Local E2E', baseUrl: localBase, model, modelLabel: model,
      apiKey: '', embeddingBaseUrl: '', embeddingModel: '', headers: {}, timeoutMs: 15000, retry: 0, temperature: 0, maxTokens: 64,
      topP: 0.9, ...extra,
    });

    await run('LocalModelAdapter non-stream HTTP chat', async () => {
      const a = ma.createModelAdapter(cfgFor('e2e-ok-chat'));
      const r = await a.complete(chatReq('e2e-ok-chat'));
      if (r.content !== 'connection-ok') throw new Error('unexpected content ' + r.content);
      return r.content;
    });

    await run('testModelConnection live call', async () => {
      const r = await ma.testModelConnection(cfgFor('e2e-ok-chat'));
      if (r.content !== 'connection-ok') throw new Error('testModelConnection mismatch');
      return r.finishReason;
    });

    await run('OpenAICompatibleAdapter SSE stream real reader', async () => {
      const a = ma.createModelAdapter(cfgFor('e2e-stream', { provider: 'openai-compatible', apiKey: 'sk-testsecret-ABCDEFG1234567' }));
      const tokens = [];
      const r = await a.stream(chatReq('e2e-stream', { stream: true }), (t) => tokens.push(t));
      if (r.content !== '你好' || tokens.join('') !== '你好') throw new Error('SSE content mismatch: ' + JSON.stringify([r.content, tokens]));
      return { content: r.content, finishReason: r.finishReason };
    });

    await run('HTTP 401 classified invalid-api-key and secret redacted', async () => {
      const a = ma.createModelAdapter(cfgFor('e2e-401', { provider: 'openai-compatible', apiKey: 'sk-testsecret-ABCDEFG1234567' }));
      try { await a.complete(chatReq('e2e-401')); } catch (e) {
        if (e.code !== 'invalid-api-key') throw new Error('wrong code ' + e.code);
        if (e.message.includes('sk-testsecret-ABCDEFG1234567')) throw new Error('secret leaked in error: ' + e.message);
        return { code: e.code, redactedMessage: e.message.slice(0, 120) };
      }
      throw new Error('expected 401 error');
    });

    await run('HTTP 404 and 429 status mapping', async () => {
      const codes = [];
      for (const m of ['e2e-404', 'e2e-429']) {
        const a = ma.createModelAdapter(cfgFor(m, { provider: 'openai-compatible', apiKey: 'sk-testsecret-ABCDEFG1234567' }));
        try { await a.complete(chatReq(m)); } catch (e) { codes.push(e.code); }
      }
      if (codes.join(',') !== 'model-not-found,rate-limited') throw new Error('codes ' + codes.join(','));
      return codes.join(',');
    });

    await run('Chat timeoutMs=1000 real abort -> timeout error code', async () => {
      const a = ma.createModelAdapter(cfgFor('e2e-slow-chat', { timeoutMs: 1000, retry: 0 }));
      const t0 = performance.now();
      try { await a.complete(chatReq('e2e-slow-chat')); } catch (e) {
        const ms = Math.round(performance.now() - t0);
        if (e.code !== 'timeout') throw new Error('wrong timeout code ' + e.code);
        if (ms < 800 || ms > 2200) throw new Error('unexpected timeout duration ' + ms);
        return { code: e.code, elapsedMs: ms };
      }
      throw new Error('expected timeout');
    });

    await run('fetchEmbeddings valid vectors with auth', async () => {
      const cfg = cfgFor('e2e-embed-ok', { provider: 'openai-compatible', apiKey: 'sk-testsecret-ABCDEFG1234567', embeddingModel: 'e2e-embed-ok' });
      const v = await ec.fetchEmbeddings(cfg, ['第一句', '第二句']);
      if (v.length !== 2 || v[0].length !== 4 || v[1][0] !== 1.5) throw new Error('bad vectors ' + JSON.stringify(v));
      return { dims: [v.length, v[0].length] };
    });

    await run('fetchEmbeddings mismatched dimensions -> invalid-response', async () => {
      const cfg = cfgFor('e2e-embed-bad', { provider: 'openai-compatible', apiKey: 'sk-testsecret-ABCDEFG1234567', embeddingModel: 'e2e-embed-bad' });
      try { await ec.fetchEmbeddings(cfg, ['a', 'b']); } catch (e) {
        if (e.code !== 'invalid-response') throw new Error('wrong code ' + e.code);
        return { code: e.code };
      }
      throw new Error('expected invalid-response');
    });

    await run('fetchEmbeddings real 5s timer abort -> timeout network message', async () => {
      const cfg = cfgFor('e2e-embed-slow', { provider: 'openai-compatible', apiKey: 'sk-testsecret-ABCDEFG1234567', embeddingModel: 'e2e-embed-slow', timeoutMs: 5000 });
      const t0 = performance.now();
      try { await ec.fetchEmbeddings(cfg, ['test']); } catch (e) {
        const ms = Math.round(performance.now() - t0);
        if (e.code !== 'network' || !/超时/.test(e.message)) throw new Error('wrong timeout result ' + e.code + ' ' + e.message);
        if (ms < 4500 || ms > 6500) throw new Error('bad embedding timeout elapsed ' + ms);
        return { code: e.code, message: e.message, elapsedMs: ms };
      }
      throw new Error('expected embedding timeout');
    });

    await run('fetchEmbeddings caller AbortSignal -> cancelled message', async () => {
      const cfg = cfgFor('e2e-embed-slow', { provider: 'openai-compatible', apiKey: 'sk-testsecret-ABCDEFG1234567', embeddingModel: 'e2e-embed-slow', timeoutMs: 30000 });
      const ctrl = new AbortController();
      setTimeout(() => ctrl.abort(), 120);
      try { await ec.fetchEmbeddings(cfg, ['test'], ctrl.signal); } catch (e) {
        if (!/取消/.test(e.message)) throw new Error('wrong abort message ' + e.message);
        return { code: e.code, message: e.message };
      }
      throw new Error('expected abort');
    });

    await run('probeLocalRuntimes offline graceful reachable=false', async () => {
      const t0 = performance.now();
      const res = await lp.probeLocalRuntimes(700);
      const ms = Math.round(performance.now() - t0);
      if (res.length !== 3 || res.some((r) => r.reachable !== false || !Array.isArray(r.models))) throw new Error('unexpected probe ' + JSON.stringify(res));
      return { elapsedMs: ms, targets: res.map((r) => r.id + ':' + r.reachable) };
    });

    return out;
  }, origin);

  for (const r of results) {
    if (r.pass) console.log(`PASS ${r.name} (${r.ms}ms)`, typeof r.detail === 'object' ? JSON.stringify(r.detail) : r.detail);
    else console.log(`FAIL ${r.name} (${r.ms}ms): ${r.error}\n${r.stack}`);
  }
  const failed = results.filter((r) => !r.pass);
  assert.equal(failed.length, 0, `${failed.length} model E2E cases failed`);
  assert.ok(authHeaderSeen, 'server saw real Authorization bearer headers');
  const summary = { passed: true, generatedAt: new Date().toISOString(), cases: results };
  (await import('node:fs')).writeFileSync('tmp/model-e2e-http-verification.json', JSON.stringify(summary, null, 2));
  console.log(`Model E2E HTTP smoke PASSED (${results.length}/${results.length})`);
} finally {
  await browser?.close().catch(() => {});
  server.closeAllConnections?.();
  server.close();
}
