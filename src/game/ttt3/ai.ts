// ============================================================
// 概率三子棋 — AI 系统（含技能使用）
// ============================================================

import type { TTT3GameState, TTT3Player, CellValue, Skill } from './types';
import { Skill as SkillEnum, Profession as ProfessionEnum, WIN_PATTERNS } from './types';
import {
  computeFinalProb, getSkillCost,
  canUseSkill, getProfCost, getRodCost,
} from './engine';
import { perceivedState, searchPlacements } from './planner';
import { randMod } from './probGen';

export interface AIAction {
  type: 'move' | 'skill' | 'buy_prof' | 'key' | 'pass';
  key?: number;
  move?: number;
  skill?: Skill;
  params?: Record<string, unknown>;
  prof?: import('./types').Profession;
  snatch?: boolean;
}

/** 无合法落子时的兜底：先尝试能改变局面/解除封锁的技能，最后才返回无行动 */
function fallbackAction(state: TTT3GameState, player: TTT3Player, level: number, moves: number[]): AIAction {
  if (moves.length > 0) {
    return { type: 'move', move: aiChooseMove(state, player, level) };
  }
  const openers: Skill[] = [
    SkillEnum.ROLLING_THUNDER,
    SkillEnum.SP_SIPHON,
    SkillEnum.SKIP_PROTOCOL,
    SkillEnum.CAPACITOR,
  ];
  for (const sk of openers) {
    if (canUseSkill(state, sk, player).ok) {
      return { type: 'skill', skill: sk };
    }
  }
  return { type: 'pass' };
}

/** AI 决定本回合动作 */
export function aiDecideAction(state: TTT3GameState, player: TTT3Player, level: number): AIAction {
  if (state.gridRewriteActive[player]) {
    // 未使用的键才可按；不能从隐藏映射倒推出想走的物理格。
    const key = state.gridRewriteKeysUsed[player].indexOf(false);
    if ((key < 0 || level >= 4) && canUseSkill(state, SkillEnum.GRID_REWRITE, player).ok) {
      return { type: 'skill', skill: SkillEnum.GRID_REWRITE };
    }
    if (key >= 0) return { type: 'key', key };
    return fallbackAction(state, player, level, []);
  }
  state = perceivedState(state, player);
  const moves = getLegalMoves(state, player);
  if (moves.length === 0) {
    return fallbackAction(state, player, level, moves);
  }

  if (level >= 3) return plannedAction(state, player, level, moves);

  // 如果恐惧中，只能落子
  if (state.fear[player]) {
    return { type: 'move', move: aiChooseMove(state, player, level) };
  }

  // 检查是否有立即获胜的落子
  for (const m of moves) {
    const tempBoard = [...state.board] as CellValue[];
    tempBoard[m] = (player + 1) as CellValue;
    if (checkLine(tempBoard, player)) {
      return { type: 'move', move: m };
    }
  }

  // 检查是否需要阻止对手获胜
  const opp = 1 - player as TTT3Player;
  for (const m of moves) {
    const tempBoard = [...state.board] as CellValue[];
    tempBoard[m] = (opp + 1) as CellValue;
    if (checkLine(tempBoard, opp)) {
      if (level >= 2) {
        const surgeCheck = canUseSkill(state, SkillEnum.PROB_SURGE, player);
        if (surgeCheck.ok && !state.probSurge[player]) {
          return { type: 'skill', skill: SkillEnum.PROB_SURGE };
        }
      }
      return { type: 'move', move: m };
    }
  }

  // SP 溢出避免：购买避雷针（参考 C++ aiChooseMove）
  if (level >= 2 && state.sp[player] >= state.maxSp[player] - 3 && state.sp[player] >= 10 && state.availableRods[player] < 10) {
    const needed = 10 - state.availableRods[player];
    const toBuy = Math.min(needed, Math.floor(state.sp[player] / 2));
    if (toBuy >= 3 && state.sp[player] >= getRodCost(toBuy)) {
      return { type: 'skill', skill: SkillEnum.BUY_ROD, params: { qty: toBuy } };
    }
  }

  // 职业购买（Lv2/Lv3 优先）
  if (level >= 2 && state.profs[player].length < 2) {
    const profAction = aiConsiderBuyProf(state, player, level);
    if (profAction) return profAction;
  }
  if (level === 1 && state.profs[player].length === 0 && randMod(100) < 20) {
    const profAction = aiConsiderBuyProf(state, player, level);
    if (profAction) return profAction;
  }

  const action = level === 1 ? aiLv1SkillOrMove(state, player, moves) : aiLv2SkillOrMove(state, player, moves);

  // 安全网：选中的技能若已不可用（费用/次数/透支上限等），回退到落子或 opener，
  // 避免反复选中失效技能导致回合空转（P0-1）。
  if (action.type === 'skill' && action.skill !== undefined) {
    let available = canUseSkill(state, action.skill, player).ok;
    if (available && action.skill === SkillEnum.BUY_ROD) {
      const qty = (action.params?.qty as number) ?? 1;
      available = state.sp[player] >= getRodCost(qty);
    }
    if (!available) {
      return fallbackAction(state, player, level, moves);
    }
  }
  return action;
}

