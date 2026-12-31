import { test } from 'node:test';
import assert from 'node:assert/strict';
import { book, catalog, floors, syntax } from '../src/game/femmeLibrary/questions.ts';
import { passed } from '../src/game/femmeLibrary/grader.ts';
import {
  cost,
  newGame,
  onward,
  playCard,
  rank,
  reason,
  replace,
  risk,
  seal,
  selectPaper,
  settle,
  skills,
} from '../src/game/femmeLibrary/engine.ts';
import { exportPlaygroundItems } from '../src/lib/routeManifest.ts';
import { OPEN_WORLD_DATASET } from '../src/content/generated/openWorldDataset.ts';
import { readProse, SRC } from '../scripts/prose-scan-lib.mjs';
import { join } from 'node:path';

const q = (title) => book.find((item) => item.title === title);
const key = (item) => item.key.replaceAll('|', '\n');
const hand = (g, ...ids) => {
  g.hand = [...ids];
  seal(g);
  for (const i of ids) playCard(g, i);
};
const answer = (g) => g.mine.map((i) => key(book[g.sealed[i]]));
const shape = (g) =>
  g.pool
    .map((id) => book[id].tier)
    .sort()
    .join('');

test('图书馆在游戏目录与开放世界均有唯一入口，不从搜索索引泄露题解', () => {
  const item = exportPlaygroundItems()['femme-library'];
  assert.equal(item.label, '卷王女神的图书馆');
  assert.equal(item.category, 'games');
  const seeds = Object.values(OPEN_WORLD_DATASET.seeds).flat();
  assert.equal(seeds.filter((s) => s.id === 'playground:femme-library' && s.kind === 'arcade').length, 1);
  const { zh, en } = readProse(join(SRC, 'game/femmeLibrary/questions.ts'));
  assert.deepEqual(
    zh,
    catalog.map((v) => v.title),
  );
  assert.deepEqual(en, []);
  assert.doesNotMatch(
    Object.values(syntax).join(''),
    /R\(2\)|相切|上界公式|端点|1\/3|恒等式|权重示例|[0-9]+=/,
  );
});

test('61 道题册题与换卷变式均能判分，七道旧特殊题回归普通楼层', () => {
  assert.equal(floors.length, 18);
  assert.equal(catalog.length, 61);
  assert.ok(book.length >= 157);
  assert.deepEqual(
    catalog.slice(54).map((p) => p.floor),
    [7, 9, 8, 5, 6, 13, 12],
  );
  for (const item of book) {
    assert.equal(passed(item, key(item)), true, item.title);
    for (const bad of ['', '1/0', '<img src=x>', '99889988'])
      assert.equal(passed(item, bad), false, item.title);
    for (const text of [item.body, item.why, item.format]) {
      for (const tag of text.match(/<[^>]*>/g) || [])
        assert.match(tag, /^<(?:\/?(?:strong|sup|sub|span)|br|span class='formula')>$/);
    }
  }
});
test('等价答案和不同证明可通过，错误系数、缺证、伪造最优值不能通过', () => {
  assert.ok(passed(q('联手编目'), '3.6000'));
  assert.ok(passed(q('两座书塔'), '4，−5'));
  assert.ok(passed(q('背包的最后一格'), 'ABE'));
  assert.ok(passed(q('她不可能错'), '41 43'));
  assert.ok(!passed(q('她不可能错'), '40 1'));
  assert.ok(!passed(q('能少翻一页吗'), '1 2 1 2 4 5 10 20 21 42 43'));
  assert.ok(!passed(q('熄掉警报'), '2 3 4 6 6 6'));
  assert.ok(passed(q('卷王的批注'), '平方 4 1 -1\n平方 1 1 0\n平方 1 0 1'));
  assert.ok(!passed(q('卷王的批注'), '平方 5 1 -1'));
  const ray = q('最优常数的证据');
  assert.ok(passed(ray, key(ray).replace('7 -1 5', '-14 2 -10')));
  assert.ok(!passed(ray, key(ray).replace('7 -1 5', '0 0 0')));
  assert.ok(!passed(q('八维接吻数'), '根 -1 0 0 1/2\n界 240'));
  const last = q('卷王的最后一条批注');
  assert.ok(passed(last, key(last).replace('8=1 13=1 15=21/40', '8=2 13=2 15=21/20')));
  for (const bad of [
    key(last).replace('20/3', '7'),
    key(last).replace(' 15=21/40', ''),
    key(last).replace('1/3\n合并', '2/3\n合并'),
    '极值 20/3',
  ])
    assert.ok(!passed(last, bad));
});

