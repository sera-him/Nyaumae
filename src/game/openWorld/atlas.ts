import { WORLD_CONFIG } from './config';
import { characters, zeroChar, type Character } from '@/data/characters';
import { charactersEn, zeroCharEn } from '@/data/characters.en';
import { extraCharacters } from '@/data/extraCharacters';
import { extraCharactersEn } from '@/data/extraCharacters.en';
import { stories } from '@/data/stories';
import { storiesEn } from '@/data/stories.en';
import { timelineEvents } from '@/data/timeline';
import { timelineEventsEn } from '@/data/timeline.en';
import { organizations } from '@/data/organizations';
import { organizationsEn } from '@/data/organizations.en';
import { miiaTexts } from '@/data/miiaTexts';
import { miiaTextsEn } from '@/data/miiaTexts.en';
import type { EntityKind, Localized, PanelSpec, WorldEntity, ZoneDefinition, ZoneId } from './types';

/* ─── Zones ──────────────────────────────────────────────────────────────── */

interface ZoneSeed {
  id: ZoneId;
  label: Localized;
  caption: string;
  description: Localized;
  route: string;
  color: number;
  cssColor: string;
  radius: number;
}

/**
 * The hub sits at the centre; the eight content zones ring it at
 * `WORLD_CONFIG.zoneRadius`. Platform radius grows with how much of the site
 * the zone has to hold, so the character plaza is the largest plaza.
 */
const ZONE_SEEDS: ZoneSeed[] = [
  {
    id: 'hub', label: { zh: '星界馆', en: 'Aurora Atlas' }, caption: 'AURORA ATLAS / CENTRAL HUB',
    description: { zh: '全站的总枢纽。站在星图台前，八个区域的每一处去处都触手可及。', en: 'The central hub. From the atlas console every destination in the eight zones is one step away.' },
    route: '/', color: 0x79f7e7, cssColor: '#79f7e7', radius: WORLD_CONFIG.hubRadius,
  },
  {
    id: 'miia', label: { zh: '咪呀空间', en: 'Miia Space' }, caption: 'MIIA / INNER SPACE',
    description: { zh: '内心独白、数学遐想与诗歌碎片，在粉色星尘里彼此回应。', en: 'Inner monologues, mathematical musings and poem fragments answering each other in pink stardust.' },
    route: '/miia/world', color: 0xff8fbe, cssColor: '#ff8fbe', radius: 24,
  },
  {
    id: 'world', label: { zh: '世界观', en: 'World Canon' }, caption: 'WORLD / CANON',
    description: { zh: '设定、历史、组织与未来线，共同构成世界的坐标。', en: 'Settings, history, organizations and the future line together form the coordinates of the world.' },
    route: '/world/settings', color: 0x61ead7, cssColor: '#61ead7', radius: 30,
  },
  {
    id: 'stories', label: { zh: '故事回廊', en: 'Story Cloister' }, caption: 'STORIES / ARCHIVE',
    description: { zh: '七部作品各立一座书碑，走近即可逐章读完。', en: 'Seven works, seven steles. Walk up and read them chapter by chapter.' },
    route: '/stories', color: 0xff9f9f, cssColor: '#ff9f9f', radius: 22,
  },
  {
    id: 'characters', label: { zh: '角色广场', en: 'Character Plaza' }, caption: 'CHARACTERS / NETWORK',
    description: { zh: '每一位角色都站在广场上等你搭话，关系星图把所有人连成一张网。', en: 'Every character stands on the plaza waiting to talk; the network map ties them all together.' },
    route: '/characters', color: 0xb69aff, cssColor: '#b69aff', radius: 36,
  },
  {
    id: 'math', label: { zh: '数学庭园', en: 'Math Garden' }, caption: 'MATH / MODELS',
    description: { zh: 'FSIII、FLA、身高体重模型与认知实验室，把抽象规律变成可行走的结构。', en: 'FSIII, FLA, the height-weight model and the cognition lab turn abstract rules into walkable structures.' },
    route: '/math/fsiii', color: 0x82f0c5, cssColor: '#82f0c5', radius: 20,
  },
  {
    id: 'playground', label: { zh: '游戏实验场', en: 'Playground' }, caption: 'PLAYGROUND / ARCADE',
    description: { zh: '十五台街机与十一台 Scratch 机体，走近就能直接开玩。', en: 'Fifteen arcade cabinets and eleven Scratch machines. Walk up and play right away.' },
    route: '/playground/games', color: 0x82b5ff, cssColor: '#82b5ff', radius: 30,
  },
  {
    id: 'ai', label: { zh: '神经连接塔', en: 'Neural Tower' }, caption: 'AI / CONVERSATION',
    description: { zh: '海洋、甜梦与极光三座对话舱，再加上 AI 设置终端。', en: 'Three conversation pods — ocean, sweet dream and aurora — plus the AI settings terminal.' },
    route: '/chat', color: 0x62f2e5, cssColor: '#62f2e5', radius: 20,
  },
  {
    id: 'other', label: { zh: '观测档案站', en: 'Observatory' }, caption: 'OTHER / OBSERVATORY',
    description: { zh: '全站搜索、数据统计、自我观察档案与关于本站。', en: 'Site search, statistics, the self-observation archive and the about page.' },
    route: '/other', color: 0xffcf7d, cssColor: '#ffcf7d', radius: 20,
  },
];

