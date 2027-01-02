import { book, floors } from './questions.ts';
import { passed } from './grader.ts';
export const catalog = book;
// Keep a representative of every answer format near the top of each floor.
// The rest of the catalog remains playable, including all numerical variants.
export function papersOn(floor: number) {
  const first = new Map<string, number>();
  const items = catalog.filter((q) => q.floor === floor);
  for (const item of items) {
    const key = item.tier + '/' + item.type;
    if (!first.has(key)) first.set(key, item.id);
  }
  const featured = new Set(first.values());
  return items.sort((a, b) => Number(featured.has(b.id)) - Number(featured.has(a.id)) || a.tier - b.tier);
}
export const captions = ['基础', '进阶', '挑战'] as const;
export const cost = [
  [22, 3],
  [36, 6],
  [55, 10],
] as const;
export const phases = ['deal', 'pick', 'answer', 'result'] as const;
export type Phase = (typeof phases)[number];

type PaperResult = { id: number; ok: boolean; delta: number; card: number };
export type RoundResult = {
  rows: PaperResult[];
  you: number;
  her: number;
  burst: boolean;
  done: boolean;
  outcome: string;
};

export interface Game {
  floor: number;
  turn: number;
  you: number;
  max: number;
  her: number;
  lights: number;
  hot: boolean;
  coins: number;
  hand: number[];
  exposed: number[];
  phase: Phase;
  pool: number[];
  sealed: number[];
  mine: number[];
  hers: number;
  seen: number[];
  peeks: number;
  need: number;
  bonus: number;
  rage: number;
  shield: number;
  discount: number;
  used: number[];
  result: RoundResult | null;
  message: string;
}

export const skills = [
  ['预习', '卷', ['预看一套题', '预看两套题', '预看全部题']],
  ['内卷', '双', ['选两套，分别计分和抽卡', '选两套，每套错扣减 4', '选两套，每套错扣减 8']],
  ['精益求精', '砺', ['消去已扣的 12 分', '消去已扣的 20 分', '消去已扣的 28 分']],
  ['傲慢', '冠', ['全答对，她额外扣 4 分', '全答对，她额外扣 7 分', '全答对，她额外扣 10 分']],
  ['嫉妒', '衡', ['消去落后分差的 25%', '消去落后分差的 40%', '消去落后分差的 50%']],
  ['愤怒', '焰', ['她本轮多扣 2 分', '她本轮多扣 3 分', '她本轮多扣 5 分']],
  ['懒惰', '眠', ['首套错题少扣 5 分', '首套错题少扣 9 分', '首套错题少扣 13 分']],
  ['贪婪', '金', ['获得 1 枚换卷代币', '获得 2 枚换卷代币', '获得 3 枚换卷代币']],
  ['暴食', '宴', ['加抽 1 张其他卡', '加抽 2 张其他卡', '加抽 3 张其他卡']],
  ['色欲', '魅', ['让她分心，熄灭 1 盏灯', '让她分心，熄灭 2 盏灯', '清空灯并取消本轮加试']],
] as const;

