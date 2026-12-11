// ============================================================
// 神经回响 — 多档 AI
// ------------------------------------------------------------
// 一回合 = 选一个己方生长点 + 保留 1–2 根子枝 + 可选回声。
// 五档差异：
//   1 随机生长；2 只看当前得分；3 会避开对手的剪枝反打；
//   4 会算对手最优回应；5 更完整地评估生长点质量与回声价值。
// ============================================================

import {
  activeTipsFor,
  allowedChildrenCount,
  applyGrowth,
  buildCandidates,
  scoreOf,
  type NeuralEchoPlayer,
  type NeuralEchoState,
} from './engine';

export interface GrowthMove {
  tipId: number;
  children: number[];
  usingEcho: boolean;
}

function opponentOf(player: NeuralEchoPlayer): NeuralEchoPlayer {
  return player === 'A' ? 'B' : 'A';
}

function combinations(maxChildren: number): number[][] {
  const result: number[][] = [];
  for (let mask = 1; mask < 8; mask += 1) {
    const children: number[] = [];
    for (let index = 0; index < 3; index += 1) {
      if (mask & (1 << index)) children.push(index);
    }
    if (children.length <= maxChildren && children.length >= 1) result.push(children);
  }
  return result;
}

/** 当前玩家所有合法的生长选择。 */
export function enumerateGrowthMoves(state: NeuralEchoState, player: NeuralEchoPlayer): GrowthMove[] {
  const allowed = allowedChildrenCount(state, player);
  if (allowed < 1) return [];
  const tips = activeTipsFor(state.branches, player);
  const opponent = opponentOf(player);
  const canEcho = state.echoes[player] > 0 && state.lastPattern[opponent].length > 0;
  const echoOptions = canEcho ? [false, true] : [false];
  const childrenSets = combinations(allowed);
  const moves: GrowthMove[] = [];

  for (const tip of tips) {
    for (const usingEcho of echoOptions) {
      // 候选角度不同（回声会偏移），但子枝索引 0/1/2 始终对应左/中/右。
      const candidates = buildCandidates(tip, usingEcho, state.lastPattern, player);
      if (candidates.length !== 3) continue;
      for (const children of childrenSets) {
        moves.push({ tipId: tip.id, children, usingEcho });
      }
    }
  }
  return moves;
}

/** 从 player 视角评估局面。 */
export function evaluateNeuralEcho(state: NeuralEchoState, player: NeuralEchoPlayer): number {
  const opponent = opponentOf(player);
  const me = scoreOf(state.branches, player);
  const foe = scoreOf(state.branches, opponent);
  const myTips = activeTipsFor(state.branches, player);
  const foeTips = activeTipsFor(state.branches, opponent);
  const tipValue = myTips.length * 5 - foeTips.length * 5;
  const depthValue = myTips.reduce((sum, tip) => sum + tip.depth * 1.6, 0)
    - foeTips.reduce((sum, tip) => sum + tip.depth * 1.6, 0);
  const echoValue = (state.echoes[player] - state.echoes[opponent]) * 4;
  return me - foe + tipValue + depthValue + echoValue;
}

function simulate(state: NeuralEchoState, player: NeuralEchoPlayer, move: GrowthMove): NeuralEchoState {
  return applyGrowth(state, player, move.tipId, move.children, move.usingEcho).state;
}

function quickMoveScore(state: NeuralEchoState, _player: NeuralEchoPlayer, move: GrowthMove): number {
  const tip = state.branches.find((branch) => branch.id === move.tipId);
  if (!tip) return Number.NEGATIVE_INFINITY;
  return tip.depth * 3 + move.children.length * 2 + (move.usingEcho ? 1.5 : 0);
}

function topMoves(state: NeuralEchoState, player: NeuralEchoPlayer, limit: number): GrowthMove[] {
  return enumerateGrowthMoves(state, player)
    .map((move) => ({ move, score: quickMoveScore(state, player, move) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => entry.move);
}

function opponentBestReply(state: NeuralEchoState, player: NeuralEchoPlayer, limit: number): number {
  const opponent = opponentOf(player);
  const replies = topMoves(state, opponent, limit);
  if (replies.length === 0) return evaluateNeuralEcho(state, player) + 40;
  let worst = Number.POSITIVE_INFINITY;
  for (const reply of replies) {
    const after = simulate(state, opponent, reply);
    const value = evaluateNeuralEcho(after, player);
    if (value < worst) worst = value;
  }
  return worst;
}

export interface NeuralEchoAiChoice {
  move: GrowthMove;
  score: number;
  nodes: number;
}

/**
 * 为当前玩家选择一回合生长。若没有合法选择返回 null。
 */
export function chooseNeuralEchoMove(
  state: NeuralEchoState,
  player: NeuralEchoPlayer,
  level: number,
  random: () => number = Math.random,
): NeuralEchoAiChoice | null {
  const normalized = Math.max(1, Math.min(5, Math.round(level)));
  const moves = enumerateGrowthMoves(state, player);
  if (moves.length === 0) return null;

  if (normalized === 1) {
    const move = moves[Math.floor(random() * moves.length)];
    return { move, score: evaluateNeuralEcho(simulate(state, player, move), player), nodes: 1 };
  }

  const scored = moves.map((move) => {
    const after = simulate(state, player, move);
    return { move, after, immediate: evaluateNeuralEcho(after, player) };
  }).sort((a, b) => b.immediate - a.immediate);

  if (normalized === 2) {
    const poolSize = Math.min(3, scored.length);
    const index = random() < 0.72 ? 0 : Math.floor(random() * poolSize);
    return { move: scored[index].move, score: scored[index].immediate, nodes: moves.length };
  }

  const rootLimit = normalized >= 5 ? 8 : normalized >= 4 ? 6 : 4;
  const replyLimit = normalized >= 5 ? 8 : normalized >= 4 ? 6 : 4;
  let best: NeuralEchoAiChoice | null = null;
  let nodes = 0;

  for (const candidate of scored.slice(0, rootLimit)) {
    const reply = opponentBestReply(candidate.after, player, replyLimit);
    nodes += replyLimit + 1;
    const score = candidate.immediate * 0.35 + reply * 0.65;
    if (!best || score > best.score) best = { move: candidate.move, score, nodes };
  }

  if (!best) {
    return { move: scored[0].move, score: scored[0].immediate, nodes: moves.length };
  }

  // 困难档偶尔在前二里犹豫；专家档基本不失误。
  if (normalized === 4 && scored.length > 1 && random() < 0.08) {
    return { move: scored[1].move, score: scored[1].immediate, nodes };
  }
  return best;
}
