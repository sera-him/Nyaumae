// ============================================================
// 神经回响 — 纯规则引擎
// ------------------------------------------------------------
// 原来逻辑全部写在组件里；为了让 AI 能在不触发 React 状态的情况下
// 试算“某个生长点 + 保留哪些子枝 + 是否用回声”，把规则抽到这里。
// ============================================================

export type NeuralEchoPlayer = 'A' | 'B';

export interface NeuralEchoBranch {
  id: number;
  parentId: number | null;
  owner: NeuralEchoPlayer;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  angle: number;
  length: number;
  depth: number;
  active: boolean;
}

export interface NeuralEchoCandidate {
  angle: number;
  length: number;
  x2: number;
  y2: number;
}

export interface NeuralEchoEchoes {
  A: number;
  B: number;
}

export interface NeuralEchoState {
  branches: NeuralEchoBranch[];
  turnIndex: number;
  echoes: NeuralEchoEchoes;
  lastPattern: Record<NeuralEchoPlayer, number[]>;
}

export const NEURAL_ECHO_WIDTH = 760;
export const NEURAL_ECHO_HEIGHT = 560;

export function firstPlayer(round: number): NeuralEchoPlayer {
  let value = round - 1;
  let parity = 0;
  while (value > 0) {
    parity ^= value & 1;
    value >>>= 1;
  }
  return parity === 0 ? 'A' : 'B';
}

export function phaseFor(round: number) {
  if (round <= 4) return { name: '萌生', nameEn: 'Sprout', maxTips: 2, note: '建立树冠 · 暂无剪枝', noteEn: 'Build the canopy · no pruning yet' };
  if (round <= 16) return { name: '扩张', nameEn: 'Expand', maxTips: 2, note: '双枝扩张 · 开放剪枝', noteEn: 'Branches spread · open pruning' };
  if (round <= 24) return { name: '收束', nameEn: 'Converge', maxTips: 1, note: '每次仅保留一个生长枝', noteEn: 'Keep only one growing tip each turn' };
  return { name: '决胜', nameEn: 'Final', maxTips: 1, note: '无紧急再生 · 空间定胜负', noteEn: 'No emergency regrowth · space decides' };
}

export function seedBranches(): NeuralEchoBranch[] {
  return [
    { id: 1, parentId: null, owner: 'A', x1: 205, y1: 548, x2: 205, y2: 500, angle: -90, length: 48, depth: 0, active: true },
    { id: 2, parentId: null, owner: 'B', x1: 555, y1: 548, x2: 555, y2: 500, angle: -90, length: 48, depth: 0, active: true },
  ];
}

export function scoreOf(branches: readonly NeuralEchoBranch[], player: NeuralEchoPlayer): number {
  return Math.round(branches.filter((branch) => branch.owner === player).reduce((sum, branch) => sum + Math.max(1, branch.depth) * branch.length, 0));
}

export function distanceToSegment(px: number, py: number, branch: NeuralEchoBranch): number {
  const dx = branch.x2 - branch.x1;
  const dy = branch.y2 - branch.y1;
  const lengthSquared = dx * dx + dy * dy;
  const t = lengthSquared === 0 ? 0 : Math.max(0, Math.min(1, ((px - branch.x1) * dx + (py - branch.y1) * dy) / lengthSquared));
  return Math.hypot(px - (branch.x1 + t * dx), py - (branch.y1 + t * dy));
}

export function descendantsOf(branches: readonly NeuralEchoBranch[], rootId: number): Set<number> {
  const ids = new Set([rootId]);
  let changed = true;
  while (changed) {
    changed = false;
    branches.forEach((branch) => {
      if (branch.parentId !== null && ids.has(branch.parentId) && !ids.has(branch.id)) {
        ids.add(branch.id);
        changed = true;
      }
    });
  }
  return ids;
}

export function playerForTurn(turnIndex: number): NeuralEchoPlayer {
  const round = Math.min(32, Math.floor(turnIndex / 2) + 1);
  const first = firstPlayer(round);
  return turnIndex % 2 === 0 ? first : first === 'A' ? 'B' : 'A';
}

export function activeTipsFor(branches: readonly NeuralEchoBranch[], player: NeuralEchoPlayer): NeuralEchoBranch[] {
  return branches.filter((branch) => branch.owner === player && branch.active);
}

