// AI 的单位是兵（100）。网站上的稀有度、合成成本和长期产能不等于当下的交换价值。
import type { GameState, Piece, PieceType, Player, Position } from './types';
import { BOARD_SIZE, CRITICAL_PIECES, POISON_IMMUNE } from './types';
import { getPiece, pieceKey } from './board';
import { getCaptures, getRawMoves } from './moves';
import { getWhaleZones, isPoisonedRemoved } from './rules';
import { activityWeights, values } from './calibration';
import { boardActivity } from './activity';
import { CHESS_MATE_SCORE } from './values';

const LAST = BOARD_SIZE - 1;
const CENTER = LAST / 2;

// 以在场子数连续插值。一盘棋可以因自爆、升变或部署重新变得拥挤。
export function boardPopulation(state: GameState) {
  let count = 0;
  for (const row of state.board) {
    for (const p of row) if (p && typeof p !== 'string') count++;
  }
  return count;
}

// 按规则发生变化的毒层折价。猫/英语在前 3 层仍保有技能，免疫子不折价。
const retained: Partial<Record<PieceType, number[]>> = {
  P: [58], E: [62], Z: [30], IZ: [30], N: [69],
  B: [43, 25], R: [46, 30, 6], Q: [48, 29, 18], O: [48, 29, 18],
  C: [78, 42], M: [91, 54, 39, 16, 5, 5, 1], RB: [91, 54, 39, 16, 5, 5, 1],
  G: [100, 100, 100, 0], T: [100, 100, 100, 18], Y: [100, 100, 100, 55],
  L: [100, 100, 100, 51], A: [100, 100, 100, 75], H: [0],
};

export function exchangeValue(type: PieceType, poison = 0, count = 26) {
  const [mid, slope] = values[type];
  const material = Math.round(mid + slope * Math.max(-1, Math.min(1, (count - 26) / 22)));
  const scale = retained[type];
  if (poison <= 0 || POISON_IMMUNE.includes(type) || !scale) return material;
  if (isPoisonedRemoved({ type }, poison)) return 0;
  return Math.round(material * scale[Math.min(poison, scale.length) - 1] / 100);
}

export function placement(piece: Piece, pos: Position): number {
  const distance = Math.abs(pos.row - CENTER) + Math.abs(pos.col - CENTER);
  if (CRITICAL_PIECES.includes(piece.type) || piece.type === 'X') return 0;
  let value = LAST - distance;
  if (piece.type === 'P' || piece.type === 'E' || piece.type === 'Z' || piece.type === 'IZ') {
    const upward = piece.type === 'IZ' ? piece.owner === 'black' : piece.owner === 'white';
    const advance = upward ? LAST - pos.row : pos.row;
    value += advance * 3 + (advance === LAST - 2 ? 12 : 0);
  }
  return value;
}

// 将来可能取得的收益只计小部分。完整交换、将死、逼和由搜索结算。
function promotionBonus(state: GameState, piece: Piece, pos: Position, poison: number): number {
  const up = (piece.owner === 'white') !== (piece.type === 'IZ');
  const goal = up ? 0 : LAST;
  if (Math.abs(pos.row - goal) !== 1) return 0;
  const moves = getRawMoves(state.board, pos, piece, poison).filter(m => m.to.row === goal);
  if (!moves.length) return 0;
  const zones = getWhaleZones(state.board);
  const next = piece.type === 'P' ? 'Q' : piece.type === 'E' ? 'M' : 'W';
  let best = 0;
  for (const { to } of moves) {
    const target = getPiece(state.board, to);
    if (target?.type === 'X' || zones.has(to.row + ',' + to.col)) continue;
    const extra = state.board[to.row][to.col] === 'poison' ? 1 : 0;
    const gain = exchangeValue(next, poison + extra) - exchangeValue(piece.type, poison);
    best = Math.max(best, Math.round(gain / 5));
  }
  return best;
}

