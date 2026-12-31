// 神经交锋。困难和专家规划一整轮，再让对手按实际先后手规则回应。
import { normalizeAiDifficulty } from '../ai/difficulty';
import {
  applyAction, endAction, legalTargets, previewPulse, resolveFinalPulse, resolvePulse, scoreGame, voteOutcome,
  type ActionMode, type GameState, type Owner, type PulsePreview, type Side,
} from './engine';

export interface ClashAction {
  mode: Exclude<ActionMode, 'inspect'>;
  source: number;
  target?: number;
}

export interface ClashPlan {
  actions: ClashAction[];
  /** 本方行动结束后的真实局面。推演中的对手行动和脉冲不会写回这里。 */
  after: GameState;
  /** null 表示没有推演对手。空数组表示对手最好的选择是直接结束行动。 */
  reply: ClashAction[] | null;
}

const OPPOSITE: Record<Side, Side> = { blue: 'red', red: 'blue' };
const modes = ['expand', 'shock', 'discharge', 'reverse'] as const;
const WIN = 1_000_000;

export function generateClashActions(state: GameState): ClashAction[] {
  if (!state.active || state.phase !== 'actions') return [];
  const result: ClashAction[] = [];
  for (const { id, owner } of state.map.nodes) {
    if (owner !== state.active || state.roundStartOwners[id] !== owner) continue;
    for (const mode of modes) {
      for (const target of legalTargets(state, id, mode)) {
        result.push(mode === 'reverse' ? { mode, source: id } : { mode, source: id, target });
      }
    }
  }
  return result;
}

function simulate(state: GameState, action: ClashAction): GameState {
  const input = state.mode === action.mode ? state : { ...state, mode: action.mode };
  const next = applyAction(input, action.source, action.target);
  // 非法行动只改变了临时 mode，不能把这种状态当作已走一步。
  return next === input ? state : next;
}

interface Line {
  state: GameState;
  actions: ClashAction[];
}

function finish(line: Line) {
  return line.state.phase === 'actions' ? endAction(line.state) : line.state;
}

/** 当前双方都不再追加动作时的真实结算，包括第 24 轮的无临时效果脉冲。 */
export function settleClashTurn(state: GameState): GameState {
  let next = state;
  if (next.phase === 'actions') next = endAction(next);
  if (next.phase === 'actions') next = endAction(next);
  if (next.phase === 'pulse-ready') next = resolvePulse(next);
  if (next.phase === 'final-ready') next = resolveFinalPulse(next);
  return next;
}

function boardValue(state: GameState, side: Side): number {
  const enemy = OPPOSITE[side];
  const own = scoreGame(state, side), foe = scoreGame(state, enemy);
  const margin = own.total - foe.total;
  if (state.phase === 'finished') {
    if (state.winner === 'draw') return 0;
    return (state.winner === side ? WIN : -WIN) + margin;
  }
  // 总分已含稳定核奖励。下一轮潜在激活点只按部分收益估算。
  let potential = 0;
  const pulse = previewPulse(state, false);
  for (const node of state.map.nodes) {
    if (node.owner !== 'neutral') continue;
    const owner = pulse[node.id].outcome;
    const weight = node.core ? 10 : 1;
    potential += owner === side ? weight : owner === enemy ? -weight : 0;
  }
  return margin + 0.32 * potential + 0.03 * (own.internalEnhanced - foe.internalEnhanced)
    + 0.6 * (Number(state.reverseAvailable[side]) - Number(state.reverseAvailable[enemy]));
}

function signed(owner: Owner, side: Side) {
  return owner === side ? 1 : owner === OPPOSITE[side] ? -1 : 0;
}

