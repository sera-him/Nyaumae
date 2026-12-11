import { TOTAL_ENTITIES, ZONES } from './atlas';
import { TOTAL_SHARDS } from './collectibles';
import { FLOW_MAX } from './flow';
import { UPGRADES } from './progression';
import { TRIAL_COURSES } from './trials';
import type { Localized } from './types';

/** Everything an achievement can look at; assembled by the game each time it checks. */
export interface AchievementStats {
  visited: number;
  shards: number;
  solved: number;
  bestStreak: number;
  meteors: number;
  zonesCompleted: number;
  upgrades: number;
  elapsed: number;
  /** Highest altitude reached, in metres above the ground. */
  peakHeight: number;
  /** Seconds spent gliding. */
  glideSeconds: number;
  /** Highest flow value ever reached. */
  peakFlow: number;
  /** Best medal per trial course. */
  medals: Record<string, string>;
  favorites: number;
  /** Longest single dash chain in seconds without touching the ground. */
  airSeconds: number;
}

export interface Achievement {
  id: string;
  name: Localized;
  note: Localized;
  reward: number;
  /** Current progress and the target; unlocked when progress >= target. */
  progress: (stats: AchievementStats) => number;
  target: number;
}

const RINGED_ZONES = ZONES.filter((zone) => zone.id !== 'hub').length;
const GOLD_COUNT = TRIAL_COURSES.length;

