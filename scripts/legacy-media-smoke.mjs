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
const outDir = process.argv.find(arg => arg.startsWith('--out='))?.slice(6) || 'dist';
const server = await preview({ build: { outDir }, preview: { host: '127.0.0.1', port, open: false, strictPort: true }, logLevel: 'error' });
let browser;
const evidence = { cases: [], imageHttpErrors: [], pageErrors: [] };
try {
  const base = server.resolvedUrls.local[0];
  browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
  page.setDefaultTimeout(180000);
  page.on('pageerror', (e) => evidence.pageErrors.push(e.message));
  page.on('response', (res) => {
    if (res.request().resourceType() === 'image' && res.status() >= 400) {
      evidence.imageHttpErrors.push(`${res.status()} ${res.url()}`);
    }
  });

  async function assertGallery(id, expectedCount) {
    const gallery = page.locator(`[data-legacy-gallery="${id}"]`).first();
    await gallery.scrollIntoViewIfNeeded();
    await page.waitForFunction((gid) => {
      const root = document.querySelector(`[data-legacy-gallery="${gid}"]`);
      const imgs = [...(root?.querySelectorAll('img') ?? [])];
      return imgs.length > 0 && imgs.every((img) => img.complete && img.naturalWidth > 0);
    }, id);
    const sizes = await gallery.locator('img').evaluateAll((imgs) => imgs.map((img) => ({ src: img.getAttribute('src'), nw: img.naturalWidth, nh: img.naturalHeight })));
    assert.equal(sizes.length, expectedCount, `legacy count for ${id}`);
    return { id, images: sizes };
  }

  const expected = { alice: 1, amiya: 1, lila: 1, mia: 1, miacubic: 1, miia: 2, miya: 1 };
  for (const [id, count] of Object.entries(expected)) {
    await page.goto(`${base}characters/${id}`, { waitUntil: 'domcontentloaded' });
    const result = await assertGallery(id, count);
    evidence.cases.push({ surface: 'CharacterDetail', ...result });
    if (id === 'alice' || id === 'miia') {
      await page.locator(`[data-legacy-gallery="${id}"]`).first().screenshot({ path: `tmp/legacy-detail-${id}.png` });
    }
  }

  await page.goto(`${base}math/fsiii`, { waitUntil: 'domcontentloaded' });
  const banner = page.locator('[data-fsiii-banner] img');
  await banner.scrollIntoViewIfNeeded();
  await page.waitForFunction(() => {
    const img = document.querySelector('[data-fsiii-banner] img');
    return img?.complete && img.naturalWidth > 0;
  });
  evidence.cases.push({ surface: 'FsiiiBanner', images: await banner.evaluateAll((imgs) => imgs.map((i) => ({ src: i.getAttribute('src'), nw: i.naturalWidth }))) });

  await page.goto(`${base}miia/world`, { waitUntil: 'domcontentloaded' });
  const agiImg = page.locator('img[alt*="AGI 应许之地早期"], img[alt*="Early AGI Land"]').first();
  await agiImg.scrollIntoViewIfNeeded();
  await page.waitForFunction(() => {
    const imgs = [...document.querySelectorAll('img')].filter((i) => i.alt.includes('AGI 应许之地早期') || i.alt.includes('Early AGI Land'));
    return imgs.length > 0 && imgs[0].complete && imgs[0].naturalWidth > 0;
  });
  evidence.cases.push({ surface: 'MiiaWorldAgiCard', naturalWidth: await agiImg.evaluate((i) => i.naturalWidth), currentSrc: await agiImg.evaluate((i) => i.currentSrc) });

  await page.goto(`${base}stories/fox-penguin/chapters/3`, { waitUntil: 'domcontentloaded' });
  await page.locator('img').first().waitFor({ state: 'attached' });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForFunction(() => {
    const imgs = [...document.querySelectorAll('img')].filter((i) => (i.currentSrc || i.src).includes('fox-penguin'));
    return imgs.some(i => new URL(i.currentSrc || i.src).pathname === '/fox-penguin.jpg')
      && imgs.length >= 2 && imgs.every((i) => i.complete && i.naturalWidth > 0);
  });
  const storyImgs = await page.locator('img').evaluateAll((imgs) => imgs.map((i) => i.currentSrc || i.src).filter((s) => s.includes('fox-penguin')));
  assert.ok(storyImgs.some(s => new URL(s).pathname === '/fox-penguin.jpg'), JSON.stringify(storyImgs));
  evidence.cases.push({ surface: 'StoryChapter3', foxPenguinImages: storyImgs });
  await page.screenshot({ path: 'tmp/legacy-story-ch3.png' });

  await page.goto(`${base}open-world?verify`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__openWorldTest);
  await page.evaluate(() => window.__openWorldTest.startNew());
  for (const [id, count] of Object.entries(expected)) {
    await page.evaluate((cid) => window.__openWorldTest.open(`characters:${cid}`), id);
    const result = await assertGallery(id, count);
    evidence.cases.push({ surface: 'OpenWorldCharacterPanel', ...result });
  }
  await page.locator('.ow-panel-head button.ow-icon-button').first().click();
  await page.waitForFunction(() => window.__openWorldTest.snapshot().phase === 'playing');

  assert.deepEqual(evidence.imageHttpErrors, [], 'no HTTP errors on images');
  assert.deepEqual(evidence.pageErrors, [], 'no page errors');
  evidence.passed = true;
  evidence.totalVerifiedImages = evidence.cases.reduce((n, c) => n + (c.images?.length ?? (c.naturalWidth ? 1 : c.foxPenguinImages?.length ?? 0)), 0);
  writeFileSync('tmp/legacy-media-verification.json', JSON.stringify(evidence, null, 2) + '\n');
  console.log('Legacy media browser smoke PASSED; checked', evidence.cases.length, 'surface cases');
} finally {
  await browser?.close().catch(() => {});
  server.httpServer.closeAllConnections();
  server.httpServer.close();
}
