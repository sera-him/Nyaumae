import { preview } from 'vite';
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import net from 'node:net';

async function freePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.once('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

const port = await freePort();
const server = await preview({ preview: { host: '127.0.0.1', port, open: false, strictPort: true }, logLevel: 'error' });
let browser;
import { readFileSync } from 'node:fs';
const extReview = JSON.parse(readFileSync('scripts/scene-provenance-reviews.json', 'utf8'));
const sampleB = extReview.records.find((r) => r.category === 'B');

const evidence = { steps: [], pageErrors: [] };
try {
  const base = server.resolvedUrls.local[0];
  browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
  page.setDefaultTimeout(180000);
  page.on('pageerror', (e) => evidence.pageErrors.push(e.message));

  async function verifyInteractionsInPage(tag, expectedSurface) {
    const result = await page.evaluate(async (bId) => {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      const until = async (fn, timeout = 60000) => {
        const t0 = performance.now();
        while (performance.now() - t0 < timeout) {
          try { const v = fn(); if (v) return v; } catch {}
          await sleep(100);
        }
        throw new Error('until timeout');
      };
      const root = await until(() => document.querySelector('[data-provenance-archive]'));
      const shown = () => root.querySelector('[data-prov-shown-count]')?.textContent.trim();
      const clickFilter = async (key) => {
        root.querySelector(`[data-prov-filter="${key}"]`).click();
        await sleep(50);
        return { filter: key, shown: shown(), items: root.querySelectorAll('[data-prov-item]').length };
      };
      const checks = [];
      checks.push(await clickFilter('A'));
      const card43 = root.querySelector('[data-prov-item="wg2b-0043"]');
      card43.querySelector('summary').click();
      await sleep(50);
      const card43State = { open: card43.open, text: card43.textContent };
      checks.push(await clickFilter('B'));
      checks.push(await clickFilter('C'));
      checks.push(await clickFilter('all'));

      const input = root.querySelector('input[type="search"]');
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      setter.call(input, bId);
      input.dispatchEvent(new Event('input', { bubbles: true }));
      await sleep(100);
      const afterSearch = { shown: shown(), items: root.querySelectorAll('[data-prov-item]').length };
      const bCard = root.querySelector(`[data-prov-item="${bId}"]`);
      bCard.querySelector('summary').click();
      await sleep(50);
      const bState = { open: bCard.open, text: bCard.textContent };
      return { checks, card43State, afterSearch, bState };
    }, sampleB.id);
    assert.deepEqual(result.checks.map((c) => [c.filter, c.shown, c.items]), [
      ['A', '显示 3 / 140 条', 3],
      ['B', '显示 52 / 140 条', 52],
      ['C', '显示 85 / 140 条', 85],
      ['all', '显示 140 / 140 条', 140],
    ]);
    assert.equal(result.card43State.open, true, 'wg2b-0043 details expanded');
    assert.match(result.card43State.text, /L21981/);
    assert.match(result.card43State.text, /第十二章/);
    assert.match(result.card43State.text, /出处纠偏/);
    assert.deepEqual(result.afterSearch, { shown: '显示 1 / 140 条', items: 1 });
    assert.equal(result.bState.open, true);
    assert.match(result.bState.text, /候选子片/);
    evidence.steps.push({ surface: expectedSurface, tag, counts: result.checks, search: result.afterSearch, novelQuote: 'L21981 verified' });
    console.log('PASS provenance surface', expectedSurface, tag);
  }

  await page.goto(`${base}open-world?verify`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__openWorldTest, { timeout: 120000 });
  await page.evaluate(() => window.__openWorldTest.startNew());
  await page.evaluate(() => window.__openWorldTest.open('world:settings'));
  const before = await page.evaluate(() => {
    const s = window.__openWorldTest.snapshot();
    return { phase: s.phase, visited: s.visited, stardust: s.stardust, shards: s.shards, achievements: s.achievements };
  });
  await verifyInteractionsInPage('world', 'OpenWorld world:settings PagePanel');
  const after = await page.evaluate(() => {
    const s = window.__openWorldTest.snapshot();
    return { phase: s.phase, visited: s.visited, stardust: s.stardust, shards: s.shards, achievements: s.achievements };
  });
  assert.deepEqual(after, before, 'archive interactions must not change game progress');
  assert.equal(after.phase, 'playing');

  await page.evaluate(() => {
    const el = document.querySelector('[data-provenance-archive]');
    el.scrollIntoView({ block: 'start', behavior: 'instant' });
  });
  await page.screenshot({ path: 'tmp/provenance-world-panel.png', timeout: 120000 });

  await page.goto(`${base}world/settings`, { waitUntil: 'domcontentloaded', timeout: 180000 });
  await verifyInteractionsInPage('site', 'Site /world/settings WorldSettings');

  assert.deepEqual(evidence.pageErrors, []);
  evidence.passed = true;
  writeFileSync('tmp/provenance-browser-verification.json', JSON.stringify(evidence, null, 2) + '\n');
  console.log('Provenance archive browser smoke PASSED (both site and world surfaces)');
} finally {
  await browser?.close().catch(() => {});
  server.httpServer.closeAllConnections();
  server.httpServer.close();
}