function cannonActivity(state: GameState, piece: Piece, pos: Position, poison: number): number {
  const shots = getCaptures(state.board, pos, piece, poison);
  // 两层毒时只能吃、不能走，无炮架可用时已近乎被困。
  if (!shots.length) return poison >= 2 ? -115 : -55;
  let best = 0;
  for (const to of shots) {
    const victim = getPiece(state.board, to)!;
    if (victim.type === 'X') continue;
    const target = CRITICAL_PIECES.includes(victim.type)
      ? 600 : exchangeValue(victim.type, state.poison[pieceKey(victim, to)]);
    best = Math.max(best, Math.min(45, Math.round(target / 12)));
  }
  return best;
}

function whaleActivity(state: GameState, piece: Piece, pos: Position) {
  const options = getRawMoves(state.board, pos, piece);
  let best = 0;
  for (const { to } of options) {
    const dr = to.row - pos.row, dc = to.col - pos.col;
    let swept = 0;
    for (let side = -1; side <= 1; side++) {
      const target = { row: to.row + dr + dc * side, col: to.col + dc + dr * side };
      const victim = getPiece(state.board, target);
      if (!victim || victim.owner === piece.owner) continue;
      swept += CRITICAL_PIECES.includes(victim.type)
        ? 1500 : exchangeValue(victim.type, state.poison[pieceKey(victim, target)]);
    }
    best = Math.max(best, swept);
  }
  return Math.min(120, Math.round(best / 12)) - (4 - options.length) * 6;
}

interface Hunter { pos: Position; owner: Player; prey: 'M' | 'RB' }
interface Prey { pos: Position; piece: Piece; value: number }

function huntingBonus(hunters: Hunter[], prey: Prey[], side: Player) {
  let mouse = 0, rabbit = 0;
  for (const hunter of hunters) {
    if (hunter.owner !== side) continue;
    for (const target of prey) {
      if (target.piece.type !== hunter.prey || target.piece.owner === side) continue;
      const distance = Math.max(Math.abs(hunter.pos.row - target.pos.row), Math.abs(hunter.pos.col - target.pos.col));
      const bonus = Math.min(distance <= 2 ? 108 : distance <= 4 ? 56 : 24, Math.round(target.value / 8));
      if (hunter.prey === 'M') mouse = Math.max(mouse, bonus);
      else rabbit = Math.max(rabbit, bonus);
    }
  }
  return mouse + rabbit;
}

function deploymentsAvailable(state: GameState, pos: Position) {
  const zones = getWhaleZones(state.board);
  let count = 0;
  for (let r = Math.max(0, pos.row - 4); r <= Math.min(LAST, pos.row + 4); r++) {
    for (let c = Math.max(0, pos.col - 4); c <= Math.min(LAST, pos.col + 4); c++) {
      if (state.board[r][c] === null && !zones.has(r + ',' + c) && ++count === 2) return 2;
    }
  }
  return count;
}

// 双车攻单王：沿四个方向比较封锁线。计入遮挡，鼓励一车封退路、另一车将军。
// 数值限于一个车以内，不能用丢车换取虚假的空间优势。
function ladder(king: Position, allies: Position[], rooks: Position[]): number {
  let best = 0;
  for (const axis of ['row', 'col'] as const) {
    const cross = axis === 'row' ? 'col' : 'row';
    if (rooks[0][cross] === rooks[1][cross]) continue;
    for (const sign of [1, -1]) {
      const room = sign > 0 ? king[axis] : LAST - king[axis];
      let wall = Infinity;
      let check = false;
      let ready = 0;
      for (const rook of rooks) {
        const offset = sign * (rook[axis] - king[axis]);
        const blocked = allies.some(ally => ally !== rook && ally[axis] === rook[axis] &&
          (ally[cross] - rook[cross]) * (ally[cross] - king[cross]) <= 0);
        if (blocked) continue;
        if (offset > 0) wall = Math.min(wall, offset);
        if (offset === 0) check = true;
        // 车若贴近敌王会被反吃。对方再横移一格后，仍要能安全接力。
        const separation = Math.abs(rook[cross] - king[cross]);
        ready += Math.min(4, separation) + (separation >= 3 ? 6 : 0);
      }
      // 被逼退一格仍在同一个封锁区内，按可逃的最大宽度估值。
      if (Number.isFinite(wall)) {
        const width = room + wall;
        best = Math.max(best, (BOARD_SIZE - width) * 20 + (check && wall === 1 ? 14 : 0) + ready);
      }
    }
  }
  return best;
}

