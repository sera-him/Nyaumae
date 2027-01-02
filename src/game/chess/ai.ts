// 搜索中的每一步都走正式引擎，和实战共用升变、毒、控制、清场和终局判定。
import { getPiece, opponent, pieceKey } from './board';
import { controllablePieces, executeMove, legalMoveBatch, isCheck } from './engine';
import { antennaOptions, deploymentOptions, witchOptions } from './specials';
import { probeEndgame } from './endgame';
import { evaluatePosition, exchangeValue, placement } from './evaluation';
import {
  ELEPHANT_PROMOTIONS, PAWN_PROMOTIONS, canSynthesizeStarship, elephantMustPromote,
  getWhaleZones, pawnMustPromote,
} from './rules';
import { BOARD_SIZE, CRITICAL_PIECES } from './types';
import type { GameState, Move, Piece, PieceType, Player, Position } from './types';
import { CHESS_MATE_SCORE } from './values';
import { normalizeAiDifficulty, type AiDifficultyLevel } from '../ai/difficulty';

function promotions(piece: Piece, to: Position): PieceType[] | null {
  if (pawnMustPromote(piece, to)) return PAWN_PROMOTIONS;
  if (elephantMustPromote(piece, to)) return ELEPHANT_PROMOTIONS;
  return null;
}

/** 普通档先用老鼠占线；困难档还会找炮架和巨鲸封锁。 */
function deployments(state: GameState, from: Position, extended: boolean): Move[] {
  const zones = getWhaleZones(state.board);
  const options: Move[] = [];
  for (let row = Math.max(0, from.row - 4); row <= Math.min(BOARD_SIZE - 1, from.row + 4); row++) {
    for (let col = Math.max(0, from.col - 4); col <= Math.min(BOARD_SIZE - 1, from.col + 4); col++) {
      if (state.board[row][col] || zones.has(`${row},${col}`)) continue;
      if (extended) options.push(...deploymentOptions(state, from, { row, col }));
      else options.push({ from, to: { row, col }, isStarshipDeploy: true, starshipDeployType: 'M' });
    }
  }
  return options;
}

export function generateChessAiMoves(state: GameState, tacticsOnly = false, extended = true): Move[] {
  if (state.phase !== 'playing') return [];
  const moves: Move[] = [];
  const legalAt = legalMoveBatch(state);
  for (const { piece, pos } of controllablePieces(state)) {
    const targets = legalAt(pos, tacticsOnly ? 'tactical' : 'all');
    for (const { to } of targets) {
      const choices = promotions(piece, to);
      if (choices) {
        for (const promoteTo of choices) moves.push({ from: pos, to, promoteTo });
      } else {
        const jump = { from: pos, to };
        moves.push(jump);
        if (extended && piece.type === 'A' && !state.decryptionActive) {
          moves.push(...antennaOptions(state, jump));
        }
      }
    }
    if (tacticsOnly || state.decryptionActive) continue;
    if (piece.type === 'S') {
      moves.push(...deployments(state, pos, extended));
    } else if (piece.type === 'U' && canSynthesizeStarship(state.board, piece.owner)) {
      moves.push({ from: pos, to: pos, isSpacemanToStarship: true });
    } else if (piece.type === 'Q') {
      moves.push({ from: pos, to: pos, isQueenToOstrich: true });
    } else if (piece.type === 'W' || piece.type === 'IW') {
      moves.push({ from: pos, to: pos, isWitchSkill: 'self_destruct' });
      if (extended) moves.push(...witchOptions(state, pos));
    }
  }
  return moves;
}

function order(state: GameState, move: Move): number {
  const piece = getPiece(state.board, move.from)!;
  const target = getPiece(state.board, move.to);
  let value = placement(piece, move.to) - placement(piece, move.from);
  if (move.promoteTo) value += exchangeValue(move.promoteTo);
  if (move.isStarshipDeploy) value += 600;
  if (move.isSpacemanToStarship) value += 1500;
  // 巨鲸与圣骑士能落在空格上清场，不能只按终点是否有子排序。
  if (piece.type === 'H' || piece.type === 'J') {
    const dr = move.to.row - move.from.row, dc = move.to.col - move.from.col;
    for (let r = -1; r <= 1; r++) {
      for (let c = -1; c <= 1; c++) {
        if (!r && !c) continue;
        if (piece.type === 'H' && dr * r + dc * c !== 1) continue;
        const swept = getPiece(state.board, { row: move.to.row + r, col: move.to.col + c });
        if (!swept || swept.owner === piece.owner) continue;
        if (piece.type === 'J' && !(swept.type === 'Z' || swept.type === 'IZ' ||
          ((swept.type === 'W' || swept.type === 'IW') && (!r || !c)))) continue;
        if (CRITICAL_PIECES.includes(swept.type)) return CHESS_MATE_SCORE;
        value += exchangeValue(swept.type) * 2;
      }
    }
  }
  if (target && target.owner !== piece.owner) {
    if (CRITICAL_PIECES.includes(target.type)) return CHESS_MATE_SCORE;
    value += exchangeValue(target.type, state.poison[pieceKey(target, move.to)]) * 2 - exchangeValue(piece.type) / 10;
  }
  return value;
}

