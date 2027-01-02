import { test } from 'node:test';
import assert from 'node:assert/strict';
import { book, floors, syntax } from '../src/game/femmeLibrary/questions.ts';
import { passed, proofTypes } from '../src/game/femmeLibrary/grader.ts';
import {
  catalog,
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
const key = (item) => item.key;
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
  assert.deepEqual(zh, [...new Set(catalog.map((v) => v.title))]);
  assert.deepEqual(en, []);
  assert.doesNotMatch(
    syntax,
    /平方|分解|取等|下界|极值|端点|根|权重|向量|构造|多项式|合并|每行|逐行|第一行|[0-9]/,
  );
});

test('完整题库隐藏，450 道原题仍可抽卷与评分，七道旧特殊题回归普通楼层', () => {
  assert.equal(floors.length, 18);
  assert.deepEqual(catalog, book);
  assert.equal(book.length, 450);
  for (let floor = 1; floor <= 18; floor++) {
    for (let tier = 0; tier < 3; tier++) {
      const bucket = book.filter((p) => p.floor === floor && p.tier === tier);
      assert.ok(new Set(bucket.map((p) => p.body)).size >= 8, 'missing variants on floor ' + floor);
    }
  }
  assert.deepEqual(
    catalog.slice(54, 61).map((p) => p.floor),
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


test('游戏仅有对局和技能卡；旧目录链接落入封卷对局，解析仅用于交卷结果', () => {
  const ui = readFileSync(join(SRC, 'sections/FemmeLibrary.tsx'), 'utf8');
  assert.match(ui, /type Mode = 'match' \| 'cards'/);
  assert.match(ui, /view === 'cards' \? 'cards' : 'match'/);
  assert.match(ui, /newGame\(floor \?\? \(view === 'catalog' \? 1 : 8\)\)/);
  assert.doesNotMatch(ui, /function Practice\(|papersOn\(|className="picker"|className="archive-actions"|楼层题册|题型示例/);
  assert.match(ui, /if \(!attempt\.trim\(\)\) return null/);
  assert.match(ui, /if \(g\.phase !== 'result' \|\| !r\) return null/);
  assert.equal((ui.match(/<Review\b/g) || []).length, 1);
  assert.match(ui, /attempt=\{attempts\.length === r\.rows\.length \? attempts\[i\] \?\? '' : ''\}/);
  assert.match(ui, /g\.seen\.map\(\(slot\) => \(/);
  assert.match(ui, /<Prompt item=\{book\[g\.sealed\[slot\]\]\} \/>/);
});

test('算术张量构造按整除、误差预算和实际秩验收，接受不同的矩阵', () => {
  const tasks = book.filter((item) => item.type === 'matrix');
  assert.equal(tasks.length, 2);
  for (const item of tasks) {
    const b = item.parameter;
    assert.equal(item.floor, 17);
    const z = item.key.split(/[,\s]+/);
    const transpose = z.map((_, i) => z[(i % 4) * 4 + Math.floor(i / 4)]);
    assert.ok(passed(item, transpose.join('，')));
    assert.ok(passed(item, item.key.replaceAll(', ', '\n').replaceAll('1/' + b, String(1 / b))));
    // A rank-three submission can still be outside the error budget or the allowed lattice.
    assert.ok(!passed(item, '1 0 0 0 0 1 0 0 0 0 1 0 0 0 0 0'));
    assert.ok(
      !passed(
        item,
        item.key.replace('1/' + b, '1/' + b * 2).replace(b ** 3 + ' 0 0 1', 2 * b ** 3 + ' 0 0 1'),
      ),
    );
    // Small error and valid divisibility alone do not establish rank.
    assert.ok(!passed(item, '1 0 0 0 0 1 0 0 0 0 1 0 0 0 0 1'));
    assert.ok(!passed(item, z.slice(1).join(' ')));
    assert.ok(!passed(item, item.key + ' 0'));
    assert.ok(!passed(item, tasks.find((other) => other !== item).key));
  }
});

test('算术张量的分馆秩下界可达，全馆连线的二值布局达到理论上界', () => {
  const tasks = book.filter((q) => q.title.startsWith('算术张量'));
  assert.equal(tasks.length, 6);
  for (const item of tasks.filter((q) => q.title.endsWith('分馆对账'))) {
    const [, base, numerator, denominator] = item.body.match(/(\d+)Z .*?≤ \((\d+)\/(\d+)\)/).map(Number);
    const size = 8 * 16;
    const budget = (numerator * size * base ** 2) / denominator;
    assert.ok(Number.isInteger(budget) && 2 * budget <= size);
    const block = Array.from({ length: size }, (_, i) =>
      Array.from({ length: size }, (_, j) => Number(i === j)),
    );
    for (let i = 0; i < 2 * budget; i += 2) {
      block[i][i + 1] = 1 / base;
      block[i + 1][i] = base;
    }
    // Eliminate over dyadic rationals. All intermediate values are exact here.
    let rank = 0,
      squaredError = 0;
    for (let i = 0; i < size; i++) {
      for (let j = 0; j < size; j++) {
        const diff = Number(i === j) - block[i][j];
        assert.ok(Number.isInteger(base * diff));
        squaredError += (diff - Math.round(diff / base) * base) ** 2;
      }
    }
    for (let col = 0; col < size; col++) {
      const pivot = block.findIndex((row, i) => i >= rank && row[col] !== 0);
      if (pivot === -1) continue;
      [block[pivot], block[rank]] = [block[rank], block[pivot]];
      for (let i = rank + 1; i < size; i++) {
        const scale = block[i][col] / block[rank][col];
        if (scale) for (let j = col; j < size; j++) block[i][j] -= scale * block[rank][j];
      }
      rank++;
    }
    assert.equal(squaredError * denominator, numerator * size);
    assert.equal(rank, size - budget);
    assert.equal(rank, Number(item.key));
  }
  for (const item of tasks.filter((q) => q.floor === 18)) {
    const dim = Number(item.body.match(/(\d+) 位/)[1]);
    const n = 2 ** dim;
    const colors = Array.from({ length: n }, (_, i) => {
      let bit = 0;
      for (let x = i; x; x >>= 2) bit ^= Number((x & 3) === 3);
      return bit;
    });
    let mixed = 0,
      pairs = 0;
    for (let a = 0; a < n; a++) {
      for (let b = a + 1; b < n; b++) {
        if (colors[a] !== colors[b]) pairs++;
        for (let c = b + 1; c < n; c++) {
          const d = a ^ b ^ c;
          if (d > c && (colors[a] !== colors[b] || colors[a] !== colors[c] || colors[a] !== colors[d]))
            mixed++;
        }
      }
    }
    const coefficient = Number(item.body.match(/≤ (\d+) ∑/)[1]);
    assert.equal(coefficient, n - 2);
    assert.equal(8 * mixed - coefficient * pairs, Number(item.key));
    assert.equal(Number(item.key), (n ** 2 * (n - 1)) / 24);
  }
});

test('证明题不附解题指令，单行、换行及等价数学式通过同一核验器', () => {
  const proofs = book.filter((p) => proofTypes.includes(p.type));
  assert.equal(proofs.length, 18);
  for (const p of proofs) {
    assert.equal(p.format, '');
    assert.doesNotMatch(p.body, /拆成|平方和分解|提交一个多项式|权重|求导|相切|第一行|第二行|合并/);
    assert.doesNotMatch(p.key, /[\r\n|]/);
    for (const submit of [p.key, p.key.replaceAll('；', '\n'), p.key.split('；').reverse().join(';')])
      assert.ok(passed(p, submit), p.title);
    for (const invalid of [
      p.body,
      '(x+y)^2>=0',
      'x^99',
      'f(t)=1/0',
      '(x+y)^2=0',
      'λ=20/3',
      'N≤240',
      '5/3',
      '',
    ]) {
      assert.equal(passed(p, invalid), false, p.title);
    }
  }
  const sq = q('卷王的批注');
  assert.ok(!passed(sq, '5x² − 8xy + 5y² ≥ 0'));
  assert.ok(!passed(sq, '5x² − 8xy + 5y² = (2x-y)^2 + (x-2y)^2 + 1 ≥ 0'));
  assert.ok(passed(sq, '5x² − 8xy + 5y² = 4(x−y)² + x² + y² ≥ 0'));
  assert.ok(passed(sq, '(2x-y)(2x-y)+(x-2y)(x-2y)'));
  assert.ok(passed(q('八维接吻数'), '2t^6+3t^5+t^4/2-3t^3/4-t^2/4'));
  assert.ok(passed(q('八维接吻数'), 'P(u)=(u+1)(u+1/2)^2 u^2(u-1/2)；240≥n'));
  assert.ok(passed(q('八维接吻数'), 'n<=240; (x+1)(x+1/2)^2 x^2(x-1/2)'));
  for (const fake of [
    'P(u)=(t+1)(t+1/2)^2 t^2(t-1/2)',
    '(x+1)(t+1/2)^2 x^2(x-1/2)',
    'P(x)=(x+1)(x+1/2)^2 x^2(x-1/2)；n≤239',
    'P(x)=(x+1)(x+1/2)^2 x^2(x-1/2)；n≥240',
  ])
    assert.ok(!passed(q('八维接吻数'), fake));
  assert.ok(!passed(q('八维接吻数'), 'N≤240; (t+1)*t^2*(t-1/2)'));
});

test('不同系数的平方和、不同极值题的证明不可互用', () => {
  for (const type of ['sq2', 'dual']) {
    const variants = book.filter((p) => p.type === type);
    assert.equal(variants.length, 8);
    for (const question of variants) {
      for (const submission of variants)
        assert.equal(passed(question, key(submission)), question === submission);
    }
  }
});

test('每层连续六轮优先出新题，预习过但未选的卷子也会避开', () => {
  for (let floor = 1; floor <= floors.length; floor++) {
    const g = newGame(floor);
    const exposed = new Set();
    for (let turn = 0; turn < 6; turn++) {
      assert.ok(g.pool.every((id) => !exposed.has(id)));
      hand(g, 0);
      selectPaper(g, 0);
      selectPaper(g, 1);
      exposed.add(g.sealed[0]);
      exposed.add(g.sealed[1]);
      assert.ok(settle(g, answer(g)));
      assert.deepEqual(new Set(g.exposed), exposed);
      onward(g);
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
  assert.ok(passed(q('卷王的批注'), '4(x-y)^2+x^2+y^2'));
  assert.ok(!passed(q('卷王的批注'), '5(x-y)^2'));
  const ray = q('最优常数的证据');
  assert.ok(passed(ray, key(ray).replace('7,-1,5', '-14,2,-10')));
  assert.ok(!passed(ray, key(ray).replace('7,-1,5', '0,0,0')));
  assert.ok(!passed(ray, key(ray).split('；').slice(0, 2).join(';')));
  const last = q('卷王的最后一条批注');
  for (const indices of ['a₈+a₁₃+21/40*a₁₅', 'a_8+a_{13}+21/40*a [ 15 ]']) {
    assert.ok(passed(last, key(last).replace('a[8]+a[13]+21/40*a[15]', indices)));
  }
  assert.ok(passed(last, key(last).replace('a[8]+a[13]+21/40*a[15]', '2a[8]+2a[13]+21/20*a[15]')));
  for (const bad of [
    key(last).replace('20/3', '7'),
    key(last).replace('+21/40*a[15]', ''),
    key(last).replace('1/3*t^11', '2/3*t^11'),
    key(last).split('；').slice(0, 2).join(';'),
    'λ=20/3',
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


// The current production bank is fetched separately from the lazy game UI.
// Exercise the actual SW handler, without simulating a player's browser or touching real caches.
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { createHash, webcrypto } from 'node:crypto';
function bankCacheHarness(swFile = 'public/sw.js') {
  const origin = 'https://example.invalid', handlers = {}, stores = new Map();
  const key = (req) => new URL(req.url ?? req, origin).href;
  function basic(body, mime = 'application/octet-stream', status = 200, size) {
    const bytes = Buffer.from(body);
    const headers = new Headers({ 'Content-Type': mime });
    if (size !== undefined) headers.set('Content-Length', String(size));
    const response = new Response(bytes, { status, headers });
    Object.defineProperty(response, 'type', { value: 'basic' });
    Object.defineProperty(response, 'clone', { value: () => basic(bytes, mime, status, size) });
    return response;
  }
  const caches = {
    async open(name) {
      if (!stores.has(name)) stores.set(name, new Map());
      const map = stores.get(name);
      return {
        match: async (req) => map.get(key(req))?.(),
        put: async (req, response) => {
          const bytes = Buffer.from(await response.arrayBuffer()), mime = response.headers.get('Content-Type'), status = response.status;
          const length = response.headers.get('Content-Length');
          map.set(key(req), () => basic(bytes, mime, status, length === null ? undefined : length));
        },
        keys: async () => [...map.keys()],
        delete: async (req) => map.delete(key(req)),
      };
    },
    async match(req) { for (const m of stores.values()) { const item = m.get(key(req)); if (item) return item(); } },
  };
  let next = null, networkCalls = 0;
  const networkOptions = [];
  const self = { location: { origin }, addEventListener(type, fn) { handlers[type] = fn; } };
  runInNewContext(readFileSync(swFile, 'utf8'), {
    self, caches, URL, Response, crypto: webcrypto,
    fetch: async (_request, opts) => { networkCalls++; networkOptions.push(opts); if (!next) throw Error('offline'); return next(); },
  });
  return {
    stores,
    networkOptions,
    async corrupt(path, body) {
      const name = [...stores.keys()].find((n) => n.includes('femme-bank-'));
      await (await caches.open(name)).put(origin + path, basic(body));
    },
    get calls() { return networkCalls; },
    async load(path, body = null, opts = {}) {
      const mime = opts.mime ?? 'application/octet-stream';
      next = body === null ? null : () => basic(body, mime, opts.status ?? 200, opts.size);
      const waits = [];
      let result;
      handlers.fetch({
        request: { url: origin + path, method: 'GET', mode: 'cors', destination: '' },
        respondWith: (r) => { result = r; }, waitUntil: (r) => { waits.push(r); },
      });
      const response = await result;
      await Promise.all(waits);
      return response;
    },
  };
}
test('图书馆独立指纹题库离线缓存仅两版64KiB，拒绝回落和无关bin，不挤占现有JS与模型缓存', async () => {
  const h = bankCacheHarness();
  const data = Buffer.from([0x8c, 0x2b, 0x42, 0x53]);
  const second = Buffer.from([1, 2, 3]), third = Buffer.from([7, 8, 9]);
  const bare = ['/assets/femme-library-AbCd1234.bin', '/assets/femme-library-EfGh5678.bin', '/assets/femme-library-IjKl9012.bin'];
  const paths = bare.map((path, i) => path + '?sha256=' + createHash('sha256').update([data, second, third][i]).digest('hex'));
  await h.load('/assets/index-OldApp12.js', 'old app', { mime: 'text/javascript' });
  await h.load(paths[0], data, { size: data.length });
  const n = h.calls;
  assert.deepEqual(Buffer.from(await (await h.load(paths[0])).arrayBuffer()), data);
  assert.equal(h.calls, n, 'real cached revision should need no network');
  assert.equal((await h.load(paths[1], '<html>fallback</html>', { mime: 'text/html' })).status, 404);
  assert.equal((await h.load(paths[1])).type, 'error');
  assert.equal((await h.load(paths[1], Buffer.alloc(65537), { size: 65537 })).status, 404);
  assert.equal((await h.load(paths[1], Buffer.alloc(65537))).status, 404);
  assert.equal((await h.load(paths[1], Buffer.alloc(0))).status, 404);
  assert.equal(await h.load('/assets/other-large-model.bin', data), undefined);
  assert.equal(await h.load(bare[1], second), undefined, 'missing digest must not trigger bank cache');
  assert.equal(await h.load(paths[1] + '&foo=1', second), undefined, 'only exact digest query');
  assert.equal(await h.load(bare[1] + '?sha256=broken', second), undefined);
  assert.equal((await h.load(paths[1], Buffer.from([3, 2, 1]))).status, 404, 'reject same-length bad bytes from network');
  assert.equal((await h.load(paths[1])).type, 'error', 'invalid bytes never put in cache');
  assert.deepEqual(Buffer.from(await (await h.load(paths[1], second)).arrayBuffer()), second);
  await h.corrupt(paths[1], Buffer.from([3, 2, 1]));
  assert.deepEqual(Buffer.from(await (await h.load(paths[1], second)).arrayBuffer()), second, 'bad cache repaired from correct network');
  assert.equal(h.networkOptions.at(-1).cache, 'reload', 'repair bypasses HTTP cache');
  assert.deepEqual(Buffer.from(await (await h.load(paths[1])).arrayBuffer()), second, 'repair persisted');
  await h.corrupt(paths[1], Buffer.from([3, 2, 1]));
  assert.equal((await h.load(paths[1])).type, 'error', 'bad cached bytes rejected offline');
  assert.equal((await h.load(paths[1])).type, 'error', 'bad cache deleted');
  await h.load(paths[1], second);
  await h.load(paths[2], third);
  assert.equal((await h.load(paths[0])).type, 'error', 'only two immutable revisions retained');
  assert.deepEqual(Buffer.from(await (await h.load(paths[1])).arrayBuffer()), Buffer.from([1, 2, 3]));
  assert.equal(await (await h.load('/assets/index-OldApp12.js')).text(), 'old app');
  const bank = [...h.stores].find(([name]) => name.includes('femme-bank-'));
  assert.equal(bank?.[1].size, 2);
  const staticCache = [...h.stores].find(([name]) => name.includes('static-'));
  assert.equal(staticCache?.[1].size, 1);
});