const RINGED_ZONES = ZONE_SEEDS.filter((zone) => zone.id !== 'hub');

export const ZONES: ZoneDefinition[] = ZONE_SEEDS.map((seed) => {
  if (seed.id === 'hub') return { ...seed, angle: 0, x: 0, z: 0 };
  const index = RINGED_ZONES.findIndex((zone) => zone.id === seed.id);
  const angle = (index / RINGED_ZONES.length) * Math.PI * 2;
  return {
    ...seed,
    angle,
    x: Math.sin(angle) * WORLD_CONFIG.zoneRadius,
    z: -Math.cos(angle) * WORLD_CONFIG.zoneRadius,
  };
});

export const ZONE_BY_ID = Object.fromEntries(ZONES.map((zone) => [zone.id, zone])) as Record<ZoneId, ZoneDefinition>;

/* ─── Playable games (mirrors src/pages/Playground.tsx) ─────────────────── */

export interface GameSeed {
  id: string;
  name: Localized;
  desc: Localized;
  icon: string;
  color: string;
}

export const GAMES: GameSeed[] = [
  { id: 'cat-machine', name: { zh: '猫咪机', en: 'Cat Machine' }, icon: '🐾', color: '#f8796f',
    desc: { zh: '九只猫、三层工位与两步决策。换位、连锁、天赋、突发事件和模块升级，一晚八班刚刚好。', en: 'Nine cats, three stations, two moves per shift. Swap, chain, traits, surprise events and module upgrades — eight shifts a night.' } },
  { id: 'city-builder', name: { zh: '建设城市', en: 'City Builder' }, icon: '🏙️', color: '#4ea8de',
    desc: { zh: '十二种属性就是十二种资源。与默认 3 个 AI 实时建设、交换、应对事件，在竞争中完成跨城项目。', en: 'Twelve attributes are twelve resources. Build, trade and respond to events in real time with 3 AI cities and finish cross-city projects.' } },
  { id: 'stellar', name: { zh: '星际战线 Stellar', en: 'Stellar Frontline' }, icon: '✦', color: '#00e5cc',
    desc: { zh: '俯视角实时射击与十武器即时切换。识别弱点，连续正确切枪，点燃 Stellar Flow。', en: 'Top-down real-time shooter with instant 10-weapon switching. Spot weak points, keep switching correctly and ignite Stellar Flow.' } },
  { id: 'compound-chess', name: { zh: '复合象棋', en: 'Compound Chess' }, icon: '♝', color: '#7c3aed',
    desc: { zh: '传统象棋与多种机制的融合变体，包含召唤单位、升变、中毒与奶酪等原创玩法。', en: 'A fusion variant of traditional chess with summoned units, promotions, poison and cheese.' } },
  { id: 'box-battle', name: { zh: '箱子对决', en: 'Briefcase Showdown' }, icon: '💼', color: '#e9c46a',
    desc: { zh: '26 个箱子、两种角色——参赛者与资本家的资本博弈。Deal or No Deal 式心理战。', en: '26 briefcases, two roles — contestant vs. banker. Deal or No Deal style mind game.' } },
  { id: 'super-24', name: { zh: '超级24点', en: 'Super 24' }, icon: '🔢', color: '#00d4ff',
    desc: { zh: '用给定的数字构造表达式，使结果逼近目标值。支持 √ ! ^ 等高级运算。', en: 'Build expressions from given numbers to hit a target. Supports advanced ops like √ ! ^.' } },
  { id: 'skill-tic-tac-toe', name: { zh: '技能井字棋', en: 'Skill Tic-Tac-Toe' }, icon: '✦', color: '#06b6d4',
    desc: { zh: '“每个棋子都有独特技能”的井字棋变体。包含突进、击退、封印、替身等多种技能。', en: 'A tic-tac-toe variant where every piece has its own skill: dash, knockback, seal, decoy and more.' } },
  { id: 'hell-maze-vi', name: { zh: '地狱迷宫·VI', en: 'Hell Maze VI' }, icon: '🔥', color: '#dc2626',
    desc: { zh: '六边形蜂窝迷宫，全盲。只有左/前/右三键、三条布尔反馈。玩家什么也看不见。', en: 'A fully blind hexagonal honeycomb maze. Only left/forward/right keys and three boolean feedbacks. You see nothing.' } },
  { id: 'cunning-rabbit', name: { zh: '狡兔三窟', en: 'Sly Rabbit' }, icon: '🐰', color: '#ec4899',
    desc: { zh: 'n×n 草原，n 个猞猁活动区。每行每列每区恰好 k 个兔子洞。逻辑推理找出全部。', en: 'An n×n meadow with n lynx patrol zones. Exactly k burrows per row, column and zone. Deduce them all.' } },
  { id: 'fractal-echo', name: { zh: '递归回响', en: 'Fractal Echo' }, icon: '❋', color: '#10b981',
    desc: { zh: '3×3 同坐标广播的递归棋盘：每一步在所有已存在的子盘同一坐标落子。占住根盘 5 票即胜。', en: 'A recursive 3×3 board tree: every action broadcasts to the same coordinate in all sub-boards. Holding 5 of the 9 root votes wins.' } },
  { id: 'neural-echo', name: { zh: '神经回响', en: 'Neural Echo' }, icon: '✦', color: '#2dd4bf',
    desc: { zh: '分支生长与剪枝的双人策略对战。安排三叉生长、克隆对手节奏，在连续平面上争夺神经网络。', en: 'Two-player branching growth and pruning. Schedule three-way growth, clone the opponent’s rhythm and fight over a neural network.' } },
  { id: 'neural-clash', name: { zh: '神经交锋', en: 'Neural Clash' }, icon: '🧠', color: '#06b6d4',
    desc: { zh: '100 节点·666 突触的大图博弈。神经核控场、强化突触主攻、脉冲自动结算。', en: 'A big-graph game of 100 nodes and 666 synapses. Nuclear core for control, reinforced synapses to attack, pulses auto-resolve.' } },
  { id: 'cat-mouse', name: { zh: '猫鼠迷踪', en: 'Cat & Mouse Chase' }, icon: '🐱', color: '#9d7df6',
    desc: { zh: '回合制的信息推理对决，猫与老鼠在连续平面上同速。猫看不见老鼠、只看得见诱饵。', en: 'Turn-based deduction on a continuous plane where cat and mouse move at the same speed. The cat only ever sees the bait.' } },
  { id: 'giant-catch', name: { zh: '大人国抓小人', en: 'Giant Catch' }, icon: '👆', color: '#f0a4c0',
    desc: { zh: '停车场石灰格子上的非对称追逐。喵呜用冲刺甩开小满的指尖，双阵营可玩。', en: 'Asymmetric chase on a parking-lot grid. Meowmeow dashes away from Xiao Man’s fingertip. Both sides playable.' } },
  { id: 'reach-finish', name: { zh: '到达终点', en: 'Reach the Finish' }, icon: '🏁', color: '#73e2b2',
    desc: { zh: '赚钱升级、拉人同行，在九个区域中行动并设法到达终点。守门者非常难打。', en: 'Earn, upgrade and recruit companions across nine areas. The gatekeeper is extremely difficult to defeat.' } },
];

