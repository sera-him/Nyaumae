import { Link } from 'react-router';
import { useLocale } from '@/hooks/useLocale';
import { stories } from '@/data/stories';
import { characters } from '@/data/characters';
import { extraCharacters } from '@/data/extraCharacters';
import { readingRoutes, siteAuthorNote, worldConcepts } from '@/data/contentGuide';
import { characterGuardData } from '@/lib/generated/routeGuardData.generated';
import { aboutBoundaries, aboutFacts, aboutFaqs, aboutSummary } from '@/data/aboutPage';

export default function AboutPage() {
  const en = useLocale() === 'en';
  const totalCharacters = Math.max(characterGuardData.length, characters.length + extraCharacters.length);
  const totalChapters = stories.reduce((sum, story) => sum + (story.chapterCount ?? story.chapters.length), 0);

  return (
    <div className="aurora-ui aurora-generic-page">
      <div className="aurora-container aurora-generic-inner max-w-[860px]">
        <p className="aurora-eyebrow">ABOUT / 关于本站</p>
        <h1 className="aurora-title">{en ? 'About Neural Connection' : '关于 Neural Connection 与 Nyaumæ'}</h1>
        <p className="aurora-lead">
          {en
            ? 'Neural Connection is a digital story universe created by Nyaumæ: original fiction, character dossiers, world settings, math experiments, playable games, and an in-site AI reading companion.'
            : aboutSummary}
        </p>

        <section aria-labelledby="about-facts" className="mt-10">
          <h2 id="about-facts" className="text-xl font-semibold text-nc-text">关键事实</h2>
          <dl className="mt-4 space-y-3">
            {aboutFacts.map((fact) => (
              <div key={fact.label} className="grid gap-1 sm:grid-cols-[7rem_1fr]">
                <dt className="text-sm text-nc-text-muted">{fact.label}</dt>
                <dd className="text-sm leading-7 text-nc-text">{fact.value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="about-scale" className="mt-10">
          <h2 id="about-scale" className="text-xl font-semibold text-nc-text">这里有什么</h2>
          <ul className="mt-4 space-y-2 text-sm leading-7 text-nc-text">
            <li><strong>{stories.length} 部故事作品</strong>，合计约 {totalChapters} 章，覆盖群像短篇、独立童话、行业寓言、科学幻想与两卷长篇。</li>
            <li><strong>{totalCharacters} 份角色档案</strong>，包含 M/I/A 家族、哲华系、因派系、德澜思拓与《大人国的小女孩》角色群。</li>
            <li><strong>世界观设定</strong>：编年史、组织机构、QET 选拔、世界规则、词典与未来线。</li>
            <li><strong>数学与游戏</strong>：FSIII 排名、身高体重模型，以及复合象棋、概率三子棋等可玩规则。</li>
          </ul>
        </section>

        <section aria-labelledby="about-start" className="mt-10">
          <h2 id="about-start" className="text-xl font-semibold text-nc-text">从哪里开始读</h2>
          <div className="mt-4 grid gap-3">
            {readingRoutes.map((route) => (
              <div key={route.id} className="rounded-lg border border-white/10 p-4">
                <p className="text-xs uppercase tracking-widest text-nc-text-muted">{route.eyebrow}</p>
                <h3 className="mt-1 text-base font-semibold text-nc-text">{route.title}</h3>
                <p className="mt-1 text-sm text-nc-text-muted">{route.description}</p>
                <ul className="mt-3 space-y-1 text-sm">
                  {route.steps.map((step) => (
                    <li key={step.href}>
                      <Link className="text-nc-cyan hover:underline" to={step.href}>{step.title}</Link>
                      <span className="text-nc-text-muted"> — {step.description}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section aria-labelledby="about-concepts" className="mt-10">
          <h2 id="about-concepts" className="text-xl font-semibold text-nc-text">常用名词</h2>
          <dl className="mt-4 space-y-4">
            {worldConcepts.slice(0, 6).map((concept) => (
              <div key={concept.id}>
                <dt className="text-sm font-semibold text-nc-text">{concept.name}<span className="ml-2 text-xs font-normal text-nc-text-muted">{concept.layerLabel}</span></dt>
                <dd className="mt-1 text-sm leading-7 text-nc-text-muted">{concept.definition}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-sm">
            <Link className="text-nc-cyan hover:underline" to="/world/settings">查看完整的世界词典与设定 →</Link>
          </p>
        </section>

        <section aria-labelledby="about-boundary" className="mt-10">
          <h2 id="about-boundary" className="text-xl font-semibold text-nc-text">内容与数据边界</h2>
          <ul className="mt-4 space-y-2 text-sm leading-7 text-nc-text-muted">
            {aboutBoundaries.map((item) => <li key={item}>· {item}</li>)}
          </ul>
        </section>

        <section aria-labelledby="about-faq" className="mt-10">
          <h2 id="about-faq" className="text-xl font-semibold text-nc-text">常见问题</h2>
          <dl className="mt-4 space-y-4">
            {aboutFaqs.map((item) => (
              <div key={item.question}>
                <dt className="text-sm font-semibold text-nc-text">{item.question}</dt>
                <dd className="mt-1 text-sm leading-7 text-nc-text-muted">{item.answer}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="about-contact" className="mt-10">
          <h2 id="about-contact" className="text-xl font-semibold text-nc-text">继续探索</h2>
          <p className="mt-3 text-sm text-nc-text-muted">{siteAuthorNote}</p>
          <p className="mt-3 flex flex-wrap gap-4 text-sm">
            <Link className="text-nc-cyan hover:underline" to="/stories">故事目录</Link>
            <Link className="text-nc-cyan hover:underline" to="/characters">角色档案</Link>
            <Link className="text-nc-cyan hover:underline" to="/world/overview">世界概览</Link>
            <Link className="text-nc-cyan hover:underline" to="/codex">全站搜索</Link>
          </p>
        </section>
      </div>
    </div>
  );
}
