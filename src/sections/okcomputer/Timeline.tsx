import { useLocale } from '@/hooks/useLocale';
import { timeline, type Era } from '@/data/okcomputerObservations';
import ObservationLink from './ObservationLink';

const ERA_EN: Record<Era, { label: string; sub: string; note: string }> = {
  infant: {
    label: 'Infant',
    sub: '30+ months',
    note: 'Language-development clue: first words after 30+ months, starting in full sentences.',
  },
  kindergarten: {
    label: 'Kindergarten',
    sub: 'self-recalled',
    note: 'Eating boundaries, avoiding the camera — early sensory and social material.',
  },
  school: {
    label: 'Primary–junior high',
    sub: 'self-recalled',
    note: 'Pacing while reciting, touching textures, looking at patterns; reluctant to share items; writing odd things in textbooks.',
  },
  pre2017: {
    label: '2017 and earlier',
    sub: 'anchor for memory difficulties',
    note: 'Self-report: some states already present by then, e.g. forgetting what one wanted to say after a conversation.',
  },
  pre2024: {
    label: '2024 and earlier',
    sub: 'anchor for most states',
    note: 'Self-report: most patterns appeared no later than 2024; not a common starting point for every entry.',
  },
  now: {
    label: 'Present',
    sub: 'Current experience',
    note: 'Initiation difficulty and execution gaps remain core daily experiences.',
  },
};

export default function Timeline() {
  const _en = useLocale() === 'en';
  return (
    <section id="timeline" className="border-b border-line">
      <div className="mx-auto max-w-6xl px-4 py-14 md:px-8 md:py-20">
        <div className="flex items-baseline gap-4">
          <span className="font-mono2 text-[12px] uppercase tracking-[0.25em] text-mute">
            04 — Timeline
          </span>
          <h2 className="font-display text-2xl font-semibold tracking-tight text-inkstrong md:text-4xl">
            {_en ? 'Developmental timeline' : '发育时间线'}
          </h2>
        </div>
        <p className="mt-4 max-w-2xl text-[14px] leading-6 text-mute">
          {_en
            ? 'Developmental-history interviews usually look at early signs and how things persist. The entries below are all self-recalled clues; unknown ages are not filled in. Adding concrete events, family observations or old records would help.'
            : '发育史访谈通常关注早期表现与持续过程。以下均为本人回溯线索，不补写未知年龄；能增加具体事件、家人观察或旧记录会更有帮助。'}
        </p>

        <ol className="mt-10 border-l-2 border-line pl-0">
          {timeline.map((t, i) => (
            <li key={t.era} className="relative pb-10 pl-8 last:pb-0 md:pl-12">
              <span
                className={`absolute -left-[7px] top-1.5 h-3 w-3 rounded-full border-2 border-paper ${
                  i === timeline.length - 1 ? 'bg-acc' : 'bg-mute'
                }`}
              />
              <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <h3 className="font-display text-xl font-semibold tracking-tight text-inkstrong">
                  {_en ? ERA_EN[t.era].label : t.label}
                </h3>
                <span className="font-mono2 text-[12px] tracking-wider text-mute">
                  {_en ? ERA_EN[t.era].sub : t.sub}
                </span>
              </div>
              <p className="mt-2 max-w-xl text-[13.5px] leading-6 text-ink">{_en ? ERA_EN[t.era].note : t.note}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {t.ids.map((id) => (
                  <ObservationLink key={`${t.era}-${id}`} id={id} />
                ))}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
