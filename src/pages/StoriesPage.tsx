import NewReaderGuide from '@/components/NewReaderGuide';
import { motion } from 'framer-motion';
import { L } from '@/lib/translations/manual';
import { getLocale } from '@/lib/i18n';

import { useState } from 'react';
import { useScrollReveal } from '@/hooks/useScrollReveal';
import { stories as storiesZh } from '@/data/stories';
import { storiesEn } from '@/data/stories.en';
import { Link, Navigate, useLocation } from 'react-router';
import { getStoryArchiveAnchor } from '@/lib/routeManifest';
import { ArrowRight, BookOpen, Shuffle } from 'lucide-react';
import SmartImage from '@/components/SmartImage';
import RotatingImage from '@/components/RotatingImage';
import '../styles/stories-index.css'
import { getLatestReadingProgress, getReadingProgressMap } from '@/lib/readingState';
import { getStoryCovers } from '@/data/storyCovers';
import { StoryCardDetails } from '@/components/StoryGuide';

/** 短篇与碎片里最近收录的作品；锚点指向 ExtraStories 里的文章卡片。
 *  《免费自助餐的秘密》与《仿生人伴侣 购前须知》是同一篇的上下两段，合并为一条；
 *  《梦见外婆家撸猫》是梦境碎片，只留在碎片归档里，不上故事目录。
 *  12-22 批次新增《火箭发射是假的》与《App Store 今日推荐 · Nyau mæ》（虚构戏仿）。 */
const LATEST_EXTRA_STORIES = [
  { id: 'extra-free-buffet-secret', title: '《免费自助餐的秘密》' },
  { id: 'extra-rocket-launch-hallucination', title: '火箭发射是假的' },
  { id: 'extra-app-store-nyau-mae', title: '《App Store 今日推荐 · Nyau mæ》' },
];