/** AI 考虑购买职业 */
function aiConsiderBuyProf(state: TTT3GameState, player: TTT3Player, level: number): AIAction | null {
  const opp = 1 - player as TTT3Player;
  const allProfs = [
    ProfessionEnum.ASSASSIN,    // 5: 角落+33%
    ProfessionEnum.GAMBLER,     // 1: 失败补偿
    ProfessionEnum.INVESTOR,    // 6: SP收益
    ProfessionEnum.TYRANT,      // 3: 恐惧
    ProfessionEnum.MONK,        // 4: 恢复SP
    ProfessionEnum.MATHEMATICIAN, // 2
    ProfessionEnum.MATTHEW,     // 7
    ProfessionEnum.CAPITALIST,  // 8
  ];

  for (const prof of allProfs) {
    const owned = state.profs[player].includes(prof);
    if (owned) continue;

    const oppOwned = state.profs[opp].includes(prof);
    const cost = getProfCost(state, prof, player);
    const buyCost = getProfCost(state, prof, player, 5, 3);
    const snatchCost = getProfCost(state, prof, player, 10, 3);

    // Lv3 更倾向夺取对手职业
    if (level >= 3 && oppOwned && state.sp[player] >= snatchCost + 5) {
      return { type: 'buy_prof', prof, snatch: true };
    }

    // 优先买断（ cheaper ）
    if (oppOwned && state.sp[player] >= buyCost + 5) {
      return { type: 'buy_prof', prof, snatch: false };
    }

    // 直接购买
    if (!oppOwned && state.sp[player] >= cost + 5) {
      return { type: 'buy_prof', prof };
    }
  }

  return null;
}

/** Lv1: 随机使用技能或直接落子 */
function aiLv1SkillOrMove(state: TTT3GameState, player: TTT3Player, moves: number[]): AIAction {
  // 30% 概率尝试使用技能
  if (randMod(100) < 30) {
    const skill = pickRandomAvailableSkill(state, player);
    if (skill !== null) {
      const params = buildSkillParams(state, player, skill);
      return { type: 'skill', skill, params };
    }
  }
  return { type: 'move', move: aiLv1Random(moves) };
}

