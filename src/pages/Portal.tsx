import { useState } from 'react';
import { L } from '@/lib/translations/manual';
import { useLocale } from '@/hooks/useLocale';
import { Link } from 'react-router';
import { ArrowRight, Gamepad2, Globe2, History, Sparkles } from 'lucide-react';
import { readLastViewed } from '@/lib/lastViewed';
import { getLatestReadingProgress } from '@/lib/readingState';
import AmbientVideo from '@/components/AmbientMedia';
import './PortalAurora.css';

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
                <Gamepad2 aria-hidden="true" /><span><small>OPEN WORLD / EXPLORE & RESTORE</small><strong>{L("进入开放世界")}</strong><em>{_en ? "Explore the independent 3D world from a single entrance." : "从唯一入口进入独立三维世界，继续探索旅程。"}</em></span><ArrowRight aria-hidden="true" />
              </Link>
            </nav>
          </div>

        </div>
      </section>


      <section className="portal-section portal-activity-section" aria-labelledby="portal-activity-title">
        <div className="portal-section-head"><div><p>01 / CONTINUE</p><h2 id="portal-activity-title">{_en ? 'Continue exploring' : '从这里继续'}</h2></div></div>
        <div className="portal-activity-grid">
          <Link to="/miia/world" className="portal-activity-card portal-activity-story"><Sparkles/><span><small>MIIA / COMPLETE SPACE</small><strong>{_en ? 'Miia’s space' : '咪呀的空间'}</strong><em>{_en ? 'Texts, mathematics and literature' : '文本、数学与诗文'}</em></span><ArrowRight/></Link>
          <Link to="/world/overview" className="portal-activity-card portal-activity-world"><Globe2/><span><small>WORLD ARCHIVE</small><strong>{_en ? 'World archive' : '世界档案'}</strong><em>{_en ? 'Places, history and lore' : '地点、历史和世界设定'}</em></span><ArrowRight/></Link>
          <Link to={reading?.href ?? '/stories'} className="portal-activity-card portal-activity-resume"><History/><span><small>READING</small><strong>{_en ? 'Continue reading' : '继续阅读'}</strong><em>{reading?.chapterTitle ?? (_en ? 'Choose a story' : '选择一部故事')}</em></span><ArrowRight/></Link>
          <Link to="/playground/games" className="portal-activity-card portal-activity-character"><Gamepad2/><span><small>PLAY</small><strong>{_en ? 'Play games' : '玩游戏'}</strong><em>{_en ? 'Browser and Scratch games' : '站内游戏与 Scratch 作品'}</em></span><ArrowRight/></Link>
        </div>
      </section>
      {lastViewed && lastViewed.domain !== 'stories' && <div className="portal-section"><Link to={lastViewed.path} className="aurora-button max-w-full text-left"><span className="min-w-0 break-words">{_en ? 'Last viewed: ' : '上次浏览：'}{lastViewed.label}</span><ArrowRight size={14} aria-hidden="true" className="shrink-0"/></Link></div>}
    </div>;
}
