// ============================================================
// 复合象棋 — 游戏引擎
// ============================================================

import type {
  Board, Position, Player, Piece, GameState,
  Move, HistoryEntry,
} from './types';
import {
  BOARD_SIZE, CHEESE_TYPES, CRITICAL_PIECES, ENGLISH_VULNERABLE, UNBLOCKABLE,
} from './types';
import {
  getPiece, isEmpty, cloneBoard, chebyshev, posEq,
  opponent, findAllPieces, findCriticalPieces,
  pieceKey, computeStateHash,
} from './board';
import { getRawMoves } from './moves';
import { attacksCritical, canReachCritical } from './threats';
import {
  PAWN_PROMOTIONS, ELEPHANT_PROMOTIONS, pawnMustPromote, elephantMustPromote, canSynthesizeStarship, canDecrypt,
  skeletonMustPromote, antiSkeletonMustPromote,
  transformKingToCatgirl,
  transformCatgirlToKing,
  filterWhaleZones, getWhaleZones,
  filterOstrichDanger,
  applyCheese, paladinCleanse, whaleCleanse,
  maineCoonFear,
  inheritedPoisonAt, isPoisonedRemoved, isInWhaleZone, placeGeneratedPiece,
  getAntennaPushTargets, isAntennaJump,
} from './rules';
import type { PieceType } from './types';

/** 变身保留毒：同格同主，旧类型 key 的毒搬到新类型 key（免疫子也可带毒） */
function migratePoisonOnTypeChange(
  poison: Record<string, number>,
  player: Player,
  pos: Position,
  fromType: PieceType,
  toType: PieceType,
): void {
  if (fromType === toType) return;
  const oldKey = `${player}_${fromType}_${pos.row}_${pos.col}`;
  const count = poison[oldKey];
  if (!count) return;
  const newKey = `${player}_${toType}_${pos.row}_${pos.col}`;
  poison[newKey] = (poison[newKey] || 0) + count;
  delete poison[oldKey];
}

/** 整盘扫描迁移：K<->G、Q<->O 变身后保留毒 */
function migrateBoardTransformPoison(
  oldBoard: Board,
  newBoard: Board,
  poison: Record<string, number>,
): void {
  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      const before = getPiece(oldBoard, { row, col });
      const after = getPiece(newBoard, { row, col });
      if (!before || !after) continue;
      if (before.owner !== after.owner) continue;
      if (before.type !== after.type) {
        migratePoisonOnTypeChange(poison, before.owner, { row, col }, before.type, after.type);
      }
    }
  }
}

// ============================================================
// 猫娘 ↔ 鸵鸟 同步不变量
// ============================================================

/**
 * 「猫娘依赖鸵鸟」是全局不变量：己方场上有鸵鸟 ⇔ 王是猫娘 G。
 * 鸵鸟一旦消失——被吃、中毒移除、进入英语禁区、被巨鲸清场——猫娘必须立即变回王；
 * 鸵鸟一旦出现——后变身、象升变、星舰部署——王必须立即变为猫娘。
 * 这里按棋盘实际内容结算，不信任任何路径里提前算好的 hasOstrich 标记，
 * 并在 finalizeMove 里统一调用，所有生成/移除路径无需各自记得处理。
 */
export function syncCatgirls(state: GameState): void {
  syncCriticals(state);
}

// K 与 G 互换时仍属于关键子。一次扫描同时完成变身条件与双方存活检查。
function syncCriticals(state: GameState) {
  const alive = { white: false, black: false };
  // 象升变、火箭同归于尽、巨鲸清场和天线推子都可能改变火箭位置。
  const rockets: GameState['rocketPos'] = { white: null, black: null };
  const ostrich = { white: false, black: false };
  const king = { white: false, black: false };
  const catgirl = { white: false, black: false };
  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      const p = state.board[row][col];
      if (!p || typeof p === 'string') continue;
      if (p.type === 'X' && !rockets[p.owner]) rockets[p.owner] = { row, col };
      if (p.type === 'O') ostrich[p.owner] = true;
      if (!CRITICAL_PIECES.includes(p.type)) continue;
      alive[p.owner] = true;
      if (p.type === 'K') king[p.owner] = true;
      if (p.type === 'G') catgirl[p.owner] = true;
    }
  }
  for (const player of ['white', 'black'] as const) {
    const has = ostrich[player];
    state.hasOstrich[player] = has;
    if (!(has ? king[player] : catgirl[player])) continue;
    const before = state.board;
    state.board = has
      ? transformKingToCatgirl(state.board, player)
      : transformCatgirlToKing(state.board, player);
    migrateBoardTransformPoison(before, state.board, state.poison);
  }
  state.rocketPos = rockets;
  return alive;
}

/** 清理毒表里已经不在棋盘上的棋子键（英语/巨鲸/圣骑士/献祭等移除路径共用） */
export function prunePoisonKeys(state: GameState): void {
  // 直接回查稀疏状态表的坐标。再验证完整键，防止留下变身、吃子前的旧标记。
  for (const marks of [state.poison, state.fears]) {
    for (const key of Object.keys(marks)) {
      const [, , r, c] = key.split('_');
      const pos = { row: Number(r), col: Number(c) };
      const piece = state.board[pos.row]?.[pos.col];
      if (!piece || typeof piece === 'string' || pieceKey(piece, pos) !== key) delete marks[key];
    }
  }
}

// ============================================================
// 历史记录快照
// ============================================================

/**
 * 为一次行动生成可精确撤销的历史条目：完整快照棋盘 / 中毒 / 恐惧 / 各类标记 /
 * 棋钟，并记录行动前的走子方、手数、哈希条数——推子、编辑等不切回合的行动
 * 靠这三项才能在撤销时恢复到正确状态（此前撤销固定「换边 + 手数 -1」）。
 */