export interface ScratchSeed {
  id: string;
  scratchId: number;
  name: Localized;
  icon: string;
  color: string;
}

const SCRATCH_DESC: Localized = {
  zh: '案达成苹果创作的 Scratch 小游戏，在世界内直接嵌入运行。',
  en: 'A Scratch mini-game by Case Accomplishment Apple, embedded right inside the world.',
};

export const SCRATCH_GAMES: ScratchSeed[] = [
  { id: 'dont-touch-cat-2', scratchId: 301511, name: { zh: '别碰另一只猫和边缘2', en: "Don't Touch the Other Cat & Edge 2" }, icon: '🐈', color: '#f59e0b' },
  { id: 'knife-vs-archer', scratchId: 563324, name: { zh: 'Knife V.S Archer', en: 'Knife V.S Archer' }, icon: '🗡️', color: '#dc2626' },
  { id: 'royal-chess', scratchId: 626638, name: { zh: '皇家战棋', en: 'Royal Chess' }, icon: '👑', color: '#7c3aed' },
  { id: 'number-klotski', scratchId: 660671, name: { zh: '数字华容道', en: 'Number Klotski' }, icon: '#️⃣', color: '#06b6d4' },
  { id: 'super-brain', scratchId: 678882, name: { zh: '最强大脑', en: 'Super Brain' }, icon: '🧠', color: '#8b5cf6' },
  { id: 'red-vs-blue', scratchId: 743213, name: { zh: '红蓝之战（毒圈模式）', en: 'Red vs Blue (Toxic Zone)' }, icon: '🔴', color: '#ef4444' },
  { id: 'kitten-world-1', scratchId: 1430192, name: { zh: '小猫闯天下1', en: "Kitten's Big World 1" }, icon: '🐱', color: '#f97316' },
  { id: 'welcome-to-1v1', scratchId: 1551975, name: { zh: 'welcome to 1v1', en: 'welcome to 1v1' }, icon: '⚔️', color: '#10b981' },
  { id: 'cat-mouse-38', scratchId: 1696466, name: { zh: '猫捉老鼠38', en: 'Cat & Mouse 38' }, icon: '🐭', color: '#ec4899' },
  { id: 'honeycomb-maze', scratchId: 1783262, name: { zh: '蜂巢迷宫', en: 'Honeycomb Maze' }, icon: '🐝', color: '#f59e0b' },
  { id: 'reinforcement-simulator', scratchId: 1896461, name: { zh: '强化模拟器', en: 'Reinforcement Simulator' }, icon: '⚡', color: '#f59e0b' },
];

