import { preview } from 'vite';
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { writeFileSync, mkdirSync } from 'node:fs';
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
const evidence = { startedAt: new Date().toISOString(), cases: [], externalOrtRequests: [] };
try {
  const base = server.resolvedUrls.local[0];
  browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  page.setDefaultTimeout(180000);
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  page.on('request', (request) => {
    const url = request.url();
    if (url.includes('jsdelivr') || url.includes('unpkg.com')) evidence.externalOrtRequests.push(url);
  });
  await page.goto(`${base}ocr/`, { waitUntil: 'networkidle' });
  await page.waitForURL((url) => url.pathname.replace(/\/$/, '') === '/ocr');
  const input = page.locator('.ocr-page input[type=file]');
  await input.waitFor({ state: 'attached' });

  const makeSheet = (blanks, printed) => page.evaluate(({blankList, printed}) => {
    const TEMPLATE_X = [292, 572, 1092, 1328, 1564, 1800, 2036, 2272, 2508, 2744, 2980, 3216, 3448, 3684, 3924, 4160, 4392, 4628];
    const TEMPLATE_Y = [740, 944, 1180, 1420, 1656, 1892, 2132, 2368, 2600, 2840, 3080, 3316, 3552, 3792, 4024, 4268, 4500, 4740, 4980, 5212, 5448, 5684];
    const CHARS = Array.from('一二三四五六七八九十人工天日月年点号组班');
    const W = 1240, H = 1754;
    const sx = W / 4960, sy = H / 7014;
    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = '#8b929c'; ctx.lineWidth = 1.5;
    for (const x of TEMPLATE_X) {
      const px = Math.round(x * sx);
      ctx.beginPath(); ctx.moveTo(px, TEMPLATE_Y[0] * sy); ctx.lineTo(px, TEMPLATE_Y[21] * sy); ctx.stroke();
    }
    for (const y of TEMPLATE_Y) {
      const py = Math.round(y * sy);
      ctx.beginPath(); ctx.moveTo(TEMPLATE_X[0] * sx, py); ctx.lineTo(TEMPLATE_X[17] * sx, py); ctx.stroke();
    }
    ctx.fillStyle = '#333';
    ctx.font = '17px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let r = 0; r < 20; r += 1) {
      const cy = ((TEMPLATE_Y[r + 1] + TEMPLATE_Y[r + 2]) / 2) * sy;
      ctx.fillText(CHARS[r], ((TEMPLATE_X[1] + TEMPLATE_X[2]) / 2) * sx, cy);
    }
    for (let c = 0; c < 15; c += 1) {
      const cx = ((TEMPLATE_X[c + 2] + TEMPLATE_X[c + 3]) / 2) * sx;
      ctx.fillText(String(c + 1).padStart(2, '0'), cx, ((TEMPLATE_Y[0] + TEMPLATE_Y[1]) / 2) * sy);
    }

    const blanksSet = new Set(blankList.map(([r, c]) => `${r}:${c}`));
    const inks = ['#000000', '#101010', '#1b1b1b', '#20242c', '#182030'];
    for (let r = 0; r < 20; r += 1) {
      for (let c = 0; c < 15; c += 1) {
        if (blanksSet.has(`${r}:${c}`)) continue;
        const x0 = TEMPLATE_X[c + 2] * sx, x1 = TEMPLATE_X[c + 3] * sx;
        const y0 = TEMPLATE_Y[r + 1] * sy, y1 = TEMPLATE_Y[r + 2] * sy;
        let seed = (r + 1) * 73856093 ^ (c + 1) * 19349663;
        const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
        const left = x0 + (x1 - x0) * 0.2, right = x0 + (x1 - x0) * 0.8;
        const top = y0 + (y1 - y0) * 0.2, bottom = y0 + (y1 - y0) * 0.8;
        ctx.strokeStyle = inks[(r + c) % inks.length];
        ctx.lineCap = 'round'; ctx.lineWidth = 3 + Math.floor(rnd() * 3);
        if (printed) {
          ctx.fillStyle = inks[(r + c) % inks.length];
          ctx.font = '36px "Microsoft YaHei"';
          ctx.fillText(CHARS[(r + c) % CHARS.length], (x0 + x1) / 2, (y0 + y1) / 2);
          continue;
        }
        const strokes = 4 + Math.floor(rnd() * 4);
        for (let s = 0; s < strokes; s += 1) {
          const ax = left + rnd() * (right - left), ay = top + rnd() * (bottom - top);
          const bx = left + rnd() * (right - left), by = top + rnd() * (bottom - top);
          ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
        }
      }
    }
    return canvas.toDataURL('image/png').split(',')[1];
  }, {blankList: blanks, printed});

  async function runCase(name, blanks, expectedCells) {
    const t0 = Date.now();
    const png = await makeSheet(blanks, name === 'printed');
    if (name === 'standard-full') writeFileSync('tmp/ocr-standard-sheet.png', Buffer.from(png, 'base64'));
    await input.setInputFiles({ name: `${name}.png`, mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });
    await page.waitForFunction((expected) => {
      const el = document.querySelector('.ocr-facts b');
      return el?.textContent?.trim() === String(expected) || document.querySelector('.ocr-error')?.textContent?.trim();
    }, expectedCells);
    assert.equal(await page.locator('.ocr-error').count(), 0, await page.locator('.ocr-error').allTextContents().then((a) => a.join(' ')));
    const returnedCells = Number((await page.locator('.ocr-facts b').first().innerText()).trim());
    assert.equal(returnedCells, expectedCells);
    assert.equal(await page.locator('.ocr-table tbody td').count(), 300);
    assert.equal((await page.locator('.ocr-facts span').nth(3).innerText()).includes('正常'), true, 'grid line refinement should lock standard grid');

    if (blanks.length) {
      const rows = page.locator('.ocr-table tbody tr');
      for (const [r, c] of blanks) {
        const tds = rows.nth(r).locator('td');
        assert.equal(await tds.count(), 15);
        assert.equal((await tds.nth(c).innerText()).trim(), '—', `blank ${r},${c} placeholder`);
      }
      for (const r of [...new Set(blanks.map((b) => b[0]))]) {
        const values = await rows.nth(r).locator('td').allInnerTexts();
        blanks.filter((b) => b[0] === r).forEach((b) => { values[b[1]] = '—'; });
        for (let c = 0; c < 15; c += 1) {
          const isBlank = blanks.some((b) => b[0] === r && b[1] === c);
          if (!isBlank) assert.notEqual(values[c].trim(), '—', `filled cell ${r},${c} shifted into blank or dropped`);
        }
      }
    }
    if (name === 'printed') {
      const values = await page.locator('.ocr-table tbody td').allInnerTexts();
      const labels = Array.from('一二三四五六七八九十人工天日月年点号组班');
      const errors = values.map((v, i) => ({
        index: i, actual: v.trim(), expected: labels[(Math.floor(i / 15) + i % 15) % labels.length],
      })).filter(x => x.expected !== x.actual);
      evidence.printed = { hits: values.length - errors.length, total: values.length, errors };
      console.log('Printed glyphs (not handwriting)', JSON.stringify(evidence.printed));
    }
    const status = await page.locator('.ocr-status').innerText();
    const shot = `tmp/ocr-${name}-browser.png`;
    await page.locator('.ocr-facts').screenshot({ path: shot });
    const item = { name, expectedCells, returnedCells, status, seconds: Number(((Date.now() - t0) / 1000).toFixed(1)), screenshot: shot };
    evidence.cases.push(item);
    console.log('PASS', JSON.stringify(item));
  }

  if (!process.argv.includes('--printed-only')) {
    await runCase('standard-full', [], 300);
    await runCase('standard-with-blanks', [[0, 2], [0, 5], [7, 0], [19, 14]], 296);
  }
  if (process.argv.includes('--printed') || process.argv.includes('--printed-only')) {
    await runCase('printed', [], 300);
  }

  assert.deepEqual(evidence.externalOrtRequests, [], 'OCR runtime must be served locally, not from CDN');
  assert.deepEqual(pageErrors, []);
  evidence.finishedAt = new Date().toISOString();
  evidence.passed = true;
  mkdirSync('tmp', { recursive: true });
  writeFileSync('tmp/ocr-verification.json', JSON.stringify(evidence, null, 2) + '\n');
  console.log('OCR standard-sheet browser verification PASSED');
} finally {
  await browser?.close();
  server.httpServer.closeAllConnections();
  server.httpServer.close();
}
