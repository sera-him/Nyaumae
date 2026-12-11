import { Fragment } from 'react';
import { ArrowUpRight, BookOpen } from 'lucide-react';
import { Link } from 'react-router';
import { worldConcepts } from '@/data/contentGuide';
import { semanticHighlight, semanticHighlightProse } from '@/lib/semanticHighlight';
import AmbientVideo from '@/components/AmbientMedia';
import { L } from '@/lib/translations/manual';

export default function WorldConceptIndex() {
  return (
    <details id="world-concepts" className="scroll-mt-28 overflow-hidden rounded-xl border border-[#00E5CC]/15 bg-[var(--aurora-brand-bg-deep)]">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 sm:p-6">
        <span className="flex items-center gap-3">
          <BookOpen className="h-5 w-5 text-[var(--aurora-brand-cyan)]" aria-hidden="true" />
          <span>
            <strong className="block text-base font-semibold text-nc-text">{semanticHighlight('核心概念索引')}</strong>
            <small className="mt-1 block text-xs text-nc-text-muted">10 个真实术语 · 与 Dadi Sapichi 语言词典分开</small>
          </span>
        </span>
        <span className="font-mono text-[10px] tracking-[0.16em] text-[var(--aurora-brand-cyan)]">CONCEPTS</span>
      </summary>
      <div className="grid gap-3 border-t border-white/[0.06] p-4 sm:grid-cols-2 sm:p-6">
        {worldConcepts.map((concept) => (
          <Fragment key={concept.id}>
            <article id={`concept-${concept.id}`} className="scroll-mt-28 rounded-xl border border-white/[0.06] bg-white/[0.02] p-4">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-nc-text">{semanticHighlight(concept.name)}</h3>
                <span className="rounded-full border border-[#00E5CC]/15 px-2 py-0.5 text-[9px] text-[var(--aurora-brand-cyan)]">{concept.layerLabel}</span>
              </div>
              <p className="text-xs leading-[1.85] text-nc-text-secondary">{semanticHighlightProse(concept.definition)}</p>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.05] pt-3">
                <span className="text-[9px] leading-relaxed text-nc-text-muted">来源：{concept.source}</span>
                {concept.href && (
                  <Link to={concept.href} className="inline-flex items-center gap-1 text-[10px] text-[var(--aurora-brand-cyan)] hover:underline">
                    相关内容 <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                  </Link>
                )}
              </div>
            </article>
            {concept.id === 'quaagi' && (
              <figure className="sm:col-span-2 overflow-hidden rounded-xl border border-white/[0.06] bg-white/[0.02]">
                <AmbientVideo
                  src="/media/world/quaagi-concept.mp4"
                  poster="/media/world/quaagi-concept-poster.webp"
                  alt={L("量子态光点形成叠加波纹并连接成多层几何智能网络的抽象动画")}
                  className="aspect-video w-full"
                  rootMargin="200px 0px"
                />
                <figcaption className="border-t border-white/[0.05] px-4 py-3 text-[10px] leading-relaxed text-nc-text-muted">
                  {L("概念氛围示意，非真实技术演示；“Quantum AGI／量子人工通用智能”的说明以正文为准。")}
                </figcaption>
              </figure>
            )}
          </Fragment>
        ))}
      </div>
    </details>
  );
}
