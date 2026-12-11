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
import { ENTITY_BY_ID, GAMES } from './atlas';
import type { Commission, Localized, PanelSpec, WorldEntity, ZoneId } from './types';

/* ─── text helpers ───────────────────────────────────────────────────────── */

/** Cuts a passage down to a readable clue, preferring to stop at punctuation. */
function snippet(text: string, max: number): string {
  const flat = text.replace(/\s+/g, ' ').trim();
  if (flat.length <= max) return flat;
  const head = flat.slice(0, max);
  const stop = Math.max(
    head.lastIndexOf('。'), head.lastIndexOf('！'), head.lastIndexOf('？'),
    head.lastIndexOf('；'), head.lastIndexOf('. '), head.lastIndexOf('! '), head.lastIndexOf('? '),
  );
  const body = stop > max * 0.45 ? head.slice(0, stop + 1) : head;
  return `${body.trim()}…`;
}

/** Hides the answer's own name inside a clue. */
function mask(text: string, names: string[], placeholder: string): string {
  let result = text;
  for (const name of names) {
    if (name && name.length > 1) result = result.split(name).join(placeholder);
  }
  return result;
}

function clue(zh: string, en: string, zhNames: string[], enNames: string[]): Localized {
  return {
    zh: mask(snippet(zh, 74), zhNames, '███'),
    en: mask(snippet(en, 132), enNames, '▒▒▒'),
  };
}

/* ─── clue pool ──────────────────────────────────────────────────────────── */

interface ClueSeed {
  targetId: string;
  zone: ZoneId;
  clue: Localized;
  category: Localized;
  reward: number;
}

function buildPool(): ClueSeed[] {
  const pool: ClueSeed[] = [];
  const push = (seed: ClueSeed) => {
    if (ENTITY_BY_ID[seed.targetId]) pool.push(seed);
  };

  const cast = [...characters, zeroChar];
  const castEn = [...charactersEn, zeroCharEn];
  cast.forEach((character, index) => {
    const en = castEn.find((item) => item.id === character.id) ?? castEn[index] ?? character;
    push({
      targetId: `characters:${character.id}`,
      zone: 'characters',
      clue: clue(character.bio, en.bio, [character.name], [en.name]),
      category: { zh: '角色', en: 'Character' },
      reward: 12,
    });
  });

  extraCharacters.forEach((character, index) => {
    const en = extraCharactersEn.find((item) => item.id === character.id) ?? extraCharactersEn[index] ?? character;
    push({
      targetId: `characters:${character.id}`,
      zone: 'characters',
      clue: clue(character.bio, en.bio, [character.name], [en.name]),
      category: { zh: '角色', en: 'Character' },
      reward: 12,
    });
  });

  timelineEvents.forEach((event, index) => {
    const id = event.id ?? `index-${index}`;
    const en = timelineEventsEn.find((item) => item.id && item.id === event.id) ?? timelineEventsEn[index] ?? event;
    push({
      targetId: `world:event:${id}`,
      zone: 'world',
      clue: clue(event.desc, en.desc, [], []),
      category: { zh: '编年史事件', en: 'Chronicle event' },
      reward: 12,
    });
  });

  organizations.forEach((organization, index) => {
    const en = organizationsEn.find((item) => item.id === organization.id) ?? organizationsEn[index] ?? organization;
    push({
      targetId: `world:org:${organization.id}`,
      zone: 'world',
      clue: clue(organization.description, en.description, [organization.name, organization.shortName ?? ''], [en.name, en.shortName ?? '']),
      category: { zh: '组织机构', en: 'Organization' },
      reward: 14,
    });
  });

  stories.forEach((story, index) => {
    const en = storiesEn.find((item) => item.id === story.id) ?? storiesEn[index] ?? story;
    const zhText = story.chapters[0]?.content ?? story.subtitle ?? story.title;
    const enText = en.chapters[0]?.content ?? en.subtitle ?? en.title;
    push({
      targetId: `stories:${story.id}`,
      zone: 'stories',
      clue: clue(zhText, enText, [story.title], [en.title]),
      category: { zh: '故事', en: 'Story' },
      reward: 14,
    });
  });

  miiaTexts.forEach((text, index) => {
    const en = miiaTextsEn.find((item) => item.id === text.id) ?? miiaTextsEn[index] ?? text;
    push({
      targetId: `miia:text:${text.id}`,
      zone: 'miia',
      clue: clue(text.content, en.content, [], []),
      category: { zh: '咪呀的文本', en: 'Miia text' },
      reward: 12,
    });
  });

  for (const game of GAMES) {
    push({
      targetId: `playground:${game.id}`,
      zone: 'playground',
      clue: clue(game.desc.zh, game.desc.en, [game.name.zh], [game.name.en]),
      category: { zh: '街机游戏', en: 'Arcade game' },
      reward: 10,
    });
  }

  return pool;
}

const POOL: ClueSeed[] = buildPool();

export const COMMISSION_POOL_SIZE = POOL.length;

/** The category label a panel belongs to, or null when it can never be an answer. */
export function categoryOfPanel(panel: PanelSpec): Localized | null {
  switch (panel.type) {
    case 'character':
      return { zh: '角色', en: 'Character' };
    case 'timeline-event':
      return { zh: '编年史事件', en: 'Chronicle event' };
    case 'organization':
      return { zh: '组织机构', en: 'Organization' };
    case 'story':
      return { zh: '故事', en: 'Story' };
    case 'miia-text':
      return { zh: '咪呀的文本', en: 'Miia text' };
    case 'game':
      return { zh: '街机游戏', en: 'Arcade game' };
    default:
      return null;
  }
}

/**
 * A wrong answer only counts when the visitor opens something of the same
 * category — wandering into an unrelated entity is exploration, not a mistake.
 */
export function isWrongAnswer(commission: Commission, entity: WorldEntity): boolean {
  const category = categoryOfPanel(entity.panel);
  return Boolean(category) && category!.zh === commission.category.zh && entity.id !== commission.targetId;
}

/* ─── drawing commissions ────────────────────────────────────────────────── */

let nonce = 0;

/**
 * Picks a riddle. Unvisited answers are preferred so every commission sends
 * the visitor somewhere new; `exclude` keeps a reroll from repeating itself.
 */
export function drawCommission(
  visited: ReadonlySet<string>,
  exclude: ReadonlySet<string>,
  random: () => number,
): Commission | null {
  const fresh = POOL.filter((seed) => !visited.has(seed.targetId) && !exclude.has(seed.targetId));
  const candidates = fresh.length > 0 ? fresh : POOL.filter((seed) => !exclude.has(seed.targetId));
  if (candidates.length === 0) return null;
  const seed = candidates[Math.floor(random() * candidates.length) % candidates.length];
  nonce += 1;
  return {
    id: `commission-${nonce}-${seed.targetId}`,
    targetId: seed.targetId,
    zone: seed.zone,
    clue: seed.clue,
    category: seed.category,
    reward: seed.reward,
  };
}