/* ─── Entity seeds ───────────────────────────────────────────────────────── */

interface EntitySeed {
  id: string;
  kind: EntityKind;
  label: Localized;
  caption: string;
  hint: Localized;
  route?: string;
  panel: PanelSpec;
}

/** Matches a Chinese entry with its English mirror by id, falling back to order. */
function pick<T extends { id?: string }>(zh: T[], en: T[], index: number, id: string): T {
  return en.find((item) => item.id && item.id === id) ?? en[index] ?? zh[index];
}

function hubSeeds(): EntitySeed[] {
  return [
    {
      id: 'hub:atlas', kind: 'index',
      label: { zh: '全站星图台', en: 'Site Atlas Console' },
      caption: 'SITE ATLAS',
      hint: { zh: '全站每一处去处都在这里。点一下即可抵达，或直接在世界内打开。', en: 'Every destination on the site. Click to travel there, or open it right inside the world.' },
      panel: { type: 'directory', scope: 'site' },
    },
  ];
}

function miiaSeeds(): EntitySeed[] {
  const texts: EntitySeed[] = miiaTexts.map((text, index) => {
    const en = pick(miiaTexts, miiaTextsEn, index, text.id);
    return {
      id: `miia:text:${text.id}`,
      kind: 'stele',
      label: { zh: text.title, en: en.title },
      caption: 'MIIA TEXT',
      hint: { zh: '咪呀的一篇内心独白。', en: 'One of Miia’s inner monologues.' },
      route: '/miia/world',
      panel: { type: 'miia-text', id: text.id },
    };
  });
  return [
    {
      id: 'miia:index', kind: 'index',
      label: { zh: '咪呀空间总览', en: 'Miia Space Index' },
      caption: 'MIIA / INDEX',
      hint: { zh: '咪呀空间里的全部条目。', en: 'Everything in Miia Space.' },
      route: '/miia/world',
      panel: { type: 'directory', scope: 'miia' },
    },
    ...texts,
    {
      id: 'miia:math', kind: 'stele',
      label: { zh: '数学笔记', en: 'Math Notes' },
      caption: 'MIIA / MATH',
      hint: { zh: '咪呀写下的数学遐想与公式。', en: 'Mathematical musings and formulas written by Miia.' },
      route: '/miia/math',
      panel: { type: 'page', page: 'miia-math' },
    },
    {
      id: 'miia:poems', kind: 'stele',
      label: { zh: '诗歌碎片', en: 'Poem Fragments' },
      caption: 'MIIA / POEMS',
      hint: { zh: '三十余首诗与故事残片。', en: 'Thirty-odd poems and story fragments.' },
      route: '/miia/poems',
      panel: { type: 'page', page: 'miia-poems' },
    },
    {
      id: 'miia:rules', kind: 'stele',
      label: { zh: '咪呀的学校规则', en: 'Miia’s School Rules' },
      caption: 'MIIA / SCHOOL RULES',
      hint: { zh: '十二条学校规则卡。', en: 'Twelve school rule cards.' },
      route: '/world/settings',
      panel: { type: 'school-rules' },
    },
  ];
}