function ordered(state: GameState, tacticsOnly = false, extended = false) {
  return generateChessAiMoves(state, tacticsOnly, extended).map(move => ({ move, priority: order(state, move) }))
    .sort((a, b) => b.priority - a.priority).map(item => item.move);
}

export interface ChessAiResult {
  move: Move;
  /** 行棋方视角的估值，非胜率。 */
  score: number;
  /** 本次决策真正展开的边数，包括被剪枝前访问的节点。 */
  nodes: number;
  depth: number;
}

interface Search {
  me: Player;
  nodes: number;
  budget: number;
  mates: Move[];
  extended: boolean;
}

interface Root {
  move: Move;
  next: GameState;
  score: number;
  repeatCost: number;
}

function endgameMove(state: GameState, roots: Root[], nodes: number): ChessAiResult | null {
  const ending = probeEndgame(state);
  if (!ending || isCheck(state.board, opponent(state.currentPlayer), state.poison)) return null;
  const attacking = ending.attacker === state.currentPlayer;
  if (ending.runner && attacking && ending.plies === null) return null;
  let best: ChessAiResult | null = null;
  let distance = attacking ? Infinity : -Infinity;
  for (const { move, next } of roots) {
    // 变身会改变棋子集合，不能套用王后对单王的结论。和棋一律按正式引擎结算。
    if (move.isQueenToOstrich) continue;
    const plies = next.phase === 'draw' ? Infinity : probeEndgame(next)?.plies ?? Infinity;
    if (best && (attacking ? plies >= distance : plies <= distance)) continue;
    distance = plies;
    const inTime = !next.maxRoundsEnabled || next.moveCount + plies <= next.maxRounds * 2;
    const score = Number.isFinite(plies) && inTime ? (attacking ? 1 : -1) * (CHESS_MATE_SCORE - plies - 1) : 0;
    best = { move, score, nodes, depth: 1 };
  }
  return best;
}

function advance(state: GameState, move: Move, search: Search) {
  search.nodes++;
  // 棋谱与时钟不影响选点，局面哈希仍保留，三次重复和回合上限仍会判和。
  const next = executeMove(state, move, 'search');
  return next.moveCount === state.moveCount ? null : next;
}

function sameAction(a: Move, b: Move): boolean {
  const match = (p?: Position, q?: Position) => p?.row === q?.row && p?.col === q?.col;
  return match(a.from, b.from) && match(a.to, b.to) &&
    a.promoteTo === b.promoteTo && a.isWitchSkill === b.isWitchSkill && a.cheeseType === b.cheeseType &&
    match(a.witchSkillTarget, b.witchSkillTarget) &&
    a.isStarshipDeploy === b.isStarshipDeploy && a.starshipDeployType === b.starshipDeployType &&
    a.isQueenToOstrich === b.isQueenToOstrich && a.isSpacemanToStarship === b.isSpacemanToStarship &&
    match(a.throwAfterJump?.from, b.throwAfterJump?.from) && match(a.throwAfterJump?.to, b.throwAfterJump?.to);
}

