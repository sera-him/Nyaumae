// 价值等级：颜色 + 罗马数字表示"先后"，不表示分值。
// 钻是关键棋子，不计价值，单独排在最上。
import { getLocale } from '@/lib/i18n';

import { DIAMOND_TIER, VALUE_LADDER, palette, tierName, type Tier, type TierColor } from '../game/chess/tier';
export { DIAMOND_TIER, VALUE_LADDER, type Tier, type TierColor };

/**
 * 星号是额外含义（进敌方英语禁区会被消灭），不是等级的一部分。
 * 解析颜色/排序时只临时忽略它，绝不修改原字符串。
 */
export function stripStar(label: string): string {
  return label.replace(/\*/g, '');
}

export function parseTier(label: string): Tier | null {
  const base = stripStar(label).trim();
  if (!base) return null;
  if (base === DIAMOND_TIER.label) return DIAMOND_TIER;
  return VALUE_LADDER.find((tier) => tier.label === base) ?? null;
}

/** 排序用：0 = 钻（最上），1..16 = 阶梯位置。 */
export function tierOrder(label: string): number {
  const base = stripStar(label).trim();
  if (base === DIAMOND_TIER.label) return 0;
  const index = VALUE_LADDER.findIndex((tier) => tier.label === base);
  return index < 0 ? VALUE_LADDER.length + 1 : index + 1;
}

export function compareTier(a: string, b: string): number {
  return tierOrder(a) - tierOrder(b);
}

/** 展示文案：中文原样；英文把底色与罗马分开拼，星号原样留在末尾。 */
export function tierText(label: string): string {
  if (getLocale() !== 'en') return label;
  const star = label.includes('*') ? '*' : '';
  const tier = parseTier(label);
  if (!tier) return label;
  return tierName(tier,true) + star;
}

export const tierColors = Object.fromEntries(
  Object.entries(palette).map(([name,item])=>[name,item.text])
) as Record<TierColor,string>;

export const tierBgColors: Record<TierColor, string> = {
  '钻': 'bg-cyan-500/10 border-cyan-500/20',
  '辉金': 'bg-orange-500/10 border-orange-500/20',
  '金': 'bg-yellow-500/8 border-yellow-500/15',
  '紫': 'bg-purple-500/8 border-purple-500/15',
  '蓝': 'bg-blue-500/8 border-blue-500/15',
  '绿': 'bg-green-500/8 border-green-500/15',
  '白': 'bg-gray-500/8 border-gray-500/15',
};

export const tierIcons: Record<TierColor, string> = {
  '钻': '◆',
  '辉金': '◈',
  '金': '★',
  '紫': '●',
  '蓝': '⬤',
  '绿': '▸',
  '白': '○',
};

export function tierColorClass(label: string): string {
  const tier = parseTier(label);
  return tier ? tierColors[tier.color] : 'text-gray-300';
}

export function tierBgClass(label: string): string {
  const tier = parseTier(label);
  return tier ? tierBgColors[tier.color] : 'bg-gray-500/8 border-gray-500/15';
}

export function tierIcon(label: string): string {
  const tier = parseTier(label);
  return tier ? tierIcons[tier.color] : '○';
}
