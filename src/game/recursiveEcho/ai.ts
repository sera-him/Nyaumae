// ============================================================
// 递归回响 — 多档 AI
// ------------------------------------------------------------
// 行动只有 9 个坐标，但每次广播会同时改写整棵递归树。
// 因此 AI 的核心不是“找妙手”，而是评估根盘票数、受控子盘和
// 对手下一手能否直接反超。五档难度分别控制：
//   1 随机；2 贪当前票；3 防一手；4 防一手并挑高价值；5 更完整的对手回应。
// ============================================================

import {
  analyzeBoard,
  broadcast,
  countBoards,
  type Board,
  type BoardStore,
} from './engine';

export type EchoSide = 'blue' | 'orange';

const COORDINATES = [0, 1, 2, 3, 4, 5, 6, 7, 8] as const;

function enemyOf(side: EchoSide): EchoSide {
  return side === 'blue' ? 'orange' : 'blue';
}

/** 从 side 的视角给局面打分。 */
export function evaluateEchoBoard(root: Board, side: EchoSide): number {
  const stats = analyzeBoard(root);
  const enemy = enemyOf(side);
  const voteDiff = Number(stats.votes[side] - stats.votes[enemy]);
  const boardDiff = Number(stats.controlledBoards[side] - stats.controlledBoards[enemy]);
  let score = voteDiff * 14 + boardDiff * 4;
  if (stats.controller === side) score += 80;
  else if (stats.controller === enemy) score -= 80;

  // 根盘 5 票是硬门槛。差 1 票时价值远高于普通票。
  const votes = Number(stats.votes[side]);
  if (votes >= 5) score += 24;
  else if (votes === 4) score += 8;

  // 空格数量过少时，未来可播种的位置变少；保留一点结构分。
  score += Number(stats.boardCount) * 0.01;
  return score;
}

interface Candidate {
  coordinate: number;
  score: number;
}

function immediateCandidates(root: Board, side: EchoSide, store: BoardStore): Candidate[] {
  return COORDINATES.map((coordinate) => {
    const next = broadcast(root, coordinate, side, store);
    return { coordinate, score: evaluateEchoBoard(next, side) };
  }).sort((a, b) => b.score - a.score);
}

/** 对手在 root 局面下能拿到的最好结果（从 side 视角看是最小值）。 */
function opponentBestScore(
  root: Board,
  side: EchoSide,
  store: BoardStore,
  replyLimit: number,
): number {
  const enemy = enemyOf(side);
  const scores = COORDINATES.map((coordinate) => {
    const next = broadcast(root, coordinate, enemy, store);
    return evaluateEchoBoard(next, side);
  }).sort((a, b) => a - b);
  // 对手会选对自己最有利的一步，也就是让 side 分数最低的一步。
  void replyLimit;
  return scores[0] ?? evaluateEchoBoard(root, side);
}

export interface EchoAiChoice {
  coordinate: number;
  score: number;
  /** 大致评估了多少个分支，用于测试与调试。 */
  nodes: number;
}

/**
 * 选择一次广播坐标。不会修改传入的 root。
 */
export function chooseEchoAiCoordinate(
  root: Board,
  side: EchoSide,
  level: number,
  store: BoardStore,
  random: () => number = Math.random,
): EchoAiChoice {
  const normalized = Math.min(5, Math.max(1, Math.round(level)));
  const immediate = immediateCandidates(root, side, store);

  if (normalized === 1) {
    const pick = COORDINATES[Math.floor(random() * COORDINATES.length)];
    return { coordinate: pick, score: evaluateEchoBoard(broadcast(root, pick, side, store), side), nodes: 1 };
  }

  if (normalized === 2) {
    // 简单档：多数时候选当前最好，偶尔从第二、第三里挑一个。
    const poolSize = Math.min(3, immediate.length);
    const index = random() < 0.7 ? 0 : Math.floor(random() * poolSize);
    const chosen = immediate[index];
    return { coordinate: chosen.coordinate, score: chosen.score, nodes: 9 };
  }

  const boardCount = Number(countBoards(root));
  const maxRootMoves = normalized >= 5 ? 5 : normalized >= 4 ? 4 : 3;
  const replyLimit = boardCount > 260
    ? 3
    : boardCount > 120
      ? 5
      : normalized >= 5
        ? 9
        : normalized >= 4
          ? 6
          : 4;

  let best: EchoAiChoice | null = null;
  let nodes = 0;
  for (const candidate of immediate.slice(0, maxRootMoves)) {
    const next = broadcast(root, candidate.coordinate, side, store);
    nodes += 1;
    const reply = opponentBestScore(next, side, store, replyLimit);
    nodes += replyLimit;
    // 对手回应占七成，当前收益占三成：既不怂，也不贪一时票数。
    const score = candidate.score * 0.3 + reply * 0.7;
    if (!best || score > best.score) {
      best = { coordinate: candidate.coordinate, score, nodes };
    }
  }

  if (!best) {
    return { coordinate: immediate[0].coordinate, score: immediate[0].score, nodes: 1 };
  }

  // 4/5 档偶尔仍会在前二里犹豫，保持可战胜性，但不选明显亏的棋。
  if (normalized >= 4 && immediate.length > 1 && random() < 0.06) {
    const alt = immediate[1];
    return { coordinate: alt.coordinate, score: alt.score, nodes };
  }
  return best;
}

/** 给 UI / 测试用的对手颜色。 */
export function echoAiSideForPlayer(side: EchoSide): EchoSide {
  return enemyOf(side);
}

export { COORDINATES as ECHO_COORDINATES };