/** 连走时继续取同一方的最优值，不能机械地每层翻转正负号。 */
function minimax(state: GameState, depth: number, extra: number, ply: number,
  alpha: number, beta: number, search: Search): number | undefined {
  if (state.phase !== 'playing' || (depth === 0 && extra === 0)) return evaluatePosition(state, search.me, ply);
  const maximize = state.currentPlayer === search.me;
  const quiet = depth === 0 && !isCheck(state.board, state.currentPlayer, state.poison);
  // 交换可以停止，但被将军时必须应将。
  let best = quiet ? evaluatePosition(state, search.me, ply) : maximize ? -Infinity : Infinity;
  if (maximize) alpha = Math.max(alpha, best);
  else beta = Math.min(beta, best);
  if (alpha >= beta) return best;
  const replies = ordered(state, quiet, search.extended && ply <= 1);
  // A mating reply to a neighbouring root often still works. Only reorder moves
  // already generated for this exact board, and always recheck the resulting state.
  if (ply === 1 && !maximize) {
    for (const killer of search.mates) {
      const at = replies.findIndex(m => sameAction(m, killer));
      if (at > 0) replies.unshift(...replies.splice(at, 1));
    }
  }
  for (const move of replies) {
    if (search.nodes >= search.budget) return undefined;
    const next = advance(state, move, search);
    if (!next) continue;
    if (next.phase === state.currentPlayer + '_wins') {
      if (ply === 1 && !maximize && !search.mates.some(m => sameAction(m, move))) {
        search.mates.push(move);
        if (search.mates.length > 6) search.mates.shift();
      }
      return evaluatePosition(next, search.me, ply + 1);
    }
    const value = minimax(next, Math.max(0, depth - 1), depth ? extra : extra - 1, ply + 1, alpha, beta, search);
    if (value === undefined) return undefined;
    best = maximize ? Math.max(best, value) : Math.min(best, value);
    if (maximize) alpha = Math.max(alpha, best);
    else beta = Math.min(beta, best);
    if (alpha >= beta) break;
  }
  return Number.isFinite(best) ? best : evaluatePosition(state, search.me, ply);
}

export function chooseChessAiMove(
  state: GameState,
  level: number | null | undefined = 3,
  random: () => number = Math.random,
): ChessAiResult | null {
  const tier = normalizeAiDifficulty(level);
  const me = state.currentPlayer;
  const choices = ordered(state, false, tier >= 4);
  if (!choices.length) return null;
  const search: Search = { me, nodes: 0, mates: [], extended: tier >= 4, budget: [0, 0, 750, 1500, 3600][tier - 1] };
  const roots: Root[] = [];
  for (const move of choices) {
    const next = advance(state, move, search);
    if (!next) continue;
    // 入门和简单档保留单步贪心，不提前替对方计算反吃。
    const score = evaluatePosition(next, me, 0, tier >= 3);
    if (tier >= 2 && score === CHESS_MATE_SCORE) return { move, score, nodes: search.nodes, depth: 1 };
    // 在优势局面尽量避免第二次回到同一局面。只扣很小的次序分，
    // 防守方仍能争取三次重复。终局、将杀和精确残局不打折。
    const last = next.stateHashes.at(-1);
    const repeated = tier >= 3 && score > 100 && last && state.stateHashes.includes(last);
    const repeatCost = repeated ? Math.min(36, Math.floor(score / 10)) : 0;
    roots.push({ move, next, score, repeatCost });
  }
  if (!roots.length) return null;
  roots.sort((a, b) => b.score - a.score);
  if (tier <= 2) {
    const k = tier === 1 ? roots.length : random() < 0.25 ? Math.ceil(roots.length / 3) : 1;
    const { move, score } = roots[Math.min(k - 1, Math.floor(random() * k))];
    return { move, score, nodes: search.nodes, depth: 1 };
  }
  if (tier >= 4) {
    const exact = endgameMove(state, roots, search.nodes);
    if (exact) return exact;
  }

  let result = { move: roots[0].move, score: roots[0].score, depth: 1 };
  // 首层应手查到底，只有被更优候选剪枝或已找到将死才提前结束。
  // 预算不足时只比较已查完应手的根走法，后续加深仍要求完整一层。
  const rounds = [[2, 0]];
  if (tier >= 4) rounds.push([2, 1]);
  if (tier === 5) rounds.push([3, 1]);
  layers: for (const [depth, extra] of rounds) {
    let top = -Infinity;
    let index = 0;
    for (let i = 0; i < roots.length; i++) {
      const { next, repeatCost } = roots[i];
      const value = minimax(next, depth - 1, extra, 1, top, Infinity, search);
      if (value === undefined) {
        if (depth === 2 && extra === 0 && Number.isFinite(top)) {
          result = { move: roots[index].move, score: top, depth };
        }
        break layers;
      }
      const score = value > 100 && value < CHESS_MATE_SCORE - 1000 ? value - repeatCost : value;
      if (score > top) {
        top = score;
        index = i;
      }
    }
    const [principal] = roots.splice(index, 1);
    roots.unshift(principal);
    result = { move: principal.move, score: top, depth };
    if (Math.abs(top) >= CHESS_MATE_SCORE - 8) break;
  }
  return { ...result, nodes: search.nodes };
}

export function chessAiThinkingTime(level: number | null | undefined): number {
  return [180, 260, 420, 650, 900][normalizeAiDifficulty(level) - 1];
}

export type { AiDifficultyLevel };
