// Run against a local build with npm run test:femme-library -- http://127.0.0.1:4173
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { inflateRawSync } from 'node:zlib';
import { chromium } from 'playwright-core';
import { book, floors, syntax } from '../src/game/femmeLibrary/questions.ts';
import { cost } from '../src/game/femmeLibrary/engine.ts';
import { proofTypes } from '../src/game/femmeLibrary/grader.ts';

const base = new URL(process.argv[2] ?? 'http://127.0.0.1:4173');
const capture = process.argv.find((arg) => arg.startsWith('--capture='))?.slice(10);
if (capture) await mkdir(capture, { recursive: true });
const browser = await chromium.launch({
  channel: 'msedge',
  headless: true,
  args: ['--enable-unsafe-swiftshader'],
});
const errors = [];
const route = '/playground/games/femme-library';
const screenshot = async (target, name) => {
  if (capture) await target.screenshot({ path: join(capture, name + '.png'), animations: 'disabled' });
};

async function open(path, options = {}) {
  const page = await browser.newPage({
    baseURL: base.href,
    locale: 'zh-CN',
    viewport: { width: 1400, height: 980 },
    ...options,
  });
  page.setDefaultTimeout(30000);
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('response', (res) => {
    if (res.status() >= 400 && new URL(res.url()).origin === base.origin)
      errors.push(res.status() + ' ' + res.url());
  });
  await page.goto(path, { waitUntil: 'domcontentloaded' });
  return page;
}

const button = (parent, name) => parent.getByRole('button', { name, exact: typeof name === 'string' });
const scores = async (room) => (await room.locator('.board b').allTextContents()).map(Number);
const noHints = async (room) => {
  assert.equal(await button(room, /^楼层题册/).count(), 0);
  assert.equal(await room.locator('.example-switch, .archive-actions').count(), 0);
  assert.equal(await room.locator('.anskey, .attempt, .explain, .picker, [data-answer]').count(), 0);
  assert.doesNotMatch(await room.textContent(), /查看解析|可行证明|可行构造|参考答案|未通过/);
};
async function checkLayout(room) {
  await room.waitFor();
  await room.locator('img.portrait').evaluate((img) => img.decode());
  const problems = await room.evaluate((el) => {
    const bad = [];
    if (document.documentElement.scrollWidth > innerWidth + 1) bad.push('page overflow');
    for (const x of [
      el,
      ...el.querySelectorAll(
        '.picker, .bar, .sheet, .board, .playrow, .entry, .cardList, .q, .answer, .folio',
      ),
    ]) {
      if (x.scrollWidth > x.clientWidth + 1) bad.push(x.className + ' overflow');
    }
    for (const x of el.querySelectorAll('.sheet small, .handitem small')) {
      if (getComputedStyle(x).color !== getComputedStyle(x.parentElement).color)
        bad.push('inconsistent ' + x.parentElement.className);
    }
    const stage = el.querySelector('.stage-number');
    if (getComputedStyle(stage).color !== 'rgb(228, 214, 181)') bad.push('theme overrode stage');
    return bad;
  });
  assert.deepEqual(problems, []);
}

