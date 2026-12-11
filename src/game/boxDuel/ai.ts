// ============================================================
// 箱子对决 — 多档 AI
// ------------------------------------------------------------
// 决策核心是“剩余箱子的期望值”与“继续开箱的风险”。
// 五档差异：
//   1 新手：出价大起大落，参赛者容易过早接受；
//   2 简单：看期望值，但不会议价；
//   3 普通：会按阶段调整风险，偶尔议价；
//   4 困难：出价贴近对手接受线，参赛者会谈更好的价；
//   5 专家：更精确的期望值/接受线模型，几乎不做负收益交易。
// ============================================================

export interface BoxCaseLike {
  amount: number;
  opened: boolean;
  isPlayer: boolean;
}

export type BoxContestantAction =
  | { action: 'accept' }
  | { action: 'reject' }
  | { action: 'negotiate'; counter: number };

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
): number {
  const normalized = Math.max(1, Math.min(5, Math.round(level)));
  const expected = remainingExpected(cases);
  if (expected <= 0) return 0;
  const progress = clamp(stageIndex / 8, 0, 1);

  // 阶段越靠后，剩余金额越确定，出价可以越接近期望值。
  const baseRatio = [0.42, 0.58, 0.68, 0.78, 0.86][normalized - 1];
  const ratio = baseRatio + progress * (normalized >= 4 ? 0.1 : 0.22);
  const jitter = [0.34, 0.2, 0.1, 0.05, 0.02][normalized - 1];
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
): BoxContestantAction {
  const normalized = Math.max(1, Math.min(5, Math.round(level)));
  const { expected, high } = remainingSpread(cases);
  if (expected <= 0) return { action: 'accept' };
  const progress = clamp(stageIndex / 8, 0, 1);

  // 可接受的最低比例：越往后越接近期望值；低档位更容易接受低价。
  const acceptRatio = [0.58, 0.7, 0.82, 0.9, 0.94][normalized - 1] + progress * 0.04;
  const ratio = offer / expected;

  // 低难度会误判“高价”：把明显低于期望的出价当成好价。
  if (normalized <= 2 && random() < 0.16) {
    return { action: 'accept' };
  }

  if (ratio >= acceptRatio) return { action: 'accept' };

  // 接近尾盘时，拒绝的代价变高；高档位会用剩余上限判断是否还有翻盘空间。
  if (normalized >= 4 && progress > 0.65 && high > offer * 1.8 && ratio > acceptRatio - 0.12) {
    return { action: 'reject' };
  }

  const canNegotiate = energy > 0 && normalized >= 3 && ratio > 0.5;
  if (canNegotiate && random() < (normalized >= 5 ? 0.85 : normalized === 4 ? 0.65 : 0.35)) {
    const target = expected * (normalized >= 5 ? 0.98 : 0.9);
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
): boolean {
  const normalized = Math.max(1, Math.min(5, Math.round(level)));
  const { expected } = remainingSpread(cases);
  if (expected <= 0) return false;
  const progress = clamp(stageIndex / 8, 0, 1);
  const ratio = counter / expected;

  // 高档位只接受低于期望值的议价；低档位会冲动接受。
  const ceiling = [1.18, 1.12, 1.05, 1.0, 0.97][normalized - 1] + progress * 0.02;
  if (ratio <= ceiling) return true;
  if (normalized <= 2 && random() < 0.25) return true;
  if (normalized >= 4 && ratio <= ceiling + 0.03 && random() < 0.35) return true;
  return false;
}

/** 幸运箱/开箱选择：没有信息差，随机就是最优；低档位会有点可预测。 */
export function chooseCaseIndex(
  cases: readonly BoxCaseLike[],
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
  return available[Math.floor(random() * available.length)].index;
}
