import { useState } from 'react';
import { L } from '@/lib/translations/manual';
import { useLocale } from '@/hooks/useLocale';
import { Link } from 'react-router';
import { ArrowRight, BookOpen, Gamepad2, Globe2, History, MessageCircleMore, Sigma, Sparkles } from 'lucide-react';
import { NAVIGATION_GROUPS, isNavigationExcluded } from '@/lib/routeManifest';
import { readLastViewed } from '@/lib/lastViewed';
import { getLatestReadingProgress } from '@/lib/readingState';
import AmbientVideo from '@/components/AmbientMedia';
import './PortalAurora.css';

const areaCards = {
  miia: [Sparkles, 'portal-activity-story'],
  world: [Globe2, 'portal-activity-world'],
  stories: [BookOpen, 'portal-activity-plan'],
  playground: [Gamepad2, 'portal-activity-game'],
  ai: [MessageCircleMore, 'portal-activity-ai'],
  lab: [Sigma, 'portal-activity-task'],
} as const;

export default function Portal() {
  const _en = useLocale() === 'en';
  const [lastViewed] = useState(() => typeof window === 'undefined' ? null : readLastViewed());
  const [reading] = useState(() => typeof window === 'undefined' ? null : getLatestReadingProgress());
  return <div className="portal-aurora">
      <section className="portal-hero" data-motion-loop data-motion-kind="ambient">
        <div className="portal-hero-bg" />
        <AmbientVideo
          src="/media/home/portal-ambient.mp4"
          poster="/media/home/portal-ambient-poster.webp"
          alt={L("深紫近黑的数字故事宇宙，青色与暖金色光点缓慢呼吸并连接成网络")}
          className="portal-hero-video"
          imgClassName="portal-hero-video-media"
          priority
          rootMargin="0px"
        />
        <div className="portal-hero-refraction" aria-hidden="true" />

        <div className="portal-hero-grid">
          <div className="portal-hero-copy">
            <p className="portal-kicker"><span>01</span> {L("AURORA ATLAS / 由意识编织")}</p>
            <h1><span>NEURAL</span><span>CONNECTION</span></h1>
            <p className="portal-lead">{L("一个由意识编织的")}<br />{L("数字宇宙")}</p>
            <nav className="portal-primary-paths" aria-label={L("主要世界入口")}>
              <Link to="/miia/world" className="portal-primary-path portal-primary-path--miia" data-motion-ripple="true">
                <Sparkles aria-hidden="true" /><span><small>MIIA / INNER SPACE</small><strong>{_en ? "Miia’s space" : "咪呀的空间"}</strong><em>{_en ? "Enter Miia’s own world of texts, mathematics and literature." : "进入咪呀独立的文本、数学与诗文空间。"}</em></span><ArrowRight aria-hidden="true" />
              </Link>
              <Link to="/open-world" className="portal-primary-path portal-primary-path--open-world" data-motion-ripple="true">
                <Gamepad2 aria-hidden="true" /><span><small>OPEN WORLD / EXPLORATION</small><strong>{L("进入开放世界")}</strong><em>{_en ? "Explore the independent 3D world from a single entrance." : "从唯一入口进入独立三维世界，继续探索旅程。"}</em></span><ArrowRight aria-hidden="true" />
              </Link>
            </nav>
          </div>

        </div>
      </section>


      <section className="portal-section portal-activity-section" aria-labelledby="portal-activity-title">
        <div className="portal-section-head"><div><p>01 / EXPLORE</p><h2 id="portal-activity-title">{_en ? 'Explore all six areas' : '探索六大空间'}</h2></div></div>
        <nav className="portal-activity-grid" aria-label={_en ? 'Explore all six areas' : '探索六大空间'}>
          {NAVIGATION_GROUPS.map(group => {
            const [Icon, accent] = areaCards[group.id];
            return <Link key={group.id} to={group.landing ?? group.root} className={'portal-activity-card ' + accent} data-area={group.id}>
              <Icon aria-hidden="true" /><span><small>{group.caption}</small><strong>{_en ? group.labelEn : group.label}</strong><em>{group.id === 'stories' ? (_en ? 'Start reading · ' : '开始阅读 · ') : ''}{_en ? group.descriptionEn : group.description}</em></span><ArrowRight aria-hidden="true" />
            </Link>;
          })}
        </nav>
        {reading && !isNavigationExcluded(reading.href) && <Link to={reading.href} className="portal-activity-card portal-activity-resume portal-reading-resume"><History aria-hidden="true" /><span><small>READING / RESUME</small><strong>{_en ? 'Continue reading' : '继续阅读'}</strong><em>{reading.chapterTitle}</em></span><ArrowRight aria-hidden="true" /></Link>}
      </section>
      {lastViewed && lastViewed.domain !== 'stories' && !isNavigationExcluded(lastViewed.path) && <div className="portal-section"><Link to={lastViewed.path} className="aurora-button max-w-full text-left"><span className="min-w-0 break-words">{_en ? 'Last viewed: ' : '上次浏览：'}{lastViewed.label}</span><ArrowRight size={14} aria-hidden="true" className="shrink-0"/></Link></div>}
    </div>;
}
