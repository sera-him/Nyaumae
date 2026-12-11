// ============================================================
// 全站统一的 AI 难度阶梯
// ------------------------------------------------------------
// PVP 游戏共用同一套五档难度，让玩家在不同游戏里看到相同的
// “新手 → 专家”预期，同时允许每款游戏按自己的规则决定：
// 搜索深度、随机失误率、信息利用程度、反应速度等。
// ============================================================

export type AiDifficultyLevel = 1 | 2 | 3 | 4 | 5;

export interface AiDifficultyInfo {
  readonly level: AiDifficultyLevel;
  readonly key: 'novice' | 'easy' | 'normal' | 'hard' | 'expert';
  readonly name: string;
  readonly nameEn: string;
  readonly summary: string;
  readonly summaryEn: string;
  readonly description: string;
  readonly descriptionEn: string;
  /** 进度条 / 选中态使用的颜色。 */
  readonly color: string;
}

export const AI_DIFFICULTIES: readonly AiDifficultyInfo[] = [
  {
    level: 1,
    key: 'novice',
    name: '新手',
    nameEn: 'Novice',
    summary: '会犯明显错误',
    summaryEn: 'Makes obvious mistakes',
    description: '第一次接触这款游戏也能赢：AI 会漏看威胁，偶尔做出对自己不利的选择。',
    descriptionEn: 'Beatable on a first try: the AI overlooks threats and sometimes picks a move that hurts itself.',
    color: '#6ee7b7',
  },
  {
    level: 2,
    key: 'easy',
    name: '简单',
    nameEn: 'Easy',
    summary: '会抓明显机会',
    summaryEn: 'Takes obvious chances',
    description: '能抓住直接的得分和胜利机会，但不会预判你的下一步，仍会送掉优势。',
    descriptionEn: 'Takes direct scoring and winning chances, but does not anticipate your next move and still gives away advantages.',
    color: '#7dd3fc',
  },
  {
    level: 3,
    key: 'normal',
    name: '普通',
    nameEn: 'Normal',
    summary: '稳定应对',
    summaryEn: 'Solid and steady',
    description: '正常发挥：会保护关键单位与资源、处理眼前威胁，并按局面价值做选择。适合大多数对局。',
    descriptionEn: 'Plays a normal game: protects key units and resources, answers immediate threats and picks moves by position value.',
    color: '#fbbf24',
  },
  {
    level: 4,
    key: 'hard',
    name: '困难',
    nameEn: 'Hard',
    summary: '会预判回应',
    summaryEn: 'Reads your replies',
    description: '会计算你的一步回应，主动制造双重威胁，很少把关键单位送到能白吃的位置。',
    descriptionEn: 'Looks one reply ahead, creates double threats and rarely leaves a key unit hanging.',
    color: '#fb923c',
  },
  {
    level: 5,
    key: 'expert',
    name: '专家',
    nameEn: 'Expert',
    summary: '抓失误、算变化',
    summaryEn: 'Punishes mistakes',
    description: '会算多步变化、利用信息差并惩罚失误；不保证不可战胜，但几乎不会主动送礼。',
    descriptionEn: 'Calculates several moves ahead, exploits information gaps and punishes mistakes; not unbeatable, but rarely gifts an advantage.',
    color: '#f87171',
  },
] as const;

export const DEFAULT_AI_DIFFICULTY: AiDifficultyLevel = 3;

export function normalizeAiDifficulty(value: number | null | undefined): AiDifficultyLevel {
  const rounded = Math.round(Number(value ?? DEFAULT_AI_DIFFICULTY));
  if (!Number.isFinite(rounded)) return DEFAULT_AI_DIFFICULTY;
  return Math.min(5, Math.max(1, rounded)) as AiDifficultyLevel;
}

export function aiDifficulty(value: number | null | undefined): AiDifficultyInfo {
  return AI_DIFFICULTIES[normalizeAiDifficulty(value) - 1];
}

export function aiDifficultyName(value: number | null | undefined, en = false): string {
  const info = aiDifficulty(value);
  return en ? info.nameEn : info.name;
}

export function aiDifficultySummary(value: number | null | undefined, en = false): string {
  const info = aiDifficulty(value);
  return en ? info.summaryEn : info.summary;
}

export function aiDifficultyDescription(value: number | null | undefined, en = false): string {
  const info = aiDifficulty(value);
  return en ? info.descriptionEn : info.description;
}

/** 把 1–5 档映射到任意区间，便于给搜索深度、误差率等参数取值。 */
export function aiLevelScale(value: number | null | undefined, min: number, max: number): number {
  const t = (normalizeAiDifficulty(value) - 1) / 4;
  return min + (max - min) * t;
}

/** 低档位更容易“看漏”：返回 0–1 之间的失误概率。 */
export function aiMistakeChance(value: number | null | undefined): number {
  return [0.42, 0.26, 0.12, 0.04, 0][normalizeAiDifficulty(value) - 1];
}

/** 可复现的伪随机数（用于测试和同一难度下的稳定表现）。 */
export function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * 按分数排序后取“前 k 名中的随机一个”。
 * 1 档 k 最大，5 档 k = 1，形成自然的强弱差。
 */
export function chooseScoredIndex(
  scores: readonly number[],
  level: number | null | undefined,
  random: () => number = Math.random,
): number {
  if (scores.length === 0) return -1;
  const normalized = normalizeAiDifficulty(level);
  const ratio = [0.9, 0.65, 0.4, 0.2, 0.06][normalized - 1];
  const order = scores
    .map((score, index) => ({ score, index }))
    .sort((a, b) => b.score - a.score);
  const k = Math.max(1, Math.min(order.length, Math.ceil(order.length * ratio)));
  return order[Math.min(k - 1, Math.floor(random() * k))].index;
}

/** 在前 k 个候选中按权重随机，k 随难度收紧。 */
export function chooseTopCandidate<T>(
  candidates: readonly T[],
  score: (candidate: T) => number,
  level: number | null | undefined,
  random: () => number = Math.random,
): T | null {
  if (candidates.length === 0) return null;
  const scores = candidates.map(score);
  const index = chooseScoredIndex(scores, level, random);
  return index < 0 ? null : candidates[index];
}

/** 高难度是否应该采用“预判回应”的搜索。 */
export function aiLooksAhead(value: number | null | undefined): boolean {
  return normalizeAiDifficulty(value) >= 4;
}
