import { useState } from 'react';
import { ArrowUpRight, BookOpen, Clock3, Layers3 } from 'lucide-react';
import { Link } from 'react-router';
import { storyEditorial } from '@/data/contentGuide';
import './StoryGuide.css';

export function StoryCardDetails({ storyId }: { storyId: string }) {
  const editorial = storyEditorial[storyId];
  if (!editorial) return null;

  return (
    <div className="story-card-editorial">
      <p>{editorial.summary}</p>
      <div className="story-editorial-tags" aria-label="作品阅读信息">
        <span>{editorial.lengthLabel}</span>
        <span>{editorial.layerLabel}</span>
      </div>
      {editorial.contentNote && <small className="story-editorial-content-note">内容提示：{editorial.contentNote}</small>}
    </div>
  );
}

export function StoryReaderGuide({ storyId, defaultOpen = false }: { storyId: string; defaultOpen?: boolean }) {
  const editorial = storyEditorial[storyId];
  const [open, setOpen] = useState(defaultOpen);
  if (!editorial) return null;

  return (
    <details className="story-editorial-guide" open={open} onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary>
        <span><BookOpen aria-hidden="true" />作品导读</span>
        <small>无剧透 · 阅读前可查看</small>
      </summary>
      <div className="story-editorial-guide-body">
        <p className="story-editorial-guide-summary">{editorial.summary}</p>
        <dl className="story-editorial-facts">
          <div><dt><Clock3 aria-hidden="true" />篇幅</dt><dd>{editorial.lengthLabel}</dd></div>
          <div><dt><Layers3 aria-hidden="true" />内容层级</dt><dd>{editorial.layerLabel}</dd></div>
          <div><dt>前置阅读</dt><dd>{editorial.prerequisite}</dd></div>
        </dl>
        {editorial.contentNote && <p className="story-editorial-guide-note">内容提示：{editorial.contentNote}</p>}
        <p className="story-editorial-source">来源：{editorial.source}。相关推荐为编辑导览，不改写作品正文。</p>
      </div>
    </details>
  );
}

export function RelatedContentLinks({ storyId }: { storyId: string }) {
  const editorial = storyEditorial[storyId];
  if (!editorial || editorial.related.length === 0) return null;

  return (
    <section className="story-related-content" aria-labelledby={`related-${storyId}`}>
      <div className="story-related-heading">
        <p>READ NEXT</p>
        <h3 id={`related-${storyId}`}>读完以后，可以从这里继续</h3>
        <span>人物与设定关联按现有资料整理；主题延伸不代表剧情续篇。</span>
      </div>
      <div className="story-related-grid">
        {editorial.related.map((entry) => (
          <Link to={entry.href} key={entry.href}>
            <span>
              <strong>{entry.title}</strong>
              <small>{entry.description}</small>
            </span>
            <ArrowUpRight aria-hidden="true" />
          </Link>
        ))}
      </div>
    </section>
  );
}