export function snapshotHistoryEntry(
  state: GameState,
  move: Move,
  extra: Partial<HistoryEntry> = {},
): HistoryEntry {
  return {
    move,
    boardBefore: cloneBoard(state.board),
    poisonBefore: { ...state.poison },
    fearsBefore: { ...state.fears },
    hasOstrichBefore: { ...state.hasOstrich },
    rocketPosBefore: {
      white: state.rocketPos.white ? { ...state.rocketPos.white } : null,
      black: state.rocketPos.black ? { ...state.rocketPos.black } : null,
    },
    decryptionActiveBefore: state.decryptionActive,
    decryptionStepBefore: state.decryptionStep,
    blueCheeseControlBefore: state.blueCheeseControl,
    blueCheeseMouseKeyBefore: state.blueCheeseMouseKey,
    sacrificeCountBefore: { ...state.sacrificeCount },
    clockBefore: { ...state.clock },
    clockAccelStepBefore: { ...state.clockAccelStep },
    clockPoolMsBefore: state.clockPoolMs,
    clockPerMoveMsBefore: state.clockPerMoveMs,
    clockBountyCellsBefore: { ...state.clockBountyCells },
    playerBefore: state.currentPlayer,
    moveCountBefore: state.moveCount,
    hashCountBefore: state.stateHashes.length,
    ...extra,
  };
}

// ============================================================
// 自将军检测：执行某走法后是否己方被将军
// ============================================================

// 英语十字禁区不受中间格影响。试走和正式结算查同样的 8 个位置。
function capturedByEnglish(board: Board, player: Player, to: Position, poison?: Record<string, number>) {
  for (const offset of [-2, -1, 1, 2]) {
    for (const pos of [{ row: to.row + offset, col: to.col }, { row: to.row, col: to.col + offset }]) {
      const p = getPiece(board, pos);
      if (p?.type === 'L' && p.owner !== player && (poison?.[pieceKey(p, pos)] ?? 0) < 4) return true;
    }
  }
  return false;
}

interface MoveContext {
  zones: Set<string>;
  attackers: Position[];
  criticals: Position[];
}

function isKingSafeAfterMove(
  board: Board,
  player: Player,
  from: Position,
  to: Position,
  poisonMap?: Record<string, number>,
  context?: MoveContext,
): boolean {
  const moving = board[from.row][from.col] as Piece;
  const fixed = context && moving.owner === player && !CRITICAL_PIECES.includes(moving.type);
  // 非关键子试走不会移动己方关键子或引入新的敌子。若几何上没有
  // 任何潜在攻击者，走完后也不会出现新的攻击线。
  if (fixed && !context.attackers.length) return !!context.criticals.length;
  // 试走只改两个格，不需要为每个候选复制整盘棋子。
  const simBoard = board.slice();
  simBoard[from.row] = board[from.row].slice();
  if (from.row !== to.row) simBoard[to.row] = board[to.row].slice();
  const piece = moving;
  simBoard[to.row][to.col] = piece;
  simBoard[from.row][from.col] = null;

  // 模拟巨鲸（H）的前缘清场。whaleCleanse 在 executeMove 里是走完之后才
  // 结算的，而本函数是合法性判定的前置模拟——不在这里一并模拟的话，
  // 国王可以「合法地」停在敌方巨鲸正前方 1 格，随后被清场白白吃掉。
  // 巨鲸开局即在场（data/chess.ts），所以这条路径是可达的。
  const safeBoard = piece.type === 'H' ? whaleCleanse(simBoard, player, from, to) : simBoard;

  if (ENGLISH_VULNERABLE.includes(piece.type) && capturedByEnglish(safeBoard, player, to, poisonMap)) {
    safeBoard[to.row][to.col] = null;
  }

  // 己方非关键子普通试走不会移动敌子。只需复核几何上可攻击原关键格的
  // 敌子，仍在试走后的棋盘上逐一检查炮架、阻挡、毒层与清场。
  if (fixed) {
    if (!context.criticals.length) return false;
    for (const pos of context.attackers) {
      const enemy = getPiece(safeBoard, pos);
      if (enemy && enemy.owner !== player && attacksCritical(safeBoard, pos, enemy, context.criticals, poisonMap)) return false;
    }
    return true;
  }
  return !isCheck(safeBoard, player, poisonMap);
}

// ============================================================
// 获取某格子的所有合法走法（用于玩家交互）
// ============================================================

type MoveMode = 'all' | 'first' | 'tactical';

/** 限同一局面一次批量枚举，局面变化后重新构造；不跨回合缓存。 */
export function legalMoveBatch(state: GameState) {
  const { board, currentPlayer } = state;
  const criticals = findCriticalPieces(board, currentPlayer);
  const attackers: Position[] = [];
  for (const { pos, piece } of findAllPieces(board, opponent(currentPlayer))) {
    if (UNBLOCKABLE.includes(piece.type)) continue;
    if (criticals.some(p => canReachCritical(piece.type, Math.abs(pos.row - p.row), Math.abs(pos.col - p.col)))) {
      attackers.push(pos);
    }
  }
  const context = { criticals, attackers, zones: getWhaleZones(board) };
  return (pos: Position, mode: MoveMode = 'all') => legalMoves(state, pos, mode, context);
}

export function getLegalMoves(state: GameState, pos: Position, mode: MoveMode = 'all') {
  return legalMoves(state, pos, mode);
}

