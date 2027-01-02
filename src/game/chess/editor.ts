// ============================================================
// 复合象棋 — 棋盘编辑（对局中途修改棋盘）
// ============================================================
//
// 编辑指令与棋谱记法一一对应（record.ts 负责解析 / 渲染）：
//   【INC L11 R】  在空格 L11 放置白方车（大写=白，小写=黑；D=毒药；CY/CO/CB/CP/CK/CM=奶酪）
//   【DEC C4 C】   移除 C4 上的白方大炮
//   【CLR】        清空棋盘
//   【STK L11 2】  把 L11 棋子的中毒层数设为 2（0=清除）
//   【SWP L11 C4】 交换两格
//   【TURN W】     轮到白方走子
//
// 一批指令原子应用：任一条失败则整批不落地。成功后记入历史（可撤销，不消耗回合），
// 并按棋盘实际内容重新结算猫娘↔鸵鸟、火箭位、毒/恐惧表、终局与重复局面。

import type { GameState, EditOp } from './types';
import { ALL_PIECE_TYPES, CHEESE_TYPES } from './types';
import { cloneBoard, cloneState, getPiece, findRocket, pieceKey, inBounds, posEq, cellCode, coordName } from './board';
import { finalizeMove, syncCatgirls, prunePoisonKeys } from './engine';
import type { RecordErrorCode } from './record';
import { isPoisonedRemoved } from './rules';

export interface RecordError {
  code: RecordErrorCode;
  param?: string;
}

export type EditResult =
  | { ok: true; state: GameState }
  | { ok: false; error: RecordError };

/** 编辑指令允许的中毒层数上限（与老鼠第 8 层被移除的阶梯封顶一致） */
export const MAX_POISON_STACKS = 8;

/** 在克隆出来的状态上逐条校验并应用；任一失败返回错误，调用方丢弃克隆。 */
function applyOpsCloned(state: GameState, ops: EditOp[]): RecordError | null {
  for (const op of ops) {
    switch (op.op) {
      case 'INC': {
        if (!inBounds(op.pos)) return { code: 'BAD_COORD', param: coordName(op.pos) };
        // 画笔 / 解析器之外也可能构造出指令，这里兜底校验内容合法
        const content = op.cell;
        const contentOk = typeof content === 'string'
          ? (content === 'poison' || (CHEESE_TYPES as string[]).includes(content))
          : ALL_PIECE_TYPES.includes(content.type);
        if (!contentOk) return { code: 'BAD_CELL', param: cellCode(content) ?? '?' };
        if (state.board[op.pos.row][op.pos.col] !== null) {
          return { code: 'NOT_EMPTY', param: coordName(op.pos) };
        }
        state.board[op.pos.row][op.pos.col] = content;
        break;
      }
      case 'DEC': {
        if (!inBounds(op.pos)) return { code: 'BAD_COORD' };
        const cell = state.board[op.pos.row][op.pos.col];
        if (cell === null) {
          return { code: 'EMPTY_CELL', param: coordName(op.pos) };
        }
        // 指令写明了棋子码时必须与格上内容一致，防止误删
        if (op.expect !== undefined && op.expect !== cellCode(cell)) {
          return { code: 'MISMATCH', param: coordName(op.pos) };
        }
        state.board[op.pos.row][op.pos.col] = null;
        break;
      }
      case 'CLR': {
        state.board = state.board.map(row => row.map(() => null));
        break;
      }
      case 'STK': {
        if (!inBounds(op.pos)) return { code: 'BAD_COORD' };
        const piece = getPiece(state.board, op.pos);
        if (!piece) return { code: 'NO_PIECE', param: coordName(op.pos) };
        if (!Number.isInteger(op.count) || op.count < 0 || op.count > MAX_POISON_STACKS) {
          return { code: 'BAD_NUMBER' };
        }
        const key = pieceKey(piece, op.pos);
        if (op.count === 0) delete state.poison[key];
        else state.poison[key] = op.count;
        break;
      }
      case 'SWP': {
        if (!inBounds(op.a) || !inBounds(op.b)) return { code: 'BAD_COORD' };
        if (posEq(op.a, op.b)) return { code: 'SAME_CELL' };
        const tmp = state.board[op.a.row][op.a.col];
        state.board[op.a.row][op.a.col] = state.board[op.b.row][op.b.col];
        state.board[op.b.row][op.b.col] = tmp;
        break;
      }
      case 'TURN': {
        state.currentPlayer = op.player;
        break;
      }
    }
  }
  return null;
}

/** 蓝奶酪被控老鼠已不在场上时，清掉控制标记 */
function dropStaleBlueCheese(state: GameState): void {
  const key = state.blueCheeseMouseKey;
  if (key === null) return;
  for (let r = 0; r < state.board.length; r++) {
    for (let c = 0; c < state.board[r].length; c++) {
      const p = getPiece(state.board, { row: r, col: c });
      if (p && pieceKey(p, { row: r, col: c }) === key) return;
    }
  }
  state.blueCheeseMouseKey = null;
  state.blueCheeseControl = null;
}

/**
 * 应用一批编辑指令。成功返回新状态（已记历史、已结算终局），
 * 失败返回错误码且不改变原状态。
 */
export function applyEditOps(state: GameState, ops: EditOp[]): EditResult {
  if (ops.length === 0) return { ok: false, error: { code: 'BAD_ARGS' } };
  const next = cloneState(state);
  const error = applyOpsCloned(next, ops);
  if (error) return { ok: false, error };

  // Resolve a batch as a single edit. Removing an Ostrich can change the
  // King's form. Catgirl losses are decided by finalizeMove after that sync.
  for (const [key, count] of Object.entries(next.poison)) {
    const [, , r, c] = key.split('_');
    const pos = { row: Number(r), col: Number(c) };
    const p = getPiece(next.board, pos);
    if (p && p.type !== 'G' && pieceKey(p, pos) === key && isPoisonedRemoved(p, count)) {
      next.board[pos.row][pos.col] = null;
    }
  }
  // 派生状态全部按棋盘实际内容重算
  syncCatgirls(next);
  prunePoisonKeys(next);
  next.rocketPos = { white: findRocket(next.board, 'white'), black: findRocket(next.board, 'black') };
  dropStaleBlueCheese(next);

  // 编辑可能救回已被将死的一方，或删掉关键棋子：先回到 playing，再由 finalize 重新判定
  next.phase = 'playing';
  next.history = [...next.history];
  next.history.push({
    move: { from: { row: -1, col: -1 }, to: { row: -1, col: -1 }, isEdit: true, editOps: ops },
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
  });
  return { ok: true, state: finalizeMove(next, state) };
}
