// Run against a local Vite preview with an isolated browser profile.
// node scripts/chess-browser-smoke.mjs http://127.0.0.1:4173 [screenshot-directory]
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const base = process.argv[2] ?? 'http://127.0.0.1:4173';
const offline = base.endsWith('.html');
const isAiWorker = url => offline ? url.startsWith('blob:') : url.includes('ai.worker');
const output = process.argv[3];
if (output) await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  ...(process.env.CHESS_BROWSER_PATH
    ? { executablePath: process.env.CHESS_BROWSER_PATH }
    : process.platform === 'win32' ? { channel: 'msedge' } : {}),
  headless: true,
  args: ['--disable-gpu', '--disable-background-networking'],
});

try {
  const page = await browser.newPage({
    viewport: { width: 1360, height: 960 }, locale: 'zh-CN', reducedMotion: 'reduce', offline,
  });
  const errors = [];
  const workers = [];
  page.on('pageerror', e => errors.push(e.message));
  if (offline) page.on('request', request => {
    if (/^https?:/.test(request.url())) errors.push('Unexpected network request ' + request.url());
  });
  page.on('worker', w => workers.push(w.url()));
  page.setDefaultTimeout(45000);
  const chess = page.locator('#chess');
  const panel = chess.locator('.chess-theater');
  const btn = (name, root = chess) => root.getByRole('button', { name, exact: true });
  const shot = async name => {
    if (output) await panel.screenshot({ path: join(output, name + '.png'), animations: 'disabled' });
  };
  const tab = name => btn(name).click();
  const step = async name => btn(name, panel).click();
  const scorebook = panel.locator('.chess-scorebook button');
  const title = panel.locator('h3');
  const grid = chess.getByRole('grid');
  const cell = code => grid.locator('[role="gridcell"][aria-label^="' + code + '，"]');
  const noOverflow = async () => {
    const clipped = await panel.evaluate(el => [el, ...el.querySelectorAll('.chess-stage,.chess-transport,.chess-copy,.chess-chapters,.chess-levels,.chess-scorebook')]
      .filter(e => e.scrollWidth > e.clientWidth + 2).map(e => e.className));
    assert.deepEqual(clipped, []);
  };
  const entry = offline ? pathToFileURL(base) : new URL('/playground/games/compound-chess', base);
  await page.goto(entry.href, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await chess.waitFor({ timeout: 100000 });
  await tab('棋子规则');
  const chart = chess.locator('.chess-exchange');
  const samples = chart.locator('.chess-compare-line b');
  const values = async () => (await samples.allTextContents()).map(Number);
  const types = await chess.locator('tbody .chess-die').evaluateAll(nodes => nodes.map(n => n.dataset.type));
  assert.equal(new Set(types).size, 25);
  const names = chart.getByRole('combobox');
  await btn('残局 · 4', chart).click();
  const late = await values();
  await btn('开局 · 64', chart).click();
  assert.ok((await values())[0] < late[0]);
  await names.nth(1).selectOption('8');
  assert.equal((await values())[0], 0);
  await names.nth(0).selectOption('J');
  assert.equal(await names.nth(1).isDisabled(), true);
  await names.nth(0).selectOption('R');
  await names.nth(1).selectOption('1');
  await names.nth(2).selectOption('P');
  assert.equal((await values())[1], 100);
  for (const width of [1360, 390, 320]) {
    await page.setViewportSize({ width, height: 950 });
    assert.ok(await chart.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    if (output) await chart.screenshot({ path: join(output, 'exchange-' + width + '.png') });
  }
  await page.setViewportSize({ width: 1360, height: 960 });
  console.log('PASS all 25 icons and interactive exchange estimates');
  await tab('规则动画');
  await panel.waitFor();
  assert.equal(await title.innerText(), '护住关键子');
  assert.equal(await btn('播放', panel).count(), 1);
  await step('下一步');
  await shot('shield');
  await step('下一步');
  assert.equal(await panel.locator('.chess-check').count(), 0);
  await step('上一步');
  await step('回到开头');
  assert.equal(await btn('上一步', panel).isDisabled(), true);
  const choices = panel.locator('.chess-choices button');
  assert.equal(await choices.count(), 9);
  for (let i = 1; i < 7; i++) {
    await choices.nth(i).click();
    await step('下一步');
    if (i === 1) await shot('cannon');
    await step('下一步');
    assert.equal(await btn('下一步', panel).isDisabled(), true);
    assert.ok((await panel.locator('.chess-note p').textContent()).length > 10);
  }
  await noOverflow();
  await step('将杀挑战');
  const options=panel.locator('.chess-puzzle-options button');
  const chapters=panel.locator('.chess-chapters button');
  const verdict=panel.locator('.chess-indicator');
  const mate=async()=>panel.getByText('白方将死黑王',{exact:true}).waitFor();
  await step('提示');
  assert.match(await panel.locator('.chess-note').innerText(),/免费/);
  await options.nth(0).click();
  assert.equal(await verdict.innerText(),'黑方仍可走子');
  await options.nth(1).click();
  await mate();
  assert.equal(await chapters.count(),3);
  assert.match(await panel.locator('.chess-counter').innerText(),/1 手/);
  await chapters.nth(1).click();
  assert.equal(await verdict.innerText(),'免费推子');
  await chapters.nth(2).click();
  await shot('throw');
  await step('下一题');
  await options.nth(0).click();
  await options.nth(2).click();
  await mate();
  await shot('sacrifice');
  await step('下一题');
  await options.nth(1).click();
  assert.equal(await verdict.innerText(),'逼和');
  await step('看 AI 解题');
  await mate();
  assert.match(await panel.locator('.chess-note').innerText(),/困难 AI 示范/);
  assert.match(await panel.locator('.chess-puzzle-nav strong').innerText(),/2 .*3/);
  await options.nth(0).click();
  await mate();
  assert.match(await panel.locator('.chess-puzzle-nav strong').innerText(),/3 .*3/);
  await shot('deploy');
  for (const width of [390,320]) {
    await page.setViewportSize({width,height:850});
    await noOverflow();
    await shot('deploy-'+width);
  }
  await page.setViewportSize({width:1360,height:960});
  console.log('PASS 3 interactive forced mates, free throw replay, stalemate, live AI hint and mobile');
  await step('实战防守');
  const drill = panel.locator('.chess-defense');
  const square = name => drill.locator('[data-cell="'+name+'"]');
  const tally = drill.locator('.chess-puzzle-nav strong');
  const picker = drill.getByLabel('选择防守局面');
  assert.equal(await picker.locator('option').count(),17);
  assert.match(await tally.innerText(),/0 \/ 17/);
  await step('看原局');
  assert.match(await drill.locator('.chess-note').innerText(),/MOV F5 F2/);
  await step('初始局面');
  await step('重新试招');
  await square('L5').click();
  await square('L6').click();
  assert.match(await title.innerText(),/对手还有杀招/);
  await shot('defense-loss');
  await step('防守示范');
  assert.match(await title.innerText(),/一种解法/);
  assert.match(await tally.innerText(),/0 \/ 17/);
  await step('重新试招');
  await step('提示');
  await square('A3').click();
  await noOverflow();
  await shot('defense-hint');
  await square('A2').click();
  assert.match(await title.innerText(),/挡住了/);
  assert.match(await tally.innerText(),/1 \/ 17/);
  await shot('defense-win');
  await step('再试原招');
  await step('看解围');
  assert.match(await drill.locator('.chess-chapters button[aria-pressed="true"]').innerText(), /CAP A2 F2/);
  await shot('defense-counter');
  await step('下一题');
  assert.equal(await picker.inputValue(),'1');
  await drill.getByLabel('选择棋子').selectOption('K12');
  const targetMenu = drill.getByLabel('选择落点或技能');
  const firstDefense = await targetMenu.locator('option').filter({hasText:'J11'}).first().getAttribute('value');
  await targetMenu.selectOption(firstDefense);
  assert.match(await tally.innerText(),/2 \/ 17/);
  await picker.selectOption('14');
  await square('G6').click();
  await square('G6').click();
  const bomb = drill.locator('.defense-actions').getByRole('button',{name:'自爆',exact:true});
  if (await bomb.count()) await bomb.click();
  assert.match(await tally.innerText(),/3 \/ 17/);
  for (let i = 0; i < 17; i++) {
    await picker.selectOption(String(i));
    await step('看原局');
    assert.match(await title.innerText(),/原局的最后两手/);
    await step('防守示范');
    assert.equal(await drill.locator('.defense-safe').count(),1);
  }
  assert.match(await tally.innerText(),/3 \/ 17/);
  await picker.selectOption('0');
  await page.setViewportSize({width:320,height:850});
  await square('A3').click();
  await noOverflow();
  await shot('defense-320');
  await square('A2').click();
  assert.match(await tally.innerText(),/3 \/ 17/);
  await page.setViewportSize({width:1360,height:960});
  await step('将杀挑战');
  await step('实战防守');
  assert.match(await tally.innerText(),/3 \/ 17/);
  console.log('PASS defense: 17 refutations and defenses, human loss, board, menu, self-destruction, mobile and persistent score');
  await tab('AI 对战示例');
  await scorebook.last().click();
  assert.equal(await panel.locator('.chess-indicator').innerText(), '白方胜');
  await shot('ladder');
  await step('老鼠连将');
  assert.equal(await scorebook.count(), 5);
  await scorebook.last().click();
  assert.equal(await panel.locator('.chess-indicator').innerText(), '白方胜');
  assert.match(await panel.locator('.chess-note p').innerText(), /马步封住/);
  await shot('mouse');
  await choices.nth(1).click();
  await scorebook.first().click();
  assert.match(await panel.locator('.chess-note p').innerText(), /炮架/);
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    await noOverflow();
    await shot('mobile-' + width);
  }
  await step('实时观战');
  await noOverflow();
  await panel.locator('.chess-levels select').nth(0).selectOption('2');
  await panel.locator('.chess-levels select').nth(1).selectOption('3');
  await step('播放');
  await scorebook.nth(1).waitFor();
  await step('暂停');
  assert.equal(workers.filter(isAiWorker).length, 1, 'completed AI searches should reuse their worker');
  const position = await panel.locator('.chess-counter').innerText();
  await page.waitForTimeout(2100);
  assert.equal(await panel.locator('.chess-counter').innerText(), position);
  await step('上一步');
  await step('下一步');
  assert.equal(await panel.locator('.chess-counter').innerText(), position);
  await shot('live');
  await step('重新配对');
  assert.equal(await scorebook.count(), 0);
  console.log('PASS lessons, replays, responsive layout, live play and pause');
  await page.setViewportSize({ width: 1320, height: 940 });
  await step('返回对弈');
  // Check the narrowest setup and the full clock list, including long Entropy names.
  await page.setViewportSize({ width: 320, height: 800 });
  const clock = chess.locator('.chess-clock-settings');
  await clock.locator('summary').click();
  assert.ok(await clock.getByRole('button').count() >= 20);
  assert.equal(await clock.evaluate(el => el.scrollWidth <= el.clientWidth + 2), true);
  await clock.locator('summary').click();
  const checkIcons = async () => {
    assert.equal(await grid.locator('.chess-die').count(), 64);
    assert.equal(await cell('B9').locator('.chess-die').getAttribute('data-type'), 'P');
    assert.equal(await cell('B4').locator('.chess-die').getAttribute('data-side'), 'black');
    assert.equal(await grid.evaluate(el => el.scrollWidth <= el.parentElement.clientWidth + 1), true);
  };
  await checkIcons();
  if (output) await grid.screenshot({ path: join(output, 'icons-320.png') });
  await page.setViewportSize({ width: 1320, height: 940 });
  await checkIcons();
  if (output) await grid.screenshot({ path: join(output, 'icons.png') });
  await page.setViewportSize({ width: 320, height: 800 });
  await tab('中文棋子');
  assert.equal(await cell('B9').innerText(), '兵');
  assert.equal(await grid.evaluate(el => {
    const parent = el.parentElement;
    return el.scrollWidth <= parent.clientWidth + 1;
  }), true);
  await page.setViewportSize({ width: 1320, height: 940 });
  if (output) await grid.screenshot({ path: join(output, 'zh-board.png') });
  await tab('字母棋子');
  assert.equal(await cell('B9').innerText(), 'P');
  await btn('开始对弈').click();
  const readCells = () => grid.getByRole('gridcell').allInnerTexts();
  const opening = await readCells();
  assert.equal(opening.length, 144);
  await cell('B9').click();
  await chess.locator('.chess-selection-info').waitFor();
  assert.match(await chess.locator('.chess-selection-info').innerText(), /换子参考 · 100/);
  await cell('B7').click();
  await tab('规则动画');
  await page.waitForTimeout(1200);
  await step('返回对弈');
  await chess.getByText('白方走子', { exact: true }).waitFor();
  assert.equal(await cell('B7').innerText(), 'P');
  assert.equal(await cell('B9').innerText(), '');
  assert.notDeepEqual((await readCells()).slice(0, 72), opening.slice(0, 72), 'black must also move');
  assert.ok(workers.some(isAiWorker), 'AI should run in a worker');
  await btn('撤销').click();
  assert.deepEqual(await readCells(), opening);
  assert.equal(await chess.getByText('白方走子', { exact: true }).count(), 1);
  await tab('图标棋子');
  await checkIcons();
  await cell('B9').click();
  await cell('B7').click();
  assert.equal(await cell('B7').locator('.chess-die').getAttribute('data-type'), 'P');
  await tab('规则动画');
  assert.ok(await panel.locator('.chess-die').count() > 0);
  await step('返回对弈');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await tab('规则动画');
  await panel.locator('.chess-transport select').selectOption('2');
  await panel.locator('.chess-glide').waitFor();
  await btn('重播', panel).waitFor();
  await noOverflow();
  assert.deepEqual(errors, []);
  console.log('PASS live worker, human game, undo, autoplay and reduced motion');
} finally {
  await browser.close();
}