function legalMoves(
  state: GameState,
  pos: Position,
  mode: MoveMode,
  context?: MoveContext,
): { to: Position; isCapture: boolean }[] {
  const { board, currentPlayer, poison, fears } = state;
  const piece = getPiece(board, pos);
  if (!piece) return [];

  // 蓝奶酪控制：对手可操作被控制的老鼠
  const isBlueCheeseMouse = piece.type === 'M' && state.blueCheeseControl === currentPlayer && state.blueCheeseMouseKey !== null && state.blueCheeseMouseKey === pieceKey(piece, pos) && piece.owner !== currentPlayer;
  if (!isBlueCheeseMouse && piece.owner !== currentPlayer) return [];

  if (piece.type === 'X') return []; // 火箭不可主动移动

  const key = pieceKey(piece, pos);
  const poisonCount = poison[key] || 0;

  // 检查中毒是否导致被移除
  if (isPoisonedRemoved(piece, poisonCount)) return [];

  // 老鼠恐惧：被恐惧的老鼠无法移动
  if (piece.type === 'M' && (fears[key] || 0) > 0) return [];

  // 蓝奶酪：原主人不能操作被控制的老鼠
  if (piece.type === 'M' && piece.owner === currentPlayer && state.blueCheeseMouseKey === key && state.blueCheeseControl === opponent(currentPlayer)) {
    return [];
  }

  let moves = getRawMoves(board, pos, piece, poisonCount);

  // 交换延伸只需吃子和升变。巨鲸与圣骑士也能在空格落子时清场。
  if (mode === 'tactical' && piece.type !== 'H' && piece.type !== 'J') {
    moves = moves.filter(m => m.isCapture || pawnMustPromote(piece, m.to) || elephantMustPromote(piece, m.to)
      || skeletonMustPromote(piece, m.to) || antiSkeletonMustPromote(piece, m.to));
  }
  if (!moves.length) return [];

  // 鸵鸟过滤：不可入敌方攻击范围
  if (piece.type === 'O') {
    moves = filterOstrichDanger(board, currentPlayer, moves, poison);
  }

  // 巨鲸排斥：不可进入巨鲸周围8格（含己方和敌方）
  moves = filterWhaleZones(board, currentPlayer, moves, piece.type, context?.zones);

  // 过滤自将军
  const safe = (m: { to: Position }) => isKingSafeAfterMove(board, currentPlayer, pos, m.to, poison, context);
  if (mode !== 'first') return moves.filter(safe);
  const first = moves.find(safe);
  return first ? [first] : [];
}

// ============================================================
// 将军检测
// ============================================================

export function isCheck(board: Board, player: Player, poisonMap?: Record<string, number>): boolean {
  const criticals = findCriticalPieces(board, player);
  if (!criticals.length) return true;
  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      const piece = board[row][col];
      if (!piece || typeof piece === 'string' || piece.owner === player || UNBLOCKABLE.includes(piece.type)) continue;
      if (attacksCritical(board, { row, col }, piece, criticals, poisonMap)) return true;
    }
  }
  return false;
}

// ============================================================
// 将死 / 逼和 / 无合法走法检测
// ============================================================

// 蓝奶酪允许临时操纵对方的老鼠。判无棋可走和 AI 搜索必须与选子入口一致。
export function controllablePieces(state: GameState) {
  const pieces = findAllPieces(state.board, state.currentPlayer);
  if (state.blueCheeseControl === state.currentPlayer && state.blueCheeseMouseKey) {
    const mouse = findAllPieces(state.board, opponent(state.currentPlayer))
      .find(({ piece, pos }) => piece.type === 'M' && pieceKey(piece, pos) === state.blueCheeseMouseKey);
    if (mouse) pieces.push(mouse);
  }
  return pieces;
}

/** 检查玩家是否没有任何合法走法 */
export function hasNoLegalMoves(state: GameState, player: Player): boolean {
  const turn = player === state.currentPlayer ? state : { ...state, currentPlayer: player };
  // 终局判定通常试一枚棋子就能返回。避免提前分配全军及所有坐标；
  // 蓝奶酪临时受控子仍由 getLegalMoves 检查身份、归属和恐惧。
  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      const p = turn.board[row][col];
      if (!p || typeof p === 'string' || (p.owner !== player &&
          !(p.type === 'M' && turn.blueCheeseControl === player && turn.blueCheeseMouseKey))) continue;
      if (getLegalMoves(turn, { row, col }, 'first').length) return false;
    }
  }
  return true;
}

/** 将死：无合法走法 + 被将军 */
export function isCheckmate(state: GameState, player: Player): boolean {
  return hasNoLegalMoves(state, player) && isCheck(state.board, player, state.poison);
}

/** 逼和：无合法走法 + 未被将军 */
export function isStalemate(state: GameState, player: Player): boolean {
  return hasNoLegalMoves(state, player) && !isCheck(state.board, player, state.poison);
}

/**
 * 终局检测 + 三次重复 → 封装函数
 * 供 executeMove 中正常走子/女巫技能共用；棋盘编辑（editor.ts）也走这里结算。
 * 顺序：先按棋盘实际内容结算猫娘↔鸵鸟，再清理毒/恐惧表，再做终局与重复判定。
 */
