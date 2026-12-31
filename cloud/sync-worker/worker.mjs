// Nyaumæ sync worker: encrypted key-value persistence for conversations,
// AI config (keyless), comments, likes and reading progress.
//
// Auth: every request carries `Authorization: Bearer <syncKey>`. Data is
// namespaced by SHA-256(syncKey). Only ciphertext and opaque revisions are
// stored. The HTTPS endpoint receives the bearer credential, so it must be trusted.
//
// Routes:
//   GET  /sync/:key  -> 200 { blob } | 404
//   PUT  /sync/:key  { blob } -> 200 { ok: true }
//   OPTIONS *        -> CORS preflight

const MAX_BLOB_BYTES = 4 * 1024 * 1024;
const MAX_REQUEST_BYTES = MAX_BLOB_BYTES + 4096;
const MAX_KEY_LENGTH = 128;

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, PUT, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type, If-Match, If-None-Match',
  'Access-Control-Expose-Headers': 'ETag, X-Nyaumae-Sync',
  'Access-Control-Max-Age': '86400',
};

function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...CORS_HEADERS, ...headers },
  });
}

async function namespaceFor(request) {
  const header = request.headers.get('Authorization') ?? '';
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  if (!match) return null;
  const syncKey = match[1].trim();
  if (syncKey.length < 8 || syncKey.length > 256) return null;
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(syncKey));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

// KV is eventually consistent. A read followed by KV.put cannot implement an
// atomic version check. In the versioned deployment each protected key has
// one SQLite-backed Durable Object. Never mirror back to KV after migration.
const VERSIONED = { 'X-Nyaumae-Sync': 'conditional-v1' };
const PART_BYTES = 512 * 1024;

export class SyncSnapshot {
  constructor(ctx, env) {
    this.storage = ctx.storage;
    this.env = env;
    this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS snapshot (part INTEGER PRIMARY KEY, revision TEXT, bytes BLOB)');
  }

  current() {
    return this.sql.exec('SELECT revision FROM snapshot WHERE part = 0').toArray()[0]?.revision;
  }

  // The encrypted 4 MiB limit is larger than one SQLite row. Update the
  // revision and all byte ranges atomically, also when a snapshot shrinks.
  save(bytes) {
    const revision = `"${crypto.randomUUID()}"`;
    this.storage.transactionSync(() => {
      this.sql.exec('DELETE FROM snapshot');
      for (let i = 0; i < bytes.length; i += PART_BYTES) {
        this.sql.exec('INSERT INTO snapshot VALUES (?, ?, ?)', i / PART_BYTES, revision, bytes.slice(i, i + PART_BYTES));
      }
    });
    return revision;
  }

  async fetch(request) {
    const bytes = request.method === 'PUT' ? new Uint8Array(await request.arrayBuffer()) : null;
    if (!this.current()) {
      const legacyKey = decodeURIComponent(new URL(request.url).pathname.slice(1));
      const legacy = await this.env.SYNC_KV.get(legacyKey);
      // Another request might have committed during the asynchronous read.
      if (legacy && !this.current()) this.save(new TextEncoder().encode(legacy));
    }
    // No await between reading the revision, checking it and committing.
    const current = this.current();
    if (!bytes) {
      if (!current) return json({ error: 'not-found' }, 404, VERSIONED);
      const decoder = new TextDecoder();
      let blob = '';
      for (const row of this.sql.exec('SELECT bytes FROM snapshot ORDER BY part')) {
        blob += decoder.decode(row.bytes, { stream: true });
      }
      return json({ blob: blob + decoder.decode() }, 200, { ...VERSIONED, ETag: current });
    }
    const match = request.headers.get('If-Match');
    const create = request.headers.get('If-None-Match') === '*';
    if (!match && !create) return json({ error: 'precondition-required' }, 428, VERSIONED);
    if (create ? current || match : !current || current !== match) {
      return json({ error: 'revision-conflict' }, 412, VERSIONED);
    }
    return json({ ok: true }, 200, { ...VERSIONED, ETag: this.save(bytes) });
  }
}

function versionedRequest(binding, storageKey, request, blob) {
  const headers = new Headers();
  for (const name of ['If-Match', 'If-None-Match']) {
    if (request.headers.has(name)) headers.set(name, request.headers.get(name));
  }
  const stub = binding.get(binding.idFromName(storageKey));
  return stub.fetch(`https://snapshot.internal/${encodeURIComponent(storageKey)}`, {
    method: request.method, headers, body: blob,
  });
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }
    const url = new URL(request.url);
    const match = /^\/sync\/([^/]+)$/.exec(url.pathname);
    if (!match) {
      return json({ error: 'not-found' }, 404);
    }
    let dataKey;
    try {
      dataKey = decodeURIComponent(match[1]);
    } catch {
      return json({ error: 'bad-key' }, 400);
    }
    if (!dataKey || dataKey.length > MAX_KEY_LENGTH) {
      return json({ error: 'bad-key' }, 400);
    }
    const namespace = await namespaceFor(request);
    if (!namespace) {
      return json({ error: 'unauthorized' }, 401);
    }
    const storageKey = `${namespace}:${dataKey}`;
    const binding = (dataKey === 'conversation-state' || dataKey === 'ai-config') && env.SYNC_SNAPSHOTS;

    if (request.method === 'GET') {
      if (binding) return versionedRequest(binding, storageKey, request);
      const blob = await env.SYNC_KV.get(storageKey);
      if (blob === null) return json({ error: 'not-found' }, 404);
      return json({ blob });
    }

    if (request.method === 'PUT') {
      const contentLength = Number(request.headers.get('content-length') || '');
      if (Number.isFinite(contentLength) && contentLength > 0 && contentLength > MAX_REQUEST_BYTES) {
        return json({ error: 'too-large' }, 413);
      }
      let body;
      try {
        // Chunked requests may have no Content-Length. Bound the envelope
        // before parsing, even if most bytes belong to ignored metadata.
        if (!request.body) return json({ error: 'bad-json' }, 400);
        const reader = request.body.getReader();
        const decoder = new TextDecoder();
        let bytes = 0;
        let source = '';
        try {
          for (;;) {
            const chunk = await reader.read();
            if (chunk.done) break;
            bytes += chunk.value.byteLength;
            if (bytes > MAX_REQUEST_BYTES) {
              void reader.cancel().catch(() => {});
              return json({ error: 'too-large' }, 413);
            }
            source += decoder.decode(chunk.value, { stream: true });
          }
        } finally {
          reader.releaseLock();
        }
        body = JSON.parse(source + decoder.decode());
      } catch {
        return json({ error: 'bad-json' }, 400);
      }
      if (typeof body?.blob !== 'string' || body.blob.length === 0) {
        return json({ error: 'bad-blob' }, 400);
      }
      if (body.blob.length > MAX_BLOB_BYTES || new TextEncoder().encode(body.blob).byteLength > MAX_BLOB_BYTES) {
        return json({ error: 'too-large' }, 413);
      }
      if (binding) return versionedRequest(binding, storageKey, request, body.blob);
      await env.SYNC_KV.put(storageKey, body.blob);
      return json({ ok: true });
    }

    return json({ error: 'method-not-allowed' }, 405);
  },
};
