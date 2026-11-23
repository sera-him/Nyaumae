import { useLocale } from '@/hooks/useLocale';
import { DOMAIN_LIST, observations, type Domain } from '@/data/okcomputerObservations';
import ObservationLink from './ObservationLink';

const domainDesc: Record<Domain, string> = {
  感觉处理: '触觉、听觉、痛觉与重复动作分开记录；不把瘙痒或磕碰直接归因于同一机制。',
  执行功能: '启动、维持与收尾的困难；“结构 × 意义”是当前用于理解它们的自我模型。',
  注意调节: '注意分配与稳定性：听而未保持、走神、波动，以及另一端的持续投入。',
  社交沟通: '社交步骤需要刻意运行：眼神、话题与关系深入；亲密需求本身偏向陪伴。',
  思维与想象: '高产出、强联想与沉浸式内在世界；同时关注内在构思与实际输出的差异。',
  记忆: '工作记忆保持困难，以及细节记忆与事件记忆的不对称。',
};

const domainDescEn: Record<Domain, string> = {
  感觉处理: 'Touch, hearing, pain and repetitive actions are recorded separately; itch or bumps are not attributed to the same mechanism.',
  执行功能: 'Difficulties with initiation, maintenance and wrap-up; “structure × meaning” is the current self-model used to understand them.',
  注意调节: 'Attention allocation and stability: hearing without retaining, mind wandering, fluctuation, and on the other end, sustained immersion.',
  社交沟通: 'Social steps run deliberately: eye contact, topics, going deeper in relationships; the need for closeness itself leans toward companionship.',
  思维与想象: 'High output, strong associations and an immersive inner world; attention also goes to the gap between inner conception and actual output.',
  记忆: 'Difficulty holding working memory, and the asymmetry between detail memory and event memory.',
};

const DOMAIN_EN: Record<Domain, string> = {
  感觉处理: 'Sensory processing',
  执行功能: 'Executive function',
  注意调节: 'Attention regulation',
  社交沟通: 'Social communication',
  思维与想象: 'Thought & imagination',
  记忆: 'Memory',
};

export default function Domains() {
  const _en = useLocale() === 'en';
  const max = Math.max(
    ...DOMAIN_LIST.map((d) => observations.filter((o) => o.domains.includes(d)).length),
  );
  return (
    <section id="domains" className="border-b border-line bg-cream">
      <div className="mx-auto max-w-6xl px-4 py-14 md:px-8 md:py-20">
        <div className="flex items-baseline gap-4">
          <span className="font-mono2 text-[12px] uppercase tracking-[0.25em] text-mute">
            03 — Domains
          </span>
          <h2 className="font-display text-2xl font-semibold tracking-tight text-inkstrong md:text-4xl">
            {_en ? 'Domain view' : '功能域视图'}
          </h2>
        </div>
        <p className="mt-4 max-w-2xl text-[14px] leading-6 text-mute">
          {_en
            ? 'Setting diagnostic labels aside, entries are regrouped by which kind of daily function is affected. One observation can belong to several domains, so the per-domain counts cannot be summed to the total.'
            : '暂时抛开诊断标签，按“哪类日常功能受到影响”重新归类。一条观察可同时属于多个功能域，因此各域计数不能相加为总数。'}
        </p>

        <div className="mt-10 grid gap-px border border-line bg-line md:grid-cols-2">
          {DOMAIN_LIST.map((d) => {
            const items = observations.filter((o) => o.domains.includes(d));
            return (
              <div key={d} className="bg-cardok p-5 md:p-6">
                <div className="flex items-baseline justify-between gap-4">
                  <h3 className="font-display text-lg font-semibold tracking-tight text-inkstrong">
                    {_en ? DOMAIN_EN[d] : d}
                  </h3>
                  <span className="font-mono2 text-sm text-mute">
                    {items.length} {_en ? 'entries' : '条'}
                  </span>
                </div>
                <div className="mt-3 h-1 w-full bg-paper">
                  <div
                    className="h-1 bg-acc"
                    style={{ width: `${(items.length / max) * 100}%` }}
                  />
                </div>
                <p className="mt-4 text-[13px] leading-6 text-ink">{_en ? domainDescEn[d] : domainDesc[d]}</p>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {items.map((o) => (
                    <ObservationLink key={o.id} id={o.id} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
