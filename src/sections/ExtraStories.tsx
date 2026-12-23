import {
  extraPoems, poems, chapterIndex, wishSection, correctOverdose, xishouStory,
  absurdNarrative, tinyWish, miiaStoryFragments, jingBeiGouFragment, penPoemFragment, wageFragment, laborValueTheory,
  sumoAngleNote, emotionVectorNote, unnecessaryDoorStory, carefreeFairyTales,
  coldCoreStory, nordicReincarnationStory, dreamEnglishClass, driCultParody,
  commandTablePuzzle, emojiSequence01, highRiseBuffet, driDrumNarrative, likiHandwriting,
  freeBuffetSecret, grandmaCatDream,
  rocketLaunchHallucination, appStoreToday,
} from '@/data/extraStories';
import { L } from '@/lib/translations/manual';

import {
  paradigmText, rtoText, yearDayFragment, numberFragments,
  f3wCodeLine, dreamPoem,
  badRabbitVersions, huaPoem,
  diminutiveText, rainyDay, sheepsFull,
} from '@/data/fragments';
import {
  Feather, BookOpen, Skull, Sparkles, Hash, Rabbit, CloudRain, Flower2, Baby,
  Code2, Sun, Cpu, Building2, Coins, Compass, Brain, DoorOpen, Rocket,
} from 'lucide-react';
import { semanticHighlight, semanticHighlightProse } from '@/lib/semanticHighlight';
import SmartImage from '@/components/SmartImage';
import React, { useEffect } from 'react';
import { useLocation } from 'react-router';

/**
 * Period 2 special coloring: color the Nth character of the Nth line.
 * Line 1 char 1: 应, Line 2 char 2: 常, Line 3 char 3: 伟,
 * Line 4 char 4: 没, Line 5 char 5: 有, Line 6 char 6: 家, Line 7 char 7: 人
 */
function colorizePeriod2(content: string): React.ReactNode[] {
  const lines = content.split('\n');
  const targetColors = [
    'text-cyan-400 font-bold',      // 应
    'text-sky-400 font-bold',       // 常
    'text-amber-400 font-bold',     // 伟
    'text-rose-400 font-bold',      // 没
    'text-violet-400 font-bold',    // 有
    'text-fuchsia-400 font-bold',   // 家
    'text-pink-400 font-bold',      // 人
  ];
  const result: React.ReactNode[] = [];

  lines.forEach((line, lineIdx) => {
    const targetPos = lineIdx; // 0-indexed, so line 0 → pos 0 (char 1)
    const color = targetColors[lineIdx];
    const lineNodes: React.ReactNode[] = [];

    for (let i = 0; i < line.length; i++) {
      if (i === targetPos && color) {
        lineNodes.push(
          <span key={`${lineIdx}-${i}`} className={color}>{line[i]}</span>
        );
      } else {
        lineNodes.push(<span key={`${lineIdx}-${i}`}>{line[i]}</span>);
      }
    }

    result.push(<span key={lineIdx}>{lineNodes}</span>);
    if (lineIdx < lines.length - 1) {
      result.push(<br key={`br-${lineIdx}`} />);
    }
  });

  return result;
}

/** Rainbow color each Chinese character in a line */
function rainbowLine(text: string): React.ReactNode[] {
  if (!text) return [];
  const rainbow = [
    'text-red-400', 'text-orange-400', 'text-amber-400', 'text-yellow-400',
    'text-lime-400', 'text-green-400', 'text-emerald-400', 'text-teal-400',
    'text-cyan-400', 'text-sky-400', 'text-blue-400', 'text-indigo-400',
    'text-violet-400', 'text-purple-400', 'text-fuchsia-400', 'text-pink-400',
    'text-rose-400',
  ];
  const parts: React.ReactNode[] = [];
  let colorIdx = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const color = rainbow[colorIdx % rainbow.length];
    if (/[\u4e00-\u9fff]/.test(ch)) {
      parts.push(<span key={i} className={`${color} font-semibold`}>{ch}</span>);
      colorIdx++;
    } else if (/\d/.test(ch)) {
      parts.push(<span key={i} className="text-nc-cyan font-mono font-bold text-lg">{ch}</span>);
    } else {
      parts.push(<span key={i} className="text-nc-text-secondary">{ch}</span>);
    }
  }
  return parts;
}

/** Alternate word highlighting for dream poem lines */
const DREAM_LINE_COLORS = [
  'text-cyan-400',
  'text-sky-400',
  'text-blue-400',
  'text-indigo-400',
  'text-violet-400',
  'text-fuchsia-400',
  'text-pink-400',
  'text-rose-400',
  'text-orange-400',
  'text-amber-400',
];

function coloredLine(text: string, lineIndex: number): React.ReactNode {
  const color = DREAM_LINE_COLORS[lineIndex % DREAM_LINE_COLORS.length];
  return <span className={`${color} font-semibold text-[1.1em]`}>{semanticHighlightProse(text)}</span>;
}

/**
 * 《免费自助餐的秘密》正文。
 * 第一幕写到「用这些真实的人类行为，训练仿生人的一举一动」之后，插入两张
 * 仿生人如厕教学图（错误示范 / 正确示范），把「上厕所」这条训练数据用图讲出来。
 */
const FREE_BUFFET_TRAINING_ANCHOR = '训练仿生人的一举一动';