export default function StoriesPage() {
  const location = useLocation();
  const { ref, isVisible } = useScrollReveal();
  const _en = getLocale() === 'en';
  const stories = _en ? storiesEn : storiesZh;
  const latestProgress = getLatestReadingProgress();
  const progressMap = getReadingProgressMap();
  const totalChapters = stories.reduce((sum, story) => sum + (story.chapterCount ?? story.chapters.length), 0);
  // Stable per visit: one random chapter door into the library.
  const [randomTarget] = useState(() => {
    const story = stories[Math.floor(Math.random() * stories.length)];
    const count = story.chapterCount ?? story.chapters.length;
    const chapter = 1 + Math.floor(Math.random() * count);
    return { story, chapter, href: `/stories/${story.id}/chapters/${chapter}` };
  });

  const archiveAnchor = getStoryArchiveAnchor(location.hash);
  if (archiveAnchor) return <Navigate replace to={{ pathname: '/miia/poems', search: location.search, hash: '#'+archiveAnchor }} />;

  return (
    <div className="aurora-ui aurora-generic-page stories-aurora-page" data-aurora-accent="stories">
      <section className="aurora-generic-inner">
        <div ref={ref} className="aurora-container">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={isVisible ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.8 }}
            className="aurora-simple-hero"
          >
            <p className="aurora-eyebrow">03 / STORY DIRECTORY</p>
            <h1 className="aurora-title">{_en ? "Reading" : "阅读中心"}</h1>
            <p className="aurora-lead">
              {stories.length} {L("部作品，等待神经连接\n            ")}</p>
          </motion.div>

          {latestProgress && (
            <Link to={latestProgress.href} className="story-continue-card" aria-label={L(`继续阅读${latestProgress.storyTitle}，${latestProgress.chapterTitle}`)}>
              <span><BookOpen /></span>
              <div><small>{L("CONTINUE READING / 继续阅读")}</small><strong>{latestProgress.storyTitle}</strong><p>{latestProgress.chapterTitle}</p></div>
              <ArrowRight />
            </Link>
          )}

          <nav className="flex flex-wrap gap-3 mb-5" aria-label={_en ? "Miia’s independent space" : "咪呀独立空间"}><Link className="aurora-tab" to="/miia/world">{_en ? "Miia’s complete space" : "咪呀的完整空间"} ↗</Link></nav>
          {!_en && <details className="reading-start-guide"><summary><BookOpen size={16} aria-hidden="true"/> <span>新读者指南</span><small>第一次来？展开查看入门路线</small></summary><NewReaderGuide /></details>}
          <h2 className="sr-only">{L("故事目录")}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {stories.map((story, i) => {
              const covers = getStoryCovers(story.id);

              return (
                <motion.div
                key={story.id}
                initial={{ opacity: 0, y: 20 }}
                animate={isVisible ? { opacity: 1, y: 0 } : {}}
                transition={{ delay: 0.1 + i * 0.08 }}
              >
                <Link
                  to={`/stories/${story.id}`}
                  className={`story-aurora-card motion-signal-card group ${story.themeClass ?? ''}`}
                  data-motion-interactive="true"
                >
                  <div className={`story-motion-cover relative overflow-hidden bg-nc-bg ${story.portrait ? 'aspect-[4/5]' : 'aspect-video'}`}>
                    {story.portrait && (
                      <span className="sr-only">{L("红狐狸与白企鹅并肩坐在海边，望着肥皂泡映出的彩虹")}</span>
                    )}
                    {covers.length > 1 ? (
                      <div className="absolute inset-0">
                        <RotatingImage
                          localImages={covers}
                          alt={story.title}
                          interval={4000}
                          containerClassName="w-full h-full"
                          className="group-hover:scale-105 transition-transform duration-500"
                          remoteFirst={false}
                        />
                      </div>
                    ) : (
                      <SmartImage
                        localSrc={covers[0]}
                        alt={story.title}
                        containerClassName="absolute inset-0"
                        className="object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-nc-bg via-nc-bg/40 to-transparent" />
                    <div className="absolute bottom-4 left-4 right-4">
                      <h3 className="text-xl font-bold text-nc-text mb-1">{story.title}</h3>
                      {story.subtitle && (
                        <p className="text-sm text-nc-text-secondary">{story.subtitle}</p>
                      )}
                    </div>
                  </div>
                  {!_en && <StoryCardDetails storyId={story.id} />}
                  <div className="story-card-footer p-4 flex items-center justify-between gap-3">
                    <span className="flex items-center text-xs text-nc-text-muted shrink-0">
                      <span className="story-theme-dot" style={{ backgroundColor: story.dotColor ?? '#ff8fc7' }} />
                      {story.chapterCount ?? story.chapters.length} {L("章节\n                    ")}</span>
                    {progressMap[story.id] && (
                      <span className="story-card-progress" title={L(`读到：${progressMap[story.id].chapterTitle}`)}>
                        {L("读到 ")}{progressMap[story.id].chapterTitle}
                      </span>
                    )}
                    <ArrowRight className="story-card-arrow w-4 h-4 text-nc-text-muted group-hover:text-nc-cyan transition-all shrink-0" />
                  </div>
                </Link>
                </motion.div>
              );
            })}
          </div>

          <section className="mt-16" aria-labelledby="stories-fragments-title">
            <div className="aurora-simple-hero">
              <p className="aurora-eyebrow">04 / SHORT STORIES &amp; FRAGMENTS</p>
              <h2 id="stories-fragments-title" className="aurora-title">{L("短篇与碎片")}</h2>
              <p className="aurora-lead">{_en ? "Browse selected short works below. Their complete texts live once in Miia’s own literary archive." : "这里是短篇精选入口；短篇、童话、梦境与诗文完整原文统一收录在咪呀的专属档案。"}</p>
            </div>
            <div className="mb-8 flex flex-wrap items-center gap-3">
              <span className="rounded-full border border-rose-400/30 bg-rose-400/10 px-3 py-1 text-xs font-semibold tracking-wider text-rose-300">{L("最新收录")}</span>
              {LATEST_EXTRA_STORIES.map((item) => (
                <Link
                  key={item.id}
                  to={`/miia/poems#${item.id}`}
                  className="rounded-full border border-nc-violet/20 bg-nc-bg-secondary px-3 py-1 text-sm text-nc-text-secondary transition-colors hover:border-nc-cyan/40 hover:text-nc-text"
                >
                  {item.title}
                </Link>
              ))}
            </div>
            <Link to="/miia/poems" className="aurora-tab inline-flex items-center gap-2">{_en ? "Open the complete short works & literary archive" : "进入咪呀完整短篇与诗文档案"} <ArrowRight size={16}/></Link>
          </section>

          <div className="stories-footer-band">
            <div className="stories-footer-stat">
              <small>{L("STORIES / 作品")}</small>
              <strong>{stories.length}</strong>
            </div>
            <div className="stories-footer-stat">
              <small>{L("CHAPTERS / 总章节")}</small>
              <strong>{totalChapters}</strong>
            </div>
            <Link to={randomTarget.href} className="stories-random-card" aria-label={L(`随机一章：${randomTarget.story.title} 第 ${randomTarget.chapter} 章`)}>
              <Shuffle />
              <div><small>{L("SERENDIPITY / 随机一章")}</small><strong>{randomTarget.story.title}</strong><p>{L(`第 ${randomTarget.chapter} 章，随手翻开`)}</p></div>
              <ArrowRight />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
