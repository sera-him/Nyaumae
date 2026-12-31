import { useState } from 'react';
import { characters, zeroChar, type Character } from '@/data/characters';
import { charactersEn, zeroCharEn } from '@/data/characters.en';
import { extraCharacters, type ExtraChar } from '@/data/extraCharacters';
import { extraCharactersEn } from '@/data/extraCharacters.en';
import { characterRelations, relationLabels } from '@/data/relationships';
import { characterRelations as characterRelationsEn, relationLabelsEn } from '@/data/relationships.en';
import { getCharacterVideoSetLocal } from '@/data/characterImages';
import { getCharacterLegacyImages } from '@/data/characterLegacyImages';
import { portraitCandidates } from '@/game/openWorld/portrait';
import { renderStoryContent, renderStoryContentEn } from '@/lib/renderStoryContent';
import { ENTITY_BY_ID } from '@/game/openWorld/atlas';
import { useLocale } from '@/hooks/useLocale';

interface CharacterPanelProps {
  characterId: string;
  onOpen: (id: string) => void;
}

type Found = { kind: 'main'; data: Character } | { kind: 'extra'; data: ExtraChar };

/**
 * 额外角色里有一条与主角组同 id（`extraCharacters.ts` 的 `id: 'zero'`），
 * 注册表与世界实体用 `extra:<id>` 区分。面板收到带前缀的 id 时**必须只查额外角色**，
 * 否则会静默显示主角组的同名角色（WG5-007 反向对账查出来的真实缺陷）。
 */
const EXTRA_PREFIX = 'extra:';

function findCharacter(id: string, en: boolean): Found | null {
  const extras = en ? extraCharactersEn : extraCharacters;
  if (id.startsWith(EXTRA_PREFIX)) {
    const forced = extras.find((item) => item.id === id.slice(EXTRA_PREFIX.length));
    return forced ? { kind: 'extra', data: forced } : null;
  }
  const mains: Character[] = en ? [...charactersEn, zeroCharEn] : [...characters, zeroChar];
  const main = mains.find((item) => item.id === id);
  if (main) return { kind: 'main', data: main };
  const extra = extras.find((item) => item.id === id);
  return extra ? { kind: 'extra', data: extra } : null;
}

function nameOf(id: string, en: boolean): string {
  const found = findCharacter(id, en);
  return found ? found.data.name : id;
}