async function questions(room) {
  const fields = room.locator('.inplay input, .inplay textarea');
  await fields.first().waitFor();
  const ids = await fields.evaluateAll((els) => els.map((el) => Number(el.name.slice(6))));
  return ids.map((id) => book[id]);
}
const answer = (item) => item.key;
async function desktop() {
  const page = await open('/playground/games');
  const bankResponse = page.waitForResponse((res) => {
    const u = new URL(res.url());
    return /\/assets\/femme-library-[A-Za-z0-9_-]{8,32}\.bin$/.test(u.pathname) && /^\?sha256=[0-9a-f]{64}$/.test(u.search);
  });
  await page.locator('.playground-directory-search input').fill('卷王');
  await page.locator('button[data-game="femme-library"]').click();
  await page.waitForURL('**' + route);
  const room = page.locator('#femme-atelier');
  await checkLayout(room);
  const unpacked = JSON.parse(inflateRawSync(await (await bankResponse).body()).toString('utf8'));
  assert.deepEqual(unpacked, { book, floors, syntax });
  assert.equal(await page.locator('.playground-game-card, .playground-directory-empty').count(), 0);
  assert.ok((await room.boundingBox()).y < 400);
  assert.deepEqual(await scores(room), [0, 0]);
  assert.deepEqual(await room.locator('.board em').allTextContents(), ['100', '100']);
  await room.locator('select').selectOption('8');
  await screenshot(page, 'entry');
  await screenshot(room, 'table');
  await button(room, /^技能卡/).click();
  assert.equal(await room.locator('.ability').count(), 10);
  assert.equal(await room.locator('.ability.sin').count(), 7);
  await button(room, '图书馆对决').click();
  const prior = await room.locator('.loss').allTextContents();
  await button(room, /换一组/).click();
  assert.notDeepEqual(await room.locator('.loss').allTextContents(), prior);
  assert.match(await room.locator('.counter').innerText(), /× 2/);
  let you = 0,
    her = 0;
  for (let turn = 1; turn <= 4; turn++) {
    if (turn === 4) assert.match(await room.locator('.alert').innerText(), /加试生效/);
    await button(room, '确认并洗乱').click();
    await room.locator('.dealgrid:not([inert]) .blind').first().waitFor();
    assert.equal(await room.locator('.blind').count(), 3);
    assert.equal(await room.locator('[data-tier], .q').count(), 0);
    await noHints(room);
    if (turn === 1) {
      for (const name of ['预习', '内卷']) {
        await room.locator('.handitem').filter({ hasText: name }).click();
        await button(room, '使用' + name).click();
      }
      await button(room, '预习左卷').click();
      await noHints(room);
      assert.equal(await room.locator('.q').count(), 1);
      const read = await room.locator('.q').innerText();
      await button(room, '选左卷').click();
      assert.equal(await room.locator('.inplay').count(), 0);
      await button(room, '选右卷').click();
      assert.equal(await room.locator('.inplay .q').first().innerText(), read);
      assert.match(await room.locator('.turnText').innerText(), /她选了中卷/);
    } else await button(room, '选中卷').click();
    const papers = await questions(room);
    assert.equal(papers.length, turn === 1 ? 2 : 1);
    await noHints(room);
    assert.deepEqual(await scores(room), [her, you]);
    const otherLoss = Number((await room.locator('form .desc').innerText()).match(/必扣 (\d+)/)[1]);
    assert.ok(cost.some((pair) => pair[1] === otherLoss));
    for (const [i, paper] of papers.entries()) {
      const value = i === 1 ? '-9999' : answer(paper);
      const field = room.locator('.inplay').nth(i).getByRole('textbox');
      await field.fill(value);
      if (turn === 1 && i === 0) {
        await button(room, '提交两套答案').click();
        assert.deepEqual(await scores(room), [her, you]);
        const toolbar = page.locator('.game-session-actions');
        await button(toolbar, '暂停').click();
        await page.locator('.game-session-stage[inert]').waitFor({ state: 'attached' });
        await button(page, '继续游戏').click();
        await button(room, /^技能卡/).click();
        await noHints(room);
        await button(room, '图书馆对决').click();
        assert.equal(await field.inputValue(), value);
      }
    }
    await noHints(room);
    if (turn === 1) await screenshot(room, 'exam');
    await room.locator('form .go').click();
    if (turn === 1) you += cost[papers[1].tier][0];
    her += otherLoss;
    assert.deepEqual(await scores(room), [her, you]);
    assert.equal(await room.locator('.lit').count(), turn % 3);
    assert.equal((await room.locator('.activeinfo').innerText()).match(/「/g).length, papers.length);
    assert.equal(await room.locator('.anskey').count(), 0);
    await button(room, '查看解析').first().click();
    assert.ok((await room.locator('.anskey').innerText()).includes(answer(papers[0])));
    if (turn === 1) await screenshot(room, 'result');
    if (turn === 3) assert.match(await room.locator('.alert').innerText(), /三灯亮齐/);
    await button(room, '下一回合').click();
  }
  await page.locator('.game-session-actions [data-action=reset]').click();
  await button(page, '确认重新开始').click();
  assert.deepEqual(await scores(room), [0, 0]);
  assert.match(await room.locator('.counter').innerText(), /× 3/);
  await page.locator('.game-session-actions [data-action=exit]').click();
  await page.waitForURL('**/playground/games');
  await page.locator('button[data-game="femme-library"]').waitFor();
  await room.waitFor({ state: 'detached' });
  // Former bank URLs are safe compatibility links to an ordinary sealed duel.
  for (const [query, floor] of [
    ['?view=catalog', 1],
    ['?view=examples', 8],
    ['?view=catalog&floor=17', 17],
    ['?view=examples&floor=14', 14],
  ]) {
    await page.goto(route + query, { waitUntil: 'domcontentloaded' });
    await room.locator('select').waitFor();
    assert.equal(await room.locator('select').inputValue(), String(floor));
    assert.equal(await room.locator('.q, .paper, .inplay, .picker, .example-switch').count(), 0);
    await noHints(room);
  }
  await screenshot(page, 'legacy-link-sealed-match');
  await page.goto(route + '?view=cards', { waitUntil: 'domcontentloaded' });
  await room.locator('.ability.sin').first().waitFor();
  assert.equal(await room.locator('.ability.sin').count(), 7);
  await screenshot(room, 'cards');
  await page.close();
  console.log(
    'Desktop: directory, exchange, shuffle, preview, double draw, marking, lamps, pause, restart and exit passed.',
  );
}