/** Lv2: 贪心策略 */
function aiLv2SkillOrMove(state: TTT3GameState, player: TTT3Player, moves: number[]): AIAction {
  const sp = state.sp[player];

  // 1. PROB_SURGE: 提高成功率
  if (canUseSkill(state, SkillEnum.PROB_SURGE, player).ok && !state.probSurge[player]) {
    return { type: 'skill', skill: SkillEnum.PROB_SURGE };
  }

  // 2. VENTURE: 如果有高概率格子
  if (canUseSkill(state, SkillEnum.VENTURE, player).ok && !state.venture[player]) {
    const maxProb = Math.max(...moves.map(m => computeFinalProb(state, player, m)));
    if (maxProb >= 50) {
      return { type: 'skill', skill: SkillEnum.VENTURE };
    }
  }

  // 3. COLLAPSE: 如果格子概率普遍较低
  if (canUseSkill(state, SkillEnum.COLLAPSE, player).ok) {
    const avgProb = moves.reduce((sum, m) => sum + state.trueR[m], 0) / moves.length;
    if (avgProb < 35) {
      return { type: 'skill', skill: SkillEnum.COLLAPSE };
    }
  }

  // 4. SPATIAL_SEAL: 封锁对手最有威胁的格子
  const sealTarget = findOpponentThreat(state, player);
  if (sealTarget !== null && canUseSkill(state, SkillEnum.SPATIAL_SEAL, player).ok) {
    return { type: 'skill', skill: SkillEnum.SPATIAL_SEAL, params: { pos: sealTarget } };
  }

  // 5. MIND_MAZE: 如果对手有很多好选择
  if (canUseSkill(state, SkillEnum.MIND_MAZE, player).ok && state.mindMaze[player] === 0) {
    const oppMoves = getLegalMoves(state, 1 - player as TTT3Player);
    if (oppMoves.length >= 4) {
      return { type: 'skill', skill: SkillEnum.MIND_MAZE };
    }
  }

  // 6. RENEW: 如果有概率很低的格子
  const renewTarget = findRenewTarget(state, player, moves);
  if (renewTarget !== null && canUseSkill(state, SkillEnum.RENEW, player).ok) {
    return { type: 'skill', skill: SkillEnum.RENEW, params: { pos: renewTarget } };
  }

  // 7. ROLLING_THUNDER: 对手棋子多且空位少
  if (canUseSkill(state, SkillEnum.ROLLING_THUNDER, player).ok) {
    const oppPieces = state.board.filter(v => v === ((1 - player) + 1)).length;
    if (oppPieces >= 2 && moves.length <= 5) {
      return { type: 'skill', skill: SkillEnum.ROLLING_THUNDER };
    }
  }

  // 8. OVERDRAFT: SP 紧缺时
  if (sp < 10 && canUseSkill(state, SkillEnum.OVERDRAFT, player).ok) {
    return { type: 'skill', skill: SkillEnum.OVERDRAFT };
  }

  // 9. 默认落子
  return { type: 'move', move: aiLv2Greedy(state, player, moves) };
}

// 先比较落子、加成与封印的期望结果。每次只返回一个动作，技能结算后再读真实局面。
function plannedAction(s: TTT3GameState, player: TTT3Player, level: number, moves: number[]): AIAction {
  const best = searchPlacements(s, player, moves, level, true)[0];
  const move: AIAction = { type: 'move', move: best.move };
  if (s.fear[player]) return move;
  const skillReady = (skill: Skill) => canUseSkill(s, skill, player).ok;
  const enemy = (1 - player) as TTT3Player;
  const sp = s.sp[player];
  // 末局只剩极低概率的格子时，优先永久重掷，避免双方长期反复落空。
  if (level >= 4 && moves.length <= 2 && !s.wheelHidden[best.move] && !s.infoOverload[player] &&
      computeFinalProb(s, player, best.move) < 17 && skillReady(SkillEnum.RENEW)) {
    return { type: 'skill', skill: SkillEnum.RENEW, params: { pos: best.move } };
  }
  if (level >= 4 && s.overdraft[player] && sp >= 15 && skillReady(SkillEnum.DEBT) &&
      !s.skillUsedTurn[player][SkillEnum.OVERDRAFT]) {
    return { type: 'skill', skill: SkillEnum.DEBT };
  }
  // 两条直线同时受威胁时，低成功率的孤注一掷通常不如清场。
  if (!best.win && best.score < -.48 && skillReady(SkillEnum.ROLLING_THUNDER) &&
      s.board.filter(c => c === enemy + 1).length >= 2) {
    return { type: 'skill', skill: SkillEnum.ROLLING_THUNDER };
  }
  if (best.skill) {
    return { type: 'skill', skill: best.skill,
      params: best.target === undefined ? undefined : { pos: best.target } };
  }
  if (level >= 4 && (best.win || best.block) && best.probability < .8) {
    // 仅在关键一步、只差一次透支且没有涨价/惩罚时考虑借款。
    const gap = getSkillCost(s, SkillEnum.PROB_SURGE, player) - sp;
    if (gap > 0 && gap <= 3 && !s.venture[player] && !s.probSurge[player] &&
        !s.skillUsedTurn[player][SkillEnum.PROB_SURGE] && !s.tyrantActive[player] &&
        !s.skipPunishTurns[player] && skillReady(SkillEnum.OVERDRAFT)) {
      return { type: 'skill', skill: SkillEnum.OVERDRAFT };
    }
    if (best.probability < .25 && skillReady(SkillEnum.RENEW)) {
      return { type: 'skill', skill: SkillEnum.RENEW, params: { pos: best.move } };
    }
  }
  if (level >= 4 && !best.win && !best.block && sp >= 18 && moves.length >= 5) {
    const prof = aiConsiderBuyProf(s, player, level);
    if (prof) return prof;
  }
  if (level >= 5 && !best.win && !best.block && !s.mindMaze[enemy] &&
      best.score < -.15 && moves.length >= 3 && skillReady(SkillEnum.MIND_MAZE)) {
    return { type: 'skill', skill: SkillEnum.MIND_MAZE };
  }
  return move;
}

