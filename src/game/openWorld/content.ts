import { GAME_CONFIG } from './config';
import type { DistrictDefinition, DistrictId } from './types';

const districtSeed: Array<Omit<DistrictDefinition, 'angle' | 'x' | 'z'>> = [
  { id: 'miia', label: '咪呀空间', caption: 'MIIA / INNER SPACE', description: '内心独白、数学遐想与诗歌碎片，在粉色星尘里彼此回应。', route: '/miia/world', color: 0xff8fbe, cssColor: '#ff8fbe' },
  { id: 'world', label: '世界观', caption: 'WORLD / CANON', description: '设定、历史、组织与未来线，共同构成世界的坐标。', route: '/world/settings', color: 0x61ead7, cssColor: '#61ead7' },
  { id: 'stories', label: '故事回廊', caption: 'STORIES / ARCHIVE', description: '六个故事世界在书页之间展开，等待被重新阅读。', route: '/stories', color: 0xff9f9f, cssColor: '#ff9f9f' },
  { id: 'characters', label: '角色广场', caption: 'CHARACTERS / NETWORK', description: '人物档案、阵营与关系，在相遇中连成新的星图。', route: '/characters', color: 0xb69aff, cssColor: '#b69aff' },
  { id: 'math', label: '数学庭园', caption: 'MATH / MODELS', description: 'FSIII、FLA 与模型，将抽象规律变成可行走的结构。', route: '/math/fsiii', color: 0x82f0c5, cssColor: '#82f0c5' },
  { id: 'playground', label: '游戏实验场', caption: 'PLAYGROUND / ARCADE', description: '可玩游戏与 Scratch 作品，让规则成为探索的工具。', route: '/playground/games', color: 0x82b5ff, cssColor: '#82b5ff' },
  { id: 'ai', label: '神经连接塔', caption: 'AI / CONVERSATION', description: '海洋、甜梦与极光对话空间，沿着语言通向意识深处。', route: '/chat', color: 0x62f2e5, cssColor: '#62f2e5' },
  { id: 'other', label: '观测档案站', caption: 'OTHER / OBSERVATORY', description: '全站搜索、认知实验与本机数据，记录世界的另一种形状。', route: '/other', color: 0xffcf7d, cssColor: '#ffcf7d' },
];

export const DISTRICTS: DistrictDefinition[] = districtSeed.map((district, index) => {
  const angle = (index / districtSeed.length) * Math.PI * 2;
  return {
    ...district,
    angle,
    x: Math.sin(angle) * GAME_CONFIG.districtRadius,
    z: -Math.cos(angle) * GAME_CONFIG.districtRadius,
  };
});

export const DISTRICT_BY_ID = Object.fromEntries(DISTRICTS.map((district) => [district.id, district])) as Record<DistrictId, DistrictDefinition>;

export const HUB = { x: 0, z: 0, label: '星界馆', caption: 'AURORA ATLAS' } as const;

export const PERKS = [
  { at: 2, text: '脉冲范围扩大，能量回复加快' },
  { at: 4, text: '移动速度提升，冲刺消耗降低' },
  { at: 6, text: '核心护盾形成，最大稳定度 +25' },
] as const;
