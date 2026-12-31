// Run after npm.cmd run build. Two empty browser profiles, a local production
// preview and the actual Worker in workerd. Never use an existing profile or server.
import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import { startSyncWorker } from './sync-test-worker.mjs';
import { ConversationRepository } from '../src/conversation/storage.ts';
import { encryptEnvelope, pushEnvelope, readSnapshot } from '../src/lib/remoteCloudAdapter.ts';

const output = resolve(process.argv[2] || 'tmp/sync-browser');
await mkdir(output, { recursive: true });
const root = resolve(import.meta.dirname, '..');
const worker = startSyncWorker();
let server, browser;
const checks = [], pages = [], traffic = [], errors = [];
const mark = label => { checks.push(label); console.log('PASS', label); };
const syncKey = randomUUID();
const old = '2025-01-01T00:00:00.000Z';
const STATE = 'nyaumae:conversation-state:v1';
const CONFIG = 'nyaumae:ai-config:v1';
const storage = (page, name) => page.evaluate(key => JSON.parse(localStorage.getItem(key) || 'null'), name);
const snapshot = page => storage(page, STATE);
const panel = page => page.locator('section[aria-labelledby="sync-title"]');
const status = page => panel(page).getByRole('status');
const save = page => panel(page).getByRole('button', { name: /保存同步设置|Save sync settings/ });
const now = page => panel(page).getByRole('button', { name: /立即同步|Sync now/ });
const synced = page => status(page).filter({ hasText: /上次同步|Last sync/ }).waitFor();
const stop = page => panel(page).getByRole('checkbox').uncheck();
const gate = [];
let hold = false, offline = false;
async function waitFor(check, label) {
  const end = Date.now() + 40_000;
  while (Date.now() < end) {
    if (await check()) return;
    await delay(150);
  }
  throw new Error('Timed out waiting for ' + label);
}

