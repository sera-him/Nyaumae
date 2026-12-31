/**
 * 开放世界数据接口的数据组装层（构建时运行，不进浏览器包）。
 *
 * 这里把统一内容数据源（registry.ts / games.ts）与站点固定入口组装成
 * OpenWorldDataset，由 scripts/build-content.mjs 写成
 * src/content/generated/openWorldDataset.ts，供渲染层读取。
 *
 * 注意：实体顺序决定区域内的环形排布与已有玩家的 localStorage 存档
 * （存档按实体 id 记录），调整顺序或 id 前请考虑存档兼容。
 */

import { characters, zeroChar } from '@/data/characters';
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
import { WORLD_CONFIG } from '@/game/openWorld/config';
import type { EntityKind, Localized, PanelSpec, ZoneId } from '@/game/openWorld/types';
import { PLAYABLE_GAMES, SCRATCH_GAMES } from './games';
import {
  OPEN_WORLD_DATA_VERSION,
  type OpenWorldDataset,
  type OpenWorldEntitySeed,
  type OpenWorldZoneSeed,
} from './openWorldTypes';

/* ─── Zones ──────────────────────────────────────────────────────────────── */

/**
 * The hub sits at the centre; the eight content zones ring it at
 * `WORLD_CONFIG.zoneRadius`. Platform radius grows with how much of the site
 * the zone has to hold, so the character plaza is the largest plaza.
 */
const ZONE_SEEDS: OpenWorldZoneSeed[] = [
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
    description: { zh: '在这里搜索全站、查看统计和网站档案，也可以识别手写采集纸、查阅 API 服务商目录。', en: 'Search the site, explore statistics and archives, read a handwriting sheet, or browse API providers.' },
    route: '/other', color: 0xffcf7d, cssColor: '#ffcf7d', radius: 20,
  },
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
  const cast = [...characters, zeroChar];
  const castEn = [...charactersEn, zeroCharEn];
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
  const castIds = new Set(cast.map((character) => character.id));
  extraCharacters.forEach((character, index) => {
    const en = pick(extraCharacters, extraCharactersEn, index, character.id);
    // 额外角色里的「零」与主角组的 zeroChar 同 id：给前者加 extra: 段避免实体 id 重复。
    // 顺序与排布保持不变，已有存档里的 characters:zero 仍指向主角组的零。
    const entityKey = castIds.has(character.id) ? `extra:${character.id}` : character.id;
    npcs.push({
      id: `characters:${entityKey}`,
      kind: 'npc',
      label: { zh: character.name, en: en.name },
      caption: character.alias ? character.alias.toUpperCase() : character.category,
      hint: { zh: character.category, en: en.category },
      route: '/characters',
      // panel.id 必须与内容记录的 id 段一致：主角组与额外角色撞 id 时（extraCharacters 的「零」），
      // 注册表那条记录用的是 `extra:<id>`，这里若仍传裸 id，面板会打开主角组的同名角色。
      panel: { type: 'character', id: entityKey },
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

const SCRATCH_DESC: Localized = {
  zh: '案达成苹果创作的 Scratch 小游戏，在世界内直接嵌入运行。',
  en: 'A Scratch mini-game by Case Accomplishment Apple, embedded right inside the world.',
};

function playgroundSeeds(): EntitySeed[] {
  // 外部作品（如末日象棋）没有站内页面，也就不立街机实体。
  const arcades: EntitySeed[] = PLAYABLE_GAMES.filter((game) => !game.externalUrl).map((game) => ({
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
    { id: 'other:ocr', kind: 'terminal', label: { zh: '手写识别', en: 'Handwriting OCR' }, caption: 'OTHER / OCR',
      hint: { zh: '在浏览器中识别 20 × 15 格的手写采集纸。', en: 'Read a 20 × 15 handwriting sheet in your browser.' }, route: '/ocr', panel: { type: 'page', page: 'other-ocr' } },
    { id: 'other:api-docs', kind: 'terminal', label: { zh: 'API 服务商目录', en: 'API Provider Directory' }, caption: 'OTHER / API',
      hint: { zh: '按服务商或模型名称查找接口示例。', en: 'Find example endpoints by provider or model name.' }, route: '/api', panel: { type: 'page', page: 'other-api-docs' } },
  ];
}

const SEEDS_BY_ZONE: Record<ZoneId, EntitySeed[]> = {
  hub: hubSeeds(),
  miia: miiaSeeds(),
  world: [
    ...worldSeeds(),
    { id: 'world:classes', kind: 'stele', label: { zh: '哲华班级展牌', en: 'Zhihua Classes' }, caption: 'WORLD / CLASSES',
      hint: { zh: '查看各班研究方向与招生规模。', en: 'Compare specializations and enrollment.' }, route: '/world/organizations', panel: { type: 'page', page: 'world-classes' } },
    { id: 'world:calculators', kind: 'stele', label: { zh: '规则演算台', en: 'Rule Lab' }, caption: 'WORLD / CALCULATORS',
      hint: { zh: '选择一条规则，代入数值试算。', en: 'Choose a rule and try different values.' }, route: '/world/settings', panel: { type: 'page', page: 'world-calculators' } },
    { id: 'world:hyper-communication', kind: 'stele', label: { zh: '超沟通', en: 'Hypercommunication' }, caption: 'WORLD / HYPER-COMMUNICATION',
      hint: { zh: '阅读超沟通的分组条目。', en: 'Explore the groups of hypercommunication.' }, route: '/world/organizations', panel: { type: 'page', page: 'world-hyper' } },
    { id: 'world:land-allocation', kind: 'stele', label: { zh: '公平随机土地分配制度', en: 'Land Allocation' }, caption: 'WORLD / LAND-ALLOCATION',
      hint: { zh: '分章节阅读土地分配政策。', en: 'Read the policy section by section.' }, route: '/world/settings', panel: { type: 'page', page: 'world-land' } },
  ],
  stories: [
    ...storySeeds(),
    { id: 'stories:fragments', kind: 'stele', label: { zh: '短篇与故事残片', en: 'Short Reads' }, caption: 'STORIES / FRAGMENTS',
      hint: { zh: '翻阅短篇、愿望和梦境片段。', en: 'Browse stories, wishes and dreams.' }, route: '/miia/poems', panel: { type: 'page', page: 'miia-poems' } },
  ],
  characters: characterSeeds(),
  math: [
    ...mathSeeds(),
    { id: 'math:nyaumae8', kind: 'stele', label: { zh: 'Nyaumae-8 编码表', en: 'Nyaumae-8' }, caption: 'MATH / NYAUMAE8',
      hint: { zh: '对照位模式、容量与表情符号编码。', en: 'Compare bit patterns, capacities and emoji.' }, route: '/miia/math', panel: { type: 'page', page: 'math-nyaumae8' } },
  ],
  playground: playgroundSeeds(),
  ai: aiSeeds(),
  other: otherSeeds(),
};

/** 组装完整的开放世界数据（不含布局坐标）。 */
export function buildOpenWorldDataset(): OpenWorldDataset {
  return {
    version: OPEN_WORLD_DATA_VERSION,
    zones: ZONE_SEEDS,
    seeds: SEEDS_BY_ZONE as Record<ZoneId, OpenWorldEntitySeed[]>,
  };
}