const random = (n: number) => Math.floor(Math.random() * n);
const choose = <T>(arr: T[]) => arr[random(arr.length)];
function shuffle(a: number[]) {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) {
    const j = random(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
// Prefer unseen questions, then the least recently seen. The other player's
// sealed paper doesn't count as exposed. A paid exchange changes the risk mix.
function deal(floor: number, avoid: number[] = [], exposed: number[] = [], paid = false) {
  const priority = (id: number) => (1 + exposed.lastIndexOf(id)) * 4 + Number(avoid.includes(id));
  function best<T>(options: T[], score: (value: T) => number) {
    const min = Math.min(...options.map(score));
    return choose(options.filter((v) => score(v) === min));
  }
  const byTitle = new Map<string, number[]>();
  for (const q of book.filter((q) => q.floor === floor)) {
    if (!byTitle.has(q.title)) byTitle.set(q.title, []);
    byTitle.get(q.title)!.push(q.id);
  }
  const bank = [...byTitle.values()].map((ids) => best(ids, priority));
  const signature = (ids: number[]) =>
    ids
      .map((id) => book[id].tier)
      .sort()
      .join('');
  const options: number[][] = [];
  for (let i = 0; i < bank.length; i++)
    for (let j = i + 1; j < bank.length; j++)
      for (let k = j + 1; k < bank.length; k++) {
        const deal = [bank[i], bank[j], bank[k]],
          shape = signature(deal);
        if (paid ? shape !== signature(avoid) : !avoid.length ? shape === '012' : shape[0] !== shape[2])
          options.push(deal);
      }
  return best(options, (ids) => ids.reduce((n, id) => n + priority(id), 0)).sort(
    (a, b) => book[a].tier - book[b].tier,
  );
}
function freshRound(floor: number, avoid: number[] = [], exposed: number[] = []) {
  return {
    phase: 'deal' as const,
    pool: deal(floor, avoid, exposed),
    sealed: [],
    mine: [],
    hers: -1,
    seen: [],
    peeks: 0,
    need: 1,
    bonus: 0,
    rage: 0,
    shield: 0,
    discount: 0,
    used: [],
    result: null,
    message: '',
  };
}
export function newGame(floor = 8): Game {
  if (!Number.isInteger(floor) || floor < 1 || floor > floors.length) throw new RangeError('Unknown floor');
  return {
    floor,
    turn: 1,
    you: 0,
    max: 100,
    her: 0,
    lights: 0,
    hot: false,
    coins: 3,
    hand: [0, 1, choose([3, 5, 6, 7, 8])],
    exposed: [],
    ...freshRound(floor),
  };
}
export function replace(g: Game) {
  if (g.phase !== 'deal' || g.coins < 1) return;
  g.coins--;
  g.pool = deal(g.floor, g.pool, g.exposed, true);
  g.message = '换卷完成，已花 1 枚代币。';
}
export function seal(g: Game) {
  if (g.phase !== 'deal') return;
  g.sealed = shuffle(g.pool);
  g.phase = 'pick';
  g.message = '';
}
export function rank(g: Game) {
  return g.you >= 70 ? 2 : g.you >= 35 ? 1 : 0;
}
export function reason(g: Game, id: number) {
  if (g.phase !== 'pick' || g.mine.length) return '请在选卷前使用。';
  if (g.used.includes(id)) return '本回合已用过这张卡。';
  if (id === 2 && (!g.you || g.max <= 3)) return '当前没有可消去的扣分。';
  if (id === 4 && g.you <= g.her) return '你的扣分更多时可以使用。';
  if (id === 9 && g.lights === 0 && !(g.hot && rank(g) === 2)) return '目前没有能消去的灯或加试。';
  return '';
}
export function playCard(g: Game, id: number) {
  const pos = g.hand.indexOf(id),
    r = rank(g);
  if (pos < 0 || reason(g, id)) return;
  g.used.push(id);
  g.hand.splice(pos, 1);
  g.message = skills[id][0] + ' · ' + effect(id, r);
  if (id === 0) g.peeks = 1 + r;
  if (id === 1) {
    g.need = 2;
    g.discount = r * 4;
  }
  if (id === 2) {
    g.max -= 3;
    g.you = Math.max(0, g.you - 12 - 8 * r);
  }
  if (id === 3) g.bonus = [4, 7, 10][r];
  if (id === 4) g.you -= Math.ceil((g.you - g.her) * [0.25, 0.4, 0.5][r]);
  if (id === 5) g.rage = [2, 3, 5][r];
  if (id === 6) g.shield = [5, 9, 13][r];
  if (id === 7) g.coins += r + 1;
  if (id === 8) for (let j = 0; j <= r; j++) g.hand.push(choose([0, 1, 2, 3, 4, 5, 6, 7, 9]));
  if (id === 9) {
    g.lights = Math.max(0, g.lights - r - 1);
    if (r === 2) g.hot = false;
  }
}
export function effect(id: number, r: number) {
  return skills[id][2][r] + (id === 2 ? '，本局上限永久减 3' : id === 4 ? '，向上取整' : '');
}
export function selectPaper(g: Game, slot: number) {
  if (g.phase !== 'pick' || ![0, 1, 2].includes(slot) || g.mine.includes(slot)) return;
  if (g.peeks > 0) {
    if (!g.seen.includes(slot)) {
      g.seen.push(slot);
      g.peeks--;
      g.message = '';
    }
    return;
  }
  g.mine.push(slot);
  g.message = '';
  if (g.mine.length < g.need) return;
  g.hers = choose([0, 1, 2].filter((n) => !g.mine.includes(n)));
  g.phase = 'answer';
}
export function risk(g: Game, id: number) {
  return Math.max(1, cost[book[id].tier][0] + (g.hot ? 10 : 0) - g.discount);
}
// Points, card draws, and the three-light skill are resolved together.
// Never expose individual correctness before both papers have been submitted.
export function settle(g: Game, entries: string[]) {
  if (g.phase !== 'answer' || entries.length !== g.mine.length || entries.some((x) => !x.trim()))
    return false;
  let guard = g.shield;
  const rows = g.mine.map((slot, j) => {
    const id = g.sealed[slot],
      ok = passed(book[id], entries[j]),
      delta = ok ? 0 : Math.max(1, risk(g, id) - guard);
    if (!ok) guard = 0;
    const card = random(skills.length);
    g.hand.push(card);
    return { id, ok, delta, card };
  });
  const you = rows.reduce((n, row) => n + row.delta, 0);
  for (const slot of new Set([...g.seen, ...g.mine])) g.exposed.push(g.sealed[slot]);
  const her = cost[book[g.sealed[g.hers]].tier][1] + g.rage + (rows.every((row) => row.ok) ? g.bonus : 0);
  g.you += you;
  g.her += her;
  g.lights++;
  const burst = g.lights === 3;
  if (burst) g.lights = 0;
  g.hot = burst;
  const done = g.you >= g.max || g.her >= 100;
  const outcome = !done ? '' : g.her >= 100 && g.you >= g.max ? '平局' : g.her >= 100 ? '你赢了' : '你被淘汰';
  g.result = { rows, you, her, burst, done, outcome };
  g.phase = 'result';
  return true;
}
export function onward(g: Game) {
  if (g.phase !== 'result') return;
  if (!g.result || g.result.done) return;
  const old = g.pool;
  g.turn++;
  Object.assign(g, freshRound(g.floor, old, g.exposed));
}