function worldSeeds(): EntitySeed[] {
  const pages: EntitySeed[] = [
    { id: 'world:settings', kind: 'stele', label: { zh: '世界设定', en: 'World Settings' }, caption: 'WORLD / SETTINGS',
      hint: { zh: '世界观的全部设定条目。', en: 'Every setting entry of the world.' }, route: '/world/settings', panel: { type: 'page', page: 'world-settings' } },
    { id: 'world:overview', kind: 'stele', label: { zh: '世界概览', en: 'World Overview' }, caption: 'WORLD / OVERVIEW',
      hint: { zh: '人口、FSIII 与身高体重模型的总览。', en: 'Population, FSIII and the height-weight model at a glance.' }, route: '/world/overview', panel: { type: 'page', page: 'world-overview' } },
    { id: 'world:qet', kind: 'stele', label: { zh: 'QET 选拔', en: 'QET Selection' }, caption: 'WORLD / QET',
      hint: { zh: '量子能力选拔测试。', en: 'The quantum ability selection test.' }, route: '/world/qet', panel: { type: 'page', page: 'world-qet' } },
    { id: 'world:timeline', kind: 'stele', label: { zh: '编年史', en: 'Chronicle' }, caption: 'WORLD / TIMELINE',
      hint: { zh: '完整编年史，或逐条走近散落的时间碑。', en: 'The full chronicle — or walk up to each scattered time stele.' }, route: '/world/timeline', panel: { type: 'page', page: 'world-timeline' } },
    { id: 'world:organizations', kind: 'stele', label: { zh: '组织机构', en: 'Organizations' }, caption: 'WORLD / ORGANIZATIONS',
      hint: { zh: '五所组织与七个班级。', en: 'Five organizations and seven classes.' }, route: '/world/organizations', panel: { type: 'page', page: 'world-organizations' } },
    { id: 'world:dictionary', kind: 'stele', label: { zh: '词典与诗歌', en: 'Dictionary & Poems' }, caption: 'WORLD / DICTIONARY',
      hint: { zh: '两百余条词条与双语对照。', en: 'Two hundred entries with bilingual text.' }, route: '/world/dictionary', panel: { type: 'page', page: 'world-dictionary' } },
    { id: 'world:prime-focus', kind: 'stele', label: { zh: '未来线', en: 'Prime Focus' }, caption: 'WORLD / PRIME FOCUS',
      hint: { zh: '革命、汇率与 AGI 就业条例。', en: 'Revolution, exchange rates and the AGI employment regulation.' }, route: '/world/prime-focus', panel: { type: 'page', page: 'world-prime-focus' } },
    { id: 'world:pacific', kind: 'stele', label: { zh: '西太平洋诸岛国', en: 'Western Pacific Islands' }, caption: 'WORLD / PACIFIC',
      hint: { zh: '诸岛国政策、旅行与时间线。', en: 'Island nations, policy, travel and timeline.' }, route: '/world/pacific-islands', panel: { type: 'page', page: 'world-pacific' } },
  ];

  const events: EntitySeed[] = timelineEvents.map((event, index) => {
    const id = event.id ?? `index-${index}`;
    const en = pick(timelineEvents, timelineEventsEn, index, event.id ?? '');
    return {
      id: `world:event:${id}`,
      kind: 'stele',
      label: { zh: `${event.year} · ${event.title}`, en: `${en.year} · ${en.title}` },
      caption: 'TIMELINE EVENT',
      hint: { zh: event.desc, en: en.desc },
      route: '/world/timeline',
      panel: { type: 'timeline-event', id },
    };
  });

  const orgs: EntitySeed[] = organizations.map((org, index) => {
    const en = pick(organizations, organizationsEn, index, org.id);
    return {
      id: `world:org:${org.id}`,
      kind: 'terminal',
      label: { zh: org.name, en: en.name },
      caption: 'ORGANIZATION',
      hint: { zh: org.description, en: en.description },
      route: '/world/organizations',
      panel: { type: 'organization', id: org.id },
    };
  });

  return [...pages, ...events, ...orgs];
}

