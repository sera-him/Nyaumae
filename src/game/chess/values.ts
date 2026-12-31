// ============================================================
// 复合象棋 — 历史分值表。保留旧查询接口，当前 AI 估值见 evaluation.ts。
// ------------------------------------------------------------
// 普通棋子按 12×12 空盘精确机动枚举 + 技能等价折算；
// 18 种星舰素材合计归一为 7040，保持星舰静态底分 112272 不变。
// 核心棋子使用 100000 不可弃兜底 + 普通棋子尺度的增量。
// ============================================================

import type { PieceType, Player } from './types';

/**
 * 普通棋子逐子校准值：
 *  - 可吃子移动格约 25 分/格；纯移动格 10 分/格；马步跳跃吃子约 37.6 分/格；
 *  - 特殊技能（巨鲸清场/禁区、鸵鸟不可被攻击、大炮炮架、天线推子、
 *    女巫/反女巫、英语落点禁区、圣骑士净化、升变等）按等价能力另计；
 *  - 女巫与反女巫完全对称；颜色等级白I→辉金保持单调不降。
 */
export const CHESS_PIECE_VALUES: Record<PieceType, number> = {
  // 普通棋子
  Z: 90,
  IZ: 90,
  P: 100,
  X: 120,
  E: 140,
  T: 195,
  N: 230,
  Y: 230,
  L: 265,
  A: 305,
  W: 305,
  IW: 305,
  B: 340,
  C: 415,
  R: 490,
  J: 525,
  O: 630,
  H: 690,
  Q: 895,
  M: 1075,
  RB: 1075,

  // 核心棋子的旧版基准分
  K: 100000,
  G: 100460,
  U: 101158,
  S: 112272,
};

export const CHESS_CORE_VALUES = {
  K: 100000,
  G: 100460,
  U: 101158,
  S: 112272,
} as const;

/** 星舰每回合部署一枚辉金老鼠：持续产能按 1075/回合计。 */
export const CHESS_STARSHIP_DEPLOY_PER_TURN = CHESS_PIECE_VALUES.M;
export const CHESS_STARSHIP_EXPECTED_TOTAL_TURNS = 49;

export function chessStarshipRemainingTurns(moveCount: number, owner: Player): number {
  const ownMovesPlayed = owner === 'white' ? Math.ceil(moveCount / 2) : Math.floor(moveCount / 2);
  return Math.max(0, CHESS_STARSHIP_EXPECTED_TOTAL_TURNS - ownMovesPlayed);
}

export function chessStarshipValueAtMoveCount(moveCount: number, owner: Player): number {
  return CHESS_CORE_VALUES.S + CHESS_STARSHIP_DEPLOY_PER_TURN * chessStarshipRemainingTurns(moveCount, owner);
}

/** 某个棋子当前应计入的静态/动态子力值。 */
export function chessPieceValueAtMoveCount(type: PieceType, moveCount: number, owner: Player): number {
  if (type === 'S') return chessStarshipValueAtMoveCount(moveCount, owner);
  return CHESS_PIECE_VALUES[type] ?? CHESS_PIECE_VALUES.P;
}

/** 将死/核心棋子丢失的终局分，高于任何可能的普通子力总和。 */
export const CHESS_MATE_SCORE = 3086 ** 2;