test('每层付费换卷改变风险组合，三套题不重复，封卷后不能偷换', () => {
  for (let f = 1; f <= 18; f++) {
    const g = newGame(f);
    assert.equal(shape(g), '012');
    for (let i = 0; i < 3; i++) {
      const before = shape(g);
      replace(g);
      assert.equal(g.coins, 2 - i);
      assert.notEqual(shape(g), before);
      assert.equal(new Set(g.pool.map((id) => book[id].title)).size, 3);
      assert.ok(g.pool.every((id) => book[id].floor === f));
    }
    const before = g.pool.slice();
    replace(g);
    assert.deepEqual(g.pool, before);
    seal(g);
    g.coins = 2;
    replace(g);
    assert.equal(g.coins, 2);
    assert.deepEqual([...g.sealed].sort(), before.sort());
  }
});

test('选定后零扣分，必须交卷才结算，第三套触发一次加试', () => {
  for (let f = 1; f <= 18; f++) {
    const g = newGame(f);
    for (let i = 0; i < 6; i++) {
      const before = [g.you, g.her, g.lights, g.hand.length];
      seal(g);
      selectPaper(g, i % 3);
      assert.ok(!g.mine.includes(g.hers));
      assert.equal(g.phase, 'answer');
      assert.equal(settle(g, [' ']), false);
      assert.deepEqual([g.you, g.her, g.lights, g.hand.length], before);
      const wrong = i === 3;
      const loss = wrong ? cost[book[g.sealed[g.mine[0]]].tier][0] + 10 : 0;
      assert.ok(settle(g, wrong ? ['-9999'] : answer(g)));
      assert.equal(g.you, before[0] + loss);
      assert.equal(g.her, before[1] + cost[book[g.sealed[g.hers]].tier][1]);
      assert.equal(g.hand.length, before[3] + 1);
      assert.equal(g.lights, (i + 1) % 3);
      assert.equal(g.hot, i % 3 === 2);
      assert.equal(settle(g, answer(g)), false);
      onward(g);
    }
  }
});

test('预习只翻题，内卷先选两套再交卷，正确和错误分别结算，抽两张卡', () => {
  const g = newGame(8);
  hand(g, 0, 1);
  selectPaper(g, 0);
  assert.deepEqual(g.seen, [0]);
  assert.equal(g.mine.length, 0);
  selectPaper(g, 0);
  selectPaper(g, 0);
  assert.equal(g.phase, 'pick');
  selectPaper(g, 2);
  assert.equal(g.hers, 1);
  const entries = answer(g);
  entries[1] = '-99877';
  assert.ok(!settle(g, entries.slice(0, 1)));
  assert.ok(settle(g, entries));
  assert.deepEqual(
    g.result.rows.map((r) => r.ok),
    [true, false],
  );
  assert.equal(g.you, cost[book[g.sealed[2]].tier][0]);
  assert.equal(g.lights, 1);
  assert.equal(g.hand.length, 2);
});

test('十种卡都可从手牌打出，扣分决定强度，精益求精永久降低上限', () => {
  assert.deepEqual(
    skills.slice(3).map((v) => v[0]),
    ['傲慢', '嫉妒', '愤怒', '懒惰', '贪婪', '暴食', '色欲'],
  );
  for (const [level, points] of [20, 35, 70].entries())
    for (let i = 0; i < 10; i++) {
      const g = newGame();
      g.you = points;
      g.lights = 2;
      g.hot = true;
      g.hand = [i, i];
      assert.equal(rank(g), level);
      seal(g);
      assert.equal(reason(g, i), '');
      playCard(g, i);
      playCard(g, i);
      assert.deepEqual(g.used, [i]);
      if (i === 0) assert.equal(g.peeks, level + 1);
      if (i === 1) assert.equal(g.need, 2);
      if (i === 2) {
        assert.equal(g.max, 97);
        assert.equal(g.you, points - 12 - 8 * level);
        selectPaper(g, 1);
        settle(g, answer(g));
        onward(g);
        assert.equal(g.max, 97);
      }
      if (i === 3) assert.equal(g.bonus, [4, 7, 10][level]);
      if (i === 4) assert.equal(g.you, points - Math.ceil(points * [0.25, 0.4, 0.5][level]));
      if (i === 5) assert.equal(g.rage, [2, 3, 5][level]);
      if (i === 6) assert.equal(g.shield, 5 + level * 4);
      if (i === 7) assert.equal(g.coins, 4 + level);
      if (i === 8) assert.equal(g.hand.length, 2 + level);
      if (i === 9) {
        assert.equal(g.lights, Math.max(0, 1 - level));
        assert.equal(g.hot, level !== 2);
      }
    }
});
test('恰好达上限也淘汰，同时达上限平局，终局不能续扣', () => {
  for (const [player, her, outcome] of [
    [true, false, '你被淘汰'],
    [false, true, '你赢了'],
    [true, true, '平局'],
  ]) {
    const g = newGame();
    seal(g);
    selectPaper(g, 0);
    g.max = 97;
    if (player) g.you = g.max - risk(g, g.sealed[0]);
    if (her) g.her = 100 - cost[book[g.sealed[g.hers]].tier][1];
    assert.ok(settle(g, player ? ['-9090'] : answer(g)));
    assert.equal(g.result.outcome, outcome);
    onward(g);
    assert.equal(g.phase, 'result');
  }
});