export function finalizeMove(newState: GameState, oldState: GameState): GameState {
  // 猫娘依赖鸵鸟：任何路径（吃子/毒/英语/巨鲸/部署/升变/编辑）结算完都以此为准
  newState.hasOstrich = { ...newState.hasOstrich };
  const alive = syncCriticals(newState);
  // A seventh dose on a catgirl ends the game, even alongside an astronaut.
  // Resolve after K→G so latent poison, inherited poison and edits agree.
  // Only copy an affected row. Search and editor snapshots can share rows.
  for (const key of Object.keys(newState.poison)) {
    if (newState.poison[key] < 7 || !key.includes('_G_')) continue;
    const [, , r, c] = key.split('_');
    const pos = { row:Number(r), col:Number(c) };
    const cat = getPiece(newState.board, pos);
    if (cat?.type !== 'G' || pieceKey(cat,pos) !== key || !isPoisonedRemoved(cat,newState.poison[key])) continue;
    newState.board = newState.board.slice();
    newState.board[pos.row] = newState.board[pos.row].slice();
    newState.board[pos.row][pos.col] = null;
    alive[cat.owner] = false;
    // The entry belongs to this action. Search creates no history. Undo
    // removes the explanation with the action and replay recreates it.
    if (newState.history.length > oldState.history.length) {
      newState.history[newState.history.length - 1].catgirlPoisonLoss = cat.owner;
    }
  }
  prunePoisonKeys(newState);
  // 吃王即赢（含巨鲸清除吃掉王）：谁先让对方无关键子（K/G），谁直接赢
  if (!alive.white && !alive.black) {
    newState.phase = 'draw';
  } else if (!alive.white) {
    newState.phase = 'black_wins';
  } else if (!alive.black) {
    newState.phase = 'white_wins';
  }
  if (newState.phase !== 'playing') {
    // 已终局仍记哈希后返回
    const prevHashes = oldState.stateHashes || [];
    const hash = computeStateHash(newState);
    newState.stateHashes = [...prevHashes, hash];
    return newState;
  }
  const nextPlayer = newState.currentPlayer;
  // 只查一次是否有合法应手。破译期间无法行动一律逼和。
  if (hasNoLegalMoves(newState, nextPlayer)) {
    newState.phase = !newState.decryptionActive && isCheck(newState.board, nextPlayer, newState.poison)
      ? (nextPlayer === 'white' ? 'black_wins' : 'white_wins')
      : 'draw';
  }

  // 三次重复局面检测
  const prevHashes = oldState.stateHashes || [];
  const hash = computeStateHash(newState);
  newState.stateHashes = [...prevHashes, hash];
  let hashCount = 0;
  for (const h of newState.stateHashes) {
    if (h === hash) hashCount++;
  }
  if (hashCount >= 3 && newState.phase === 'playing') {
    newState.phase = 'draw';
  }

  // 回合上限：走满 maxRounds 回合（白+黑=1回合，即 moveCount >= maxRounds*2）后自动和棋
  // 胜负优先：仅在仍为 playing 时判和，终局/将死/逼和/三次重复优先
  if (newState.phase === 'playing' && newState.maxRoundsEnabled) {
    const limit = Math.max(1, Math.floor(newState.maxRounds));
    if (newState.moveCount >= limit * 2) {
      newState.phase = 'draw';
    }
  }

  return newState;
}

// ============================================================
// 执行走法
// ============================================================

// 只有消耗一次行动的操作走这里。天线免费推子和棋盘编辑只结算棋面，
// 不得重复换边、递减恐惧、发放加时或推进破译。
function finishAction(newState: GameState, state: GameState, skill = false): GameState {
  const { currentPlayer } = state;
  // ---- 切换回合 & 破译步骤推进 ----
  // 玩家操作顺序：1 破译 → 2 对手 → 4 对手 → 3 破译者；判定口径视作 1→2→3→4。
  // 破译发动后交给对手；对手连续完成第二、第四行动后，才交给破译者执行第三行动。
  if (newState.decryptionActive) {
    if (newState.decryptionStep === 1) {
      newState.decryptionStep = 2;
      newState.currentPlayer = opponent(currentPlayer);
    } else if (newState.decryptionStep === 2) {
      newState.decryptionStep = 4;
      // 保持 currentPlayer 不变：对手继续做第四行动
    } else if (newState.decryptionStep === 4) {
      newState.decryptionStep = 3;
      newState.currentPlayer = opponent(currentPlayer);
    } else {
      // 破译者的第三行动完成，破译结束，恢复正常轮转
      newState.decryptionActive = false;
      newState.decryptionStep = 0;
      newState.currentPlayer = opponent(currentPlayer);
    }
  } else {
    newState.currentPlayer = opponent(currentPlayer);
  }
  newState.moveCount++;

  // ---- 蓝奶酪控制过期（即使破译令同一方连续行动也只生效一次） ----
  if (newState.blueCheeseControl === opponent(newState.currentPlayer) ||
      (state.blueCheeseControl === currentPlayer && newState.blueCheeseControl === currentPlayer)) {
    newState.blueCheeseControl = null;
    newState.blueCheeseMouseKey = null;
  }

  // ---- 恐惧计时器 ----
  const newFears: Record<string, number> = {};
  for (const [k, v] of Object.entries(newState.fears)) {
    if (v > 1) newFears[k] = v - 1;
  }
  newState.fears = newFears;

  const result = finalizeMove(newState, state);
  // 普通走子已经过 getLegalMoves，原地施法则必须按施法后的真实棋面应将。
  // K→G can expose a seventh latent dose. Removing that last critical
  // piece is already a terminal loss, not an illegal self-check to roll back.
  if (skill && isCheck(result.board, currentPlayer, result.poison)) {
    const fatal = result.phase === opponent(currentPlayer) + '_wins' &&
      findCriticalPieces(result.board,currentPlayer).length === 0;
    if (!fatal) return state;
  }
  return result;
}

