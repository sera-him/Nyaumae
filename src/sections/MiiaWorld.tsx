import { useState, useEffect } from 'react';
import { Link } from 'react-router';
import { L } from '@/lib/translations/manual';

import { useMusic } from '@/contexts/MusicContext';
import { miiaTexts as miiaTextsZh, miiaWish as miiaWishZh, lilaAnalysis as lilaAnalysisZh, mappingBlock as mappingBlockZh } from '@/data/miiaTexts';
import { miiaTextsEn, miiaWishEn, lilaAnalysisEn, mappingBlockEn } from '@/data/miiaTexts.en';
import { getLocale } from '@/lib/i18n';
import { dualAxisModel as dualAxisModelZh } from '@/data/extraStories';
import { dualAxisModelEn } from '@/data/extraStories.en';
import { miiaTextIndex } from '@/data/contentGuide';
import ParticleField from '@/components/ParticleField';
import { semanticHighlight, semanticHighlightProse } from '@/lib/semanticHighlight';
import SmartImage from '@/components/SmartImage';
import { ScrollText, Heart, Brain } from 'lucide-react';

export default function MiiaWorld() {
  const _en = getLocale() === 'en';
  const miiaTexts = _en ? miiaTextsEn : miiaTextsZh;
  const miiaWish = _en ? miiaWishEn : miiaWishZh;
  const lilaAnalysis = _en ? lilaAnalysisEn : lilaAnalysisZh;
  const mappingBlock = _en ? mappingBlockEn : mappingBlockZh;
  const dualAxisModel = _en ? dualAxisModelEn : dualAxisModelZh;
  const [activeText, setActiveText] = useState(0);
  const activeTextMeta = _en ? undefined : miiaTextIndex[activeText];
  const { playTrack, currentTrack } = useMusic();

  useEffect(() => {
    const el = document.getElementById('miia-world');
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && currentTrack !== '/audio/miia-dream.mp3') {
          playTrack('/audio/miia-dream.mp3');
        }
      },
      { threshold: 0.2 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [playTrack, currentTrack]);

  return (
    <section id="miia-world" className="miia-subpage miia-world-page py-24 px-4 sm:px-6 bg-[var(--aurora-brand-bg-deep)] relative overflow-hidden">
      <ParticleField type="dream" density={25} markLoop={false} />
      <div className="max-w-[1100px] mx-auto relative z-10">
        {/* Header */}
        <div className="mb-12">
          <h2 className="text-3xl sm:text-4xl font-bold text-[var(--aurora-brand-text)] mb-3 tracking-wide">
            {semanticHighlight('咪呀的世界')}
          </h2>
          <p className="text-nc-text text-lg">
            {L("10 个文本 · 来自量子纠缠处的低语\r\n          ")}</p>
        </div>

        {/* Text Selector */}
        <div className="flex flex-wrap gap-2 mb-8">
          {miiaTexts.map((text, i) => (
            <button
              key={text.id}
              onClick={() => setActiveText(i)}
              aria-pressed={activeText === i}
              className={`miia-text-tab px-4 py-2 rounded-lg text-sm font-medium transition-all duration-300 ${
                activeText === i
                  ? 'bg-[#8B5CF6]/20 text-[var(--aurora-brand-violet-soft)] border border-[#8B5CF6]/30'
                  : 'bg-[var(--aurora-brand-bg)] text-nc-text-muted border border-[#8B5CF6]/10 hover:text-nc-text'
              }`}
            >
              {_en ? `${L("文本 ")}${i + 1}` : `${String(i + 1).padStart(2, '0')} · ${miiaTextIndex[i]?.title ?? text.title}`}
            </button>
          ))}
        </div>

        {/* Miia Dream Banner */}
        <SmartImage
          localSrc="/story-miia-dream.jpg"
          alt={L("咪呀的世界")}
          aspectRatio="16/9"
          containerClassName="miia-dream-image w-full rounded-xl border border-[#8B5CF6]/10 mb-8"
          className="object-cover"
          loading="eager"
          fetchPriority="high"
        />

        {/* Active Text */}
        <div key={activeText} className="miia-active-text bg-[var(--aurora-brand-bg)] border border-[#8B5CF6]/10 rounded-xl p-6 sm:p-8 mb-8 miia-diary-card">
          <div className="flex items-center gap-3 mb-4">
            <ScrollText className="w-5 h-5 text-[var(--aurora-brand-violet-soft)]" />
            <h3 className="text-lg font-semibold text-[var(--aurora-brand-text)]">
              {semanticHighlightProse(activeTextMeta ? `${activeText + 1}. ${activeTextMeta.title}` : (miiaTexts[activeText]?.title || `文本 ${activeText + 1}`))}
            </h3>
          </div>
          {activeTextMeta && <p className="mb-5 border-l-2 border-[#8B5CF6]/25 pl-3 text-xs leading-[1.8] text-nc-text-muted">{activeTextMeta.summary}</p>}
          <div className="font-serif-cn text-nc-text leading-[2] text-base sm:text-lg space-y-4">
            {miiaTexts[activeText]?.content.split('\n\n').map((paragraph, i) => (
              <p key={i} className="text-justify">{semanticHighlightProse(paragraph)}</p>
            ))}
          </div>
        </div>

        {/* Wish */}
        <div className="bg-[var(--aurora-brand-bg)] border border-[#F472B6]/15 rounded-xl p-6 mb-8 miia-diary-card">
          <div className="flex items-center gap-3 mb-4">
            <Heart className="w-5 h-5 text-[var(--aurora-brand-pink)]" />
            <h3 className="text-lg font-semibold text-[var(--aurora-brand-text)]">{semanticHighlight("咪呀的愿望")}</h3>
          </div>
          <SmartImage
            localSrc="/story-miia-wish.jpg"
            alt={L("咪呀的愿望：星空中央发光的心形水晶")}
            aspectRatio="15/8"
            containerClassName="w-full rounded-lg border border-[#F472B6]/15 mb-4"
            className="object-cover"
          />
          <p className="text-sm text-nc-text leading-relaxed">{semanticHighlightProse(miiaWish)}</p>
        </div>

        {/* 《AGI 应许之地》正文只保留在故事目录，这里提供入口 */}
        <div className="bg-[var(--aurora-brand-bg)] border border-[#00E5CC]/10 rounded-xl p-6 mb-8 miia-diary-card">
          <div className="flex items-center gap-3 mb-4">
            <Heart className="w-5 h-5 text-[var(--aurora-brand-cyan)]" />
            <h3 className="text-lg font-semibold text-[var(--aurora-brand-text)]">{semanticHighlight("AGI 应许之地")}</h3>
          </div>
          <SmartImage
            localSrc="/story-agi-pyramid.jpg"
            alt={_en ? 'Early AGI Land pyramid illustration' : 'AGI 应许之地早期层级金字塔插画'}
            aspectRatio="16/9"
            containerClassName="w-full rounded-lg border border-[#00E5CC]/10 mb-4"
            className="object-cover"
          />
          <p className="mb-3 text-xs text-nc-text-muted">
            {_en ? 'Archived concept image: three-layer AGI pyramid.' : '早期概念配图：三层金字塔结构（历史图档中的文字字形以正文表述为准）。'}
          </p>
          <p className="mb-5 text-sm leading-relaxed text-nc-text-secondary">
            {semanticHighlight("这篇作品从物质与能力保障、行为纯粹化、感知私有化，逐层抵达由私人游乐场构成的集合。完整正文统一收录在故事目录。")}
          </p>
          <Link
            to="/stories/agi-land"
            className="inline-flex items-center gap-2 rounded-lg border border-[#00E5CC]/25 bg-[#00E5CC]/10 px-4 py-2.5 text-sm font-medium text-[var(--aurora-brand-cyan)] transition-colors hover:bg-[#00E5CC]/15"
          >
            {semanticHighlight("阅读完整故事")}
          </Link>
        </div>

        {/* 映射图 */}
        <div className="bg-[var(--aurora-brand-bg)] border border-[#8B5CF6]/10 rounded-xl p-6 mb-8 miia-diary-card">
          <div className="flex items-center gap-3 mb-4">
            <Brain className="w-5 h-5 text-[var(--aurora-brand-violet-soft)]" />
            <h3 className="text-lg font-semibold text-[var(--aurora-brand-text)]">{semanticHighlight("映射区块")}</h3>
          </div>
          <div
            className="font-mono text-xs text-nc-text-secondary whitespace-pre leading-relaxed overflow-x-auto"
            role="group"
            tabIndex={0}
            aria-label={L("映射区块原始数据（可横向滚动查看）")}
          >
            {JSON.stringify(mappingBlock, null, 2)}
          </div>
        </div>

        {/* Līlā 分析 */}
        <div className="bg-[var(--aurora-brand-bg)] border border-[#00E5CC]/10 rounded-xl p-6 miia-diary-card mb-8">
          <div className="flex items-center gap-3 mb-4">
            <ScrollText className="w-5 h-5 text-[var(--aurora-brand-cyan)]" />
            <h3 className="text-lg font-semibold text-[var(--aurora-brand-text)]">{semanticHighlight("关于 Līlā 的分析")}</h3>
          </div>
          <SmartImage
            localSrc="/story-lila.jpg"
            alt="Līlā"
            aspectRatio="16/9"
            containerClassName="w-full rounded-lg border border-[#00E5CC]/10 mb-4"
            className="object-cover"
          />
          <div className="text-sm text-nc-text leading-relaxed space-y-3">
            {lilaAnalysis.map((p, i) => (
              <p key={i}>{semanticHighlightProse(p)}</p>
            ))}
          </div>
        </div>

        {/* 双轴模型 - 紧接 Līlā 分析之后 */}
        <div className="bg-[var(--aurora-brand-bg)] border border-[#8B5CF6]/10 rounded-xl p-6 miia-diary-card">
          <div className="flex items-center gap-3 mb-4">
            <Brain className="w-5 h-5 text-[var(--aurora-brand-violet-soft)]" />
            <h3 className="text-lg font-semibold text-[var(--aurora-brand-text)]">{semanticHighlight("双轴模型：控制与不认可")}</h3>
          </div>
          <div className="text-sm text-nc-text leading-relaxed space-y-3">
            {dualAxisModel.split('\n\n').map((paragraph, i) => (
              <p key={i} className="text-justify">{semanticHighlightProse(paragraph)}</p>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
