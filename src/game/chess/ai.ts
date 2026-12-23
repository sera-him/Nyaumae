// ============================================================
// 复合象棋 — 多档 AI
// ------------------------------------------------------------
// 目标不是做出锦标赛引擎，而是让五档难度“像五个不同水平的对手”：
//   1 新手：会走，但经常漏看吃子和威胁；
//   2 简单：一手贪吃，能抓明显机会；
//   3 普通：会避开白送，开始保护关键棋子；
//   4 困难：会预判你的一步回应，主动做交换；
//   5 专家：会算两步并惩罚失误，但仍保留正常的可战胜性。
//
// 搜索使用轻量棋盘模拟，不调用 executeMove（后者每一步都会做终局判定，
// 对浏览器里的 AI 来说太慢）。最终选出的走法仍交给正式引擎执行。
// ============================================================

import {
  cloneBoard,
  findAllPieces,
  getPiece,
  opponent,
  pieceKey,
} from './board';
import { getLegalMoves } from './engine';
import {
  ELEPHANT_PROMOTIONS,
  PAWN_PROMOTIONS,
  elephantMustPromote,
  isPoisonedRemoved,
  pawnMustPromote,
} from './rules';
import type { Board, GameState, Move, Piece, PieceType, Player, Position } from './types';
import {
  aiMistakeChance,
  chooseScoredIndex,
  normalizeAiDifficulty,
  type AiDifficultyLevel,
} from '../ai/difficulty';
import {
  CHESS_MATE_SCORE,
  chessPieceValueAtMoveCount,
} from './values';

const CRITICAL: PieceType[] = ['K', 'G', 'U', 'S'];
const CENTER = 5.5;
const WIN_SCORE = CHESS_MATE_SCORE;
/** 新分值约为旧表的 10 倍，位置分和“几乎一样好”的阈值同步放大。 */
const POSITION_SCALE = 10;

function isCritical(type: PieceType): boolean {
  return CRITICAL.includes(type);
}

function pieceScore(piece: Piece, poisonCount: number, moveCount: number): number {
  const base = chessPieceValueAtMoveCount(piece.type, moveCount, piece.owner);
  // 核心棋子的 100000 是兜底分，不让中毒按 2% 产生 2000 分的失真惩罚。
  const poisonScale = isCritical(piece.type) ? 0.00002 : 0.06;
  return base * Math.max(0.35, 1 - poisonCount * poisonScale);
}

/** 位置分：鼓励占中心、兵/象向前推进、关键棋子留在安全区域。 */
function positionalScore(piece: Piece, pos: Position): number {
  const center = Math.max(0, 5.5 - (Math.abs(pos.row - CENTER) + Math.abs(pos.col - CENTER)));
  let score = center * 0.32 * POSITION_SCALE;
  if (piece.type === 'P' || piece.type === 'E' || piece.type === 'Z' || piece.type === 'IZ') {
    const advance = piece.owner === 'white' ? 11 - pos.row : pos.row;
    score += advance * 0.22 * POSITION_SCALE;
  }
  if (isCritical(piece.type)) {
    // 关键棋子越靠边越安全（复合象棋没有易位，边角更不容易被长距离棋子盯上）。
    score += Math.max(0, Math.abs(pos.col - CENTER) - 2) * 0.18 * POSITION_SCALE;
  }
  return score;
}

function hasCritical(state: GameState, player: Player): boolean {
  for (const { piece } of findAllPieces(state.board, player)) {
    if (isCritical(piece.type)) return true;
  }
  return false;
}

/** 从 me 的视角静态评估局面。 */
function evaluateState(state: GameState, me: Player): number {
  const enemy = opponent(me);
  if (!hasCritical(state, me)) return -WIN_SCORE;
  if (!hasCritical(state, enemy)) return WIN_SCORE;

  let score = 0;
  for (let row = 0; row < state.board.length; row++) {
    const line = state.board[row];
    for (let col = 0; col < line.length; col++) {
      const cell = line[col];
      if (!cell || typeof cell === 'string') continue;
      const key = pieceKey(cell, { row, col });
      const poison = state.poison[key] || 0;
      const value = pieceScore(cell, poison, state.moveCount) + positionalScore(cell, { row, col });
      score += cell.owner === me ? value : -value;
    }
  }
  return score;
}