export function executeMove(state: GameState, move: Move, mode: 'play' | 'search' = 'play'): GameState {
  if (state.phase !== 'playing') return state;
  const record = mode === 'play';
  if (move.throwAfterJump) {
    const { throwAfterJump, ...jump } = move;
    const antenna = getPiece(state.board, jump.from);
    if (antenna?.type !== 'A' || antenna.owner !== state.currentPlayer ||
        !isAntennaJump(jump.from, jump.to) || jump.isDecryption || jump.promoteTo ||
        !getLegalMoves(state, jump.from).some(({ to }) => to.row === jump.to.row && to.col === jump.to.col)) return state;
    const after = executeMove(state, jump, mode);
    if (after === state) return state;
    // Reject the whole plan if landing removed the antenna, ended the game or
    // changed its powers. Neither an invalid push nor a stale reply costs a turn.
    const pushed = executeAntennaPush(after, jump.to, throwAfterJump.from, throwAfterJump.to, mode);
    return pushed ?? state;
  }
  const { board, currentPlayer } = state;
  const { from, to } = move;

  let newState: GameState = {
    ...state,
    board: record ? cloneBoard(board) : board.map(row => row.slice()),
    poison: { ...state.poison },
    fears: { ...state.fears },
    history: record ? [...state.history] : [],
  };

  const player = currentPlayer;

  // ---- 特殊行动：破译 ----
  // 必须排在 getPiece 之前。破译没有「起点格子」，store 传入的 from/to 是占位的
  // {-1,-1}；一旦先做取子守卫，getPiece 会落空并直接 return state，整个
  // decryptionStep 1→2→3 的状态机将永远无法启动（按钮还在、状态还在推进代码里，
  // 但执行不到）。破译不依赖 piece/key，所以提前返回是安全的。
  if (move.isDecryption) {
    if (state.decryptionActive || !canDecrypt(board, currentPlayer, state.poison)) return state;
    newState.decryptionActive = true;
    // 本步占用行动 1，统一由 finishAction 切到 2。
    newState.decryptionStep = 1;
    newState.clock = { ...state.clock };
    newState.clockAccelStep = { ...state.clockAccelStep };
    newState.clockPoolMs = state.clockPoolMs;
    newState.clockPerMoveMs = state.clockPerMoveMs;
    newState.clockBountyCells = { ...state.clockBountyCells };
    if (record) newState.history.push(snapshotHistoryEntry(state, move));
    // 破译也要过终局判定（重复局面/将死），与女巫/变身分支一致
    return finishAction(newState, state, true);
  }

  const piece = getPiece(board, from);
  if (!piece) return state;

  const key = pieceKey(piece, from);

  // 棋谱、AI、手动点击共用相同的技能限制，不能由错误的标记退化成普通走子。
  if ((move.isQueenToOstrich && piece.type !== 'Q') ||
      (move.isOstrichToQueen && piece.type !== 'O') ||
      (move.isSpacemanToStarship && (piece.type !== 'U' || !canSynthesizeStarship(board, player))) ||
      (move.isStarshipDeploy && (piece.type !== 'S' || !move.starshipDeployType))) return state;
  if ((move.isQueenToOstrich || move.isOstrichToQueen || move.isSpacemanToStarship || move.isStarshipDeploy) &&
      (piece.owner !== player || (!move.isStarshipDeploy && !posEq(from, to)))) return state;

  // ---- 女巫技能 ----
  if (move.isWitchSkill) {
    if ((piece.type !== 'W' && piece.type !== 'IW') || piece.owner !== player || !posEq(from, to)) return state;
    if (move.isWitchSkill !== 'self_destruct' &&
        (!move.witchSkillTarget || chebyshev(from, move.witchSkillTarget) !== 1)) return state;
    // 保存献祭次数用于历史
    newState.sacrificeCount = { ...state.sacrificeCount };

    if (move.isWitchSkill === 'sacrifice' && move.witchSkillTarget) {
      // 献祭：移除己方 Z 或 IZ，献祭次数 +1
      const target = move.witchSkillTarget;
      const targetPiece = getPiece(newState.board, target);
      if (!targetPiece || targetPiece.owner !== player) return state;
      if (targetPiece.type !== 'Z' && targetPiece.type !== 'IZ') return state;
      newState.board[target.row][target.col] = null;
      const targetKey = pieceKey(targetPiece, target);
      if (newState.poison[targetKey] !== undefined) delete newState.poison[targetKey];
      newState.sacrificeCount[player] = (state.sacrificeCount[player] || 0) + 1;
    } else if (move.isWitchSkill === 'poison' && move.witchSkillTarget) {
      // 下毒也是生成：引擎直接拒绝巨鲸周围 8 格，不能只依赖 UI 拦截。
      const target = move.witchSkillTarget;
      if (!isEmpty(newState.board, target) || isInWhaleZone(newState.board, target)) return state;
      newState.board[target.row][target.col] = 'poison';
    } else if (move.isWitchSkill === 'self_destruct') {
      // 自爆的三个出生格都受巨鲸禁区约束；新生 Z/IZ 到底线会立即升变。
      const spawnType: PieceType = piece.type === 'W' ? 'Z' : 'IZ';
      newState.board[from.row][from.col] = null;
      const witchKey = pieceKey(piece, from);
      if (newState.poison[witchKey] !== undefined) delete newState.poison[witchKey];
      placeGeneratedPiece(newState.board, from, { type: spawnType, owner: player });
      const leftPos = { row: from.row, col: from.col - 1 };
      const rightPos = { row: from.row, col: from.col + 1 };
      placeGeneratedPiece(newState.board, leftPos, { type: spawnType, owner: player });
      placeGeneratedPiece(newState.board, rightPos, { type: spawnType, owner: player });
    } else if (move.isWitchSkill === 'make_cheese' && move.witchSkillTarget) {
      // 制作奶酪同样是生成物，不能落在巨鲸周围 8 格。
      const target = move.witchSkillTarget;
      if (!isEmpty(newState.board, target) || isInWhaleZone(newState.board, target)) return state;
      const cheeseType = move.cheeseType || 'CY';
      if (!CHEESE_TYPES.includes(cheeseType)) return state;
      // 橙/黑/变形奶酪都消耗一次献祭；次数不足时引擎也必须拒绝，不能只靠 UI。
      if ((cheeseType === 'CO' || cheeseType === 'CK' || cheeseType === 'CM') && (state.sacrificeCount[player] || 0) <= 0) return state;
      newState.board[target.row][target.col] = cheeseType;
      if (cheeseType === 'CO' || cheeseType === 'CK' || cheeseType === 'CM') {
        newState.sacrificeCount[player] = (state.sacrificeCount[player] || 0) - 1;
      }
    } else return state;
    // 女巫技能不移动位置，结束当前回合

    // 记录历史
    if (record) newState.history.push(snapshotHistoryEntry(state, move));
    // 检测终局
    return finishAction(newState, state, true);
  }

  // ---- 后变鸵鸟 ----
  if (move.isQueenToOstrich && piece.type === 'Q') {
    newState.board[from.row][from.col] = { type: 'O', owner: player };
    // Q->O 变身保留毒（免疫子也可带毒）
    migratePoisonOnTypeChange(newState.poison, player, from, 'Q', 'O');
    if (record) newState.history.push(snapshotHistoryEntry(state, move));
    // 猫娘规则（王→猫娘）由 finalizeMove 的 syncCatgirls 统一结算
    return finishAction(newState, state, true);
  }

  // ---- 鸵鸟变回后 ----
  if (move.isOstrichToQueen && piece.type === 'O') {
    newState.board[from.row][from.col] = { type: 'Q', owner: player };
    migratePoisonOnTypeChange(newState.poison, player, from, 'O', 'Q');
    // 猫娘同步变回王由 finalizeMove 的 syncCatgirls 统一结算（保留毒）
    if (record) newState.history.push(snapshotHistoryEntry(state, move));
    return finishAction(newState, state, true);
  }

  // ---- 星舰部署（不移动星舰，在 9×9 内生成非关键棋子） ----
  if (move.isStarshipDeploy && piece.type === 'S' && move.starshipDeployType) {
    const forbidden: PieceType[] = ['K', 'G', 'U', 'S', 'X', 'RB'];
    const inRange = Math.abs(to.row - from.row) <= 4 && Math.abs(to.col - from.col) <= 4;
    if (forbidden.includes(move.starshipDeployType) || !inRange) return state;
    if (!placeGeneratedPiece(newState.board, to, { type: move.starshipDeployType, owner: player })) return state;
    if (record) newState.history.push(snapshotHistoryEntry(state, move));
    return finishAction(newState, state, true);
  }

  // ---- 太空人合成星舰（保留毒：免疫子也可带毒） ----
  if (move.isSpacemanToStarship && piece.type === 'U') {
    newState.board[from.row][from.col] = { type: 'S', owner: player };
    migratePoisonOnTypeChange(newState.poison, player, from, 'U', 'S');
    if (record) newState.history.push(snapshotHistoryEntry(state, move));
    return finishAction(newState, state, true);
  }

  // ---- 升变检查（检查目标位置是否在底线） ----
  const needsPromotion =
    (pawnMustPromote(piece, to) || elephantMustPromote(piece, to) ||
     skeletonMustPromote(piece, to) || antiSkeletonMustPromote(piece, to));

  if (move.promoteTo) {
    const allowed = pawnMustPromote(piece, to) ? PAWN_PROMOTIONS.includes(move.promoteTo)
      : elephantMustPromote(piece, to) ? ELEPHANT_PROMOTIONS.includes(move.promoteTo)
      : skeletonMustPromote(piece, to) ? move.promoteTo === 'IW'
      : antiSkeletonMustPromote(piece, to) && move.promoteTo === 'W';
    if (!allowed) return state;
  }

  // ---- 保存旧位置的中毒次数（移动后转移） ----
  const oldPoisonCount = newState.poison[key] || 0;

  // ---- 执行走子 ----
  const captured = getPiece(newState.board, to);

  const inheritedPoison = inheritedPoisonAt(captured, to, state.poison);

  newState.board[to.row][to.col] = piece;
  newState.board[from.row][from.col] = null;

  // 转移中毒次数到新位置（免疫子也可带毒，一并搬运）
  const newKey = pieceKey(piece, to);
  const totalTransferred = oldPoisonCount + inheritedPoison;
  if (totalTransferred > 0) {
    newState.poison[newKey] = (newState.poison[newKey] || 0) + totalTransferred;
    delete newState.poison[key];
  }
  // 关键：被吃掉的棋子，其毒层必须从毒表中移除。
  // 此前只删除移动方自己的 key，被吃方的 key 留在 poison 里；之后任何
  // 同类型棋子落到同一格，都会读到这叠「借来的」毒层。capture 分支
  // （火箭那处）有清理，普通吃子没有，这里补齐。
  if (captured) {
    const capturedKey = pieceKey(captured, to);
    if (capturedKey !== newKey && newState.poison[capturedKey] !== undefined) {
      delete newState.poison[capturedKey];
    }
  }
  if (oldPoisonCount === 0 && key in newState.poison) {
    // 免疫子带 0 也要搬 key，避免旧 key 残留
    delete newState.poison[key];
  }
  // 蓝奶酪被控老鼠移动后，控制键跟到新位置（否则一动就失配）
  if (state.blueCheeseMouseKey !== null && state.blueCheeseMouseKey === key) {
    newState.blueCheeseMouseKey = newKey;
  }

  // ---- 处理升变（E→E 时不重复转移中毒，避免同键删除） ----
  if (needsPromotion && move.promoteTo) {
    newState.board[to.row][to.col] = { type: move.promoteTo, owner: player };
    // 升变后更新 key 引用
    const promoKey = pieceKey({ type: move.promoteTo, owner: player }, to);
    if (newState.poison[newKey] && promoKey !== newKey) {
      newState.poison[promoKey] = newState.poison[newKey];
      delete newState.poison[newKey];
    }
  } else if (skeletonMustPromote(piece, to)) {
    // 骷髅兵到对方底线必须升变为反女巫
    newState.board[to.row][to.col] = { type: 'IW', owner: player };
    const promoKey = pieceKey({ type: 'IW', owner: player }, to);
    if (newState.poison[newKey]) {
      newState.poison[promoKey] = newState.poison[newKey];
      delete newState.poison[newKey];
    }
  } else if (antiSkeletonMustPromote(piece, to)) {
    // 反骷髅兵到己方底线必须升变为女巫
    newState.board[to.row][to.col] = { type: 'W', owner: player };
    const promoKey = pieceKey({ type: 'W', owner: player }, to);
    if (newState.poison[newKey]) {
      newState.poison[promoKey] = newState.poison[newKey];
      delete newState.poison[newKey];
    }
  }

  // ---- 火箭被吃同归于尽（王吃己方火箭除外→合成太空人） ----
  const movedPiece = getPiece(newState.board, to);
  if (captured && captured.type === 'X') {
    const isKingOwnRocket = movedPiece && movedPiece.type === 'K' && captured.owner === player;
    if (isKingOwnRocket) {
      // 王吃己方火箭 → 合成太空人（保留毒）
      newState.board[to.row][to.col] = { type: 'U', owner: player };
      migratePoisonOnTypeChange(newState.poison, player, to, 'K', 'U');
      newState.rocketPos = { ...state.rocketPos, [player]: null };
    } else {
      // 任意其他棋子吃火箭 → 吃子方一并被移除（同归于尽）
      newState.board[to.row][to.col] = null;
      // 清理中毒标记
      const deadKey = movedPiece ? pieceKey(movedPiece, to) : null;
      if (deadKey && newState.poison[deadKey]) delete newState.poison[deadKey];
      // 清空被吃火箭方的 rocketPos（己方或敌方）
      newState.rocketPos = { ...state.rocketPos, [captured.owner]: null };
    }
  }

  // ---- 后 Q 变鸵鸟 O 的触发（在移动前选择） ----
  // 此功能需要 UI 交互支持，通过 move 中的特殊标记实现
  // 简化处理：在 UI 中提供按钮

  // 猫娘↔鸵鸟同步已移至 finalizeMove（syncCatgirls）：
  // 必须等毒/英语/巨鲸等所有移除效果结算完再判定鸵鸟是否还在，
  // 否则鸵鸟因这些效果消失时猫娘会残留。

  // ---- 处理踏中毒药 / 变形奶酪 ----
  const beforeCell = board[to.row][to.col];
  let finalPiece = getPiece(newState.board, to);

  // 变形奶酪：M↔RB，奶酪被消耗；其他棋子只会把奶酪踩坏。
  // 中毒按棋子键迁移，层数和后续阶梯完全继承，不能借变形清毒。
  if (finalPiece && beforeCell === 'CM' && (finalPiece.type === 'M' || finalPiece.type === 'RB')) {
    const fromType = finalPiece.type;
    const toType: PieceType = fromType === 'M' ? 'RB' : 'M';
    newState.board[to.row][to.col] = { type: toType, owner: player };
    migratePoisonOnTypeChange(newState.poison, player, to, fromType, toType);

    // 兔子不受缅因猫恐惧，也不再是蓝奶酪可操纵的老鼠。
    const oldFearKey = pieceKey(finalPiece, to);
    delete newState.fears[oldFearKey];
    if (fromType === 'M' && newState.blueCheeseMouseKey === oldFearKey) {
      newState.blueCheeseMouseKey = null;
      newState.blueCheeseControl = null;
    }
    finalPiece = getPiece(newState.board, to);
  }

  if (finalPiece && beforeCell === 'poison') {
    const fKey = pieceKey(finalPiece, to);
    newState.poison[fKey] = (newState.poison[fKey] || 0) + 1;
  }

  // ---- 处理普通奶酪（兔子按“其他棋子”处理，踩坏但不触发老鼠效果） ----
  if (finalPiece && finalPiece.type === 'M' && beforeCell !== 'CM') {
    if (typeof beforeCell === 'string' && beforeCell.startsWith('C')) {
      newState = applyCheese(newState, to, beforeCell as 'CY' | 'CO' | 'CB' | 'CP' | 'CK', player, finalPiece);
    }
  }

  // ---- 中毒后棋子移除检查 ----
  let fatalCatDose = false;
  if (finalPiece) {
    const fKey = pieceKey(finalPiece, to);
    const pCount = newState.poison[fKey] || 0;
    // A fatal Catgirl must still be present when finalizeMove awards the
    // loss, even if her destination is also an enemy English zone.
    fatalCatDose = finalPiece.type === 'G' && isPoisonedRemoved(finalPiece, pCount);
    if (!fatalCatDose && isPoisonedRemoved(finalPiece, pCount)) {
      newState.board[to.row][to.col] = null;
      delete newState.poison[fKey];
    }
  }

  // ---- 巨鲸移动后清除前缘3格中的敌方棋子 ----
  if (finalPiece && finalPiece.type === 'H') {
    newState.board = whaleCleanse(newState.board, player, from, to);
  }

  // ---- 圣骑士移动后清除 ----
  if (finalPiece && finalPiece.type === 'J') {
    newState.board = paladinCleanse(newState.board, player, to);
  }

  // ---- 缅因猫移动后恐惧射线（中毒≥4 失去技能） ----
  if (finalPiece && finalPiece.type === 'Y') {
    const yKey = pieceKey(finalPiece, to);
    const yPoison = newState.poison[yKey] || 0;
    if (yPoison < 4) {
      newState.fears = maineCoonFear(newState.board, player, to, newState.fears);
    }
  }

  if (finalPiece && !fatalCatDose && ENGLISH_VULNERABLE.includes(finalPiece.type) &&
      capturedByEnglish(newState.board, player, to, newState.poison)) {
    newState.board[to.row][to.col] = null;
  }

  // ---- 记录历史 ----
  if (record) newState.history.push(snapshotHistoryEntry(state, move, {
    captured: captured && typeof captured === 'object' ? { ...(captured as Piece) } : undefined,
  }));

  return finishAction(newState, state);
}

