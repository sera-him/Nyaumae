// 三子残局只在命中时推算。把单王通过棋盘的八种对称变换映到左上角三角形，
// 保留另一王和强子的相对位置，因此 12 × 12 只需 21 × 144 × 144 个下标。
import { BOARD_SIZE, type GameState, type PieceType, type Player } from './types';

const size = BOARD_SIZE;
const squares = size * size;
const stride = squares * squares;
const row = (id: number) => Math.floor(id / size);
const col = (id: number) => id % size;
const square = (r: number, c: number) => r * size + c;
const ids = Array.from({ length: squares }, (_, i) => i);

type Major = 'R' | 'Q' | 'M';
interface Table {
  attack: Uint8Array;
  defend: Uint8Array;
}

function symmetry(king: number) {
  const flipRow = row(king) >= size / 2;
  const flipCol = col(king) >= size / 2;
  const r = (i: number) => flipRow ? size - 1 - row(i) : row(i);
  const c = (i: number) => flipCol ? size - 1 - col(i) : col(i);
  const swap = r(king) > c(king);
  const map = ids.map(i => swap ? square(c(i), r(i)) : square(r(i), c(i)));
  const inverse = new Uint8Array(squares);
  for (const i of ids) inverse[map[i]] = i;
  return { king: map[king], map, inverse };
}

function geometry() {
  const transforms = ids.map(symmetry);
  const representatives = ids.filter(i => transforms[i].king === i);
  const base = transforms.map(t => representatives.indexOf(t.king) * stride);
  const adjacent = ids.map(a => Uint8Array.from(ids, b =>
    Number(Math.max(Math.abs(row(a) - row(b)), Math.abs(col(a) - col(b))) <= 1)));
  const steps = ids.map(a => ids.filter(b => b !== a && adjacent[a][b]));
  // 每条边分别保留逆变换。单王位于对角线时，两个不同的应手可能映到同一局面。
  const previous = representatives.map(() => [] as { king: number; base: number; inverse: Uint8Array }[]);
  for (const king of representatives) {
    for (const dest of steps[king]) {
      previous[base[dest] / stride].push({ king, base: base[king], inverse: transforms[dest].inverse });
    }
  }
  return { transforms, representatives, base, adjacent, steps, previous };
}

let cachedGeometry: ReturnType<typeof geometry> | undefined;
const tables = new Map<Major, Table>();

// reach[from, to, block] 只考虑一枚挡子。逆推强子来源时分别检查两王是否挡路。
// 老鼠的连续马步只在每一跳的落脚点上受阻，不能按穿过的方格判断。
function rays(type: Major) {
  const reach = new Uint8Array(squares * stride);
  const targets = ids.map(() => [] as number[]);
  for (const start of ids) {
    for (const end of ids) {
      if (start === end) continue;
      const dr = row(end) - row(start), dc = col(end) - col(start);
      const max = Math.max(Math.abs(dr), Math.abs(dc));
      const min = Math.min(Math.abs(dr), Math.abs(dc));
      if (min && !(type !== 'R' && max === min) && !(type === 'M' && max === min * 2)) continue;
      const count = min || max;
      const step = (end - start) / count;
      const offset = start * stride + end * squares;
      reach.fill(1, offset, offset + squares);
      for (let j = 1; j < count; j++) reach[offset + step * j + start] = 0;
      targets[start].push(end);
    }
  }
  return { reach, targets };
}

// 只推演普通走子。非零值 = 到将死所需的半回合数 + 1。进攻方有一条胜路即可，
// 防守方的所有走法都被证明为负才出队。能吃掉强子、逼和或循环的局面保留 0。
function buildTable(type: Major, g: ReturnType<typeof geometry>): Table {
  const { reach, targets } = rays(type);
  const { representatives, base, adjacent, steps, previous } = g;
  const length = representatives.length * stride;
  const attack = new Uint8Array(length);
  const defend = new Uint8Array(length);
  const remaining = new Uint8Array(length);
  const queue = new Int32Array(length);
  let tail = 0;
  for (const king of representatives) {
    for (const ally of ids) {
      if (adjacent[king][ally]) continue;
      for (const major of ids) {
        if (major === king || major === ally) continue;
        const id = base[king] + ally * squares + major;
        let count = 0;
        for (const dest of steps[king]) {
          if (adjacent[ally][dest]) continue;
          if (dest === major || !reach[major * stride + dest * squares + ally]) count++;
        }
        remaining[id] = count;
        if (!count && reach[major * stride + king * squares + ally]) {
          defend[id] = 1;
          queue[tail++] = id;
        }
      }
    }
  }

  // 先找到进攻方能一步到达的局面，再逆走单王的一步。队列顺序使进攻方取
  // 最快胜法，防守方则按最后一条被排除的逃路计步。
  function mark(king: number, ally: number, major: number, distance: number) {
    const id = base[king] + ally * squares + major;
    if (attack[id] || reach[major * stride + king * squares + ally]) return;
    attack[id] = distance;
    for (const edge of previous[base[king] / stride]) {
      const a = edge.inverse[ally], p = edge.inverse[major];
      if (edge.king === p || adjacent[edge.king][a]) continue;
      const prev = edge.base + a * squares + p;
      if (--remaining[prev] === 0) {
        defend[prev] = distance + 1;
        queue[tail++] = prev;
      }
    }
  }

  for (let head = 0; head < tail; head++) {
    const id = queue[head];
    const king = representatives[Math.floor(id / stride)];
    const ally = Math.floor(id % stride / squares), major = id % squares;
    const distance = defend[id] + 1;
    for (const from of steps[ally]) {
      if (from !== major && !adjacent[from][king]) mark(king, from, major, distance);
    }
    for (const from of targets[major]) {
      if (from === king || from === ally) continue;
      const offset = major * stride + from * squares;
      if (reach[offset + ally] && reach[offset + king]) mark(king, ally, from, distance);
    }
  }
  return { attack, defend };
}

