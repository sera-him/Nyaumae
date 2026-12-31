/**
 * 统一内容数据源的注册表。
 *
 * 内容仍以各模块原有的 TypeScript 数据文件为编写入口（角色、故事、时间线、
 * 组织、咪呀文本、游戏目录），这里用适配器把它们统一成 ContentRecord。
 * 下游（开放世界数据接口、搜索校验、清单）都只从这里读取，
 * 不再各自去 import 十几个数据模块。
 *
 * 说明：正史状态 / 争议定位等标签目前按内容集合给出默认值；
 * 单条内容需要标注「争议」「思想实验」「未确认」时，在下面的适配器里显式覆盖。
 */

import { characters, zeroChar, type Character } from '@/data/characters';
import { charactersEn, zeroCharEn } from '@/data/characters.en';
import { extraCharacters, type ExtraChar } from '@/data/extraCharacters';
import { extraCharactersEn } from '@/data/extraCharacters.en';
import { stories, type Story } from '@/data/stories';
import { storiesEn } from '@/data/stories.en';
import { timelineEvents, type TimelineEvent } from '@/data/timeline';
import { timelineEventsEn } from '@/data/timeline.en';
import { organizations, type Organization } from '@/data/organizations';
import { organizationsEn } from '@/data/organizations.en';
import { miiaTexts, type MiiaText } from '@/data/miiaTexts';
import { miiaTextsEn } from '@/data/miiaTexts.en';
import { GAME_CATALOG } from './games';
import { contentId, type CanonStatus, type ContentKind, type ContentLocale, type ContentRecord } from './schema';

export interface ContentCollection {
  kind: ContentKind;
  /** 中文名称，用于清单与报错信息。 */
  label: string;
  /** 内容源文件（相对仓库根目录）。 */
  sourceZh: string;
  sourceEn: string;
  defaultCanonStatus: CanonStatus;
}

export const CONTENT_COLLECTIONS: readonly ContentCollection[] = [
  { kind: 'character', label: '角色', sourceZh: 'src/data/characters.ts', sourceEn: 'src/data/characters.en.ts', defaultCanonStatus: 'canon' },
  { kind: 'character', label: '额外角色', sourceZh: 'src/data/extraCharacters.ts', sourceEn: 'src/data/extraCharacters.en.ts', defaultCanonStatus: 'canon' },
  { kind: 'story', label: '故事', sourceZh: 'src/data/stories.ts', sourceEn: 'src/data/stories.en.ts', defaultCanonStatus: 'canon' },
  { kind: 'timeline', label: '时间线', sourceZh: 'src/data/timeline.ts', sourceEn: 'src/data/timeline.en.ts', defaultCanonStatus: 'canon' },
  { kind: 'organization', label: '组织', sourceZh: 'src/data/organizations.ts', sourceEn: 'src/data/organizations.en.ts', defaultCanonStatus: 'canon' },
  { kind: 'miia-text', label: '咪呀文本', sourceZh: 'src/data/miiaTexts.ts', sourceEn: 'src/data/miiaTexts.en.ts', defaultCanonStatus: 'canon' },
  { kind: 'game', label: '游戏目录', sourceZh: 'src/content/games.ts', sourceEn: 'src/content/games.ts', defaultCanonStatus: 'canon' },
];

/**
 * 按 id 取英文镜像；英文未命中直接报错，不再按数组下标对齐。
 * 泛型保持 `id?: string`，因为 TimelineEvent 的 id 在类型上仍是可选的；
 * 调用方（timelineRecords）已先做存在性校验，这里只负责「找不到就报错」。
 */
function pickEn<T extends { id?: string }>(en: T[], id: string): T {
  const byId = en.find((item) => item.id === id);
  if (!byId) throw new Error(`英文镜像缺少 id=${id} 的条目`);
  return byId;
}

function compact(text: string, limit = 80): string {
  const flat = text.replace(/\s+/gu, ' ').trim();
  return flat.length > limit ? `${flat.slice(0, limit)}…` : flat;
}

function characterRecords(zh: Character[], en: Character[], source: string, locale: ContentLocale): ContentRecord[] {
  return zh.map((character) => {
    const other = pickEn(en, character.id);
    const active = locale === 'zh' ? character : other;
    return {
      id: contentId('character', character.id),
      kind: 'character' as const,
      locale,
      title: active.name,
      summary: active.title ?? active.groupLabel,
      body: active.bio,
      route: `/characters/${character.id}`,
      tags: ['character', active.groupLabel],
      canonStatus: 'canon' as const,
      source,
    };
  });
}

function extraCharacterRecords(zh: ExtraChar[], en: ExtraChar[], takenIds: ReadonlySet<string>, source: string, locale: ContentLocale): ContentRecord[] {
  return zh.map((character) => {
    const other = pickEn(en, character.id);
    const active = locale === 'zh' ? character : other;
    // 额外角色里有一条与主角组同 id 的「零」（extraCharacters.ts 的 id: 'zero'）。
    // 为免同一语言下 id 冲突，这条记录使用带 extra: 前缀的独立 id。
    const sourceId = takenIds.has(character.id) ? `extra:${character.id}` : character.id;
    return {
      id: contentId('character', sourceId),
      kind: 'character' as const,
      locale,
      title: active.name,
      summary: active.category,
      body: active.bio,
      route: '/characters',
      tags: ['character', active.category],
      canonStatus: 'canon' as const,
      source,
    };
  });
}