// ============================================================
// 天线推子（免费附加行动：记历史、可撤销、不切换回合）
// ============================================================

/**
 * 天线跳跃后把相邻一枚棋子丢到天线正对面。
 * 由 getAntennaPushTargets 做几何与巨鲸禁区校验；带毒一起搬；被控老鼠键跟随；
 * 判吃王胜负沿用 finalizeMove（含猫娘同步 / 将死 / 重复局面）。
 * 返回 null 表示该推子不合法，状态不变。
 */
export function executeAntennaPush(
  state: GameState,
  antenna: Position,
  from: Position,
  to: Position,
  mode: 'play' | 'search' = 'play',
): GameState | null {
  if (state.phase !== 'playing') return null;
  if (mode === 'play') {
    const last = state.history.at(-1);
    if (!last || last.move.isAntennaPush || last.move.isEdit ||
        last.move.to.row !== antenna.row || last.move.to.col !== antenna.col ||
        !isAntennaJump(last.move.from, antenna) || getPiece(last.boardBefore, last.move.from)?.type !== 'A') return null;
  }
  const piece = getPiece(state.board, from);
  if (!piece) return null;
  const legal = getAntennaPushTargets(state.board, antenna, state.poison)
    .some(t => t.from.row === from.row && t.from.col === from.col && t.to.row === to.row && t.to.col === to.col);
  if (!legal) return null;

  const newState: GameState = {
    ...state,
    board: cloneBoard(state.board),
    poison: { ...state.poison },
    fears: { ...state.fears },
    history: [...state.history],
  };
  newState.board[to.row][to.col] = piece;
  newState.board[from.row][from.col] = null;

  const oldKey = pieceKey(piece, from);
  const newKey = pieceKey(piece, to);
  if (newState.poison[oldKey]) {
    newState.poison[newKey] = (newState.poison[newKey] || 0) + newState.poison[oldKey];
    delete newState.poison[oldKey];
  }
  if (oldKey in newState.fears) {
    newState.fears[newKey] = newState.fears[oldKey];
    delete newState.fears[oldKey];
  }
  if (newState.blueCheeseMouseKey !== null && newState.blueCheeseMouseKey === oldKey) {
    newState.blueCheeseMouseKey = newKey;
  }

  if (mode === 'play') {
    const move: Move = { from, to, isAntennaPush: true, antennaPos: antenna };
    newState.history.push(snapshotHistoryEntry(state, move));
  }
  const result = finalizeMove(newState, state);
  const owner = getPiece(state.board, antenna)!.owner;
  return isCheck(result.board, owner, result.poison) ? null : result;
}

