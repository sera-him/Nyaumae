import { canUseSkill, computeDisplayProb, getSkillCost, hasProf } from './engine';
import { BASE_R, Profession, Skill, SP_INCOME, WIN_PATTERNS, type TTT3GameState, type TTT3Player } from './types';
import { getCompensation, roundTo5 } from './probGen';

const full = 511;
const lines = WIN_PATTERNS.map(cells => cells.reduce((bits, i) => bits | (1 << i), 0));
const won = Array.from({ length: 512 }, (_, board) => lines.some(line => (board & line) === line));
const bits = Array.from({ length: 512 }, (_, board) => board.toString(2).split('1').length - 1);
const chance = (p: number) => Math.max(.0001, Math.min(.9999, p / 100));
const mask = (index: number) => index < 0 ? 0 : 1 << index;

// Project the board as it is shown to this player. Do not feed decoy truth, hidden
// wheel values, or a shuffled keypad mapping to a search or consume real dice.
export function perceivedState(s: TTT3GameState, player: TTT3Player): TTT3GameState {
  const exact = hasProf(s, player, Profession.MATHEMATICIAN);
  const trueR = BASE_R.map((base, i) => {
    if (s.wheelHidden[i] || s.infoOverload[player] || s.spatialSealPos === i ||
        (s.gridRewriteActive[player] && !s.gridRewriteUnlocked[player][i])) {
      // Prior from the published relative base rates, not the result of a new roll.
      return base * 10.5;
    }
    const displayed = computeDisplayProb(s, player, i);
    const visible = exact ? Math.round(displayed * 100) / 100 : roundTo5(displayed);
    const bonus = s.assassinBonus[player][i] + (s.probSurge[player] ? 20 : 0)
      + (s.venture[player] ? 15 : 0) - s.overdraft[player] * 3;
    return 100 * chance(visible - bonus);
  });
  return { ...s, trueR, displayR: [...trueR] };
}

// At the horizon, score live lines and forks. A full board is not a declared draw:
// the real engine may reopen it with Rolling Thunder on the next turn.
function potential(own: number, other: number) {
  let score = 0;
  for (const line of lines) {
    if (line & other) continue;
    const n = bits[own & line];
    if (n === 2) score += .21;
    if (n === 1) score += .038;
  }
  return Math.min(.8, score);
}

export interface ChanceChoice {
  move: number;
  probability: number;
  score: number;
  win: boolean;
  block: boolean;
  skill?: typeof Skill.PROB_SURGE | typeof Skill.VENTURE | typeof Skill.SPATIAL_SEAL;
  target?: number;
}

// The maze draws a uniform subset of empty squares at the start of the next turn.
// For sorted move scores, integrate the chance that each rank is the best drawn.
function mazeValue(scores: number[], permitted: number) {
  scores.sort((a, b) => b - a);
  const k = Math.min(scores.length, permitted);
  let p = k / scores.length;
  let result = 0;
  for (let i = 0; i <= scores.length - k; i++) {
    result += p * scores[i];
    if (i + k < scores.length) p *= (scores.length - i - k) / (scores.length - i - 1);
  }
  return result;
}

/**
 * Expectiminimax over placement success/failure, with one-ply skill alternatives.
 * Input is already projected onto the acting player's observations. Future SP and
 * newly generated random skills are not treated as known. Memo tables live one call.
 */
