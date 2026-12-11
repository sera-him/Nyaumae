import { useState } from 'react';
import { characters, zeroChar, type Character } from '@/data/characters';
import { charactersEn, zeroCharEn } from '@/data/characters.en';
import { extraCharacters, type ExtraChar } from '@/data/extraCharacters';
import { extraCharactersEn } from '@/data/extraCharacters.en';
import { characterRelations, relationLabels } from '@/data/relationships';
import { characterRelations as characterRelationsEn, relationLabelsEn } from '@/data/relationships.en';
import { portraitCandidates } from '@/game/openWorld/portrait';
import { renderStoryContent, renderStoryContentEn } from '@/lib/renderStoryContent';
import { ENTITY_BY_ID } from '@/game/openWorld/atlas';
import { useLocale } from '@/hooks/useLocale';

interface CharacterPanelProps {
  characterId: string;
  onOpen: (id: string) => void;
}

type Found = { kind: 'main'; data: Character } | { kind: 'extra'; data: ExtraChar };

function findCharacter(id: string, en: boolean): Found | null {
  const mains: Character[] = en ? [...charactersEn, zeroCharEn] : [...characters, zeroChar];
  const main = mains.find((item) => item.id === id);
  if (main) return { kind: 'main', data: main };
  const extras = en ? extraCharactersEn : extraCharacters;
  const extra = extras.find((item) => item.id === id);
  return extra ? { kind: 'extra', data: extra } : null;
}

function nameOf(id: string, en: boolean): string {
  const found = findCharacter(id, en);
  return found ? found.data.name : id;
}

export default function CharacterPanel({ characterId, onOpen }: CharacterPanelProps) {
  const en = useLocale() === 'en';
  const candidates = portraitCandidates(characterId);
  const [portraitIndex, setPortraitIndex] = useState(0);
  const found = findCharacter(characterId, en);
  if (!found) {
    return <p className="ow-panel-loading"><span>{en ? 'This character could not be found.' : '找不到这个角色。'}</span></p>;
  }

  const portrait = candidates[portraitIndex];
  const relations = (en ? characterRelationsEn : characterRelations)
    .filter((relation) => relation.from === characterId || relation.to === characterId);
  const labels = en ? relationLabelsEn : relationLabels;

  const header = (
    <header className="ow-character-head">
      {portrait && <img className="ow-character-portrait" src={portrait} alt="" loading="lazy" onError={() => setPortraitIndex((value) => value + 1)} />}
      <div>
        <h3>{found.data.name}</h3>
        <p className="ow-character-alias">{found.data.alias}</p>
        {found.kind === 'main' && found.data.title && <p className="ow-character-title">{found.data.title}</p>}
      </div>
    </header>
  );

  const relationList = relations.length > 0 && (
    <section className="ow-character-relations">
      <h4>{en ? 'Relationships' : '人物关系'}</h4>
      <div className="ow-relation-chips">
        {relations.map((relation) => {
          const other = relation.from === characterId ? relation.to : relation.from;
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
      {relationList}
    </article>
  );
}
