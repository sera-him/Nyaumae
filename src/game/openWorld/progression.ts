import type { Difficulty, Localized, UpgradeId } from './types';

export interface UpgradeDefinition {
  id: UpgradeId;
  name: Localized;
  effect: Localized;
  cost: number;
  /** Upgrades that must be owned first. */
  requires?: UpgradeId;
}

export const UPGRADES: UpgradeDefinition[] = [
  {
    id: 'dash',
    name: { zh: '推进器超频', en: 'Thruster Overclock' },
    effect: { zh: '冲刺冷却缩短一半，可以连续冲刺。', en: 'Halves the dash cooldown so you can chain dashes.' },
    cost: 30,
  },
  {
    id: 'doubleJump',
    name: { zh: '二段跳', en: 'Double Jump' },
    effect: { zh: '在空中再跳一次，够到更高的平台与星屑。', en: 'Jump once more in mid-air to reach higher platforms and shards.' },
    cost: 45,
  },
  {
    id: 'glide',
    name: { zh: '滑翔翼', en: 'Glider' },
    effect: { zh: '空中按住空格缓慢下落，可以飘过很长的距离。', en: 'Hold Space in the air to descend slowly and cover long gaps.' },
    cost: 60,
    requires: 'doubleJump',
  },
  {
    id: 'scan',
    name: { zh: '扫描脉冲', en: 'Scan Pulse' },
    effect: { zh: '按 F 释放脉冲，标出周围尚未点亮的去处。', en: 'Press F to reveal nearby destinations you have not lit up yet.' },
    cost: 40,
  },
  {
    id: 'scanPlus',
    name: { zh: '扫描阵列', en: 'Scan Array' },
    effect: { zh: '扫描范围扩大，冷却缩短。', en: 'Widens the scan radius and shortens its cooldown.' },
    cost: 85,
    requires: 'scan',
  },
  {
    id: 'magnet',
    name: { zh: '星屑磁吸', en: 'Shard Magnet' },
    effect: { zh: '走近就能把附近的星屑吸过来。', en: 'Pulls nearby shards towards you without touching them.' },
    cost: 35,
  },
];

export const UPGRADE_BY_ID = Object.fromEntries(UPGRADES.map((item) => [item.id, item])) as Record<UpgradeId, UpgradeDefinition>;

export interface DifficultyDefinition {
  id: Difficulty;
  name: Localized;
  note: Localized;
}

export const DIFFICULTIES: DifficultyDefinition[] = [
  {
    id: 'relaxed',
    name: { zh: '悠闲', en: 'Relaxed' },
    note: { zh: '没有任何惩罚：委托答错、流星错过都不会扣星尘，奖励反而更多。', en: 'No penalties at all: wrong answers and missed meteors never cost stardust, and rewards are larger.' },
  },
  {
    id: 'standard',
    name: { zh: '标准', en: 'Standard' },
    note: { zh: '流星与委托都有时间压力，但错过只是拿不到奖励。', en: 'Meteors and commissions run on a clock, but missing one only forfeits the reward.' },
  },
  {
    id: 'hard',
    name: { zh: '硬核', en: 'Hard' },
    note: { zh: '答错委托、错过流星都会扣星尘，奖励也更少。', en: 'Wrong answers and missed meteors cost stardust, and rewards are smaller.' },
  },
];

export const DIFFICULTY_BY_ID = Object.fromEntries(DIFFICULTIES.map((item) => [item.id, item])) as Record<Difficulty, DifficultyDefinition>;

export const DIFFICULTY_IDS: Difficulty[] = ['relaxed', 'standard', 'hard'];

/** Can this upgrade be bought right now? Returns null when yes, otherwise the reason. */
export function upgradeBlocker(owned: ReadonlySet<UpgradeId>, stardust: number, upgrade: UpgradeDefinition): Localized | null {
  if (owned.has(upgrade.id)) return { zh: '已拥有', en: 'Owned' };
  if (upgrade.requires && !owned.has(upgrade.requires)) {
    const need = UPGRADE_BY_ID[upgrade.requires];
    return { zh: `需要先解锁「${need.name.zh}」`, en: `Requires ${need.name.en} first` };
  }
  if (stardust < upgrade.cost) return { zh: `还差 ${upgrade.cost - stardust} 星尘`, en: `${upgrade.cost - stardust} more stardust needed` };
  return null;
}