export function evaluatePosition(state: GameState, me: Player, ply = 0, includeThreats = true): number {
  if (state.phase === 'draw') return 0;
  if (state.phase !== 'playing') return (state.phase === me + '_wins' ? 1 : -1) * (CHESS_MATE_SCORE - ply);

  const count = boardPopulation(state);
  const poisoned = Object.keys(state.poison).length > 0;
  let score = 0;
  const force: Record<Player, Position[]> = { white: [], black: [] };
  const kings: Partial<Record<Player, Position>> = {};
  const rooks: Record<Player, Position[]> = { white: [], black: [] };
  const hunters: Hunter[] = [], prey: Prey[] = [];
  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      const p = state.board[row][col];
      if (!p || typeof p === 'string') continue;
      const pos = { row, col };
      force[p.owner].push(pos);
      const key = poisoned || p.type === 'M' ? pieceKey(p, pos) : '';
      const poison = poisoned ? state.poison[key] ?? 0 : 0;
      const sign = p.owner === me ? 1 : -1;
      const material = exchangeValue(p.type, poison, count);
      let value = material + placement(p, pos);
      switch (p.type) {
        case 'K': kings[p.owner] = pos; break;
        case 'R': if (!poison) rooks[p.owner].push(pos); break;
        case 'P': case 'E': case 'Z': case 'IZ': value += promotionBonus(state, p, pos, poison); break;
        case 'C': value += cannonActivity(state, p, pos, poison); break;
        case 'H': value += whaleActivity(state, p, pos); break;
        case 'T': if (poison < 4) hunters.push({ pos, owner: p.owner, prey: 'M' }); break;
        case 'Y': hunters.push({ pos, owner: p.owner, prey: 'RB' }); break;
        case 'M': case 'RB':
          prey.push({ pos, piece: p, value: material });
          if (p.type === 'M' && state.fears[key]) value -= Math.min(42, material);
          break;
        case 'S': {
          // 只预估可见的两次部署，避免把几十回合后可能生成的子提前全部入账。
          const remaining = state.maxRoundsEnabled
            ? state.maxRounds * 2 - state.moveCount - Number(state.currentPlayer !== p.owner)
            : 4;
          value += Math.min(deploymentsAvailable(state, pos), Math.max(0, Math.ceil(remaining / 2))) * 265;
          break;
        }
      }
      score += sign * value;
    }
  }
  // 捕猎者的用途随猎物消失而降低，多只猫不能重复计算同一份猎物。
  if (hunters.length && prey.length) {
    const bonus = huntingBonus(hunters, prey, 'white') - huntingBonus(hunters, prey, 'black');
    score += me === 'white' ? bonus : -bonus;
  }
  // 双车攻单王保留封锁线算法。只有双方都有战斗子时才估计争先和交换。
  if (includeThreats && force.white.length > 1 && force.black.length > 1) {
    const w = activityWeights;
    const a = boardActivity(state, exchangeValue, !w.latent && !w.mobility && !w.pairs);
    const threat = a.immediate * w.immediate + a.latent * w.latent + a.check * w.check
      + a.mobility * w.mobility + a.pairs * w.pairs;
    score += (me === 'white' ? 1 : -1) * Math.round(threat);
  }
  if (kings.white && kings.black) {
    for (const side of ['white', 'black'] as const) {
      const enemy = side === 'white' ? 'black' : 'white';
      if (force[enemy].length !== 1 || rooks[side].length !== 2) continue;
      score += (me === side ? 1 : -1) * ladder(kings[enemy]!, force[side], rooks[side]);
    }
  }
  return score;
}
