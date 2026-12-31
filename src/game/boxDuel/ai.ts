import { planContestant, planCounterResponse, planOffer, type BoxContext } from './forecast';

// The three introductory levels use increasingly reliable estimates. Lv4
// projects the final score, Lv5 also considers all the remaining role swaps.
export interface BoxCaseLike {
  amount: number;
  opened: boolean;
  isPlayer: boolean;
}

export type BoxContestantAction =
  | { action: 'accept' }
  | { action: 'reject' }
  | { action: 'negotiate'; counter: number };

const pool = (cases:readonly BoxCaseLike[]) => cases.filter(c => !c.opened).map(c => c.amount).sort((a,b) => a - b);

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

export function remainingExpected(cases: readonly BoxCaseLike[]): number {
  const remaining = cases.filter((item) => !item.opened);
  if (remaining.length === 0) return 0;
  return remaining.reduce((sum, item) => sum + item.amount, 0) / remaining.length;
}

export function remainingSpread(cases: readonly BoxCaseLike[]): { low: number; high: number; expected: number } {
  const remaining = cases.filter((item) => !item.opened);
  if (remaining.length === 0) return { low: 0, high: 0, expected: 0 };
  const amounts = remaining.map((item) => item.amount);
  return {
    low: Math.min(...amounts),
    high: Math.max(...amounts),
    expected: amounts.reduce((sum, value) => sum + value, 0) / amounts.length,
  };
}

/**
 * 资本家出价。stageIndex 为 0..8（对应 I..IX 阶段）。
 */
export function chooseCapitalistOffer(
  cases: readonly BoxCaseLike[],
  stageIndex: number,
  level: number,
  random: () => number = Math.random,
  context?: BoxContext,
): number {
  const normalized = Math.max(1, Math.min(5, Math.round(level)));
  const expected = remainingExpected(cases);
  if (expected <= 0) return 0;
  if (normalized >= 4) return planOffer(pool(cases),stageIndex,normalized,context);
  const progress = clamp(stageIndex / 8, 0, 1);

  // 阶段越靠后，剩余金额越确定，出价可以越接近期望值。
  const baseRatio = [0.42, 0.58, 0.68][normalized - 1];
  const ratio = baseRatio + progress * 0.22;
  const jitter = [0.34, 0.2, 0.1][normalized - 1];
  const noise = 1 + (random() - 0.5) * jitter * 2;
  let offer = expected * ratio * noise;

  // 低难度偶尔会给出离谱高价/低价。
  if (normalized <= 2 && random() < 0.18) {
    offer *= random() < 0.5 ? 0.55 : 1.55;
  }

  // 四舍五入到人类会写的价位。
  if (offer >= 10000) offer = Math.round(offer / 1000) * 1000;
  else if (offer >= 1000) offer = Math.round(offer / 100) * 100;
  else if (offer >= 100) offer = Math.round(offer / 10) * 10;
  else if (offer >= 1) offer = Math.round(offer);
  else offer = Math.round(offer * 100) / 100;
  return Math.max(0, offer);
}

/** 参赛者是否接受、拒绝或议价。 */
export function chooseContestantAction(
  offer: number,
  cases: readonly BoxCaseLike[],
  energy: number,
  stageIndex: number,
  level: number,
  random: () => number = Math.random,
  context?: BoxContext,
): BoxContestantAction {
  const normalized = Math.max(1, Math.min(5, Math.round(level)));
  const { expected, high } = remainingSpread(cases);
  if (expected <= 0) return { action: 'accept' };
  if (normalized >= 4) return planContestant(pool(cases),offer,energy,stageIndex,normalized,context);
  const progress = clamp(stageIndex / 8, 0, 1);

  // 可接受的最低比例：越往后越接近期望值；低档位更容易接受低价。
  const acceptRatio = [0.58, 0.7, 0.82][normalized - 1] + progress * 0.04;
  const ratio = offer / expected;

  // 低难度会误判“高价”：把明显低于期望的出价当成好价。
  if (normalized <= 2 && random() < 0.16) {
    return { action: 'accept' };
  }

  if (ratio >= acceptRatio) return { action: 'accept' };

  const canNegotiate = energy > 0 && normalized >= 3 && ratio > 0.5;
  if (canNegotiate && random() < 0.35) {
    const target = expected * 0.9;
    const counter = Math.max(offer, Math.min(target, high * 0.92));
    return { action: 'negotiate', counter: Math.round(counter * 100) / 100 };
  }

  return { action: 'reject' };
}

/** 资本家是否接受参赛者的议价。 */
export function chooseCapitalistCounterDecision(
  counter: number,
  cases: readonly BoxCaseLike[],
  stageIndex: number,
  level: number,
  random: () => number = Math.random,
  context?: BoxContext,
): boolean {
  const normalized = Math.max(1, Math.min(5, Math.round(level)));
  const { expected } = remainingSpread(cases);
  if (expected <= 0) return false;
  if (normalized >= 4) return planCounterResponse(pool(cases),counter,normalized,context);
  const progress = clamp(stageIndex / 8, 0, 1);
  const ratio = counter / expected;

  // 低档位可能冲动接受。
  const ceiling = [1.18, 1.12, 1.05][normalized - 1] + progress * 0.02;
  if (ratio <= ceiling) return true;
  if (normalized <= 2 && random() < 0.25) return true;
  return false;
}

/** 幸运箱/开箱选择：没有信息差，随机就是最优；低档位会有点可预测。 */
export function chooseCaseIndex(
  cases: readonly Pick<BoxCaseLike, "opened" | "isPlayer">[],
  level: number,
  random: () => number = Math.random,
  excludePlayerCase = false,
): number {
  const available = cases
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => !item.opened && (!excludePlayerCase || !item.isPlayer));
  if (available.length === 0) return -1;
  const normalized = Math.max(1, Math.min(5, Math.round(level)));
  if (normalized === 1) return available[0].index;
  return available[Math.min(available.length-1,Math.floor(random() * available.length))].index;
}