async function mobile() {
  const page = await open(route, {
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  });
  const room = page.locator('#femme-atelier');
  await checkLayout(room);
  await screenshot(page, 'phone-entry');
  const language = page.locator('[data-translate-active]');
  const toggle = await language.boundingBox();
  assert.ok(toggle.y + toggle.height <= (await room.boundingBox()).y);
  assert.equal(await language.evaluate((el) => getComputedStyle(el).position), 'absolute');
  await room.locator('select').selectOption('18');
  await screenshot(room, 'phone-table');
  // All 18 floors remain genuinely selectable while no bank is browsable.
  assert.equal(await room.locator('select option').count(), 18);
  for (let i = 1; i <= floors.length; i++) {
    await room.locator('select').selectOption(String(i));
    await noHints(room);
    assert.equal(await room.locator('.q, .paper, .inplay, .picker').count(), 0);
    if ([1, 8, 17, 18].includes(i)) await checkLayout(room);
  }
  assert.equal(await room.locator('select').inputValue(), '18');
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.setViewportSize({ width: 320, height: 720 });
  await checkLayout(room);
  await button(room, '确认并洗乱').click();
  await button(room, '选右卷').click();
  const [paper] = await questions(room);
  assert.equal(paper.floor, 18);
  if (proofTypes.includes(paper.type)) {
    assert.equal(await room.locator('.inplay .format').textContent(), syntax);
    assert.equal(await room.locator('.inplay textarea').getAttribute('placeholder'), '填写证明');
  }
  await checkLayout(room);
  await noHints(room);
  await screenshot(room, 'phone-exam');
  await room.locator('.inplay').getByRole('textbox').fill(answer(paper));
  await button(room, '交卷').click();
  assert.equal((await scores(room))[1], 0);
  await button(room, '查看解析').click();
  await checkLayout(room);
  await page.close();
  console.log('Mobile: all 18 floors remain selectable with sealed bank; real narrow dark exam and marking passed. All 450 grading cases remain in unit tests.');
}

async function arcade() {
  const page = await open('/open-world?verify', {
    reducedMotion: 'reduce',
    viewport: { width: 1100, height: 800 },
  });
  page.setDefaultTimeout(75000);
  await page.waitForFunction(() => window.__openWorldTest?.snapshot()?.phase === 'title');
  await page.evaluate(() => window.__openWorldTest.startNew());
  await page.waitForFunction(
    () => window.__openWorldTest?.snapshot()?.phase === 'playing' && document.querySelector('.ow-hud'),
  );
  await page.evaluate(() => window.__openWorldTest.open('playground:femme-library'));
  await page.waitForFunction(() => document.querySelector('.ow-game-stage #femme-atelier'));
  const room = page.locator('.ow-game-stage #femme-atelier');
  await checkLayout(room);
  await room.locator('select').selectOption('1');
  await button(room, '确认并洗乱').click();
  await button(room, '选左卷').click();
  const [paper] = await questions(room);
  await room.locator('.inplay').getByRole('textbox').fill(answer(paper));
  await button(room, '交卷').click();
  assert.equal((await scores(room))[1], 0);
  await screenshot(page, 'arcade');
  await page.locator('.ow-panel-head button.ow-icon-button').click();
  await page.locator('.ow-panel').waitFor({ state: 'detached' });
  assert.equal(await page.evaluate(() => window.__openWorldTest.snapshot().phase), 'playing');
  await page.close();
  console.log('Arcade: opened the real game panel, answered a paper and returned to the world.');
}

try {
  await arcade();
  await desktop();
  await mobile();
  assert.deepEqual(errors, []);
} catch (error) {
  for (const context of browser.contexts()) {
    for (const page of context.pages()) {
      console.error(page.url(), (await page.locator('body').innerText()).slice(-400), errors);
      await screenshot(page, 'regression-failure');
    }
  }
  throw error;
} finally {
  await browser.close();
}