// 同一动作从不同源点到达同一目标只改变日志与选中框。新扩张点本轮不能发起行动，
// 因此每方只需枚举一次起始动作，后续候选按实际 AP、已用技能与目标状态筛选。
function distinctActions(state: GameState) {
  const seen = new Set<string>();
  return generateClashActions(state).filter(action => {
    const key = action.mode + (action.target ?? action.source);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function winningExpansion(state: GameState, side: Side, actions: ClashAction[]): Line | null {
  const needed = state.map.nodes.filter(n => n.core && n.owner !== side).length;
  if (!needed || needed > state.ap[side]) return null;
  const path = actions.filter(a => a.mode === 'expand' && state.map.nodes[a.target!].core);
  if (path.length !== needed) return null;
  const won = path.reduce(simulate, state);
  return won.winner === side ? { state: won, actions: path } : null;
}

interface Candidate {
  parent: Line;
  action: ClashAction;
  rank: number;
  key: string;
}

// 局部票差只用于给候选排序。各行动序列的最终分值由正式引擎结算。
function rankActions(line: Line, side: Side, available: ClashAction[], reverse: boolean) {
  const { state, actions } = line;
  const { nodes, adjacency, edgeLookup } = state.map;
  const pulse = previewPulse(state);
  const projected = pulse.reduce((total, p, i) => total + signed(p.outcome, side) * (nodes[i].core ? 10 : 1), 0);
  const previous = actions.map(a => a.mode + (a.target ?? a.source));
  const candidates: Candidate[] = [];
  const delta = (id: number, outcome: Owner) =>
    (signed(outcome, side) - signed(pulse[id].outcome, side)) * (nodes[id].core ? 10 : 1);
  function boost(id: number, votes: number, shock = false) {
    const p = pulse[id];
    const defense = shock ? (nodes[id].core ? 2 : 1) : 0;
    const blue = p.blue + (side === 'blue' ? votes : defense);
    const red = p.red + (side === 'red' ? votes : defense);
    return delta(id, voteOutcome(nodes[id].owner, nodes[id].core, blue, red, shock ? side : p.shockedBy));
  }
  for (const action of available) {
    if ((action.mode === 'reverse') !== reverse) continue;
    const id = action.target ?? action.source;
    const node = nodes[id];
    let gain = 0;
    switch (action.mode) {
      case 'expand':
        if (node.owner !== 'neutral') continue;
        gain = delta(id, side);
        for (const n of adjacency[id]) {
          const edge = edgeLookup.get(id < n ? id + ':' + n : n + ':' + id)!;
          gain += boost(n, 1 + Number(edge.enhanced) + Number(node.core));
        }
        break;
      case 'shock':
        if (state.ap[side] < 2 || state.shockUsed[side]) continue;
        gain = boost(id, 2, true);
        // 可以先冲击再定向放电，不能因为少一票就在第一步筛掉组合。
        if (!gain && state.ap[side] >= 3 && !state.discharges.some(d => d.side === side && d.target === id)) {
          gain = boost(id, 3, true) * 0.9;
        }
        break;
      case 'discharge':
        if (state.discharges.some(d => d.side === side && d.target === id)) continue;
        gain = boost(id, 1);
        // 放电能留在扩张、冲击之后再做。当前不改变结果的放电仅保留有防守意义的票。
        if (!gain && !defensiveVote(pulse[id], node.owner, node.core, side, state)) continue;
        break;
      case 'reverse':
        gain = boost(id, 2);
        for (const n of adjacency[id]) gain += boost(n, 2);
        break;
    }
    const key = [...previous, action.mode + id].sort().join('|');
    candidates.push({ parent: line, action, rank: projected + gain, key });
  }
  return candidates;
}

function defensiveVote(p: PulsePreview, owner: Owner, core: boolean, side: Side, state: GameState) {
  if (state.actionTaken[OPPOSITE[side]] || p.shockedBy || owner === 'dead') return false;
  const lead = side === 'blue' ? p.blue - p.red : p.red - p.blue;
  if (owner === side) return lead === (core ? -2 : 0) || lead === (core ? -1 : 1);
  return owner === 'neutral' && p.outcome === side && lead === 1;
}

function bestLines(candidates: Candidate[], width: number) {
  candidates.sort((a, b) => b.rank - a.rank);
  const result: Line[] = [];
  const seen = new Set<string>();
  for (const { parent, action, key } of candidates) {
    if (seen.has(key)) continue;
    seen.add(key);
    const state = simulate(parent.state, action);
    if (state === parent.state) continue;
    result.push({ state, actions: [...parent.actions, action] });
    if (result.length === width) break;
  }
  return result;
}

// 按已消耗的 AP 分层。两点冲击和两个一点行动竞争同一层，不会被错误挤到下一轮。
function searchTurns(state: GameState, side: Side, width: number) {
  const available = distinctActions(state);
  const win = winningExpansion(state, side, available);
  if (win) return [win];
  const start: Line = { state, actions: [] };
  const free = bestLines(rankActions(start, side, available, true), width);
  const lines = [start, ...free];
  const budget = state.ap[side];
  const layers = Array.from({ length: budget + 1 }, () => [] as Candidate[]);
  let frontier = lines.slice();
  for (let used = 0; used < budget; used++) {
    for (const parent of frontier) {
      if (parent.state.phase !== 'actions') continue;
      for (const c of rankActions(parent, side, available, false)) {
        const cost = c.action.mode === 'shock' ? 2 : 1;
        layers[used + cost].push(c);
      }
    }
    frontier = bestLines(layers[used + 1], width);
    lines.push(...frontier);
  }
  // 每层都允许结束，避免浪费反向脉冲、打破有利的平票或提前送出胜势。
  return lines.map(line => ({ line, value: boardValue(settleClashTurn(line.state), side) }))
    .sort((a, b) => b.value - a.value || a.line.actions.length - b.line.actions.length)
    .map(item => item.line);
}

function casualTurn(state: GameState, side: Side, level: number, random: () => number): Line {
  const actions: ClashAction[] = [];
  let current = state;
  while (current.phase === 'actions' && current.active === side && current.ap[side] > 0) {
    const options = distinctActions(current).filter(a => level === 1 || a.mode === 'expand');
    if (!options.length || (actions.length && random() < (level === 1 ? 0.35 : 0.12))) break;
    const action = options[Math.min(options.length - 1, Math.floor(random() * options.length))];
    const next = simulate(current, action);
    if (next === current) break;
    current = next;
    actions.push(action);
  }
  return { state: current, actions };
}

export function planClashTurn(
  state: GameState, side: Side, level: number, random: () => number = Math.random,
): ClashPlan {
  if (state.phase !== 'actions' || state.active !== side) return { actions: [], after: state, reply: null };
  const tier = normalizeAiDifficulty(level);
  const lines = tier <= 2 ? [casualTurn(state, side, tier, random)]
    : searchTurns(state, side, tier === 5 ? 12 : tier === 4 ? 7 : 4);
  let best = lines[tier === 3 ? Math.min(lines.length - 1, Math.floor(random() * Math.min(3, lines.length))) : 0];
  let reply: ClashAction[] | null = null;
  if (tier >= 4 && finish(best).active === OPPOSITE[side]) {
    let bestValue = -Infinity;
    for (const line of lines.slice(0, tier === 5 ? 9 : 5)) {
      const after = finish(line);
      if (after.phase === 'finished') { best = line; reply = null; break; }
      // 只在对手仍有本轮行动权时搜索反击。后手结束会直接结算，不能替对手多走一轮。
      const response = searchTurns(after, OPPOSITE[side], tier === 5 ? 6 : 3)[0];
      const value = boardValue(settleClashTurn(response.state), side);
      if (value > bestValue) {
        bestValue = value;
        best = line;
        reply = response.actions;
      }
    }
  }
  return { actions: best.actions, after: finish(best), reply };
}

export function chooseClashTurn(
  state: GameState, side: Side, level: number, random: () => number = Math.random,
): GameState {
  return planClashTurn(state, side, level, random).after;
}

export function clashTurnSummary(before: GameState, after: GameState): string {
  const side = before.active;
  if (!side) return '';
  const label = side === 'blue' ? '蓝方' : '红方';
  const used = before.ap[side] - after.ap[side];
  const reversed = before.reverseAvailable[side] && !after.reverseAvailable[side];
  const recent = after.log.find(entry => entry.startsWith(label));
  if (!used && !reversed) return label + ' AI 结束行动，保留当前局面。';
  return label + ' AI 使用 ' + used + ' 点行动力' + (recent ? ' · ' + recent : '');
}

export { OPPOSITE as oppositeSide };