function simulateMove(state: GameState, move: Move): GameState {
  const board = cloneBoard(state.board);
  const piece = getPiece(board, move.from);
  if (!piece) return state;

  const captured = getPiece(board, move.to);
  const poison = { ...state.poison };
  const oldKey = pieceKey(piece, move.from);
  const oldPoison = poison[oldKey] || 0;
  let inheritedPoison = 0;

  if (captured) {
    const capturedKey = pieceKey(captured, move.to);
    const capturedPoison = poison[capturedKey] || 0;
    if ((captured.type === 'M' || captured.type === 'RB') && capturedPoison > 0 && capturedPoison < 7) {
      inheritedPoison = capturedPoison;
    }
    delete poison[capturedKey];
  }
  delete poison[oldKey];

  const before = state.board[move.to.row][move.to.col];
  board[move.from.row][move.from.col] = null;
  const nextPiece: Piece = { type: move.promoteTo ?? piece.type, owner: piece.owner };

  // 升变（兵/象到对方底线）。
  if (piece.type === 'P' && pawnMustPromote(piece, move.to) && !move.promoteTo) {
    nextPiece.type = 'Q';
  } else if (piece.type === 'E' && elephantMustPromote(piece, move.to) && !move.promoteTo) {
    nextPiece.type = 'Q';
  }
  board[move.to.row][move.to.col] = nextPiece;

  // 移动、吃毒老鼠/兔子及继承来的毒层，都跟随最终棋子键。
  let nextKey = pieceKey(nextPiece, move.to);
  const transferred = oldPoison + inheritedPoison;
  if (transferred > 0) poison[nextKey] = transferred;

  // 变形奶酪：搜索模拟与正式引擎一致，保留全部毒层。
  if (before === 'CM' && (nextPiece.type === 'M' || nextPiece.type === 'RB')) {
    const previousKey = nextKey;
    nextPiece.type = nextPiece.type === 'M' ? 'RB' : 'M';
    nextKey = pieceKey(nextPiece, move.to);
    if (poison[previousKey] !== undefined) {
      poison[nextKey] = poison[previousKey];
      delete poison[previousKey];
    }
  }

  // 踏中毒药：毒药留在格里，棋子中毒层数 +1。
  if (before === 'poison') {
    poison[nextKey] = (poison[nextKey] || 0) + 1;
  }

  // 英语禁区：可被英语移除的棋子进入敌方英语十字 1–2 格会被消灭。
  let finalPiece: Piece | null = nextPiece;
  if (finalPiece && isEnglishVulnerable(finalPiece.type)) {
    if (entersEnemyEnglish(board, move.to, opponent(piece.owner), poison)) {
      board[move.to.row][move.to.col] = null;
      finalPiece = null;
    }
  }

  // 中毒移除。
  if (finalPiece) {
    const nextKey = pieceKey(finalPiece, move.to);
    if (isPoisonedRemoved(finalPiece, poison[nextKey] || 0)) {
      board[move.to.row][move.to.col] = null;
      delete poison[nextKey];
    }
  }

  // 猫娘 / 鸵鸟同步：搜索中只做最关键的一条——己方有鸵鸟时把王变猫娘，
  // 没有鸵鸟时把猫娘变回王，避免评估把 G 当成永远不会消失的棋子。
  syncCatgirlApprox(board, piece.owner);

  return {
    ...state,
    board,
    poison,
    currentPlayer: opponent(piece.owner),
    moveCount: state.moveCount + 1,
  };
}

const ENGLISH_TYPES: PieceType[] = ['P', 'E', 'Z', 'IZ', 'M', 'RB', 'N', 'T', 'Y', 'W', 'IW', 'R', 'C', 'O', 'G', 'H'];

function isEnglishVulnerable(type: PieceType): boolean {
  return ENGLISH_TYPES.includes(type);
}