function storySeeds(): EntitySeed[] {
  const books: EntitySeed[] = stories.map((story, index) => {
    const en = pick(stories, storiesEn, index, story.id);
    return {
      id: `stories:${story.id}`,
      kind: 'stele',
      label: { zh: story.title, en: en.title },
      caption: 'STORY',
      hint: { zh: story.subtitle ?? '走近书碑，逐章阅读。', en: en.subtitle ?? 'Walk up to the stele and read chapter by chapter.' },
      route: `/stories/${story.id}`,
      panel: { type: 'story', id: story.id },
    };
  });
  return [
    {
      id: 'stories:index', kind: 'index',
      label: { zh: '故事目录', en: 'Story Directory' },
      caption: 'STORIES / INDEX',
      hint: { zh: '七部作品的完整目录。', en: 'The complete directory of seven works.' },
      route: '/stories',
      panel: { type: 'directory', scope: 'stories' },
    },
    ...books,
  ];
}

function characterSeeds(): EntitySeed[] {
  const npcs: EntitySeed[] = [];
  const cast: Character[] = [...characters, zeroChar];
  const castEn: Character[] = [...charactersEn, zeroCharEn];
  cast.forEach((character, index) => {
    const en = pick(cast, castEn, index, character.id);
    npcs.push({
      id: `characters:${character.id}`,
      kind: 'npc',
      label: { zh: character.name, en: en.name },
      caption: character.alias ? character.alias.toUpperCase() : 'CHARACTER',
      hint: { zh: character.title ?? character.groupLabel, en: en.title ?? en.groupLabel },
      route: `/characters/${character.id}`,
      panel: { type: 'character', id: character.id },
    });
  });
  extraCharacters.forEach((character, index) => {
    const en = pick(extraCharacters, extraCharactersEn, index, character.id);
    npcs.push({
      id: `characters:${character.id}`,
      kind: 'npc',
      label: { zh: character.name, en: en.name },
      caption: character.alias ? character.alias.toUpperCase() : character.category,
      hint: { zh: character.category, en: en.category },
      route: '/characters',
      panel: { type: 'character', id: character.id },
    });
  });

  return [
    {
      id: 'characters:index', kind: 'index',
      label: { zh: '角色总览', en: 'Character Index' },
      caption: 'CHARACTERS / INDEX',
      hint: { zh: '全部角色与六大阵营筛选。', en: 'Every character and the six faction filters.' },
      route: '/characters',
      panel: { type: 'directory', scope: 'characters' },
    },
    {
      id: 'characters:network', kind: 'terminal',
      label: { zh: '关系星图', en: 'Relationship Map' },
      caption: 'CHARACTERS / NETWORK',
      hint: { zh: '八十五条关系连成的星图。', en: 'Eighty-five relationships woven into one map.' },
      route: '/characters',
      panel: { type: 'page', page: 'characters-network' },
    },
    ...npcs,
  ];
}