export default function CharacterPanel({ characterId, onOpen }: CharacterPanelProps) {
  const en = useLocale() === 'en';
  // 带 extra: 前缀时，立绘与人物关系都按主角组的 id 登记（zero 的图与关系属于主角组的零），
  // 因此这两项对「被强制指定为额外角色」的实体一律不显示，避免张冠李戴。
  const forcedExtra = characterId.startsWith(EXTRA_PREFIX);
  const sourceId = forcedExtra ? characterId.slice(EXTRA_PREFIX.length) : characterId;
  const candidates = forcedExtra ? [] : portraitCandidates(sourceId);
  const [portraitIndex, setPortraitIndex] = useState(0);
  const found = findCharacter(characterId, en);
  if (!found) {
    return <p className="ow-panel-loading"><span>{en ? 'This character could not be found.' : '找不到这个角色。'}</span></p>;
  }

  const portrait = candidates[portraitIndex];
  const relations = forcedExtra
    ? []
    : (en ? characterRelationsEn : characterRelations)
        .filter((relation) => relation.from === sourceId || relation.to === sourceId);
  const labels = en ? relationLabelsEn : relationLabels;

  const clips = forcedExtra ? [] : getCharacterVideoSetLocal(sourceId) ?? [];
  const legacyImages = forcedExtra ? [] : getCharacterLegacyImages(sourceId);
  const legacyGallery = legacyImages.length > 0 && (
    <section className="ow-character-legacy mt-6" data-legacy-gallery={sourceId}>
      <h4>{en ? 'Early concepts & thematic art' : '早期设定与主题插画（历史存档）'}</h4>
      <p className="text-xs opacity-75 mb-3">{en ? 'Archived earlier generations; the default portrait above is unchanged.' : '历史生成的早期设定图，仅作形象参考，不替换上方默认立绘。'}</p>
      <div className="grid gap-4 sm:grid-cols-2">
        {legacyImages.map((item) => (
          <figure key={item.src} className="m-0">
            <a href={item.src} target="_blank" rel="noreferrer">
              <img className="ow-article-image w-full rounded-lg object-cover" src={item.src} alt={en ? item.captionEn : item.captionZh} loading="lazy" />
            </a>
            <figcaption className="mt-2 text-xs leading-relaxed">{en ? item.captionEn : item.captionZh}</figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
  const header = (
    <>
    <header className="ow-character-head">
      {portrait && <img className="ow-character-portrait" src={portrait} alt="" loading="lazy" onError={() => setPortraitIndex((value) => value + 1)} />}
      <div>
        <h3>{found.data.name}</h3>
        <p className="ow-character-alias">{found.data.alias}</p>
        {found.kind === 'main' && found.data.title && <p className="ow-character-title">{found.data.title}</p>}
      </div>
    </header>
    {clips.length > 0 && (
      <div className="grid gap-4 my-4 sm:grid-cols-2">
        {clips.map((clip, index) => (
          <figure key={clip.src}>
            <video className="w-full rounded-lg" controls playsInline muted preload="none"
              aria-label={en ? 'Character clip ' + (index + 1) : clip.caption}
              poster={clip.poster?.replace('/characters/', '/optimized/characters/').replace(/\.jpg$/, '-320.webp')}
              src={clip.src} />
            <figcaption className="mt-2 text-sm">{en ? ['A white butterfly in the meadow', 'Following a glowing butterfly on the moon'][index] : clip.caption}</figcaption>
          </figure>
        ))}
      </div>
    )}
    </>
  );

  const relationList = relations.length > 0 && (
    <section className="ow-character-relations">
      <h4>{en ? 'Relationships' : '人物关系'}</h4>
      <div className="ow-relation-chips">
        {relations.map((relation) => {
          const other = relation.from === sourceId ? relation.to : relation.from;
          const entityId = `characters:${other}`;
          const reachable = Boolean(ENTITY_BY_ID[entityId]);
          return (
            <button
              key={`${relation.from}-${relation.to}-${relation.type}`}
              className="ow-relation-chip"
              disabled={!reachable}
              onClick={() => reachable && onOpen(entityId)}
            >
              <small>{labels[relation.type]}</small>
              <b>{nameOf(other, en)}</b>
            </button>
          );
        })}
      </div>
    </section>
  );

  if (found.kind === 'extra') {
    const { data } = found;
    return (
      <article className="ow-article">
        {header}
        <dl className="ow-facts">
          <div><dt>{en ? 'Category' : '类别'}</dt><dd>{data.category}</dd></div>
          {data.age !== undefined && <div><dt>{en ? 'Age' : '年龄'}</dt><dd>{data.age}</dd></div>}
          {data.fsiii !== undefined && <div><dt>FSIII</dt><dd>{data.fsiii}</dd></div>}
        </dl>
        <div className="ow-prose">{en ? renderStoryContentEn(data.bio) : renderStoryContent(data.bio)}</div>
        {data.hidden && (
          <section className="ow-character-hidden">
            <h4>{en ? 'Hidden file' : '隐藏档案'}</h4>
            <div className="ow-prose">{en ? renderStoryContentEn(data.hidden) : renderStoryContent(data.hidden)}</div>
          </section>
        )}
        {relationList}
      </article>
    );
  }

  const { data } = found;
  return (
    <article className="ow-article">
      {header}
      <dl className="ow-facts">
        <div><dt>{en ? 'Faction' : '阵营'}</dt><dd>{data.groupLabel}</dd></div>
        <div><dt>{en ? 'Age' : '年龄'}</dt><dd>{data.age}{data.approximateAge ? (en ? ' (approx.)' : '（推定）') : ''}</dd></div>
        {data.birthYear !== null && <div><dt>{en ? 'Born' : '出生年'}</dt><dd>{data.birthYear}{data.birthday ? ` · ${data.birthday}` : ''}</dd></div>}
        {data.giantBirthYear !== undefined && <div><dt>{en ? 'Giant calendar' : '巨人国纪年'}</dt><dd>{data.giantBirthYear}</dd></div>}
        {data.species && <div><dt>{en ? 'Species' : '物种'}</dt><dd>{data.species}</dd></div>}
        {data.fsiq !== undefined && <div><dt>FSIQ</dt><dd>{data.fsiq}</dd></div>}
        {data.fsiii !== undefined && <div><dt>FSIII</dt><dd>{data.fsiii}</dd></div>}
        {data.profile?.map((row) => <div key={row.label}><dt>{row.label}</dt><dd>{row.value}</dd></div>)}
      </dl>
      <div className="ow-prose">{en ? renderStoryContentEn(data.bio) : renderStoryContent(data.bio)}</div>
      {data.extra?.map((paragraph, index) => (
        <div key={index} className="ow-prose">{en ? renderStoryContentEn(paragraph) : renderStoryContent(paragraph)}</div>
      ))}
      {legacyGallery}
      {relationList}
    </article>
  );
}
