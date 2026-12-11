import type { ReactNode } from 'react';
import { miiaTexts } from '@/data/miiaTexts';
import { miiaTextsEn } from '@/data/miiaTexts.en';
import { timelineEvents } from '@/data/timeline';
import { timelineEventsEn } from '@/data/timeline.en';
import { organizations } from '@/data/organizations';
import { organizationsEn } from '@/data/organizations.en';
import { miiaSchoolRules } from '@/data/worldSettings';
import { miiaSchoolRulesEn } from '@/data/worldSettings.en';
import { renderStoryContent, renderStoryContentEn } from '@/lib/renderStoryContent';
import { useLocale } from '@/hooks/useLocale';

export type TextPanelKind = 'miia-text' | 'timeline-event' | 'organization' | 'school-rules';

interface TextPanelProps {
  kind: TextPanelKind;
  id?: string;
}

function Prose({ text, en }: { text: string; en: boolean }): ReactNode {
  return <div className="ow-prose">{en ? renderStoryContentEn(text) : renderStoryContent(text)}</div>;
}

export default function TextPanel({ kind, id }: TextPanelProps) {
  const en = useLocale() === 'en';

  if (kind === 'school-rules') {
    const rules = en ? miiaSchoolRulesEn : miiaSchoolRules;
    return (
      <div className="ow-rules">
        {rules.map((rule, index) => (
          <article key={rule.title} className="ow-rule-card">
            <span className="ow-rule-index">{String(index + 1).padStart(2, '0')}</span>
            <h3>{rule.title}</h3>
            <p className="ow-rule-body">{rule.content}</p>
          </article>
        ))}
      </div>
    );
  }

  if (kind === 'miia-text') {
    const zh = miiaTexts.find((item) => item.id === id) ?? miiaTexts[0];
    const english = miiaTextsEn.find((item) => item.id === id) ?? miiaTextsEn[0];
    const text = en ? english : zh;
    return (
      <article className="ow-article">
        <h3 className="ow-article-title">{text.title}</h3>
        <Prose text={text.content} en={en} />
      </article>
    );
  }

  if (kind === 'timeline-event') {
    const zh = timelineEvents.find((item) => item.id === id) ?? timelineEvents[0];
    const english = timelineEventsEn.find((item) => item.id === id) ?? timelineEventsEn[0];
    const event = en ? english : zh;
    const layer = event.layer;
    return (
      <article className="ow-article">
        <p className="ow-eyebrow">{event.year}{layer ? ` · ${layer.toUpperCase()}` : ''}</p>
        <h3 className="ow-article-title">{event.title}</h3>
        <p className="ow-article-lead">{event.desc}</p>
        {event.source && <p className="ow-article-source">{en ? 'Source' : '来源'}：{event.source}</p>}
      </article>
    );
  }

  const zh = organizations.find((item) => item.id === id) ?? organizations[0];
  const english = organizationsEn.find((item) => item.id === id) ?? organizationsEn[0];
  const org = en ? english : zh;
  return (
    <article className="ow-article">
      {org.image && <img className="ow-article-image" src={org.image} alt={org.name} loading="lazy" />}
      <h3 className="ow-article-title">{org.icon} {org.name}{org.shortName ? ` · ${org.shortName}` : ''}</h3>
      <p className="ow-article-lead">{org.description}</p>
      <dl className="ow-facts">
        <div><dt>{en ? 'Budget' : '预算'}</dt><dd>{org.budget}{org.budgetNote ? `（${org.budgetNote}）` : ''}</dd></div>
        {org.facultyCount !== undefined && (
          <div><dt>{en ? 'Faculty' : '教职工'}</dt><dd>{org.facultyCount}{org.facultyNote ? `（${org.facultyNote}）` : ''}</dd></div>
        )}
        <div><dt>{en ? 'Members' : '成员'}</dt><dd>{org.members.join('、')}</dd></div>
      </dl>
    </article>
  );
}