function entersEnemyEnglish(board: Board, to: Position, enemy: Player, poison: Record<string, number>): boolean {
  for (let row = 0; row < board.length; row++) {
    for (let col = 0; col < board[row].length; col++) {
      const cell = board[row][col];
      if (!cell || typeof cell === 'string' || cell.type !== 'L' || cell.owner !== enemy) continue;
      if ((poison[pieceKey(cell, { row, col })] || 0) >= 4) continue;
      const dr = Math.abs(to.row - row);
      const dc = Math.abs(to.col - col);
      if ((dr <= 2 && dc === 0) || (dc <= 2 && dr === 0)) return true;
    }
  }
  return false;
}

function syncCatgirlApprox(board: Board, owner: Player): void {
  let ostrich = false;
  const kings: Position[] = [];
  const catgirls: Position[] = [];
  for (let row = 0; row < board.length; row++) {
    for (let col = 0; col < board[row].length; col++) {
      const cell = board[row][col];
      if (!cell || typeof cell === 'string' || cell.owner !== owner) continue;
      if (cell.type === 'O') ostrich = true;
      if (cell.type === 'K') kings.push({ row, col });
      if (cell.type === 'G') catgirls.push({ row, col });
    }
  }
  if (ostrich) {
    for (const pos of kings) board[pos.row][pos.col] = { type: 'G', owner };
  } else {
    for (const pos of catgirls) board[pos.row][pos.col] = { type: 'K', owner };
  }
}

function promotionTargets(piece: Piece, to: Position): PieceType[] | null {
  if (piece.type === 'P' && pawnMustPromote(piece, to)) return PAWN_PROMOTIONS;
  if (piece.type === 'E' && elephantMustPromote(piece, to)) return ELEPHANT_PROMOTIONS;
  return null;
}

/** 列出当前行棋方的全部合法走法（含所有升变选择）。 */
export function generateChessAiMoves(state: GameState): Move[] {
  if (state.phase !== 'playing') return [];
  const moves: Move[] = [];
  for (const { piece, pos } of findAllPieces(state.board, state.currentPlayer)) {
    const targets = getLegalMoves(state, pos);
    for (const target of targets) {
      const promotions = promotionTargets(piece, target.to);
      if (promotions) {
        for (const promoteTo of promotions) {
          moves.push({ from: pos, to: target.to, promoteTo });
        }
      } else {
        moves.push({ from: pos, to: target.to });
      }
    }
  }
  return moves;
}

/** 走法排序：吃子价值 + 静态位置，让 alpha-beta 更早遇到好棋。 */
function moveOrderScore(state: GameState, move: Move, me: Player): number {
  const captured = getPiece(state.board, move.to);
  let score = 0;
  if (captured) {
    score += pieceScore(captured, state.poison[pieceKey(captured, move.to)] || 0, state.moveCount) * 2;
  }
  const piece = getPiece(state.board, move.from);
  if (piece) score += positionalScore(piece, move.to) * 0.2;
  if (move.promoteTo) score += chessPieceValueAtMoveCount(move.promoteTo, state.moveCount, piece?.owner ?? me) * 0.25;
  void me;
  return score;
}

function orderedMoves(state: GameState, me: Player): Move[] {
  return generateChessAiMoves(state)
    .map((move) => ({ move, order: moveOrderScore(state, move, me) }))
    .sort((a, b) => b.order - a.order)
    .map((entry) => entry.move);
}

/**
 * 对手最佳回应分（对手会选让 AI 最难受的一步）。
 * 只展开前 replyLimit 步，避免高难度在浏览器里卡住。
 */
function opponentBestReply(
  state: GameState,
  me: Player,
  replyLimit: number,
  evaluate: (state: GameState, me: Player) => number,
): number {
  const replies = orderedMoves(state, opponent(me));
  if (replies.length === 0) {
    // 没有合法走法：按将死处理（对手无棋可走，AI 胜）。
    return WIN_SCORE;
  }
  let worst = Number.POSITIVE_INFINITY;
  for (const reply of replies.slice(0, replyLimit)) {
    const after = simulateMove(state, reply);
    const score = evaluate(after, me);
    if (score < worst) worst = score;
  }
  return worst === Number.POSITIVE_INFINITY ? evaluate(state, me) : worst;
}

