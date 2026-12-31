// node scripts/neural-clash-browser-smoke.mjs <preview-url-or-playtest.html> [screenshot-directory]
import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const [base = 'http://127.0.0.1:4173', output] = process.argv.slice(2);
const offline = base.endsWith('.html');
if (output) await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  ...(process.env.CHESS_BROWSER_PATH
    ? { executablePath: process.env.CHESS_BROWSER_PATH }
    : process.platform === 'win32' ? { channel: 'msedge' } : {}),
  headless: true, args: ['--disable-gpu', '--disable-background-networking'],
});
try {
  const page = await browser.newPage({ offline, locale: 'zh-CN', viewport: { width: 1390, height: 960 } });
  page.setDefaultTimeout(50000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  if (offline) page.on('request', r => { if (/^https?:/.test(r.url())) errors.push(r.url()); });
  // Verify a reply actually arrived. A worker can be created, fail to load and silently fall back.
  await page.addInitScript(() => {
    window.clashReplies = 0;
    window.Worker = class extends Worker {
      constructor(...args) {
        super(...args);
        this.addEventListener('message', e => {
          if (Array.isArray(e.data) && e.data[0]?.state?.map?.nodes?.length === 100) window.clashReplies++;
        });
      }
    };
  });
  const entry = offline ? pathToFileURL(base) : new URL('/playground/games/neural-clash', base);
  await page.goto(entry.href, { waitUntil: 'domcontentloaded', timeout: 120000 });
  const root = page.locator('.neural-clash');
  const button = name => root.getByRole('button', { name, exact: true });
  const click = name => button(name).click();
  const photo = async label => {
    if (output) await root.screenshot({ path: join(output, label + '.png'), animations: 'disabled' });
  };
  const checkWidth = async () => {
    assert.deepEqual(await root.evaluate(el => [el, ...el.querySelectorAll(
      '.nc-watch-controls,.nc-score-strip,.nc-board,.nc-forecast,.nc-watch-notes,.nc-command,.nc-topbar',
    )].filter(node => node.scrollWidth > node.clientWidth + 2).map(node => node.className)), []);
    const fitsBoard = await root.locator('.nc-board canvas').evaluate(canvas => {
      const parent = canvas.parentElement;
      return Math.abs(canvas.clientWidth - parent.clientWidth) < 2 && Math.abs(canvas.clientHeight - parent.clientHeight) < 2;
    });
    assert.ok(fitsBoard, 'the entire 100-node canvas must fit inside its board after resizing');
  };
  await root.waitFor({ timeout: 100000 });
  const primary = root.locator('.nc-primary');
  const seed = await root.locator('.nc-field-head > div:first-child span').textContent();
  assert.match(seed, /# \d+/);
  await root.locator('.nc-ai-setup button').filter({ hasText: '专家' }).click();
  await primary.click();
  await root.locator('.nc-primary.pulse').waitFor();
  const firstRound = await root.locator('.nc-score-strip').textContent();
  assert.match(await primary.innerText(), /释放第1轮脉冲/);
  assert.ok(await page.evaluate(() => window.clashReplies > 0));
  await photo('round-one');
  await click('AI 观战');
  await button('播放').waitFor();
  await click('下一步');
  await checkWidth();
  await photo('watch');
  await root.locator('.nc-watch-controls select').selectOption('4');
  await click('播放');
  await page.waitForFunction(() => Number(document.querySelector('.nc-watch-controls input').value) > 1);
  await click('暂停');
  const progress = root.locator('.nc-watch-controls input');
  const stopped = await progress.inputValue();
  await page.waitForTimeout(930);
  assert.equal(await progress.inputValue(), stopped);
  await click('终局');
  assert.match(await root.locator('.nc-watch-notes > small').innerText(), /和棋|胜/);
  await click('开局');
  await root.locator('.nc-matchup select').first().selectOption('4');
  await button('播放').waitFor();
  assert.equal(await progress.inputValue(), '0');
  assert.ok(await page.evaluate(() => window.clashReplies >= 3));
  await click('脉冲 1');
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 840 });
    await checkWidth();
    await photo('watch-' + width);
  }
  await click('返回对局');
  assert.equal(await root.locator('.nc-field-head > div:first-child span').textContent(), seed);
  assert.equal(await root.locator('.nc-score-strip').textContent(), firstRound);
  assert.match(await primary.innerText(), /释放第1轮脉冲/);
  await checkWidth();
  await photo('human-320');
  await primary.click();
  await click('双人');
  await page.waitForTimeout(1000);
  assert.ok((await root.locator('.nc-turn-card.red').innerText()).includes('3 AP'));
  await click('人机');
  await root.locator('.nc-turn-card.blue').waitFor();
  assert.equal(await primary.isEnabled(), true);
  assert.deepEqual(errors, []);
  console.log('PASS worker replies, score preview, same-map replay, pause, layout, resumption and cancellation');
} finally {
  await browser.close();
}
