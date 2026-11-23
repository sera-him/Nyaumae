import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { NpzError, parseZipEntries } from '../src/conversation/npzReader.ts';

function eocdBuffer(total, cdOffset) {
  const buf = new ArrayBuffer(22);
  const view = new DataView(buf);
  view.setUint32(0, 0x06054b50, true);
  view.setUint16(10, total, true);
  view.setUint32(16, cdOffset, true);
  return buf;
}

test('parseZipEntries rejects empty/garbage input as NpzError', () => {
  assert.throws(() => parseZipEntries(new ArrayBuffer(0)), (e) => e instanceof NpzError);
  const garbage = new ArrayBuffer(64);
  new Uint8Array(garbage).fill(0x55);
  assert.throws(() => parseZipEntries(garbage), (e) => e instanceof NpzError);
});

test('parseZipEntries wraps broken central directory as NpzError instead of RangeError', () => {
  // 中央目录偏移越界：边界检查应在 DataView 越界读取之前抛出 NpzError。
  assert.throws(() => parseZipEntries(eocdBuffer(1, 100_000)), (e) => {
    assert.ok(e instanceof NpzError);
    assert.ok(!(e instanceof RangeError));
    return true;
  });
  // 目录签名错误：同样是可读的 NpzError，而不是原始运行时异常。
  assert.throws(() => parseZipEntries(eocdBuffer(1, 0)), (e) => e instanceof NpzError);
});

test('parseZipEntries reads bundled real weights without corruption', () => {
  const root = path.join(process.cwd(), 'public', 'models');
  const files = [];
  for (const family of readdirSync(root)) {
    const familyDir = path.join(root, family);
    for (const name of readdirSync(familyDir)) {
      if (name.endsWith('.npz')) files.push(path.join(familyDir, name));
    }
  }
  assert.ok(files.length >= 4, 'expected four bundled npz weights');
  for (const file of files) {
    const buffer = readFileSync(file);
    const slice = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength);
    const entries = parseZipEntries(slice);
    assert.ok(entries.length > 0, `${path.basename(file)} has entries`);
    for (const entry of entries) assert.ok(entry.name, 'entry has a name');
  }
});

const adapters = readFileSync('src/conversation/modelAdapters.ts', 'utf-8');

test('OpenAI-compatible adapter guards missing scheme and trims model name', () => {
  assert.ok(adapters.includes('if (!/^https?:\\/\\//i.test(trimmed))'));
  assert.ok(adapters.includes('model: request.model.trim()'));
});

const settings = readFileSync('src/pages/AISettingsPage.tsx', 'utf-8');

test('settings page trims model/baseUrl and validates http(s) scheme before save', () => {
  assert.ok(settings.includes('model: config.model.trim()'));
  assert.ok(settings.includes('baseUrl: config.baseUrl.trim()'));
  assert.ok(settings.includes("!/^https?:\\/\\//i.test(next.baseUrl.trim())"));
});

const download = readFileSync('src/conversation/modelDownload.ts', 'utf-8');

test('download layer forwards abort signal, enforces timeout and verifies byte count', () => {
  assert.ok(download.includes('signal?: AbortSignal'));
  assert.ok(download.includes('signal: controller.signal'));
  assert.ok(download.includes('verifyDownloadBytes'));
  assert.ok(download.includes('文件不完整'));
});

const siteModels = readFileSync('src/conversation/siteModels.ts', 'utf-8');

test('loadSiteModel forwards abort signal to runtime loaders', () => {
  assert.ok(siteModels.includes('loadNyauGptModel(model, onStage, onProgress, bytes, signal)'));
  assert.ok(siteModels.includes('loadCharLstmModel(model, onStage, onProgress, bytes, signal)'));
});