// ============================================================
// 技能目标选择辅助函数
// ============================================================

/** 寻找需要renew的格子：概率最低的空格 */
function findRenewTarget(state: TTT3GameState, player: TTT3Player, moves: number[]): number | null {
  if (moves.length === 0) return null;
  let best = moves[0];
  let worstProb = Infinity;
  for (const m of moves) {
    const prob = computeFinalProb(state, player, m);
    if (prob < worstProb) {
      worstProb = prob;
      best = m;
    }
  }
  return worstProb < 30 ? best : null;
}

/** 寻找Decoy目标：概率中等（40-60%）的空格 */
function findDecoyTarget(state: TTT3GameState, player: TTT3Player, moves: number[]): number | null {
  const candidates = moves.filter(m => {
    const p = computeFinalProb(state, player, m);
    return p >= 35 && p <= 65;
  });
  if (candidates.length === 0) return null;
  // 选择最接近 50% 的
  return candidates.sort((a, b) => {
    const da = Math.abs(computeFinalProb(state, player, a) - 50);
    const db = Math.abs(computeFinalProb(state, player, b) - 50);
    return da - db;
  })[0];
}

/** 寻找Wheel目标：概率最低的空格 */
function findWheelTarget(state: TTT3GameState, player: TTT3Player, moves: number[]): number | null {
  if (moves.length === 0) return null;
  let best = moves[0];
  let worstProb = Infinity;
  for (const m of moves) {
    const prob = computeFinalProb(state, player, m);
    if (prob < worstProb) {
      worstProb = prob;
      best = m;
    }
  }
  return worstProb < 35 ? best : null;
}

/** 寻找对手最有威胁的格子（能形成三连的空格） */
function findOpponentThreat(state: TTT3GameState, player: TTT3Player): number | null {
  const opp = 1 - player as TTT3Player;
  const oppVal = (opp + 1) as CellValue;
  const lines: [number, number, number][] = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6],
  ];
  for (const [a, b, c] of lines) {
    const cells = [state.board[a], state.board[b], state.board[c]];
    const oppCount = cells.filter(v => v === oppVal).length;
    const emptyCount = cells.filter(v => v === 0).length;
    if (oppCount === 2 && emptyCount === 1) {
      // 返回那个空格
      if (state.board[a] === 0) return a;
      if (state.board[b] === 0) return b;
      if (state.board[c] === 0) return c;
    }
  }
  return null;
}

/** 随机选择一个可用技能 */
function pickRandomAvailableSkill(state: TTT3GameState, player: TTT3Player): Skill | null {
  const quickSkills: Skill[] = [
    SkillEnum.PROB_SURGE, SkillEnum.VENTURE, SkillEnum.RENEW,
    SkillEnum.COLLAPSE, SkillEnum.MIND_MAZE, SkillEnum.SPATIAL_SEAL,
    SkillEnum.DECOY, SkillEnum.WHEEL, SkillEnum.OVERDRAFT,
    SkillEnum.INFO_OVERLOAD, SkillEnum.GRID_REWRITE,
    SkillEnum.ROLLING_THUNDER,
  ];
  const available = quickSkills.filter(s => canUseSkill(state, s, player).ok);
  if (available.length === 0) return null;
  return available[randMod(available.length)];
}

