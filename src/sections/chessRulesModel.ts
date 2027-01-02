import { exchangeValue } from '@/game/chess/evaluation';
import { materialTier } from '@/game/chess/tier';
import type { PieceType } from '@/game/chess/types';
// Auto-extracted model block: types, static content tables and pure helpers.
// Kept in a separate module so the UI file only holds rendering concerns.
import type { ElementType } from 'react';
import { Gem, Grid3X3, ScrollText, Skull, Swords, Clapperboard, Bot } from 'lucide-react';

export function formatClock(ms: number): string {
  if (ms <= 0) return '0:00';
  const totalSecs = Math.ceil(Math.abs(ms) / 1000);
  const hours = Math.floor(totalSecs / 3600);
  const mins = Math.floor((totalSecs % 3600) / 60);
  const secs = totalSecs % 60;
  if (hours > 0) return `${hours}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function formatSignedClock(ms: number): string {
  if (ms === 0) return '0:00';
  const sign = ms < 0 ? '-' : '+';
  const absMs = Math.abs(ms);
  const totalSecs = Math.ceil(absMs / 1000);
  const mins = Math.floor(totalSecs / 60);
  const secs = totalSecs % 60;
  return `${sign}${mins}:${String(secs).padStart(2, '0')}`;
}

/** 将秒数转为 周-日-时-分-秒 格式 */
export function formatDuration(seconds: number): string {
  const w = Math.floor(seconds / (7 * 86400));
  const rem = seconds % (7 * 86400);
  const d = Math.floor(rem / 86400);
  const h = Math.floor((rem % 86400) / 3600);
  const m = Math.floor((rem % 3600) / 60);
  const s = rem % 60;
  return `${w}-${d}-${String(h).padStart(2, '0')}-${String(m).padStart(2, '0')}-${String(s).padStart(2, '0')}`;
}

/** 分类排序 */


// 中毒：每一段 = 一个等级区间 + 效果 + 中毒后的价值等级。
// tier 为空表示该段结束时棋子已被移除。
export interface PoisonStage {
  from: number;
  to?: number;
  effect: string;
  tier?: string;
}

export interface PoisonEntry {
  letter: string;
  piece: string;
  base?: string;
  levels: PoisonStage[];
  immune?: boolean;
  note?: string;
}

const poisonRules: PoisonEntry[] = [
  {
    letter: 'P', piece: '兵',
    levels: [
      { from: 1, to: 3, effect: '不可吃子' },
      { from: 4, effect: '被移除' },
    ],
  },
  {
    letter: 'E', piece: '象',
    levels: [
      { from: 1, to: 3, effect: '不可吃子' },
      { from: 4, effect: '被移除' },
    ],
  },
  {
    letter: 'Z', piece: '骷髅兵',
    levels: [
      { from: 1, to: 3, effect: '不可吃子' },
      { from: 4, effect: '被移除' },
    ],
  },
  {
    letter: 'IZ', piece: '反骷髅兵',
    levels: [
      { from: 1, to: 3, effect: '不可吃子' },
      { from: 4, effect: '被移除' },
    ],
  },
  {
    letter: 'N', piece: '马',
    levels: [
      { from: 1, to: 3, effect: '加"蹩腿"' },
      { from: 4, effect: '被移除' },
    ],
  },
  {
    letter: 'B', piece: '教',
    levels: [
      { from: 1, effect: '走"田"且有"蹩腿"' },
      { from: 2, to: 3, effect: '己方半场不可过中线' },
      { from: 4, effect: '被移除' },
    ],
  },
  {
    letter: 'R', piece: '车',
    levels: [
      { from: 1, effect: '横竖最多2格' },
      { from: 2, effect: '横竖最多1格' },
      { from: 3, effect: '横竖最多1格且不可吃子' },
      { from: 4, effect: '被移除' },
    ],
  },
  {
    letter: 'C', piece: '大炮',
    levels: [
      { from: 1, effect: '直线最多移动1格（攻击范围不变）' },
      { from: 2, to: 3, effect: '不能移动，只能当炮架攻击' },
      { from: 4, effect: '被移除' },
    ],
  },
  {
    letter: 'Q', piece: '后',
    levels: [
      { from: 1, effect: '8方向最多2格' },
      { from: 2, effect: '8方向最多1格' },
      { from: 3, effect: '4方向最多1格' },
      { from: 4, effect: '被移除' },
    ],
  },
  {
    letter: 'O', piece: '鸵鸟',
    levels: [
      { from: 1, effect: '8方向最多2格' },
      { from: 2, effect: '8方向最多1格' },
      { from: 3, effect: '4方向最多1格' },
      { from: 4, effect: '被移除' },
    ],
    note: '与后共用中毒阶梯；切换形态保留中毒',
  },
  {
    letter: 'H', piece: '巨鲸',
    levels: [{ from: 1, effect: '被移除' }],
  },
  {
    letter: 'M/RB', piece: '老鼠 / 兔子',
    levels: [
      { from: 1, effect: '马步只能走一个日字' },
      { from: 2, effect: '斜线最多2格、直线最多2格' },
      { from: 3, effect: '斜线最多1格、直线最多1格' },
      { from: 4, effect: '无法走马步、无法走斜线' },
      { from: 5, effect: '无法移动' },
      { from: 6, effect: '不可吃子' },
      { from: 7, effect: '失去"被吃后继承毒"' },
      { from: 8, effect: '被移除' },
    ],
    note: '老鼠与兔子共用中毒阶梯；M↔RB 变形保留中毒层数，不会清毒或改变中毒效果',
  },
  {
    letter: 'T', piece: '猫',
    levels: [
      { from: 1, to: 3, effect: '免疫' },
      { from: 4, to: 6, effect: '不能捕鼠' },
      { from: 7, effect: '被移除' },
    ],
  },
  {
    letter: 'Y', piece: '缅因猫',
    levels: [
      { from: 1, to: 3, effect: '免疫' },
      { from: 4, to: 6, effect: '恐惧失效' },
      { from: 7, effect: '被移除' },
    ],
  },
  {
    letter: 'L', piece: '英语',
    levels: [
      { from: 1, to: 3, effect: '免疫' },
      { from: 4, to: 6, effect: '失效，禁区消失' },
      { from: 7, effect: '被移除' },
    ],
  },
  {
    letter: 'A', piece: '天线',
    levels: [
      { from: 1, to: 3, effect: '免疫' },
      { from: 4, to: 6, effect: '失去推子/破译' },
      { from: 7, effect: '被移除' },
    ],
  },
  {
    letter: 'G', piece: '猫娘',
    levels: [
      { from: 1, to: 3, effect: '免疫' },
      { from: 4, to: 6, effect: '失去猫能力，只能像王走8方向1格' },
      { from: 7, effect: '猫娘被移除，己方判负' },
    ],
    note: '1–3 层仍能发挥猫的能力。毒层达到 7，猫娘所在方立即输掉本局。',
  },
  {
    letter: 'K/W/J/U/S/X/IW',
    piece: '王 / 女巫 / 圣骑士 / 太空人 / 星舰 / 火箭 / 反女巫',
    levels: [],
    immune: true,
  },
];

// A missing stage end denotes a single dose, not an open-ended range.
// Keep rule text independent of price. Badges reflect actual midgame value.
export const poisonData: PoisonEntry[] = poisonRules.map(entry=>{
  if (entry.immune) return entry;
  const type = entry.letter.split('/')[0] as PieceType;
  return { ...entry, base:materialTier(type).label, levels:entry.levels.map(stage=>({
    ...stage, tier:stage.effect.includes('移除') ? undefined :
      materialTier(type,exchangeValue(type,stage.from)).label,
  })) };
});

const englishEffects: Record<string,string> = {
  '不可吃子':'Cannot capture',
  '被移除':'Removed',
  '加"蹩腿"':'The first orthogonal step must be clear',
  '走"田"且有"蹩腿"':'Two squares diagonally with a clear midpoint',
  '己方半场不可过中线':'Cannot cross the center line from your own half',
  '横竖最多2格':'Up to two squares along a rank or file',
  '横竖最多1格':'One square along a rank or file',
  '横竖最多1格且不可吃子':'One square along a rank or file, no captures',
  '直线最多移动1格（攻击范围不变）':'Move one square, capture range unchanged',
  '不能移动，只能当炮架攻击':'Captures only, using a screen',
  '8方向最多2格':'Up to two squares in eight directions',
  '8方向最多1格':'One square in eight directions',
  '4方向最多1格':'One square in four directions',
  '马步只能走一个日字':'At most one knight step',
  '斜线最多2格、直线最多2格':'Lines and diagonals limited to two squares',
  '斜线最多1格、直线最多1格':'Lines and diagonals limited to one square',
  '无法走马步、无法走斜线':'One orthogonal step only',
  '无法移动':'Cannot move',
  '失去"被吃后继承毒"':'No longer poisons its capturer',
  '免疫':'Abilities unchanged',
  '不能捕鼠':'Cannot catch mice',
  '恐惧失效':'Cannot frighten mice',
  '失效，禁区消失':'The exclusion zone disappears',
  '失去推子/破译':'Cannot throw or decode',
  '失去猫能力，只能像王走8方向1格':'King moves only, one square in any direction',
  '猫娘被移除，己方判负':'Catgirl removed. Her side loses immediately.',
};

export function doseEffect(type:PieceType,dose:number,en=false) {
  if (!dose) return '';
  const row=poisonData.find(p=>p.letter.split('/').includes(type));
  if (row?.immune) return en?'Immune':'免疫';
  const stage=row?.levels.find(l=>dose>=l.from && dose<=(l.to??l.from));
  if (!stage) return '';
  if (stage.effect==='免疫') {
    if (type==='G') return en?'King and Cat abilities retained':'保留王的走法和猫的能力';
    if (type==='T') return en?'Can still catch mice':'仍可在 5×5 范围内捕鼠';
    return en?'Abilities unchanged':'能力不变，毒层仍会累积';
  }
  if (type==='E' && dose<4) return en?'Can still sidestep and promote, cannot capture':'仍可横移和升变，不能吃子';
  if (type==='P' && dose<4) return en?'Can advance and promote, cannot capture':'仍可前进和升变，不能吃子';
  return en?englishEffects[stage.effect]??stage.effect:stage.effect;
}

export const cheeseData = [
  { name: '黄奶酪 CY', color: 'text-[var(--aurora-brand-amber)]', bg: 'bg-[#F59E0B]/10', border: 'border-[#F59E0B]/20', effect: '减少 1 次中毒' },
  { name: '橙奶酪 CO', color: 'text-orange-400', bg: 'bg-orange-500/10', border: 'border-orange-500/20', effect: '减少 4 次中毒' },
  { name: '蓝奶酪 CB', color: 'text-[var(--aurora-brand-indigo)]', bg: 'bg-[#6366F1]/10', border: 'border-[#6366F1]/20', effect: '下回合对手可操纵这只老鼠' },
  { name: '紫奶酪 CP', color: 'text-[var(--aurora-brand-red)]', bg: 'bg-[#EF4444]/10', border: 'border-[#EF4444]/20', effect: '增加 2 次中毒' },
  { name: '黑奶酪 CK', color: 'text-gray-400', bg: 'bg-gray-800/50', border: 'border-gray-700/30', effect: '增加 8 次中毒' },
  { name: '变形奶酪 CM', color: 'text-pink-400', bg: 'bg-pink-500/10', border: 'border-pink-500/20', effect: '老鼠↔兔子，保留中毒层数；其他棋子踩坏奶酪，无其他效果' },
];

export type TabKey = 'pieces' | 'tiers' | 'board' | 'rules' | 'poison' | 'lessons' | 'examples';

export const tabs: { key: TabKey; label: string; icon: ElementType }[] = [
  { key: 'board', label: '对  弈', icon: Grid3X3 },
  { key: 'lessons', label: '规则动画', icon: Clapperboard },
  { key: 'examples', label: 'AI 对战示例', icon: Bot },
  { key: 'pieces', label: '棋子规则', icon: Swords },
  { key: 'tiers', label: '棋子等级', icon: Gem },
  { key: 'rules', label: '特殊机制', icon: ScrollText },
  { key: 'poison', label: '中毒查询', icon: Skull },
];