type Geometry = ReturnType<typeof geometry>;

function majorDistance(g: Geometry, type: Major, p: number, a: number, b: number, attacking: boolean) {
  let table = tables.get(type);
  if (!table) {
    table = buildTable(type, g);
    tables.set(type, table);
  }
  const { map } = g.transforms[b];
  const id = g.base[b] + map[a] * squares + map[p];
  return (attacking ? table.attack : table.defend)[id];
}

// 兵和象不能后退。按离升变线的距离逐行求解，只保留左右对称的一半。
// 黑方先旋转 180°，下文 p 为兵或象，a 为己王，b 为对方单王。
type Runner = 'E' | 'P';
const ranks: Record<Runner, Table[]> = { E: [], P: [] };
const half = size / 2;
const mirror = ids.map(i => square(row(i), size - 1 - col(i)));
function slot(p: number, a: number, b: number) {
  return col(p) < half ? col(p) * stride + a * squares + b
    : col(mirror[p]) * stride + mirror[a] * squares + mirror[b];
}

function buildRank(g: Geometry, type: Runner, r: number): Table {
  const { adjacent, steps } = g;
  const length = half * stride;
  const attack = new Uint8Array(length);
  const defend = new Uint8Array(length);
  const remaining = new Uint8Array(length);
  const double = r === 9 || (type === 'P' && r === 8);
  const checks = (p: number, b: number) => row(b) === r - 1 && Math.abs(col(p) - col(b)) === 1;
  // 前进一步后，已有的将死距离因位置而异。按距离分桶，确保最短解先到。
  // 正数及零是对方走的局面，负数 ~k 表示从 k 能前进到这一距离的局面。
  const buckets: number[][] = [];
  function seed(distance: number, k: number) {
    (buckets[distance] ??= []).push(k);
  }
  for (let p = r * size; p < r * size + half; p++) {
    const to = p - size;
    for (const a of ids) {
      if (p === a) continue;
      for (const b of ids) {
        if (p === b || adjacent[a][b]) continue;
        const k = slot(p, a, b);
        let count = 0;
        // 单王吃掉兵或象后无法再将死，保留这条逃路。
        for (const dest of steps[b]) if (!adjacent[a][dest] && !checks(p, dest)) count++;
        remaining[k] = count;
        if (!count && checks(p, b)) {
          defend[k] = 1;
          seed(1, k);
        }
        if (checks(p, b) || to === a || to === b) continue;
        let best = 0;
        if (r === 1) {
          // 两种棋子都能升后或车，象还可升为老鼠。只给已推演至将死的走法记胜。
          for (const target of type === 'E' ? majors : pawnTargets) {
            const d = majorDistance(g, target, to, a, b, false);
            if (d && (!best || d < best)) best = d;
          }
        } else {
          best = ranks[type][r - 2].defend[k];
          if (double && to - size !== a && to - size !== b) {
            const d = ranks[type][r - 3].defend[k];
            if (d && (!best || d < best)) best = d;
          }
        }
        if (best) seed(best, ~k);
      }
    }
  }

  function mark(p: number, a: number, b: number, d: number) {
    if (checks(p, b)) return;
    const k = slot(p, a, b);
    if (attack[k]) return;
    attack[k] = d;
    for (const prev of steps[b]) {
      if (p === prev || adjacent[a][prev]) continue;
      const id = slot(p, a, prev);
      if (--remaining[id] === 0) {
        defend[id] = d + 1;
        seed(d + 1, id);
      }
    }
  }

  for (let d = 1; d < buckets.length; d++) {
    for (const item of buckets[d] ?? []) {
      const k = item < 0 ? ~item : item;
      const a = Math.floor(k % stride / squares), b = k % squares;
      const p = square(r, Math.floor(k / stride));
      if (item < 0) {
        mark(p, a, b, d + 1);
        continue;
      }
      for (const prev of steps[a]) {
        if (prev !== p && !adjacent[prev][b]) mark(p, prev, b, d + 1);
      }
      if (type === 'E') {
        for (const dir of [-1, 1]) {
          for (let i = 1; i <= (double ? 2 : 1); i++) {
            const prev = p + dir * i;
            if (prev === a || prev === b || row(prev) !== r) break;
            mark(prev, a, b, d + 1);
          }
        }
      }
    }
  }
  return { attack, defend };
}