function FreeBuffetSecretBody() {
  const lines = freeBuffetSecret.split('\n');
  const anchorIndex = lines.findIndex((line) => line.includes(FREE_BUFFET_TRAINING_ANCHOR));
  const preClass = 'font-serif text-nc-text leading-[2] whitespace-pre-wrap text-base sm:text-lg';
  const renderBlock = (block: string[], keyPrefix: string) => (
    <pre className={preClass}>
      {block.map((line, li) => (
        <span key={`${keyPrefix}-${li}`} className="block">{semanticHighlightProse(line)}</span>
      ))}
    </pre>
  );

  if (anchorIndex < 0) return renderBlock(lines, 'ffs');

  return (
    <>
      {renderBlock(lines.slice(0, anchorIndex + 1), 'ffs-a')}

      <figure
        className="my-7 rounded-2xl border border-rose-400/20 bg-rose-400/[0.04] p-4 sm:p-6"
        aria-label="仿生人训练素材：怎么上厕所"
      >
        <figcaption className="mb-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <span className="flex items-center gap-2 text-sm sm:text-base font-bold text-rose-300">
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>训练素材 · 第 1 课：怎么上厕所</span>
          </span>
          <span className="text-xs text-nc-text-muted">两张图看懂 · 仿生人必学</span>
        </figcaption>
        <div className="grid gap-4 sm:grid-cols-2 sm:gap-5">
          <div className="overflow-hidden rounded-xl border border-rose-400/25 bg-black/25">
            <SmartImage
              localSrc="/story-android-toilet-wrong.jpg"
              alt="错误示范：小女孩穿着裤子坐在马桶上，会湿、会脏、会不舒服"
              aspectRatio="998/1344"
              containerClassName="w-full"
              className="object-cover"
            />
            <p className="border-t border-rose-400/15 px-3 py-3 text-center text-xs sm:text-sm leading-relaxed text-nc-text-secondary">
              <span className="font-bold text-rose-300">✗ 错误示范</span>
              <span className="mt-1 block text-nc-text">裤子还穿在身上就坐下：会湿、会脏、会不舒服</span>
            </p>
          </div>
          <div className="overflow-hidden rounded-xl border border-emerald-400/25 bg-black/25">
            <SmartImage
              localSrc="/story-android-toilet-right.jpg"
              alt="正确示范：小女孩先把裤子脱到脚踝，再坐上马桶，才不会湿、脏、不舒服"
              aspectRatio="1330/1773"
              containerClassName="w-full"
              className="object-cover"
            />
            <p className="border-t border-emerald-400/15 px-3 py-3 text-center text-xs sm:text-sm leading-relaxed text-nc-text-secondary">
              <span className="font-bold text-emerald-300">✓ 正确示范</span>
              <span className="mt-1 block text-nc-text">先脱到脚踝，再坐上马桶：不会湿、不会脏、很舒服</span>
            </p>
          </div>
        </div>
      </figure>

      {renderBlock(lines.slice(anchorIndex + 1), 'ffs-b')}
    </>
  );
}