export function buildCandidates(
  tip: NeuralEchoBranch,
  usingEcho: boolean,
  lastPattern: Record<NeuralEchoPlayer, number[]>,
  player: NeuralEchoPlayer,
): NeuralEchoCandidate[] {
  const opponent = player === 'A' ? 'B' : 'A';
  const offsets = usingEcho
    ? [-34, 0, 34].map((offset, index) => offset + (lastPattern[opponent].includes(index) ? (player === 'A' ? 5 : -5) : 0))
    : [-34, 0, 34];
  const length = Math.max(15, 54 * Math.pow(0.91, tip.depth));
  return offsets.map((offset) => {
    const angle = tip.angle + offset;
    const radians = angle * Math.PI / 180;
    return {
      angle,
      length,
      x2: Math.max(12, Math.min(NEURAL_ECHO_WIDTH - 12, tip.x2 + Math.cos(radians) * length)),
      y2: Math.max(12, Math.min(NEURAL_ECHO_HEIGHT - 12, tip.y2 + Math.sin(radians) * length)),
    };
  });
}

export function allowedChildrenCount(
  state: NeuralEchoState,
  player: NeuralEchoPlayer,
): number {
  const round = Math.min(32, Math.floor(state.turnIndex / 2) + 1);
  const phase = phaseFor(round);
  const activeCount = activeTipsFor(state.branches, player).length;
  return Math.max(0, Math.min(phase.maxTips, 16 - (activeCount - 1)));
}

export interface GrowthOutcome {
  state: NeuralEchoState;
  cuts: number;
  /** 本次剪掉的对手枝条原本贡献的分数，方便 AI 评估收益。 */
  removedScore: number;
}

/**
 * 执行一次生长，完全复刻组件原本的结算顺序。
 * 不修改传入的 state。
 */
export function applyGrowth(
  state: NeuralEchoState,
  player: NeuralEchoPlayer,
  tipId: number,
  selectedChildren: readonly number[],
  usingEcho: boolean,
): GrowthOutcome {
  const tip = state.branches.find((branch) => branch.id === tipId);
  if (!tip || tip.owner !== player || !tip.active) return { state, cuts: 0, removedScore: 0 };
  const round = Math.min(32, Math.floor(state.turnIndex / 2) + 1);
  const candidates = buildCandidates(tip, usingEcho, state.lastPattern, player);
  const children = [...new Set(selectedChildren)].filter((index) => index >= 0 && index < 3).sort();
  if (children.length < 1) return { state, cuts: 0, removedScore: 0 };

  let next = state.branches.map((branch) => branch.id === tip.id ? { ...branch, active: false } : branch);
  let nextId = Math.max(...state.branches.map((branch) => branch.id)) + 1;
  let cuts = 0;
  let removedScore = 0;

  candidates.forEach((candidate, index) => {
    const target = round >= 5
      ? next.find((branch) => branch.owner !== player && distanceToSegment(candidate.x2, candidate.y2, branch) < 6)
      : undefined;
    if (target) {
      const removed = descendantsOf(next, target.id);
      const leavesOpponentWithTip = next.some((branch) => branch.owner !== player && branch.active && !removed.has(branch.id));
      if (leavesOpponentWithTip) {
        for (const branch of next) {
          if (removed.has(branch.id)) {
            removedScore += Math.max(1, branch.depth) * branch.length;
          }
        }
        next = next.filter((branch) => !removed.has(branch.id));
        cuts += removed.size;
      }
    }
    next.push({
      id: nextId++,
      parentId: tip.id,
      owner: player,
      x1: tip.x2,
      y1: tip.y2,
      x2: candidate.x2,
      y2: candidate.y2,
      angle: candidate.angle,
      length: Math.hypot(candidate.x2 - tip.x2, candidate.y2 - tip.y2),
      depth: tip.depth + 1,
      active: children.includes(index),
    });
  });

  const nextTurn = state.turnIndex + 1;
  const nextEchoes = { ...state.echoes };
  if (usingEcho && nextEchoes[player] > 0) nextEchoes[player] -= 1;
  if ([16, 32, 48].includes(nextTurn)) {
    nextEchoes.A = Math.min(2, nextEchoes.A + 1);
    nextEchoes.B = Math.min(2, nextEchoes.B + 1);
  }

  return {
    state: {
      branches: next,
      turnIndex: nextTurn,
      echoes: nextEchoes,
      lastPattern: { ...state.lastPattern, [player]: children },
    },
    cuts,
    removedScore,
  };
}