/** 仅吃子的延伸搜索：在双方交换后给出更接近真实的子力差。 */
function captureExchange(state: GameState, me: Player, depth: number): number {
  if (depth <= 0) return evaluateState(state, me);
  const moves = orderedMoves(state, state.currentPlayer);
  const captures = moves.filter((move) => getPiece(state.board, move.to) !== null);
  if (captures.length === 0) return evaluateState(state, me);

  const maximizing = state.currentPlayer === me;
  let best = maximizing ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY;
  for (const move of captures.slice(0, 8)) {
    const score = captureExchange(simulateMove(state, move), me, depth - 1);
    if (maximizing ? score > best : score < best) best = score;
  }
  return best;
}

export interface ChessAiResult {
  move: Move;
  score: number;
  /** 该档位的思考量，便于 UI 显示“AI 正在思考”。 */
  nodes: number;
}

/**
 * 选择一步棋。调用方负责把结果交给正式引擎执行。
 * 返回 null 表示当前没有合法走法。
 */
export function chooseChessAiMove(
  state: GameState,
  level: number | null | undefined = 3,
  random: () => number = Math.random,
): ChessAiResult | null {
  const depthLevel = normalizeAiDifficulty(level);
  const me = state.currentPlayer;
  const candidates = orderedMoves(state, me);
  if (candidates.length === 0) return null;

  // 新手：完全不看局面，偶尔顺手吃一口。
  if (depthLevel === 1) {
    const captures = candidates.filter((move) => getPiece(state.board, move.to) !== null);
    const pool = captures.length > 0 && random() < 0.25 ? captures : candidates;
    return {
      move: pool[Math.floor(random() * pool.length)],
      score: evaluateState(state, me),
      nodes: 1,
    };
  }

  const mistake = aiMistakeChance(depthLevel);
  const scored = candidates.map((move) => {
    const after = simulateMove(state, move);
    const staticScore = evaluateState(after, me);
    let score = staticScore;
    let nodes = 1;

    // 2 档只看自己这一步；3 档开始看对手最直接的一口反吃。
    if (depthLevel >= 3) {
      const replyLimit = depthLevel >= 5 ? 18 : 10;
      const reply = opponentBestReply(after, me, replyLimit, evaluateState);
      // 对手回应是“最坏情况”，与当前静态分取一个折中，避免 AI 变得过分保守。
      score = staticScore * 0.35 + reply * 0.65;
      nodes += replyLimit;
    }

    // 4/5 档：如果对手能立刻吃回，再用吃子延伸估一次交换结果。
    if (depthLevel >= 4) {
      const exchange = captureExchange(after, me, depthLevel >= 5 ? 3 : 2);
      score = score * 0.45 + exchange * 0.55;
      nodes += 12;
    }

    return { move, score, nodes };
  });

  // 失误：低档位直接从前几名之外挑一步，模拟“看漏”。
  if (random() < mistake) {
    const weakPool = scored
      .slice()
      .sort((a, b) => a.score - b.score)
      .slice(0, Math.max(1, Math.floor(scored.length * 0.45)));
    if (weakPool.length > 0) {
      const pick = weakPool[Math.floor(random() * weakPool.length)];
      return { ...pick, nodes: pick.nodes };
    }
  }

  const sorted = scored.slice().sort((a, b) => b.score - a.score);
  if (depthLevel >= 4) {
    return { move: sorted[0].move, score: sorted[0].score, nodes: sorted[0].nodes };
  }
  if (depthLevel === 3) {
    // 普通档：基本选最好，但允许在“几乎一样好”的两步里犹豫。
    const second = sorted[1];
    if (second && Math.abs(second.score - sorted[0].score) < 2.5 * POSITION_SCALE && random() < 0.25) {
      return { move: second.move, score: second.score, nodes: second.nodes };
    }
    return { move: sorted[0].move, score: sorted[0].score, nodes: sorted[0].nodes };
  }
  const candidateIndex = chooseScoredIndex(
    scored.map((entry) => entry.score),
    depthLevel,
    random,
  );
  const chosen = scored[candidateIndex] ?? sorted[0];
  return { move: chosen.move, score: chosen.score, nodes: chosen.nodes };
}

/** 给 UI 用的简短说明。 */
export function chessAiThinkingTime(level: number | null | undefined): number {
  return [180, 260, 420, 650, 900][normalizeAiDifficulty(level) - 1];
}

export type { AiDifficultyLevel };