function mathSeeds(): EntitySeed[] {
  return [
    { id: 'math:fsiii', kind: 'terminal', label: { zh: 'FSIII 排名', en: 'FSIII Ranking' }, caption: 'MATH / FSIII',
      hint: { zh: '全部角色的 FSIII 排名与分档。', en: 'FSIII ranking and tiers for every character.' }, route: '/math/fsiii', panel: { type: 'page', page: 'math-fsiii' } },
    { id: 'math:fla', kind: 'stele', label: { zh: 'PEMS-L FLA', en: 'PEMS-L FLA' }, caption: 'MATH / FLA',
      hint: { zh: 'FLA 模型的完整推导。', en: 'The full derivation of the FLA model.' }, route: '/math/fla', panel: { type: 'page', page: 'math-fla' } },
    { id: 'math:height-weight', kind: 'stele', label: { zh: '身高体重模型', en: 'Height-Weight Model' }, caption: 'MATH / MODEL',
      hint: { zh: '十条公式与可交互曲线。', en: 'Ten formulas and an interactive curve.' }, route: '/math/height-weight', panel: { type: 'page', page: 'math-height-weight' } },
    { id: 'math:nctb', kind: 'terminal', label: { zh: 'NCTB 认知实验室', en: 'NCTB Cognition Lab' }, caption: 'MATH / NCTB',
      hint: { zh: '认知能力测试与报告卡。', en: 'Cognitive testing and the report card.' }, route: '/nctb', panel: { type: 'page', page: 'math-nctb' } },
  ];
}

function playgroundSeeds(): EntitySeed[] {
  const arcades: EntitySeed[] = GAMES.map((game) => ({
    id: `playground:${game.id}`,
    kind: 'arcade' as const,
    label: game.name,
    caption: 'ARCADE',
    hint: game.desc,
    route: `/playground/games/${game.id}`,
    panel: { type: 'game' as const, id: game.id },
  }));
  const scratch: EntitySeed[] = SCRATCH_GAMES.map((game) => ({
    id: `playground:${game.id}`,
    kind: 'arcade' as const,
    label: game.name,
    caption: 'SCRATCH',
    hint: SCRATCH_DESC,
    route: `/playground/scratch/${game.id}`,
    panel: { type: 'scratch' as const, id: game.id },
  }));
  return [
    {
      id: 'playground:index', kind: 'index',
      label: { zh: '游戏目录', en: 'Game Directory' },
      caption: 'PLAYGROUND / INDEX',
      hint: { zh: '十五款可玩游戏与十一款 Scratch 作品。', en: 'Fifteen playable games and eleven Scratch works.' },
      route: '/playground/games',
      panel: { type: 'directory', scope: 'playground' },
    },
    ...arcades,
    ...scratch,
  ];
}

function aiSeeds(): EntitySeed[] {
  return [
    { id: 'ai:ocean', kind: 'pod', label: { zh: '星海甜梦 · 海洋', en: 'Starsea Sweet Dream · Ocean' }, caption: 'AI / OCEAN',
      hint: { zh: '海洋主题的对话舱。', en: 'The ocean-themed conversation pod.' }, route: '/chat/ocean', panel: { type: 'chat', theme: 'ocean' } },
    { id: 'ai:sweet', kind: 'pod', label: { zh: '甜梦小屋 · 粉色', en: 'Sweet Dream Cabin · Pink' }, caption: 'AI / SWEET',
      hint: { zh: '粉色主题的对话舱。', en: 'The pink-themed conversation pod.' }, route: '/chat/sweetdream', panel: { type: 'chat', theme: 'sweet' } },
    { id: 'ai:aurora', kind: 'pod', label: { zh: '极光星语 · 极光', en: 'Aurora Whispers · Aurora' }, caption: 'AI / AURORA',
      hint: { zh: '极光主题的对话舱。', en: 'The aurora-themed conversation pod.' }, route: '/chat/aurora', panel: { type: 'chat', theme: 'aurora' } },
    { id: 'ai:settings', kind: 'terminal', label: { zh: 'AI 设置', en: 'AI Settings' }, caption: 'AI / SETTINGS',
      hint: { zh: '服务商、模型、流式输出与本地模型。', en: 'Providers, models, streaming and local models.' }, route: '/settings/ai', panel: { type: 'page', page: 'ai-settings' } },
  ];
}