export function searchPlacements(
  s: TTT3GameState, us: TTT3Player, moves: number[], level: number, useSkills: boolean,
): ChanceChoice[] {
  const them = (1 - us) as TTT3Player;
  const horizon = level >= 5 ? 8 : level === 4 ? 5 : 3;
  const marks = [0, 0];
  s.board.forEach((c, i) => { if (c) marks[c - 1] |= mask(i); });
  const own = marks[us], other = marks[them];
  const odds = [0, 1].map(p => s.trueR.map((r, i) => r + s.assassinBonus[p][i] - s.overdraft[p] * 3));
  const retries = [0, 1].map(p => hasProf(s, p as TTT3Player, Profession.GAMBLER));
  const rivalIncome = s.skipPunishTurns[them] > 0 ? 0 : SP_INCOME;
  const rivalBoost = !s.fear[them] && s.sp[them] + rivalIncome >= getSkillCost(s, Skill.PROB_SURGE, them) ? 20 : 0;
  const rivalMaze = s.mindMaze[them] > 0 ? s.mazeAllowed[them]?.length : undefined;
  const cache = new Map<number, number>();
  const discount = .965;

  // Approximate one same-square retry after both single-attempt buffs are spent.
  function attempted(p: TTT3Player, i: number, bonus: number) {
    const first = chance(odds[p][i] + bonus);
    return retries[p] ? first + (1 - first) * .2 * chance(odds[p][i]) : first;
  }
  function search(a: number, b: number, ply: number, sealed = 0): number {
    const free = full & ~(a | b);
    if (!free) return 0;
    if (ply >= horizon) return potential(a, b) - potential(b, a);
    // Sealed squares depend on the root action only on the opponent's first reply.
    const key = ((ply * 512 + a) * 512 + b) * 512 + sealed;
    const cached = cache.get(key);
    if (cached !== undefined) return cached;
    const p = ply % 2 ? them : us;
    const fail = -discount * search(b, a, ply + 1);
    const maze = ply === 1 && rivalMaze ? [] as number[] : undefined;
    let best = -Infinity;
    for (let open = free; open; open &= open - 1) {
      const bit = open & -open;
      if (bit === sealed) {
        maze?.push(fail);
        continue;
      }
      const i = 31 - Math.clz32(bit);
      const hit = won[a | bit] ? 1 : -discount * search(b, a | bit, ply + 1);
      const probability = attempted(p, i, ply === 1 ? rivalBoost : 0);
      const v = fail + probability * (hit - fail);
      if (v > best) best = v;
      maze?.push(v);
    }
    if (maze?.length) best = mazeValue(maze, rivalMaze!);
    if (best === -Infinity) best = fail;
    cache.set(key, best);
    return best;
  }

  const available = (skill: Skill) => useSkills && canUseSkill(s, skill, us).ok;
  const carry = s.spatialSealPos === s.prevSealPos ? 0 : mask(s.spatialSealPos);
  const actions: { skill?: ChanceChoice['skill']; target?: number; extra: number; seal: number }[] =
    [{ extra: 0, seal: carry }];
  if (available(Skill.PROB_SURGE) && !s.probSurge[us]) {
    actions.push({ skill: Skill.PROB_SURGE, extra: 20, seal: carry });
  }
  if (available(Skill.VENTURE) && !s.venture[us]) {
    actions.push({ skill: Skill.VENTURE, extra: 15, seal: carry });
  }
  if (level >= 4 && available(Skill.SPATIAL_SEAL) && s.spatialSealPos < 0) {
    for (let i = 0; i < 9; i++) {
      const bit = mask(i);
      if (!((own | other) & bit) && won[other | bit] && moves.some(m => m !== i)) {
        actions.push({ skill: Skill.SPATIAL_SEAL, target: i, extra: 0, seal: bit });
      }
    }
  }
  const choices: ChanceChoice[] = [];
  const currentBonus = (s.probSurge[us] ? 20 : 0) + (s.venture[us] ? 15 : 0);
  for (const action of actions) {
    const { skill, target, extra, seal } = action;
    const miss = -discount * search(other, own, 1, seal);
    for (const move of moves) {
      if (target === move) continue;
      const bit = mask(move);
      const win = won[own | bit];
      const block = won[other | bit];
      const hit = win ? 1 : -discount * search(other, own | bit, 1, seal);
      const p = attempted(us, move, currentBonus + extra);
      const cost = skill ? getSkillCost(s, skill, us) : 0;
      const refund = skill === Skill.VENTURE ? chance(odds[us][move] + currentBonus + extra) * 15 : 0;
      const compensation = s.skipPunishTurns[us] ? 0 : Math.min(getCompensation(move), s.maxSp[us] - s.sp[us]);
      const value = p * hit + (1 - p) * miss + ((1 - p) * compensation + refund - cost) * .002;
      choices.push({ move, win, block, probability: chance(odds[us][move] + currentBonus + extra),
        score: value, skill, target });
    }
  }
  return choices.sort((a, b) => b.score - a.score || b.probability - a.probability || a.move - b.move);
}