export interface Endgame {
  attacker: Player;
  /** 普通走子且不计回合上限、既往重复时的将死距离。null 表示没有强制胜法。 */
  plies: number | null;
  /** 兵、象只证明走到后、车或合法老鼠升变的路线。其他升变仍可由常规搜索选择。 */
  runner?: true;
}

function identify(state: GameState) {
  if (state.decryptionActive || state.blueCheeseControl || Object.keys(state.fears).length ||
    Object.values(state.poison).some(n => n > 0)) return null;
  let white = -1, black = -1, major = -1;
  let attacker: Player | undefined;
  let type: PieceType | undefined;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const unit = state.board[r][c];
      if (!unit) continue;
      if (typeof unit === 'string') return null;
      if (unit.type === 'K') {
        if (unit.owner === 'white' && white === -1) white = square(r, c);
        else if (unit.owner === 'black' && black === -1) black = square(r, c);
        else return null;
      } else {
        if (major !== -1) return null;
        type = unit.type;
        major = square(r, c);
        attacker = unit.owner;
      }
    }
  }
  if (white < 0 || black < 0 || !attacker ||
    (type !== 'Q' && type !== 'M' && type !== 'RB' && type !== 'R' && type !== 'E' && type !== 'P')) return null;
  const g = cachedGeometry ??= geometry();
  if (g.adjacent[white][black]) return null;
  const attacking = attacker === state.currentPlayer;
  const king = attacker === 'white' ? black : white;
  const ally = attacker === 'white' ? white : black;
  const kind: Runner | Major = type === 'RB' ? 'M' : type;
  return { g, king, ally, major, attacker, attacking, kind } as const;
}

const majors = ['Q', 'R', 'M'] as const;
const pawnTargets = ['Q', 'R'] as const;
export type EndgamePack = Runner | 'majors';

// 对弈线程在真正进入对应残局后才读取缓存。升变前一手还会查后、车、老鼠的距离。
export function missingEndgames(state: GameState): EndgamePack[] {
  const board = identify(state);
  if (!board) return [];
  const { kind, attacker, major, attacking } = board;
  const packs: EndgamePack[] = [];
  if (kind === 'E' || kind === 'P') {
    const r = row(attacker === 'white' ? major : squares - 1 - major);
    if (!r) return [];
    if (r > ranks[kind].length) packs.push(kind);
    if (r !== 1 || !attacking) return packs;
  }
  if (majors.some(t => !tables.has(t))) packs.push('majors');
  return packs;
}

// 格式与生成器共用：先逐表写进攻方距离，再逐表写防守方距离。压缩文件自带校验。
export function installEndgame(pack: EndgamePack, data: Uint8Array) {
  const count = pack === 'majors' ? majors.length : size - 1;
  const length = stride * (pack === 'majors' ? (cachedGeometry ??= geometry()).representatives.length : half);
  if (data.length !== 2 * count * length) throw new Error('Invalid endgame cache');
  const slice = (i: number) => data.subarray(i * length, (i + 1) * length);
  for (let i = 0; i < count; i++) {
    const table = { attack: slice(i), defend: slice(count + i) };
    if (pack === 'majors') tables.set(majors[i], table);
    else ranks[pack][i] = table;
  }
}

// 仅由离线构建脚本调用，可由规则重新生成全部缓存。
export function compileEndgame(pack: EndgamePack) {
  const g = cachedGeometry ??= geometry();
  const list: Table[] = [];
  if (pack === 'majors') {
    for (const type of majors) {
      const table = buildTable(type, g);
      tables.set(type, table);
      list.push(table);
    }
  } else {
    ranks[pack] = [];
    for (let r = 1; r < size; r++) ranks[pack].push(buildRank(g, pack, r));
    list.push(...ranks[pack]);
  }
  return [...list.map(t => t.attack), ...list.map(t => t.defend)];
}

export function probeEndgame(state: GameState): Endgame | null {
  const info = identify(state);
  if (!info) return null;
  const { g, attacking, attacker, major, ally, king, kind: type } = info;
  if (type === 'P' || type === 'E') {
    const orient = (i: number) => attacker === 'white' ? i : squares - 1 - i;
    const p = orient(major), a = orient(ally), b = orient(king);
    const r = row(p), cache = ranks[type];
    // 升变后仍选象可停在底线。此时不能再向前推进，交回常规搜索。
    if (!r) return null;
    while (cache.length < r) cache.push(buildRank(g, type, cache.length + 1));
    const table = cache[r - 1];
    const value = (attacking ? table.attack : table.defend)[slot(p, a, b)];
    return { attacker, plies: value ? value - 1 : null, runner: true };
  }
  const value = majorDistance(g, type, major, ally, king, attacking);
  return { attacker, plies: value ? value - 1 : null };
}