// ============================================================
// 撤销走法
// ============================================================

/**
 * 撤销一条历史记录。走子方 / 手数 / 哈希条数都按条目里记录的「行动前」值恢复，
 * 推子、编辑这类不切回合的行动才能撤回到正确状态。
 */
export function undoMove(state: GameState): GameState | null {
  if (state.history.length === 0) return null;

  const lastEntry = state.history[state.history.length - 1];
  const newHistory = state.history.slice(0, -1);

  const hashCut = lastEntry.hashCountBefore ?? Math.max(0, (state.stateHashes || []).length - 1);
  const prevHashes = (state.stateHashes || []).slice(0, hashCut);

  return {
    ...state,
    board: cloneBoard(lastEntry.boardBefore),
    currentPlayer: lastEntry.playerBefore ?? opponent(state.currentPlayer),
    phase: 'playing',
    moveCount: lastEntry.moveCountBefore ?? Math.max(0, state.moveCount - 1),
    poison: lastEntry.poisonBefore ? { ...lastEntry.poisonBefore } : { ...state.poison },
    fears: lastEntry.fearsBefore ? { ...lastEntry.fearsBefore } : { ...state.fears },
    history: newHistory,
    hasOstrich: lastEntry.hasOstrichBefore ? { ...lastEntry.hasOstrichBefore } : { ...state.hasOstrich },
    rocketPos: lastEntry.rocketPosBefore
      ? { white: lastEntry.rocketPosBefore.white ? { ...lastEntry.rocketPosBefore.white } : null, black: lastEntry.rocketPosBefore.black ? { ...lastEntry.rocketPosBefore.black } : null }
      : { ...state.rocketPos },
    decryptionActive: lastEntry.decryptionActiveBefore ?? state.decryptionActive,
    decryptionStep: lastEntry.decryptionStepBefore ?? state.decryptionStep,
    blueCheeseControl: lastEntry.blueCheeseControlBefore ?? null,
    blueCheeseMouseKey: lastEntry.blueCheeseMouseKeyBefore ?? null,
    sacrificeCount: lastEntry.sacrificeCountBefore
      ? { white: lastEntry.sacrificeCountBefore.white, black: lastEntry.sacrificeCountBefore.black }
      : { white: 0, black: 0 },
    stateHashes: prevHashes,
    // 棋钟恢复
    clock: lastEntry.clockBefore
      ? { white: lastEntry.clockBefore.white, black: lastEntry.clockBefore.black }
      : { white: 0, black: 0 },
    clockAccelStep: lastEntry.clockAccelStepBefore
      ? { white: lastEntry.clockAccelStepBefore.white, black: lastEntry.clockAccelStepBefore.black }
      : { white: 0, black: 0 },
    clockPoolMs: lastEntry.clockPoolMsBefore ?? 0,
    clockPerMoveMs: lastEntry.clockPerMoveMsBefore ?? 0,
    clockBountyCells: lastEntry.clockBountyCellsBefore ? { ...lastEntry.clockBountyCellsBefore } : {},
  };
}