function otherSeeds(): EntitySeed[] {
  return [
    { id: 'other:codex', kind: 'terminal', label: { zh: '全站搜索', en: 'Site Search' }, caption: 'OTHER / CODEX',
      hint: { zh: '搜索全站内容与词频。', en: 'Search the whole site and its word frequencies.' }, route: '/codex', panel: { type: 'page', page: 'other-codex' } },
    { id: 'other:analytics', kind: 'terminal', label: { zh: '数据统计', en: 'Statistics' }, caption: 'OTHER / ANALYTICS',
      hint: { zh: '本站的访问与内容统计。', en: 'Visit and content statistics for this site.' }, route: '/analytics', panel: { type: 'page', page: 'other-analytics' } },
    { id: 'other:okcomputer', kind: 'terminal', label: { zh: '自我观察档案', en: 'Self-Observation Archive' }, caption: 'OTHER / OKCOMPUTER',
      hint: { zh: '关于本站自身的观察记录。', en: 'Observation records about this site itself.' }, route: '/okcomputer', panel: { type: 'page', page: 'other-okcomputer' } },
    { id: 'other:about', kind: 'stele', label: { zh: '关于本站', en: 'About' }, caption: 'OTHER / ABOUT',
      hint: { zh: '这个网站是什么、为什么存在。', en: 'What this site is and why it exists.' }, route: '/about', panel: { type: 'page', page: 'other-about' } },
  ];
}

const SEEDS_BY_ZONE: Record<ZoneId, EntitySeed[]> = {
  hub: hubSeeds(),
  miia: miiaSeeds(),
  world: worldSeeds(),
  stories: storySeeds(),
  characters: characterSeeds(),
  math: mathSeeds(),
  playground: playgroundSeeds(),
  ai: aiSeeds(),
  other: otherSeeds(),
};

/* ─── Layout ─────────────────────────────────────────────────────────────── */

const RING_INNER = 9.5;
const RING_GAP = 7;
const RING_SPACING = 5.6;

interface Ring {
  radius: number;
  capacity: number;
}

function ringsFor(zone: ZoneDefinition, needed: number): Ring[] {
  const outer = zone.radius - 4.5;
  const rings: Ring[] = [];
  for (let radius = RING_INNER; radius <= outer; radius += RING_GAP) {
    rings.push({ radius, capacity: Math.max(3, Math.floor((2 * Math.PI * radius) / RING_SPACING)) });
  }
  // Keep only as many rings as the content actually needs, so a sparse zone
  // stays a compact plaza instead of spreading over the whole platform.
  const used: Ring[] = [];
  let remaining = needed;
  for (const ring of rings) {
    if (remaining <= 0) break;
    used.push(ring);
    remaining -= ring.capacity;
  }
  return used.length > 0 ? used : rings.slice(0, 1);
}

/**
 * Places a zone's entities on concentric rings around its centre piece.
 * Inner rings fill first; the outermost used ring spreads whatever is left
 * evenly so nothing ends up clumped.
 */
function layoutZone(zone: ZoneDefinition, seeds: EntitySeed[]): WorldEntity[] {
  if (zone.id === 'hub') {
    return seeds.map((seed) => ({ ...seed, zone: zone.id, x: zone.x, z: zone.z, radius: seed.kind === 'index' ? 2.6 : 1.2 }));
  }
  const rings = ringsFor(zone, seeds.length);
  const entities: WorldEntity[] = [];
  let cursor = 0;
  rings.forEach((ring, ringIndex) => {
    const isLast = ringIndex === rings.length - 1;
    const take = isLast ? seeds.length - cursor : Math.min(ring.capacity, seeds.length - cursor);
    if (take <= 0) return;
    const offset = (ringIndex % 2) * (Math.PI / Math.max(3, take));
    for (let index = 0; index < take; index += 1) {
      const seed = seeds[cursor + index];
      const theta = offset + (index / take) * Math.PI * 2;
      entities.push({
        ...seed,
        zone: zone.id,
        x: zone.x + Math.sin(theta) * ring.radius,
        z: zone.z - Math.cos(theta) * ring.radius,
        radius: seed.kind === 'npc' ? 0.85 : seed.kind === 'index' ? 2.4 : seed.kind === 'pod' ? 2.1 : 1.25,
      });
    }
    cursor += take;
  });
  return entities;
}

export const ENTITIES: WorldEntity[] = ZONES.flatMap((zone) => layoutZone(zone, SEEDS_BY_ZONE[zone.id]));

export const ENTITY_BY_ID: Record<string, WorldEntity> = Object.fromEntries(ENTITIES.map((entity) => [entity.id, entity]));

export const ENTITIES_BY_ZONE: Record<ZoneId, WorldEntity[]> = ZONES.reduce((acc, zone) => {
  acc[zone.id] = ENTITIES.filter((entity) => entity.zone === zone.id);
  return acc;
}, {} as Record<ZoneId, WorldEntity[]>);

export const TOTAL_ENTITIES = ENTITIES.length;
