// ============================================================
// 神经交锋 — 多档 AI
// ------------------------------------------------------------
// 游戏是“每轮 3 点行动力 + 脉冲结算”的图对抗。AI 每档的差别：
//   1 新手：随机扩张/放电，早早结束回合；
//   2 简单：只沿强化突触扩张，不碰脉冲；
//   3 普通：会放定向放电和冲击，按脉冲后的预计版图选行动；
//   4 困难：会估算对手下一步的反制，避免把关键节点送掉；
//   5 专家：更完整的对手反制评估 + 神经核/稳定核心权重，优先做必杀脉冲。
// ============================================================

import {
  applyAction,
  endAction,
  previewNode,
  scoreGame,
  type ActionMode,
  type GameState,
  type Side,
} from './engine';

export interface ClashAction {
  mode: Exclude<ActionMode, 'inspect'>;
  source: number;
  target?: number;
}

const OPPOSITE: Record<Side, Side> = { blue: 'red', red: 'blue' };

function sideLabel(side: Side): string {
  return side === 'blue' ? '蓝方' : '红方';
}

function cloneWithMode(state: GameState, mode: ActionMode): GameState {
  return state.mode === mode ? state : { ...state, mode };
}

function simulate(state: GameState, action: ClashAction): GameState {
  return applyAction(cloneWithMode(state, action.mode), action.source, action.target);
}

/** 收集当前行动方的所有合法行动（不包含“结束回合”）。 */
export function generateClashActions(state: GameState): ClashAction[] {
  const side = state.active;
  if (!side || state.phase !== 'actions') return [];
  const actions: ClashAction[] = [];
  const nodes = state.map.nodes;

  for (const node of nodes) {
    if (node.owner !== side) continue;
    if (state.roundStartOwners[node.id] !== side) continue;

    if (state.reverseAvailable[side] && !state.actionTaken[side]) {
      actions.push({ mode: 'reverse', source: node.id });
    }

    for (const target of state.map.adjacency[node.id]) {
      const edgeEnhanced = state.map.edgeLookup.get(
        node.id < target ? `${node.id}:${target}` : `${target}:${node.id}`,
      )?.enhanced === true;
      if (edgeEnhanced && nodes[target].owner === 'neutral') {
        actions.push({ mode: 'expand', source: node.id, target });
      }
      if (edgeEnhanced && nodes[target].owner === OPPOSITE[side] && state.ap[side] >= 2 && !state.shockUsed[side]) {
        actions.push({ mode: 'shock', source: node.id, target });
      }
      if (nodes[target].owner !== 'dead') {
        actions.push({ mode: 'discharge', source: node.id, target });
      }
    }
  }

  // 去重（同一 source/target 的放电只保留一条）。
  const seen = new Set<string>();
  return actions.filter((action) => {
    const key = `${action.mode}:${action.source}:${action.target ?? ''}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** 脉冲后的预计版图分（不修改原局面）。 */
function projectedValue(state: GameState, side: Side): number {
  const enemy = OPPOSITE[side];
  let own = 0;
  let foe = 0;
  for (const node of state.map.nodes) {
    const preview = previewNode(state, node.id);
    const weight = node.core ? 11 : 1;
    if (preview.outcome === side) own += weight;
    else if (preview.outcome === enemy) foe += weight;
  }
  return own - foe;
}

function boardValue(state: GameState, side: Side): number {
  const own = scoreGame(state, side);
  const foe = scoreGame(state, OPPOSITE[side]);
  return (own.ordinary - foe.ordinary)
    + (own.cores - foe.cores) * 10
    + (own.stable - foe.stable) * 2;
}

function actionValue(state: GameState, action: ClashAction, side: Side, level: number): number {
  const after = simulate(state, action);
  if (after === state) return Number.NEGATIVE_INFINITY;

  const board = boardValue(after, side);
  const projected = projectedValue(after, side);
  let score = board * 0.55 + projected * 0.9;

  // 直接抢到神经核是强行动。
  if (action.mode === 'expand' && after.map.nodes[action.target ?? -1]?.core) score += 9;

  if (level >= 4) {
    // 估算对手一步能拿回多少，简单用其最优行动的预计分差。
    const replyGain = bestImmediateGain(after, OPPOSITE[side], level >= 5 ? 14 : 9);
    score -= replyGain * (level >= 5 ? 0.72 : 0.5);
  }
  return score;
}

/** 对手一步的最优“预计版图增益”，用于困难/专家的防守评估。 */
function bestImmediateGain(state: GameState, side: Side, limit: number): number {
  const actions = generateClashActions(state).slice(0, limit);
  if (actions.length === 0) return 0;
  const base = projectedValue(state, side);
  let best = 0;
  for (const action of actions) {
    const after = simulate(state, action);
    if (after === state) continue;
    const gain = projectedValue(after, side) - base;
    if (gain > best) best = gain;
  }
  return Math.max(0, best);
}

function pickWeighted<T>(items: readonly T[], score: (item: T) => number, level: number, random: () => number): T {
  const scored = items
    .map((item) => ({ item, score: score(item) }))
    .sort((a, b) => b.score - a.score);
  const ratio = [1, 0.8, 0.55, 0.28, 0.1][Math.max(0, Math.min(4, level - 1))];
  const k = Math.max(1, Math.min(scored.length, Math.ceil(scored.length * ratio)));
  return scored[Math.floor(random() * k)].item;
}

function planGreedyTurn(state: GameState, side: Side, level: number, random: () => number): GameState {
  let current = state;
  let guard = 0;

  // 新手有时连扩张都懒得做，直接结束；高难度则会把 AP 用光。
  const stopChance = level === 1 ? 0.35 : level === 2 ? 0.12 : 0;

  while (current.phase === 'actions' && current.active === side && current.ap[side] > 0 && guard < 6) {
    guard += 1;
    if (random() < stopChance && guard > 1) break;

    let actions = generateClashActions(current);
    if (level === 2) actions = actions.filter((action) => action.mode === 'expand');
    if (actions.length === 0) break;

    // 低难度会从较差的行动里挑，制造“看起来在操作但不够聪明”的感觉。
    const action = level === 1
      ? actions[Math.floor(random() * actions.length)]
      : pickWeighted(actions, (candidate) => actionValue(current, candidate, side, level), level, random);

    const next = simulate(current, action);
    if (next === current || next.active !== side) break;
    current = next;
    if (current.phase !== 'actions') break;
  }

  return current.phase === 'actions' && current.active === side ? endAction(current) : current;
}

/**
 * AI 完整走完当前回合：执行若干行动并结束行动。
 * 若当前不是 AI 的行动阶段，原样返回。
 */
export function chooseClashTurn(
  state: GameState,
  side: Side,
  level: number,
  random: () => number = Math.random,
): GameState {
  const normalized = Math.max(1, Math.min(5, Math.round(level)));
  if (state.phase !== 'actions' || state.active !== side) return state;
  const next = planGreedyTurn(state, side, normalized, random);
  return next;
}

/** 给 UI 显示的回合摘要。 */
export function clashTurnSummary(before: GameState, after: GameState): string {
  const side = before.active;
  if (!side) return '';
  const apUsed = before.ap[side] - after.ap[side];
  const actions = before.log.length !== after.log.length
    ? after.log[0]?.replace(/^[^ ]+/, '') ?? ''
    : '';
  return `${sideLabel(side)} AI 使用 ${apUsed} 点行动力${actions ? `：${actions}` : ''}`;
}

export { OPPOSITE as oppositeSide };