function storyRecords(zh: Story[], en: Story[], source: string, locale: ContentLocale): ContentRecord[] {
  return zh.map((story) => {
    const other = pickEn(en, story.id);
    const active = locale === 'zh' ? story : other;
    const chapterTitles = active.chapters.map((chapter) => chapter.title).join(' / ');
    // 正文体量很大（近 1MB），注册表只收章节标题；全文在对应页面或 contentSource 文件里。
    const body = chapterTitles || active.contentSource || active.subtitle || active.title;
    return {
      id: contentId('story', story.id),
      kind: 'story' as const,
      locale,
      title: active.title,
      summary: active.subtitle ?? `${active.chapterCount ?? active.chapters.length} 章`,
      body,
      route: `/stories/${story.id}`,
      tags: ['story', 'library'],
      canonStatus: 'canon' as const,
      source,
    };
  });
}

function timelineRecords(zh: TimelineEvent[], en: TimelineEvent[], source: string, locale: ContentLocale): ContentRecord[] {
  return zh.map((event) => {
    if (!event.id) throw new Error(`timeline 事件缺少稳定 id: ${event.title}`);
    const id = event.id;
    const other = pickEn(en, event.id);
    const active = locale === 'zh' ? event : other;
    return {
      id: contentId('timeline', id),
      kind: 'timeline' as const,
      locale,
      title: `${active.year} · ${active.title}`,
      summary: active.desc,
      body: active.desc,
      route: '/world/timeline',
      tags: ['timeline', `layer:${event.layer ?? 'current'}`],
      canonStatus: 'canon' as const,
      source,
    };
  });
}

function organizationRecords(zh: Organization[], en: Organization[], source: string, locale: ContentLocale): ContentRecord[] {
  return zh.map((org) => {
    const other = pickEn(en, org.id);
    const active = locale === 'zh' ? org : other;
    return {
      id: contentId('organization', org.id),
      kind: 'organization' as const,
      locale,
      title: active.name,
      summary: compact(active.description),
      body: active.description,
      route: '/world/organizations',
      tags: ['organization'],
      canonStatus: 'canon' as const,
      source,
    };
  });
}

function miiaTextRecords(zh: MiiaText[], en: MiiaText[], source: string, locale: ContentLocale): ContentRecord[] {
  return zh.map((text) => {
    const other = pickEn(en, text.id);
    const active = locale === 'zh' ? text : other;
    return {
      id: contentId('miia-text', text.id),
      kind: 'miia-text' as const,
      locale,
      title: active.title,
      summary: compact(active.content),
      body: active.content,
      route: '/miia/world',
      tags: ['miia'],
      canonStatus: 'canon' as const,
      source,
    };
  });
}

function gameRecords(locale: ContentLocale): ContentRecord[] {
  return GAME_CATALOG.map((game) => ({
    id: contentId('game', game.id),
    kind: 'game' as const,
    locale,
    title: game.name[locale],
    summary: compact(game.desc[locale]),
    body: game.desc[locale],
    route: `/playground/${game.category}/${game.id}`,
    tags: ['game', game.category],
    canonStatus: 'canon' as const,
    source: 'src/content/games.ts',
  }));
}

/** 收集某一语言下的全部内容记录。 */
export function collectContentRecords(locale: ContentLocale): ContentRecord[] {
  const zh = locale === 'zh';
  const castZh = [...characters, zeroChar];
  const castEn = [...charactersEn, zeroCharEn];
  const castIds = new Set(castZh.map((character) => character.id));
  return [
    ...characterRecords(castZh, castEn, zh ? 'src/data/characters.ts' : 'src/data/characters.en.ts', locale),
    ...extraCharacterRecords(extraCharacters, extraCharactersEn, castIds, zh ? 'src/data/extraCharacters.ts' : 'src/data/extraCharacters.en.ts', locale),
    ...storyRecords(stories, storiesEn, zh ? 'src/data/stories.ts' : 'src/data/stories.en.ts', locale),
    ...timelineRecords(timelineEvents, timelineEventsEn, zh ? 'src/data/timeline.ts' : 'src/data/timeline.en.ts', locale),
    ...organizationRecords(organizations, organizationsEn, zh ? 'src/data/organizations.ts' : 'src/data/organizations.en.ts', locale),
    ...miiaTextRecords(miiaTexts, miiaTextsEn, zh ? 'src/data/miiaTexts.ts' : 'src/data/miiaTexts.en.ts', locale),
    ...gameRecords(locale),
  ];
}

/** 同时收集中英文两套记录（id 不重复，靠 locale 区分）。 */
export function collectAllContentRecords(): ContentRecord[] {
  return [...collectContentRecords('zh'), ...collectContentRecords('en')];
}