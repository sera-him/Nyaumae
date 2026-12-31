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

export interface Endgame {
  attacker: Player;
  /** 普通走子且不计回合上限、既往重复时的将死距离。null 表示没有强制胜法。 */
  plies: number | null;
}

export function probeEndgame(state: GameState): Endgame | null {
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
    (type !== 'Q' && type !== 'M' && type !== 'RB' && type !== 'R')) return null;
  const g = cachedGeometry ??= geometry();
  if (g.adjacent[white][black]) return null;
  const king = attacker === 'white' ? black : white;
  const { map } = g.transforms[king];
  const id = g.base[king] + map[attacker === 'white' ? white : black] * squares + map[major];
  const kind = type === 'RB' ? 'M' : type;
  let table = tables.get(kind);
  if (!table) {
    table = buildTable(kind, g);
    tables.set(kind, table);
  }
  const value = (state.currentPlayer === attacker ? table.attack : table.defend)[id];
  return { attacker, plies: value ? value - 1 : null };
}