export default function ExtraStories() {
  const { hash } = useLocation();

  // Links from the story directory carry an article anchor (#extra-…). The app
  // scrolls to top on navigation, the archive is lazy-loaded, and index.css
  // gives every <section> `content-visibility: auto` — cards far below the fold
  // only have estimated offsets, so a single scrollIntoView lands far short.
  // Wait for the target card, reveal the ancestor sections so it has a real
  // box, then jump. Re-check for a few seconds afterwards: the route-change
  // scroll reset and the content-visibility re-layout can still shift the page
  // after our jump. Never fight the reader — only act while the card is still
  // below the top of the viewport.
  useEffect(() => {
    const id = decodeURIComponent(hash.replace(/^#/, ''));
    if (!id) return undefined;
    let cancelled = false;
    let timers: number[] = [];
    const clearTimers = () => {
      for (const t of timers) window.clearTimeout(t);
      timers = [];
    };
    const jump = () => {
      const target = document.getElementById(id);
      if (!target) return false;
      for (let node = target.parentElement; node; node = node.parentElement) {
        if (getComputedStyle(node).contentVisibility === 'auto') node.style.contentVisibility = 'visible';
      }
      target.scrollIntoView({ behavior: 'instant' as ScrollBehavior, block: 'start' });
      return true;
    };
    const start = (waited: number) => {
      if (cancelled) return;
      if (!jump()) {
        if (waited < 10000) timers.push(window.setTimeout(() => start(waited + 250), 250));
        return;
      }
      // scroll-padding-top is 80px (index.css); top > 160 means we are not there.
      for (const delay of [250, 600, 1100, 1700, 2400, 3200]) {
        timers.push(window.setTimeout(() => {
          if (cancelled) return;
          const target = document.getElementById(id);
          if (target && target.getBoundingClientRect().top > 160) jump();
        }, delay));
      }
    };
    start(0);
    const stop = () => {
      cancelled = true;
      clearTimers();
    };
    window.addEventListener('wheel', stop, { passive: true, once: true });
    window.addEventListener('touchstart', stop, { passive: true, once: true });
    return () => {
      stop();
      window.removeEventListener('wheel', stop);
      window.removeEventListener('touchstart', stop);
    };
  }, [hash]);

  return (
    // The page translator skips this subtree: story bodies, poems and fragments
    // are long-form Chinese content, not interface copy.
    <section id="extra-stories" data-no-translate className="miia-poems-section py-24 px-4 sm:px-6 relative">
      <div className="max-w-[1100px] mx-auto">
        <div className="mb-14">
          <h2 className="text-3xl sm:text-4xl font-bold text-nc-text mb-4 tracking-wide">{semanticHighlight("诗歌与碎片")}</h2>
          <p className="text-lg text-nc-text-secondary">
            {L("Period 系列 · Corruption 0f Emotion · 更多叙事碎片\r\n          ")}</p>
          <SmartImage
            localSrc="/story-poems-banner.jpg"
            alt={L("诗歌栏目横幅：星空下白羽毛与发光的罗盘")}
            aspectRatio="15/8"
            containerClassName="w-full rounded-xl border border-nc-violet/10 mt-6 overflow-hidden"
            className="object-cover"
          />
        </div>

        {/* 笔放下 - 新增 */}
        <div className="mb-10">
          <article className="miia-story-card bg-nc-bg-secondary border border-nc-violet/10 rounded-xl p-6 sm:p-8">
            <h3 className="text-lg font-bold text-nc-text mb-4 flex items-center gap-2">
              <Feather className="w-5 h-5 shrink-0 text-nc-rose" />
              {semanticHighlight("就这样把笔放下")}
            </h3>
            <pre className="font-serif text-nc-text leading-[2] whitespace-pre-wrap text-base sm:text-lg">
              {penPoemFragment.split('\n').map((line, li) => (
                <span key={li} className="block">{semanticHighlightProse(line)}</span>
              ))}
            </pre>
          </article>
        </div>

        {/* 工资零花钱 - 新增碎片 */}
        <div className="mb-10">
          <article className="miia-story-card bg-nc-bg-secondary border border-emerald-400/15 rounded-xl p-6 sm:p-8">
            <h3 className="text-lg font-bold text-emerald-300 mb-4 flex items-center gap-2">
              <Coins className="w-5 h-5 shrink-0" />
              {semanticHighlight("工资与零花钱")}
            </h3>
            <pre className="font-serif text-nc-text leading-[1.9] whitespace-pre-wrap text-base sm:text-[15px]">
              {wageFragment.split('\n').map((line, li) => (
                <span key={li} className="block">{semanticHighlightProse(line)}</span>
              ))}
            </pre>
          </article>
        </div>

        {/* 人工与物价 - 新增碎片 */}
        <div className="mb-10">
          <article className="miia-story-card bg-nc-bg-secondary border border-amber-400/15 rounded-xl p-6 sm:p-8">
            <h3 className="text-lg font-bold text-amber-300 mb-4 flex items-center gap-2">
              <Coins className="w-5 h-5 shrink-0" />
              {semanticHighlight("人工越贵，生活越好")}
            </h3>
            <pre className="font-serif text-nc-text leading-[1.9] whitespace-pre-wrap text-base sm:text-[15px]">
              {semanticHighlightProse(laborValueTheory)}
            </pre>
          </article>
        </div>

        {/* 相扑选手与周角 - 单位巧合 */}
        <div className="mb-10">
          <article className="miia-story-card bg-nc-bg-secondary border border-cyan-400/15 rounded-xl p-6 sm:p-8">
            <h3 className="text-lg font-bold text-nc-cyan mb-4 flex items-center gap-2">
              <Compass className="w-5 h-5 shrink-0" />
              {semanticHighlight("相扑选手身上的脂肪是周角")}
            </h3>
            <pre className="font-serif text-nc-text leading-[1.9] whitespace-pre-wrap text-base sm:text-[15px]">
              {semanticHighlightProse(sumoAngleNote)}
            </pre>
          </article>
        </div>

        {/* 情感计算与反讽 */}
        <div className="mb-10">
          <article className="miia-story-card bg-nc-bg-secondary border border-violet-400/15 rounded-xl p-6 sm:p-8">
            <h3 className="text-lg font-bold text-nc-violet mb-4 flex items-center gap-2">
              <Brain className="w-5 h-5 shrink-0" />
              {semanticHighlight("情感计算算不出反讽")}
            </h3>
            <pre className="font-serif text-nc-text leading-[1.9] whitespace-pre-wrap text-base sm:text-[15px]">
              {semanticHighlightProse(emotionVectorNote)}
            </pre>
          </article>
        </div>

        {/* 白开一次门 */}
        <div className="mb-10">
          <article className="miia-story-card bg-nc-bg-secondary border border-emerald-400/15 rounded-xl p-6 sm:p-8">
            <h3 className="text-lg font-bold text-emerald-300 mb-4 flex items-center gap-2">
              <DoorOpen className="w-5 h-5 shrink-0" />
              {semanticHighlight("白开一次门")}
            </h3>
            <pre className="font-serif text-nc-text leading-[1.9] whitespace-pre-wrap text-base sm:text-[15px]">
              {semanticHighlightProse(unnecessaryDoorStory)}
            </pre>
          </article>
        </div>

        {/* Poems from Stories */}
        <div className="mb-10">
          <h3 className="text-lg font-bold text-nc-rose mb-4 flex items-center gap-2">
            <Feather className="w-5 h-5 shrink-0" />
            {semanticHighlight("故事诗歌")}
          </h3>
          <div className="grid sm:grid-cols-2 gap-4 sm:gap-6">
            {poems.map((poem, i) => (
              <div
                key={i}
                className="miia-story-card bg-nc-bg border border-nc-violet/10 rounded-xl p-5 sm:p-6 hover:border-nc-rose/20 transition-all"
              >
                <div className="flex items-center gap-2 mb-4">
                  <Feather className="w-4 h-4 text-nc-text-secondary" />
                  <h4 className="text-lg font-semibold text-nc-text">{poem.title}</h4>
                </div>
                <pre className="font-serif-cn text-nc-text leading-[2] whitespace-pre-wrap text-base sm:text-lg">
                  {poem.content.split('\n').map((line, li) => (
                    <span key={li} className="block">{semanticHighlightProse(line)}</span>
                  ))}
                </pre>
              </div>
            ))}
          </div>
        </div>

        {/* Absurd prose deserves a wide reading column rather than a poem card. */}
        <div className="mb-10">
          <h3 className="text-lg font-bold text-nc-gold mb-4 flex items-center gap-2">
            <Sun className="w-5 h-5 shrink-0" />
            {semanticHighlight("荒诞叙事")}
          </h3>
          <article className="miia-story-card relative overflow-hidden rounded-2xl border border-amber-400/20 bg-gradient-to-br from-amber-400/[0.08] via-nc-bg-secondary to-violet-500/[0.08] p-6 sm:p-9">
            <div className="absolute -right-12 -top-12 h-40 w-40 rounded-full bg-amber-300/10 blur-2xl" />
            <div className="relative">
              <p className="mb-2 font-mono text-xs tracking-[0.18em] text-amber-300/80 uppercase">
                {absurdNarrative.eyebrow}
              </p>
              <h4 className="mb-5 text-2xl sm:text-3xl font-bold text-nc-text">
                {semanticHighlightProse(absurdNarrative.title)}
              </h4>
              <p className="max-w-[920px] text-[15px] sm:text-base leading-[2] text-nc-text-secondary">
                {semanticHighlightProse(absurdNarrative.content)}
              </p>
            </div>
          </article>
        </div>

        {/* The deliberately mismatched scales are easier to scan as a wish list. */}
        <div className="miia-story-card mb-10 rounded-2xl border border-cyan-400/15 bg-nc-bg-secondary p-6 sm:p-8">
          <div className="mb-6 flex items-start gap-3">
            <Sparkles className="mt-1 h-5 w-5 shrink-0 text-nc-cyan" />
            <div>
              <p className="mb-1 text-xs font-mono tracking-[0.16em] text-nc-cyan/80">MINIMAL WISHLIST</p>
              <h3 className="text-xl sm:text-2xl font-bold text-nc-text">{semanticHighlightProse(tinyWish.title)}</h3>
            </div>
          </div>
          <p className="mb-6 max-w-[920px] text-base sm:text-lg leading-[1.9] text-nc-text">
            {semanticHighlightProse(tinyWish.content)}
          </p>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {tinyWish.metrics.map((metric, i) => {
              const icons = [Sparkles, Cpu, Building2, Coins];
              const Icon = icons[i];
              return (
                <div key={metric.label} className="rounded-xl border border-white/[0.06] bg-nc-bg/60 p-4">
                  <Icon className="mb-3 h-4 w-4 text-nc-violet" />
                  <p className="mb-1 text-xs text-nc-text-muted">{metric.label}</p>
                  <p className="text-sm sm:text-base font-semibold text-nc-text">{metric.value}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Number Fragments Row - 降临 */}
        <div className="mb-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-8">
            {numberFragments.map((frag, i) => (
              <div key={i} className={`miia-story-card bg-nc-bg-secondary border rounded-lg p-3 sm:p-4 text-center hover:scale-[1.02] transition-transform ${
                ['border-nc-gold/20', 'border-nc-cyan/20'][i % 2]
              }`}>
                <p className="text-sm font-mono text-nc-text leading-relaxed">{semanticHighlightProse(frag)}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Year Day & TaskLens & 408 */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5 mb-10">
          <div className="miia-story-card bg-nc-bg-secondary border border-nc-gold/20 rounded-xl p-4 sm:p-6">
            <Hash className="w-4 h-4 text-nc-gold mb-3" />
            <pre className="font-mono text-sm text-nc-text-secondary whitespace-pre-wrap">{semanticHighlightProse(yearDayFragment)}</pre>
          </div>
          <div className="miia-story-card bg-nc-bg-secondary border border-nc-cyan/20 rounded-xl p-4 sm:p-6 text-center sm:text-left">
            <p className="font-mono text-base text-nc-cyan font-bold mb-2">TaskLens 2025</p>
            <p className="font-mono text-2xl text-nc-rose font-bold">Σ = 1314</p>
          </div>
          <div className="miia-story-card bg-nc-bg-secondary border border-nc-violet/20 rounded-xl p-4 sm:p-6 text-center sm:text-left">
            <p className="font-mono text-base text-nc-violet font-bold">{semanticHighlightProse(rtoText)}</p>
          </div>
        </div>

        {/* Paradigm */}
        <div className="miia-story-card bg-nc-bg-secondary border border-nc-rose/20 rounded-xl p-8 sm:p-10 mb-10">
          <SmartImage
            localSrc="/story-paradigm.jpg"
            alt="Paradigm"
            aspectRatio="16/9"
            containerClassName="w-full rounded-lg border border-nc-violet/10 mb-6"
            className="object-cover"
          />
          <pre className="font-serif text-nc-text leading-[2.2] whitespace-pre-wrap text-center text-lg sm:text-xl">
            {semanticHighlightProse(paradigmText)}
          </pre>
        </div>

        {/* Period / Chapter Index */}
        <div className="miia-story-card bg-nc-bg-secondary border border-nc-violet/15 rounded-xl p-6 sm:p-8 mb-10">
          <h3 className="text-xl font-bold text-nc-text mb-6 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-nc-cyan" />
            {L("章节索引\r\n          ")}</h3>
          {chapterIndex.map((period, pi) => (
            <div key={pi} className="mb-5">
              <p className="text-sm font-bold text-nc-rose mb-3 tracking-wider">{period.period}</p>
              {period.chaps.map((chap, ci) => (
                <div key={ci} className="mb-4 ml-4">
                  <p className="text-base font-semibold text-nc-text">{chap.name}</p>
                  {chap.subtitles.length > 0 && (
                    <div className="space-y-1.5 mt-2 ml-4">
                      {chap.subtitles.map((s, si) => (
                        <p key={si} className="text-sm text-nc-text-secondary">{semanticHighlightProse(s)}</p>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ))}
          <pre className="text-base text-nc-text font-mono leading-relaxed whitespace-pre-wrap border-t border-nc-violet/10 pt-5 mt-5">
            {semanticHighlightProse(wishSection)}
          </pre>
        </div>

        {/* Extra Poems */}
        <div className="grid md:grid-cols-2 gap-5 mb-10">
          {extraPoems.filter(p => p.content).map((poem, i) => {
            // Several fragments are a single line whose heading is the line itself;
            // echoing the title above the body would print it twice.
            const titleEchoesBody = Boolean(poem.title) && poem.content.trim().startsWith(poem.title.trim());
            return (
              <div
                key={i}
                className="miia-story-card bg-nc-bg-secondary border border-nc-violet/10 rounded-xl p-6 hover:border-nc-violet/20 transition-all"
              >
                {(!titleEchoesBody || poem.period) && (
                  <div className="flex items-center gap-2 mb-4">
                    <Feather className="w-4 h-4 text-nc-rose shrink-0" />
                    {!titleEchoesBody && <h4 className="text-lg font-bold text-nc-text">{poem.title}</h4>}
                    {poem.period && <span className="text-xs text-nc-text-muted font-mono ml-auto">{poem.period}</span>}
                  </div>
                )}
                {poem.image && (
                  <SmartImage
                    localSrc={poem.image}
                    alt={poem.title}
                    aspectRatio="16/9"
                    containerClassName="w-full rounded-lg border border-nc-violet/10 mb-4"
                    className="object-cover"
                  />
                )}
                <pre className="font-serif text-nc-text leading-[2.2] whitespace-pre-wrap text-base sm:text-lg">
                  {poem.period === '13, 21, 41'
                    ? colorizePeriod2(poem.content)
                    : semanticHighlightProse(poem.content)}
                </pre>
              </div>
            );
          })}
        </div>

        {/* id().val.exp.redir()?dif:dis — standalone code fragment */}
        <div className="miia-story-card bg-[var(--aurora-brand-bg-ink)] border border-nc-violet/20 rounded-xl p-6 sm:p-8 mb-10">
          <h3 className="text-lg font-bold text-nc-violet mb-4 flex items-center gap-2">
            <Code2 className="w-5 h-5 shrink-0" />
            {semanticHighlight("碎片：id().val.exp.redir()?dif:dis")}
          </h3>
          <SmartImage
            localSrc="/story-code-poem.jpg"
            alt="id().val.exp"
            aspectRatio="16/9"
            containerClassName="w-full rounded-lg border border-nc-violet/10 mb-4"
            className="object-cover"
          />
          <div className="border-l-2 border-nc-cyan/30 pl-4">
            <p className="font-mono text-lg sm:text-xl text-nc-cyan/90 tracking-wider">{f3wCodeLine}</p>
          </div>
          {/* Dream poem follows the code fragment */}
          <div className="border-t border-nc-violet/10 pt-6 mt-6">
            <div className="space-y-2">
              {dreamPoem.slice(0, 5).map((line, i) => (
                <p key={i} className="text-base sm:text-lg font-serif leading-relaxed">
                  {coloredLine(line, i + 5)}
                </p>
              ))}
            </div>
            <div className="border-t border-nc-violet/10 pt-4 mt-4 space-y-2">
              <p className="text-base sm:text-lg font-serif leading-relaxed text-nc-text-muted">
                {semanticHighlightProse(dreamPoem[5])}
              </p>
              {dreamPoem.slice(6).map((line, i) => (
                <p key={i + 6} className="text-base sm:text-lg font-serif leading-relaxed">
                  {coloredLine(line, i + 10)}
                </p>
              ))}
            </div>
          </div>
        </div>

        {/* Bad Rabbit - 3 versions */}
        <div className="miia-story-card bg-nc-bg-secondary border border-red-500/15 rounded-xl overflow-hidden mb-10">
          <div className="px-4 sm:px-6 py-4 border-b border-red-500/10 flex items-center gap-2">
            <Rabbit className="w-5 h-5 text-red-400 shrink-0" />
            <h3 className="text-xl font-bold text-nc-text">{semanticHighlight("坏兔子（三个版本）")}</h3>
          </div>
          <SmartImage
            localSrc="/story-bad-rabbit.jpg"
            alt={L("坏兔子")}
            aspectRatio="16/9"
            containerClassName="w-full border-b border-red-500/10"
            className="object-cover"
          />
          <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-nc-violet/10">
            <div className="p-4 sm:p-6">
              <p className="text-xs text-nc-text-muted mb-3 font-bold tracking-wider">{L("版本一")}</p>
              <p className="text-base text-nc-text leading-relaxed">{semanticHighlightProse(badRabbitVersions.version1)}</p>
            </div>
            <div className="p-4 sm:p-6">
              <p className="text-xs text-nc-text-muted mb-3 font-bold tracking-wider">{L("版本二")}</p>
              <p className="text-base text-nc-text leading-relaxed">{semanticHighlightProse(badRabbitVersions.version2)}</p>
            </div>
            <div className="p-4 sm:p-6">
              <p className="text-xs text-nc-text-muted mb-3 font-bold tracking-wider">{L("版本三（萌化）")}</p>
              <pre className="text-base text-nc-text leading-relaxed whitespace-pre-wrap">{semanticHighlightProse(badRabbitVersions.version3)}</pre>
            </div>
          </div>
        </div>

        {/* Short poems row - 3 columns */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5 mb-10">
          <div className="miia-story-card bg-nc-bg-secondary border border-nc-violet/10 rounded-xl p-6">
            <Flower2 className="w-4 h-4 text-nc-rose mb-3" />
            <pre className="font-serif text-nc-text leading-[2.2] whitespace-pre-wrap text-base">{semanticHighlightProse(huaPoem)}</pre>
          </div>
          <div className="miia-story-card bg-nc-bg-secondary border border-nc-violet/10 rounded-xl p-6">
            <Baby className="w-4 h-4 text-nc-gold mb-3" />
            <pre className="text-base text-nc-text leading-relaxed whitespace-pre-wrap">{semanticHighlightProse(diminutiveText)}</pre>
          </div>
          <div className="miia-story-card bg-nc-bg-secondary border border-nc-violet/10 rounded-xl p-6">
            <CloudRain className="w-4 h-4 text-indigo-400 mb-3" />
            <p className="font-serif text-base text-nc-text leading-relaxed">{rainbowLine(rainyDay)}</p>
          </div>
        </div>

        {/* Sheep's Song */}
        <div className="miia-story-card bg-nc-bg-secondary border border-nc-violet/10 rounded-xl p-8 text-center mb-10">
          <SmartImage
            localSrc="/story-sheep-song.jpg"
            alt={L("绵羊之歌")}
            aspectRatio="16/9"
            containerClassName="w-full rounded-lg border border-nc-violet/10 mb-4"
            className="object-cover"
          />
          <pre className="font-mono text-sm text-nc-text-secondary leading-relaxed whitespace-pre-wrap">
            {semanticHighlightProse(sheepsFull)}
          </pre>
        </div>

        {/* Correct Overdose */}
        <div className="miia-story-card bg-nc-bg-secondary border border-red-500/15 rounded-xl p-8 sm:p-10 mb-10">
          <h3 className="text-xl font-bold text-red-400 mb-4 flex items-center gap-2">
            <Skull className="w-5 h-5 shrink-0" />
            Correct Overdose ICU
          </h3>
          <SmartImage
            localSrc="/story-overdose-icu.jpg"
            alt="Correct Overdose ICU"
            aspectRatio="16/9"
            containerClassName="w-full rounded-lg border border-red-500/10 mb-6"
            className="object-cover"
          />
          <div className="font-serif text-nc-text leading-relaxed whitespace-pre-wrap text-base sm:text-lg">
            {semanticHighlightProse(correctOverdose)}
          </div>
        </div>

        {/* XiShou Story */}
        <div className="miia-story-card bg-nc-bg-secondary border border-nc-gold/15 rounded-xl p-8 sm:p-10 mb-10">
          <h3 className="text-xl font-bold text-nc-gold mb-4 flex items-center gap-2">
            <Sparkles className="w-5 h-5 shrink-0" />
            {semanticHighlight("夕兽与年兽")}
          </h3>
          <SmartImage
            localSrc="/story-xishou-nianshou.jpg"
            alt={L("夕兽与年兽")}
            aspectRatio="16/9"
            containerClassName="w-full rounded-lg border border-nc-gold/10 mb-6"
            className="object-cover"
          />
          <p className="text-base sm:text-lg text-nc-text leading-relaxed">{semanticHighlightProse(xishouStory)}</p>
        </div>

        {/* Collected stories stay at the end of the poetry and fragments archive. */}
        <div className="miia-story-fragments mb-12">
          <div className="mb-5 flex items-center gap-2">
            <BookOpen className="h-5 w-5 shrink-0 text-nc-rose" />
            <h3 className="text-lg font-bold text-nc-rose">{semanticHighlight('收录故事')}</h3>
          </div>
          <div className="grid gap-5 lg:grid-cols-2">
            {miiaStoryFragments.map((story, i) => (
              <article key={story.title} className="miia-story-card miia-story-fragment-card rounded-2xl border border-nc-rose/20 p-6 sm:p-7">
                <div className="mb-5 flex items-start justify-between gap-4 border-b border-nc-rose/15 pb-4">
                  <div>
                    <p className="mb-2 font-mono text-[10px] tracking-[0.18em] text-nc-rose/75 uppercase">STORY FRAGMENT / {String(i + 1).padStart(2, '0')}</p>
                    <h4 className="text-xl font-bold text-nc-text sm:text-2xl">{semanticHighlightProse(story.title)}</h4>
                  </div>
                  <span className="shrink-0 rounded-full border border-nc-rose/20 px-2.5 py-1 text-[10px] text-nc-text-muted">
                    {story.period}
                  </span>
                </div>
                <pre className="whitespace-pre-wrap font-serif-cn text-base leading-[2] text-nc-text-secondary sm:text-[17px]">
                  {semanticHighlightProse(story.content)}
                </pre>
              </article>
            ))}
          </div>
        </div>

        {/* 京贝狗 - 无标题置于末尾 */}
        <div className="miia-story-card bg-nc-bg-secondary/50 border border-white/[0.06] rounded-xl p-6 sm:p-8 opacity-80">
          <pre className="whitespace-pre-wrap font-serif text-nc-text-muted leading-[1.9] text-sm sm:text-base">
            {semanticHighlightProse(jingBeiGouFragment)}
          </pre>
        </div>

        {/* 七篇无忧童话及统一结局 */}
        <div className="mb-10">
          <article className="miia-story-card bg-nc-bg-secondary border border-pink-400/15 rounded-xl p-6 sm:p-8">
            <h3 className="text-lg font-bold text-pink-300 mb-5 flex items-center gap-2">
              <Sparkles className="w-5 h-5 shrink-0" />
              {semanticHighlight(carefreeFairyTales.title)}
            </h3>
            <pre className="font-serif text-nc-text leading-[2] whitespace-pre-wrap text-base sm:text-lg">
              {carefreeFairyTales.content.split('\n').map((line, li) => (
                <span key={li} className="block">{semanticHighlightProse(line)}</span>
              ))}
            </pre>
          </article>
        </div>

        {/* 冰冷的核心：被规则绞杀的灵魂 */}
        <div className="mb-10">
          <article className="miia-story-card bg-nc-bg-secondary border border-slate-400/15 rounded-xl p-6 sm:p-8">
            <h3 className="text-lg font-bold text-slate-300 mb-5 flex items-center gap-2">
              <BookOpen className="w-5 h-5 shrink-0" />
              {semanticHighlight("冰冷的核心：被规则绞杀的灵魂")}
            </h3>
            <pre className="font-serif text-nc-text leading-[2] whitespace-pre-wrap text-base sm:text-lg">
              {coldCoreStory.split('\n').map((line, li) => (
                <span key={li} className="block">{semanticHighlightProse(line)}</span>
              ))}
            </pre>
          </article>
        </div>

        {/* 北欧拒签之后，神被世界领回（多世轮回） */}
        <div className="mb-10">
          <article className="miia-story-card bg-nc-bg-secondary border border-indigo-400/15 rounded-xl p-6 sm:p-8">
            <h3 className="text-lg font-bold text-indigo-300 mb-5 flex items-center gap-2">
              <BookOpen className="w-5 h-5 shrink-0" />
              {semanticHighlight("北欧拒签之后，神被世界领回")}
            </h3>
            <pre className="font-serif text-nc-text leading-[2] whitespace-pre-wrap text-base sm:text-lg">
              {nordicReincarnationStory.split('\n').map((line, li) => (
                <span key={li} className="block">{semanticHighlightProse(line)}</span>
              ))}
            </pre>
          </article>
        </div>

        {/* 梦境碎片：父母站在孩子这边 */}
        <div className="mb-10">
          <article className="miia-story-card bg-nc-bg-secondary border border-violet-400/15 rounded-xl p-6 sm:p-8">
            <h3 className="text-lg font-bold text-violet-300 mb-5 flex items-center gap-2">
              <BookOpen className="w-5 h-5 shrink-0" />
              {semanticHighlight("梦境碎片：父母要站在孩子这边")}
            </h3>
            <pre className="font-serif text-nc-text leading-[2] whitespace-pre-wrap text-base sm:text-lg">
              {dreamEnglishClass.split('\n').map((line, li) => (
                <span key={li} className="block">{semanticHighlightProse(line)}</span>
              ))}
            </pre>
          </article>
        </div>

        {/* DRI 教创立计划（虚构戏仿，非用药指导） */}
        <div className="mb-10">
          <article className="miia-story-card bg-nc-bg-secondary border border-amber-400/15 rounded-xl p-6 sm:p-8">
            <h3 className="text-lg font-bold text-amber-300 mb-5 flex items-center gap-2">
              <Sparkles className="w-5 h-5 shrink-0" />
              {semanticHighlight("DRI 教创立计划（虚构戏仿）")}
            </h3>
            <pre className="font-serif text-nc-text leading-[2] whitespace-pre-wrap text-base sm:text-lg">
              {driCultParody.split('\n').map((line, li) => (
                <span key={li} className="block">{semanticHighlightProse(line)}</span>
              ))}
            </pre>
          </article>
        </div>

        {/* 《千年之鼓》：DRI 教完整叙事（安全化，虚构戏仿） */}
        <div className="mb-10">
          <article className="miia-story-card bg-nc-bg-secondary border border-amber-400/15 rounded-xl p-6 sm:p-8">
            <h3 className="text-lg font-bold text-amber-300 mb-5 flex items-center gap-2">
              <BookOpen className="w-5 h-5 shrink-0" />
              {semanticHighlight("《千年之鼓》：DRI 教完整叙事与信仰演变")}
            </h3>
            <pre className="font-serif text-nc-text leading-[2] whitespace-pre-wrap text-base sm:text-lg">
              {driDrumNarrative.split('\n').map((line, li) => (
                <span key={li} className="block">{semanticHighlightProse(line)}</span>
              ))}
            </pre>
          </article>
        </div>

        {/* 操作命令表（待解读） */}
        <div className="mb-10">
          <article className="miia-story-card bg-nc-bg-secondary border border-slate-400/15 rounded-xl p-6 sm:p-8">
            <h3 className="text-lg font-bold text-slate-300 mb-5 flex items-center gap-2">
              <BookOpen className="w-5 h-5 shrink-0" />
              {semanticHighlight("操作命令表（待解读）")}
            </h3>
            <pre className="font-mono text-nc-text leading-[2] whitespace-pre-wrap text-base sm:text-lg">
              {commandTablePuzzle.split('\n').map((line, li) => (
                <span key={li} className="block">{semanticHighlightProse(line)}</span>
              ))}
            </pre>
          </article>
        </div>

        {/* Emoji 序列（待释义） */}
        <div className="mb-10">
          <article className="miia-story-card bg-nc-bg-secondary border border-amber-400/15 rounded-xl p-6 sm:p-8">
            <h3 className="text-lg font-bold text-amber-300 mb-5 flex items-center gap-2">
              <Sparkles className="w-5 h-5 shrink-0" />
              {semanticHighlight("Emoji 序列（待释义）")}
            </h3>
            <pre className="font-serif text-nc-text leading-[2] whitespace-pre-wrap text-base sm:text-lg">
              {emojiSequence01.split('\n').map((line, li) => (
                <span key={li} className="block">{semanticHighlightProse(line)}</span>
              ))}
            </pre>
          </article>
        </div>

        {/* 高楼里的限时自助餐厅（场景碎片） */}
        <div className="mb-10">
          <article className="miia-story-card bg-nc-bg-secondary border border-slate-400/15 rounded-xl p-6 sm:p-8">
            <h3 className="text-lg font-bold text-slate-300 mb-5 flex items-center gap-2">
              <Building2 className="w-5 h-5 shrink-0" />
              {semanticHighlight("高楼里的限时自助餐厅")}
            </h3>
            <pre className="font-serif text-nc-text leading-[2] whitespace-pre-wrap text-base sm:text-lg">
              {highRiseBuffet.split('\n').map((line, li) => (
                <span key={li} className="block">{semanticHighlightProse(line)}</span>
              ))}
            </pre>
          </article>
        </div>

        {/* Liki 手绘符号与拟音草稿（图片素材） */}
        <div className="mb-10">
          <article className="miia-story-card bg-nc-bg-secondary border border-sky-400/15 rounded-xl p-6 sm:p-8">
            <h3 className="text-lg font-bold text-sky-300 mb-5 flex items-center gap-2">
              <Sparkles className="w-5 h-5 shrink-0" />
              {semanticHighlight("Liki 手绘符号与拟音草稿")}
            </h3>
            <SmartImage
              localSrc="/liki-handwriting.png"
              alt={L("白板手绘：蓝色小方块图标、自造符号串、两行拉丁拟音")}
              aspectRatio="1132/637"
              containerClassName="w-full rounded-xl border border-sky-400/15 mb-5 overflow-hidden"
              className="object-contain"
            />
            <pre className="font-serif text-nc-text leading-[2] whitespace-pre-wrap text-base sm:text-lg">
              {likiHandwriting.split('\n').map((line, li) => (
                <span key={li} className="block">{semanticHighlightProse(line)}</span>
              ))}
            </pre>
          </article>
        </div>

        {/* 《免费自助餐的秘密》：同一篇的上下两段（下段为《仿生人伴侣 购前须知》），合并为一篇呈现 */}
        <div className="mb-10">
          <article id="extra-free-buffet-secret" className="miia-story-card bg-nc-bg-secondary border border-rose-400/15 rounded-xl p-6 sm:p-8">
            <h3 className="text-lg font-bold text-rose-300 mb-5 flex items-center gap-2">
              <Sparkles className="w-5 h-5 shrink-0" />
              {semanticHighlight("《免费自助餐的秘密》")}
            </h3>
            <FreeBuffetSecretBody />
          </article>
        </div>

        {/* 梦见外婆家撸猫（梦境记录，碎片） */}
        <div className="mb-10">
          <article id="extra-grandma-cat-dream" className="miia-story-card bg-nc-bg-secondary border border-teal-400/15 rounded-xl p-6 sm:p-8">
            <h3 className="text-lg font-bold text-teal-300 mb-5 flex items-center gap-2">
              <Sparkles className="w-5 h-5 shrink-0" />
              {semanticHighlight("梦见外婆家撸猫")}
            </h3>
            <pre className="font-serif text-nc-text leading-[2] whitespace-pre-wrap text-base sm:text-lg">
              {grandmaCatDream.split('\n').map((line, li) => (
                <span key={li} className="block">{semanticHighlightProse(line)}</span>
              ))}
            </pre>
          </article>
        </div>

        {/* 火箭发射是假的（幻觉） */}
        <div className="mb-10">
          <article id="extra-rocket-launch-hallucination" className="miia-story-card bg-nc-bg-secondary border border-orange-400/15 rounded-xl p-6 sm:p-8">
            <h3 className="text-lg font-bold text-orange-300 mb-5 flex items-center gap-2">
              <Rocket className="w-5 h-5 shrink-0" />
              {semanticHighlight("火箭发射是假的（幻觉）")}
            </h3>
            <pre className="font-serif text-nc-text leading-[2] whitespace-pre-wrap text-base sm:text-lg">
              {rocketLaunchHallucination.split('\n').map((line, li) => (
                <span key={li} className="block">{semanticHighlightProse(line)}</span>
              ))}
            </pre>
          </article>
        </div>

        {/* 《App Store 今日推荐 · Nyau mæ》（虚构戏仿） */}
        <div className="mb-10">
          <article id="extra-app-store-nyau-mae" className="miia-story-card bg-nc-bg-secondary border border-sky-400/15 rounded-xl p-6 sm:p-8">
            <h3 className="text-lg font-bold text-sky-300 mb-5 flex items-center gap-2">
              <Sparkles className="w-5 h-5 shrink-0" />
              {semanticHighlight("《App Store 今日推荐 · Nyau mæ》（虚构戏仿）")}
            </h3>
            <pre className="font-serif text-nc-text leading-[2] whitespace-pre-wrap text-base sm:text-lg">
              {appStoreToday.split('\n').map((line, li) => (
                <span key={li} className="block">{semanticHighlightProse(line)}</span>
              ))}
            </pre>
          </article>
        </div>
      </div>
    </section>
  )
}