export const ACHIEVEMENTS: Achievement[] = [
  {
    id: 'first-light',
    name: { zh: '第一束光', en: 'First Light' },
    note: { zh: '点亮世界里的第一个去处。', en: 'Light up your first destination.' },
    reward: 5,
    progress: (stats) => stats.visited,
    target: 1,
  },
  {
    id: 'wanderer',
    name: { zh: '漫游者', en: 'Wanderer' },
    note: { zh: '点亮 25 个去处。', en: 'Light up 25 destinations.' },
    reward: 15,
    progress: (stats) => stats.visited,
    target: 25,
  },
  {
    id: 'cartographer',
    name: { zh: '制图师', en: 'Cartographer' },
    note: { zh: '点亮 80 个去处。', en: 'Light up 80 destinations.' },
    reward: 40,
    progress: (stats) => stats.visited,
    target: 80,
  },
  {
    id: 'whole-site',
    name: { zh: '整座世界', en: 'The Whole World' },
    note: { zh: `点亮全部 ${TOTAL_ENTITIES} 个去处。`, en: `Light up all ${TOTAL_ENTITIES} destinations.` },
    reward: 120,
    progress: (stats) => stats.visited,
    target: TOTAL_ENTITIES,
  },
  {
    id: 'shard-hunter',
    name: { zh: '拾星者', en: 'Shard Hunter' },
    note: { zh: '收集 30 块星屑。', en: 'Collect 30 shards.' },
    reward: 15,
    progress: (stats) => stats.shards,
    target: 30,
  },
  {
    id: 'shard-master',
    name: { zh: '星屑全收集', en: 'Every Shard' },
    note: { zh: `收集全部 ${TOTAL_SHARDS} 块星屑。`, en: `Collect all ${TOTAL_SHARDS} shards.` },
    reward: 90,
    progress: (stats) => stats.shards,
    target: TOTAL_SHARDS,
  },
  {
    id: 'solver',
    name: { zh: '委托人', en: 'Commissioned' },
    note: { zh: '完成 10 个委托。', en: 'Solve 10 commissions.' },
    reward: 20,
    progress: (stats) => stats.solved,
    target: 10,
  },
  {
    id: 'streak',
    name: { zh: '连击五重', en: 'Five in a Row' },
    note: { zh: '委托连击达到 ×5。', en: 'Reach a commission streak of ×5.' },
    reward: 30,
    progress: (stats) => stats.bestStreak,
    target: 5,
  },
  {
    id: 'meteor',
    name: { zh: '追星的人', en: 'Meteor Chaser' },
    note: { zh: '捕获 5 颗流星。', en: 'Catch 5 meteors.' },
    reward: 25,
    progress: (stats) => stats.meteors,
    target: 5,
  },
  {
    id: 'zone-one',
    name: { zh: '点亮一片区域', en: 'A District Lit' },
    note: { zh: '把任意一个区域全部点亮。', en: 'Light up an entire district.' },
    reward: 20,
    progress: (stats) => stats.zonesCompleted,
    target: 1,
  },
  {
    id: 'zone-all',
    name: { zh: '八区全亮', en: 'Eight Districts' },
    note: { zh: '把八个区域全部点亮。', en: 'Light up all eight districts.' },
    reward: 80,
    progress: (stats) => stats.zonesCompleted,
    target: RINGED_ZONES,
  },
  {
    id: 'tinkerer',
    name: { zh: '改装爱好者', en: 'Tinkerer' },
    note: { zh: '在工坊兑换 3 项升级。', en: 'Buy 3 upgrades in the workshop.' },
    reward: 20,
    progress: (stats) => stats.upgrades,
    target: 3,
  },
  {
    id: 'full-kit',
    name: { zh: '满配出行', en: 'Fully Kitted' },
    note: { zh: '解锁工坊里的全部升级。', en: 'Unlock every upgrade in the workshop.' },
    reward: 60,
    progress: (stats) => stats.upgrades,
    target: UPGRADES.length,
  },
  {
    id: 'summit',
    name: { zh: '登顶', en: 'Summit' },
    note: { zh: '站上枢纽螺旋阶梯的最高一级。', en: 'Stand on the highest step of the hub spiral.' },
    reward: 30,
    progress: (stats) => Math.round(stats.peakHeight * 10) / 10,
    target: 12.4,
  },
  {
    id: 'glider',
    name: { zh: '乘风', en: 'On the Wind' },
    note: { zh: '累计滑翔 60 秒。', en: 'Glide for 60 seconds in total.' },
    reward: 25,
    progress: (stats) => Math.floor(stats.glideSeconds),
    target: 60,
  },
  {
    id: 'airborne',
    name: { zh: '不落地', en: 'Never Touch Down' },
    note: { zh: '一次滞空超过 12 秒。', en: 'Stay airborne for more than 12 seconds in one go.' },
    reward: 30,
    progress: (stats) => Math.floor(stats.airSeconds),
    target: 12,
  },
  {
    id: 'flow',
    name: { zh: '心流', en: 'In Flow' },
    note: { zh: '把心流槽一次性蓄满。', en: 'Fill the flow meter all the way in one go.' },
    reward: 30,
    progress: (stats) => Math.round(stats.peakFlow),
    target: FLOW_MAX,
  },
  {
    id: 'trial-first',
    name: { zh: '起跑线', en: 'On the Line' },
    note: { zh: '完成任意一条竞速赛道。', en: 'Finish any trial course.' },
    reward: 20,
    progress: (stats) => Object.values(stats.medals).filter((medal) => medal !== 'none').length,
    target: 1,
  },
  {
    id: 'trial-gold',
    name: { zh: '金牌', en: 'Gold' },
    note: { zh: '在任意赛道拿到金牌。', en: 'Earn gold on any course.' },
    reward: 40,
    progress: (stats) => Object.values(stats.medals).filter((medal) => medal === 'gold').length,
    target: 1,
  },
  {
    id: 'trial-all-gold',
    name: { zh: '三金满贯', en: 'Triple Gold' },
    note: { zh: '三条赛道全部拿到金牌。', en: 'Earn gold on all three courses.' },
    reward: 100,
    progress: (stats) => Object.values(stats.medals).filter((medal) => medal === 'gold').length,
    target: GOLD_COUNT,
  },
  {
    id: 'curator',
    name: { zh: '收藏家', en: 'Curator' },
    note: { zh: '把 5 个去处加入收藏。', en: 'Add 5 destinations to your favourites.' },
    reward: 15,
    progress: (stats) => stats.favorites,
    target: 5,
  },
  {
    id: 'long-haul',
    name: { zh: '长途旅行', en: 'Long Haul' },
    note: { zh: '在世界里停留 30 分钟。', en: 'Spend 30 minutes in the world.' },
    reward: 25,
    progress: (stats) => Math.floor(stats.elapsed / 60),
    target: 30,
  },
];

export const ACHIEVEMENT_BY_ID: Record<string, Achievement> = Object.fromEntries(ACHIEVEMENTS.map((item) => [item.id, item]));

/** Achievements newly satisfied by these stats that are not unlocked yet. */
export function newlyUnlocked(stats: AchievementStats, unlocked: ReadonlySet<string>): Achievement[] {
  return ACHIEVEMENTS.filter((item) => !unlocked.has(item.id) && item.progress(stats) >= item.target);
}

/** 0..1 completion ratio, for the panel's progress bars. */
export function achievementRatio(item: Achievement, stats: AchievementStats): number {
  return Math.max(0, Math.min(1, item.progress(stats) / item.target));
}
