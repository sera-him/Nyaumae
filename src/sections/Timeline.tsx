import { motion } from 'framer-motion';
import { useScrollReveal } from '@/hooks/useScrollReveal';
import { semanticHighlight } from '@/lib/semanticHighlight';
import { timelineEvents } from '@/data/timeline';
import SmartImage from '@/components/SmartImage';

const timelineImages = [
  { src: "/timeline-1.png", alt: "Timeline 1" },
  { src: "/timeline-2.png", alt: "Timeline 2" },
  { src: "/timeline-3.png", alt: "Timeline 3" },
  { src: "/timeline-4.png", alt: "Timeline 4" },
];

const timelineLayerLabels = {
  current: '现阶段档案',
  inferred: '编辑推定',
  future: '未来线',
} as const;

export default function Timeline() {
  const { ref, isVisible } = useScrollReveal();

  return (
    <div ref={ref} className="timeline-motion px-4 sm:px-6 py-6">
      <div className="max-w-[1100px] mx-auto">

        {/* Timeline Images Grid */}
        <div className="timeline-motion-gallery grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
          {timelineImages.map((img, i) => (
            <motion.div
              key={img.src}
              initial={{ opacity: 0, y: 30 }}
              animate={isVisible ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.5, delay: 0.1 + i * 0.1 }}
            >
              <SmartImage
                localSrc={img.src}
                alt={img.alt}
                aspectRatio="16/9"
                containerClassName="timeline-motion-visual w-full rounded-xl overflow-hidden border border-nc-violet/10"
                className="object-cover"
              />
            </motion.div>
          ))}
        </div>

        {/* Single timeline */}
        <p className="mb-5 rounded-xl border border-nc-violet/10 bg-white/[0.02] px-4 py-3 text-xs leading-relaxed text-nc-text-muted">
          年表同时收录现阶段档案、编辑推定与未来线。请先查看每条事件的层级和来源；未来线可能包含剧透。
        </p>
        <div className="relative">
          {/* Vertical line */}
          <motion.div
            className="timeline-motion-rail absolute left-4 sm:left-6 top-0 bottom-0 w-px"
            initial={{ scaleY: 0, opacity: 0 }}
            animate={isVisible ? { scaleY: 1, opacity: 1 } : {}}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            aria-hidden="true"
          />

          <div className="space-y-1">
            {timelineEvents.map((event, i) => (
              <motion.div
                key={event.id ?? `${event.year}-${event.title}`}
                data-content-layer={event.layer ?? 'current'}
                initial={{ opacity: 0, x: -20 }}
                animate={isVisible ? { opacity: 1, x: 0 } : {}}
                transition={{ duration: 0.5, delay: 0.1 + Math.min(i * 0.035, 0.45) }}
                className="timeline-motion-event relative pl-12 sm:pl-14"
              >
                {/* Dot */}
                <div className="timeline-motion-node absolute left-2.5 sm:left-4.5 top-2 w-3 h-3 rounded-full border-2 border-nc-violet/40 bg-nc-bg" />

                <div className="flex flex-col sm:flex-row sm:items-baseline gap-0.5 sm:gap-4 py-3 border-b border-nc-violet/10">
                  <span className="font-mono text-sm font-bold text-nc-violet shrink-0 w-24">
                    {event.year}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="mb-1 flex flex-wrap items-center gap-2">
                      <span className="text-base font-semibold text-nc-text">
                        {semanticHighlight(event.title)}
                      </span>
                      {event.layer && (
                        <span className={`rounded-full border px-2 py-0.5 text-[9px] ${event.layer === 'future' ? 'border-fuchsia-300/20 text-fuchsia-200' : event.layer === 'inferred' ? 'border-amber-200/20 text-amber-100' : 'border-nc-cyan/15 text-nc-cyan'}`}>
                          {timelineLayerLabels[event.layer]}{event.spoiler ? ' · 剧透' : ''}
                        </span>
                      )}
                    </div>
                    <p className="text-sm leading-relaxed text-nc-text-secondary">{event.desc}</p>
                    {event.source && <p className="mt-1.5 text-[10px] leading-relaxed text-nc-text-muted">来源：{event.source}</p>}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
