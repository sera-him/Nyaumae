import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

test('entry budget uses the HTML entry even when WebLLM is larger', t => {
  mkdirSync('tmp', { recursive: true });
  const dir = mkdtempSync(join('tmp', 'budget-fixture-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  mkdirSync(join(dir, 'assets'));
  writeFileSync(join(dir, 'index.html'), '<script type="module" src="/assets/app.js"></script>');
  writeFileSync(join(dir, 'assets', 'web-llm-hash.js'), Buffer.alloc(1024 * 1024));
  for (const extra of [0, 1]) {
    writeFileSync(join(dir, 'assets', 'app.js'), Buffer.alloc(900 * 1024 + extra));
    const result = spawnSync(process.execPath, ['scripts/check-budget.mjs', dir], { encoding: 'utf8' });
    assert.equal(result.status, extra, result.stderr);
    if (extra) assert.match(result.stderr, /entry app\.js/);
  }
});
