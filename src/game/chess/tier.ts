// The tier is a display band for a material value, in units of 1/100 pawn.
// Never use the color or ordinal in the search or the victory rules.
import { CRITICAL_PIECES, type PieceType } from './types';
import { values } from './calibration';

export type TierColor = '钻' | '辉金' | '金' | '紫' | '蓝' | '绿' | '白';
export interface Tier {
  label: string;
  color: TierColor;
  roman?: 'I' | 'II' | 'III';
}
export const DIAMOND_TIER: Tier = {label:'钻',color:'钻'};
export const VALUE_LADDER: (Tier & {min:number})[] = [
  {label:'辉金',color:'辉金',min:1000},
  {label:'金III',color:'金',roman:'III',min:720},
  {label:'金II',color:'金',roman:'II',min:600},
  {label:'金I',color:'金',roman:'I',min:500},
  {label:'紫III',color:'紫',roman:'III',min:260},
  {label:'紫II',color:'紫',roman:'II',min:210},
  {label:'紫I',color:'紫',roman:'I',min:185},
  {label:'蓝III',color:'蓝',roman:'III',min:155},
  {label:'蓝II',color:'蓝',roman:'II',min:145},
  {label:'蓝I',color:'蓝',roman:'I',min:120},
  {label:'绿III',color:'绿',roman:'III',min:100},
  {label:'绿II',color:'绿',roman:'II',min:85},
  {label:'绿I',color:'绿',roman:'I',min:68},
  {label:'白III',color:'白',roman:'III',min:60},
  {label:'白II',color:'白',roman:'II',min:50},
  {label:'白I',color:'白',roman:'I',min:0},
];

export function materialTier(type: PieceType, value = values[type][0]): Tier {
  if (CRITICAL_PIECES.includes(type)) return DIAMOND_TIER;
  return VALUE_LADDER.find(t=>value>=t.min) ?? VALUE_LADDER[VALUE_LADDER.length-1];
}

export const palette = {
  钻:  {bright:'#5bf2fa', face:'#a8f8ff', ink:'#043446', rim:'#0fb5c7', en:'Diamond', text:'text-cyan-300'},
  辉金:{bright:'#ff944d', face:'#ffb271', ink:'#472007', rim:'#ff752d', en:'Glowing Gold', text:'text-orange-300'},
  金:  {bright:'#ffda56', face:'#ffe487', ink:'#493103', rim:'#e6ab20', en:'Gold', text:'text-yellow-300'},
  紫:  {bright:'#ce99ff', face:'#dbb4ff', ink:'#371359', rim:'#a167ed', en:'Purple', text:'text-purple-300'},
  蓝:  {bright:'#72b4ff', face:'#a3ceff', ink:'#09295b', rim:'#4488e0', en:'Blue', text:'text-blue-300'},
  绿:  {bright:'#67dda5', face:'#93e9bd', ink:'#083c32', rim:'#27a876', en:'Green', text:'text-green-300'},
  白:  {bright:'#e4e9f4', face:'#eff4fa', ink:'#24374e', rim:'#97abc1', en:'White', text:'text-slate-200'},
} as const satisfies Record<TierColor,Record<'bright'|'face'|'ink'|'rim'|'en'|'text',string>>;

export const tierName = (t:Tier,en:boolean) => en ? palette[t.color].en+(t.roman?' '+t.roman:'') : t.label;
export const tierDots = (tier:Tier) => tier.roman?.length ?? 0;

// The dose, not the current value band, determines a badge's color. Every
// badge carries a digit so reading the level never requires color perception.
export const poisonColors = [
  {bg:'#69e6e2',fg:'#082639',name:'青'},
  {bg:'#64afff',fg:'#06182b',name:'蓝'},
  {bg:'#4941bd',fg:'#ffffff',name:'靛'},
  {bg:'#ba7bfc',fg:'#180b30',name:'紫'},
  {bg:'#ff78bb',fg:'#330d22',name:'玫红'},
  {bg:'#ffb14f',fg:'#391902',name:'橙'},
  {bg:'#e22836',fg:'#ffffff',name:'红'},
  {bg:'#83132f',fg:'#ffffff',name:'深红'},
] as const;
export const poisonColor = (level:number) => poisonColors[Math.min(8,Math.max(1,level))-1];
