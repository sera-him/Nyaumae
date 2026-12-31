import { useEffect, useMemo, useState } from 'react';
import { stories } from '@/data/stories';
import { storiesEn } from '@/data/stories.en';
import { getStoryCover } from '@/data/storyCovers';
import { renderStoryContent, renderStoryContentEn } from '@/lib/renderStoryContent';
import { useLocale } from '@/hooks/useLocale';

interface Chapter {
  title: string;
  content: string;
  image?: string;
  images?: string[];
}

function isArtifact(line: string): boolean {
  const trimmed = line.trim();
  return /^-+$/.test(trimmed) || /^=+$/.test(trimmed) || /^<a id="[^"]+"><\/a>$/.test(trimmed);
}

/** Flattens the long-form text story into chapters on `## ` headings. */
function parseTextStory(source: string): Chapter[] {
  const chapters: Chapter[] = [];
  let current: { title: string; lines: string[] } | null = null;
  const commit = () => {
    if (!current) return;
    chapters.push({ title: current.title, content: current.lines.join('\n').trim() });
    current = null;
  };
  for (const line of source.replace(/^\uFEFF/, '').split(/\r?\n/)) {
    if (isArtifact(line)) continue;
    if (line.startsWith('## ')) {
      commit();
      current = { title: line.slice(3).trim(), lines: [] };
      continue;
    }
    if (current) current.lines.push(line);
  }
  commit();
  return chapters;
}

export default function StoryPanel({ storyId }: { storyId: string }) {
  const en = useLocale() === 'en';
  const story = useMemo(() => {
    const list = en ? storiesEn : stories;
    return list.find((item) => item.id === storyId) ?? list[0];
  }, [storyId, en]);
  return <StoryPanelBody key={`${story.id}:${en ? 'en' : 'zh'}`} story={story} en={en} />;
}

function StoryPanelBody({ story, en }: { story: (typeof stories)[number] | (typeof storiesEn)[number]; en: boolean }) {
  const [chapters, setChapters] = useState<Chapter[]>(story.chapters);
  const [index, setIndex] = useState(0);
  const [status, setStatus] = useState<'ready' | 'loading' | 'failed'>(story.contentSource ? 'loading' : 'ready');

  useEffect(() => {
    if (!story.contentSource) return undefined;
    let cancelled = false;
    fetch(story.contentSource)
      .then((response) => {
        if (!response.ok) throw new Error(String(response.status));
        return response.text();
      })
      .then((text) => {
        if (cancelled) return;
        const parsed = parseTextStory(text);
        setChapters(parsed.length > 0 ? parsed : story.chapters);
        setStatus('ready');
      })
      .catch(() => {
        if (!cancelled) setStatus('failed');
      });
    return () => { cancelled = true; };
  }, [story]);

  const chapter = chapters[Math.min(index, Math.max(0, chapters.length - 1))];
  const cover = getStoryCover(story.id);

  return (
    <div className="ow-story">
      <aside className="ow-story-toc">
        {cover && <img className="ow-story-cover" src={cover} alt="" loading="lazy" />}
        <p className="ow-eyebrow">{story.subtitle ?? `${chapters.length} CHAPTERS`}</p>
        <ol>
          {chapters.map((item, position) => (
            <li key={`${item.title}-${position}`}>
              <button className={position === index ? 'is-active' : ''} onClick={() => setIndex(position)}>{item.title}</button>
            </li>
          ))}
        </ol>
      </aside>

      <div className="ow-story-reader">
        {status === 'loading' && <p className="ow-panel-loading"><span>{en ? 'Loading the full text…' : '正在载入全文…'}</span></p>}
        {status === 'failed' && <p className="ow-panel-loading"><span>{en ? 'The text could not be loaded.' : '全文载入失败。'}</span></p>}
        {status === 'ready' && chapter && (
          <article className="ow-article">
            <h3 className="ow-article-title">{chapter.title}</h3>
            {chapter.image && <img className="ow-article-image" src={chapter.image} alt="" loading="lazy" />}
            <div className="ow-prose">{en ? renderStoryContentEn(chapter.content) : renderStoryContent(chapter.content)}</div>
            {chapter.images?.map((source) => <img key={source} className="ow-article-image" src={source} alt="" loading="lazy" />)}
            <nav className="ow-story-nav">
              <button disabled={index <= 0} onClick={() => setIndex((value) => Math.max(0, value - 1))}>{en ? 'Previous' : '上一章'}</button>
              <span>{index + 1} / {chapters.length}</span>
              <button disabled={index >= chapters.length - 1} onClick={() => setIndex((value) => Math.min(chapters.length - 1, value + 1))}>{en ? 'Next' : '下一章'}</button>
            </nav>
          </article>
        )}
      </div>
    </div>
  );
}