/** 构建技能参数 */
function buildSkillParams(state: TTT3GameState, player: TTT3Player, skill: Skill): Record<string, unknown> | undefined {
  const moves = getLegalMoves(state, player);
  switch (skill) {
    case SkillEnum.RENEW:
      return { pos: findRenewTarget(state, player, moves) ?? moves[0] };
    case SkillEnum.SPATIAL_SEAL:
      return { pos: findOpponentThreat(state, player) ?? moves[0] };
    case SkillEnum.DECOY:
      return { pos: findDecoyTarget(state, player, moves) ?? moves[0] };
    case SkillEnum.WHEEL:
      return { pos: findWheelTarget(state, player, moves) ?? moves[0] };
    case SkillEnum.DEPLOY_ROD: {
      // 部署到概率最高的空格（自己接下来想下的位置）
      if (moves.length === 0) return undefined;
      const best = moves.reduce((best, m) =>
        computeFinalProb(state, player, m) > computeFinalProb(state, player, best) ? m : best
      );
      return { pos: best };
    }
    case SkillEnum.SWAP_FATES: {
      if (moves.length < 2) return undefined;
      const a = moves[randMod(moves.length)];
      let b = moves[randMod(moves.length)];
      while (b === a && moves.length > 1) b = moves[randMod(moves.length)];
      return { a, b };
    }
    default:
      return undefined;
  }
}

// ============================================================
// 原有落子逻辑（保留）
// ============================================================

export function aiChooseMove(state: TTT3GameState, player: TTT3Player, level: number): number {
  const moves = getLegalMoves(state, player);
  if (moves.length === 0) return -1;

  const view = perceivedState(state, player);
  if (level <= 1) return aiLv1Random(moves);
  if (level === 2) return aiLv2Greedy(view, player, moves);
  return searchPlacements(view, player, moves, level, false)[0].move;
}

/** 获取合法格子（物理位置 0-8） */
export function getLegalMoves(state: TTT3GameState, player: TTT3Player): number[] {
  // 封锁期间只能按数字键，不能指定物理格，即使它已经翻开。
  if (state.gridRewriteActive[player]) return [];
  const moves: number[] = [];
  for (let i = 0; i < 9; i++) {
    if (state.board[i] !== 0) continue;
    if (state.spatialSealPos === i) continue;
    if (state.mindMaze[player] > 0) {
      const allowed = state.mazeAllowed[player];
      if (allowed && !allowed.includes(i)) continue;
    }
    moves.push(i);
  }
  return moves;
}

function aiLv1Random(moves: number[]): number {
  return moves[randMod(moves.length)];
}

function aiLv2Greedy(state: TTT3GameState, player: TTT3Player, moves: number[]): number {
  const posWeight = [3, 2, 3, 2, 4, 2, 3, 2, 3];
  const comp = [4, 6, 4, 6, 3, 6, 4, 6, 4];

  let bestMove = moves[0];
  let bestScore = -Infinity;

  for (const m of moves) {
    const prob = computeFinalProb(state, player, m);
    const pSuccess = prob / 100;
    const pFail = 1 - pSuccess;

    let score = pSuccess * posWeight[m] * 10 + pFail * comp[m] + state.rods[player][m] * 3.0;

    const tempBoard = [...state.board] as CellValue[];
    tempBoard[m] = (player + 1) as CellValue;
    if (checkLine(tempBoard, player)) {
      score += 1000;
    }

    const opp = 1 - player as TTT3Player;
    const tempBoard2 = [...state.board] as CellValue[];
    tempBoard2[m] = (opp + 1) as CellValue;
    if (checkLine(tempBoard2, opp)) {
      score += 500;
    }

    if (score > bestScore) {
      bestScore = score;
      bestMove = m;
    }
  }

  return bestMove;
}

function checkLine(board: CellValue[], player: TTT3Player): boolean {
  return WIN_PATTERNS.some(line => line.every(i => board[i] === player + 1));
}