try {
  const service = (await worker.ready).origin;
  const options = { baseUrl: service, syncKey };
  const namespace = createHash('sha256').update(syncKey).digest('hex');
  const kv = await worker.getKVNamespace('SYNC_KV');
  const fixture = new ConversationRepository();
  const cloud = { ...fixture.getStateSnapshot(), updatedAt: old, conversations: [{
    id: 'preserved', title: '原有记录', mode: 'website-assistant', createdAt: old, updatedAt: old, isDeleted: false, metadata: {},
  }] };
  const config = {
    ...fixture.getAiConfig(), enabled: true, provider: 'local', providerLabel: 'Local test',
    baseUrl: 'http://127.0.0.1:11434/v1', model: 'fixture-model', updatedAt: old,
  };
  for (const [name, payload] of [['conversation-state', cloud], ['ai-config', config]]) {
    await kv.put(namespace + ':' + name, await encryptEnvelope(syncKey, { v: 1, updatedAt: old, payload }));
  }
  server = await preview({
    root, configFile: false, logLevel: 'error',
    build: { outDir: resolve(root, 'dist') }, preview: { host: '127.0.0.1', port: 0 },
  });
  const site = 'http://127.0.0.1:' + server.httpServer.address().port;
  browser = await chromium.launch({ channel: process.env.SYNC_TEST_BROWSER || 'msedge', headless: true });
  for (const [i, viewport] of [{ width: 1280, height: 900 }, { width: 390, height: 844 }].entries()) {
    const context = await browser.newContext({ viewport, reducedMotion: 'reduce', serviceWorkers: 'block' });
    const page = await context.newPage();
    pages.push(page);
    page.setDefaultTimeout(40_000);
    if (i) await page.addInitScript(() => localStorage.setItem('nc:locale:v1', '"en"'));
    page.on('pageerror', err => errors.push(err.message.slice(0, 180)));
    page.on('response', res => {
      if (res.url().startsWith(service + '/sync/')) traffic.push([i, res.request().method(), new URL(res.url()).pathname, res.status()]);
    });
    await context.route('**/*', async route => {
      const req = route.request();
      const url = new URL(req.url());
      if (url.origin === site) return route.continue();
      if (url.origin !== service || offline) return route.abort('failed');
      if (hold && req.method() === 'PUT' && url.pathname === '/sync/conversation-state' && gate.length < 2) {
        gate.push({ index: i, route, version: req.headers()['if-match'] });
        return;
      }
      return route.continue();
    });
    await page.goto(site + '/settings/ai', { waitUntil: 'domcontentloaded' });
    await panel(page).scrollIntoViewIfNeeded();
    await status(page).filter({ hasText: /未启用|Disabled/ }).waitFor();
    const fields = panel(page).locator('.ai-field input');
    await fields.nth(0).fill(service);
    await fields.nth(1).fill('short');
    await panel(page).getByRole('checkbox').check();
    await save(page).click();
    await status(page).filter({ hasText: /256/ }).waitFor();
    assert.equal(traffic.filter(t => t[0] === i).length, 0);
    assert.ok(await now(page).isDisabled());
    await fields.nth(1).fill(syncKey);
    await save(page).click();
    await synced(page);
    assert.equal((await snapshot(page)).conversations[0].id, 'preserved');
    assert.equal((await storage(page, CONFIG)).model, 'fixture-model');
    await page.locator('.ai-current-status small').filter({ hasText: 'fixture-model' }).waitFor();
    assert.equal(await storage(page, 'neural-connection:ai-settings-draft:v1'), null);
    assert.ok(!(await panel(page).innerText()).includes(syncKey));
    assert.ok(!(await status(page).innerText()).match(/不支持|cannot check/));
    assert.equal(await fields.nth(1).inputValue(), '');
    assert.ok(await panel(page).evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    await panel(page).screenshot({ path: resolve(output, i ? 'mobile-en.png' : 'desktop-zh.png'), animations: 'disabled' });
    mark(i ? 'English mobile import and validation' : 'Chinese desktop import and validation');
  }
  const [a, b] = pages;
  assert.equal(traffic.filter(t => t[1] === 'PUT' && t[2] === '/sync/ai-config').length, 0);
  const baseline = traffic.length;
  await panel(a).locator('.ai-field input').first().fill(site + '/untrusted');
  await save(a).click();
  await status(a).filter({ hasText: '重新输入' }).waitFor();
  assert.equal(traffic.length, baseline);
  await panel(a).locator('.ai-field input').first().fill(service);
  await synced(a);
  mark('a changed address cannot reuse the saved key');

  // Navigate with React links, without a reload after enabling sync.
  for (const page of pages) {
    await page.locator('.ai-privacy-note a[href="/chat"]').click();
    await page.locator('a[href="/chat/ocean"]').first().click();
    await page.locator('button[class$="-new-chat"]').first().waitFor({ state: 'attached' });
    await page.waitForFunction(() => document.querySelector('aside')?.textContent?.includes('原有记录'));
  }
  // Let built-in prompt/profile registration finish before inducing the conflict.
  await delay(3500);
  hold = true;
  await Promise.all(pages.map(page => page.keyboard.press('Control+k')));
  await waitFor(() => gate.length === 2, 'two debounced chat writes');
  assert.deepEqual(gate.map(g => g.index).sort(), [0, 1]);
  assert.ok(gate[0].version && gate[0].version === gate[1].version, 'both clients read the very same revision');
  const expected = [...new Set((await Promise.all(pages.map(snapshot))).flatMap(s => s.conversations.map(c => c.id)))].sort();
  assert.equal(expected.length, 3);
  hold = false;
  await Promise.all(gate.map(g => g.route.continue()));
  await waitFor(() => traffic.some(t => t[3] === 412), 'an HTTP 412 conflict');
  const readCloud = async () => (await readSnapshot(options, 'conversation-state')).envelope.payload;
  await waitFor(async () => (await readCloud()).conversations.length === 3, 'both edits in the cloud');
  assert.deepEqual((await readCloud()).conversations.map(c => c.id).sort(), expected);
  mark('two live chats automatically resolve a forced concurrent save');
  for (const page of pages) {
    await page.goto(site + '/settings/ai', { waitUntil: 'domcontentloaded' });
    await synced(page);
    assert.deepEqual((await snapshot(page)).conversations.map(c => c.id).sort(), expected);
  }
  mark('both devices converge after reopening');
  const writes = () => traffic.filter(t => t[1] === 'PUT').length;
  const count = writes();
  // Resolve the real UI action before arming the network check. Scrolling
  // into a lazily revealed settings card must not consume the response timer.
  // Await both response promises with the click so a click failure cannot
  // surface merely as an unhandled response timeout.
  await panel(a).scrollIntoViewIfNeeded();
  await now(a).scrollIntoViewIfNeeded();
  assert.ok(await now(a).isEnabled(), 'manual sync button is enabled');
  const successfulRead = name => a.waitForResponse(res =>
    res.url() === service + '/sync/' + name && res.request().method() === 'GET'
  );
  const [chatRead, configRead] = await Promise.all([
    successfulRead('conversation-state'),
    successfulRead('ai-config'),
    now(a).click(),
  ]);
  assert.equal(chatRead.status(), 200);
  assert.equal(configRead.status(), 200);
  await synced(a);
  assert.equal(writes(), count);
  assert.deepEqual((await snapshot(a)).conversations.map(c => c.id).sort(), expected);
  assert.deepEqual((await readCloud()).conversations.map(c => c.id).sort(), expected);
  mark('unchanged manual sync sends no writes');

  await b.locator('#manual > summary').click();
  const field = b.locator('#manual input[placeholder*="qwen2.5"]');
  await field.fill('unsaved-draft');
  const previous = await readSnapshot(options, 'ai-config');
  const updatedAt = new Date().toISOString();
  await pushEnvelope(options, 'ai-config', {
    v: 1, updatedAt, payload: { ...config, updatedAt, model: 'updated-model' },
  }, previous.version);
  await now(b).click();
  await waitFor(async () => (await storage(b, CONFIG)).model === 'updated-model', 'imported configuration');
  await synced(b);
  assert.equal(await field.inputValue(), 'unsaved-draft');
  assert.equal((await storage(b, 'neural-connection:ai-settings-draft:v1')).model, 'unsaved-draft');
  await b.locator('.ai-inline-notice').filter({ hasText: /unsaved edits/ }).waitFor();
  mark('remote configuration is applied without erasing the unsaved local form');

  offline = true;
  await now(a).click();
  await status(a).filter({ hasText: /同步失败|超时/ }).waitFor();
  assert.equal((await snapshot(a)).conversations.length, 3);
  offline = false;
  await now(a).click();
  await synced(a);
  await a.locator('.ai-current-status small').filter({ hasText: 'updated-model' }).waitFor();
  mark('a failed manual sync keeps the local copy and can recover');

  const tab = await a.context().newPage();
  tab.on('pageerror', err => errors.push(err.message.slice(0, 180)));
  await tab.goto(site + '/settings/ai', { waitUntil: 'domcontentloaded' });
  await synced(tab);
  await a.locator('.ai-privacy-note a[href="/chat"]').click();
  await a.locator('a[href="/chat/ocean"]').first().click();
  await a.waitForFunction(() => document.querySelector('aside')?.textContent?.includes('原有记录'));
  await a.context().setOffline(true);
  await a.waitForFunction(() => !navigator.onLine);
  await Promise.all([
    a.waitForEvent('requestfailed', req => req.url() === service + '/sync/conversation-state'),
    a.keyboard.press('Control+k'),
  ]);
  const edited = (await snapshot(a)).conversations.map(c => c.id).sort();
  assert.equal(edited.length, 4);
  assert.deepEqual((await readCloud()).conversations.map(c => c.id).sort(), expected);
  await a.context().setOffline(false);
  await waitFor(async () => (await readCloud()).conversations.length === 4, 'automatic upload after reconnecting');
  assert.deepEqual((await readCloud()).conversations.map(c => c.id).sort(), edited);
  mark('an edit made offline automatically reaches the cloud after reconnecting');
  await a.goto(site + '/settings/ai', { waitUntil: 'domcontentloaded' });
  await synced(a);

  await stop(a);
  await save(a).click();
  await status(a).filter({ hasText: '未启用' }).waitFor();
  await status(tab).filter({ hasText: '未启用' }).waitFor();
  assert.ok(await now(a).isDisabled());
  assert.ok(await now(tab).isDisabled());
  mark('disabling sync also stops another open tab');
  a.once('dialog', dialog => dialog.accept());
  await panel(a).getByRole('button', { name: '清除本机同步设置' }).click();
  assert.equal(await storage(a, 'nyaumae:sync-config:v1'), null);
  await panel(tab).getByRole('button', { name: '清除本机同步设置' }).waitFor({ state: 'detached' });
  assert.equal((await snapshot(a)).conversations.length, 4);
  assert.equal((await readCloud()).conversations.length, 4);
  assert.ok((await storage(b, 'nyaumae:sync-config:v1')).enabled);
  await tab.close();
  assert.deepEqual(errors, []);
  mark('forgetting sync on one device retains conversations and cloud data');
  await writeFile(resolve(output, 'proof.json'), JSON.stringify({ checks, traffic, errors }, null, 2));
} catch (error) {
  console.error({ checks, traffic, errors });
  for (const [index, page] of pages.entries()) {
    console.error('Page', index, new URL(page.url()).pathname, await status(page).textContent({ timeout: 700 }).catch(() => '-'));
    await page.screenshot({ path: resolve(output, 'error-' + index + '.png') }).catch(() => {});
  }
  throw error;
} finally {
  await browser?.close();
  await server?.close();
  await worker.dispose();
}
