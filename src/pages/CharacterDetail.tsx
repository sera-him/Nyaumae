import { useCallback, useEffect, useState } from 'react';
import { L } from '@/lib/translations/manual';

import { useParams, Link, useLocation } from 'react-router';
import { characters, zeroChar, type Character } from '@/data/characters';
import { extraCharacters } from '@/data/extraCharacters';
import { charactersEn, zeroCharEn } from '@/data/characters.en';
import { extraCharactersEn } from '@/data/extraCharacters.en';
import { characterRelations, relationLabels, relationColors } from '@/data/relationships';
import { stories } from '@/data/stories';
import { getStoryCover } from '@/data/storyCovers';
import { getCharacterImageLocal, getCharacterImageSetLocal, getCharacterVideoSetLocal } from '@/data/characterImages';
import { getCharacterLegacyImages } from '@/data/characterLegacyImages';
import SmartImage from '@/components/SmartImage';
import RotatingImage from '@/components/RotatingImage';
import { semanticHighlight } from '@/lib/semanticHighlight';
import { getTierStyle, getPositionPercent } from '@/lib/fsiiiTiers';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Network, BookOpen, User, FolderKanban, X, EyeOff, ChevronDown, Images, Video, Fingerprint } from 'lucide-react';
import './CharacterDetail.css';
import WordFrequencyCloud from '@/components/WordFrequencyCloud';
import WordFrequencyTable from '@/components/WordFrequencyTable';
import WordFrequencyDetailedList from '@/components/WordFrequencyDetailedList';
import { frequencyMeta, getWordDocumentCount, getWordFrequencyClouds, getWordFrequencyDetailed, loadWordFrequency, type WordFreqDetailed } from '@/data/wordFrequency';
import { frequencyMetaEn, getEnWordDocumentCount, getWordFrequencyCloudsEn, getWordFrequencyDetailedEn, loadWordFrequencyEn } from '@/data/wordFrequencyEn';
import { buildMergedFrequency, getMergedWordDocumentCount, type MergedFrequency } from '@/data/wordFrequencyMerge';
import { getLocale } from '@/lib/i18n';
import { additionalCharacterAppearances, characterEditorial, storyEditorial } from '@/data/contentGuide';

const DEFAULT_WORD_CLOUD_ALPHA = 1.35;

function isDeepArchiveUrl(id: string | undefined, search: string, hash: string): boolean {
  if (id !== 'miia') return false;
  return new URLSearchParams(search).get('archive') === '1' || hash === '#deep-archive';
}


export default function CharacterDetail() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const all = [...characters, zeroChar, ...extraCharacters] as (Character | typeof extraCharacters[0])[];
  const supplementaryZero = id === 'extra-zero' || id === 'extra:zero';
  const char = supplementaryZero ? (getLocale() === 'en' ? extraCharactersEn : extraCharacters).find(c => c.id === 'zero') : id === 'zero' && getLocale() === 'en' ? zeroCharEn : all.find(c => c.id === id);
  const archiveUrl = isDeepArchiveUrl(id, location.search, location.hash);
  const [showArchive, setShowArchive] = useState(() => {
    if (typeof window === 'undefined') return false;
    return archiveUrl;
  });
  // Open the archive when the URL starts asking for it (e.g. ?archive=1#deep-archive)
  // while this page stays mounted; re-render adjustment instead of a setState effect.
  const [prevArchiveUrl, setPrevArchiveUrl] = useState(archiveUrl);
  if (archiveUrl !== prevArchiveUrl) {
    setPrevArchiveUrl(archiveUrl);
    if (archiveUrl) setShowArchive(true);
  }
  const [frequencyClouds, setFrequencyClouds] = useState(getWordFrequencyClouds);
  const [frequencyDetailed, setFrequencyDetailed] = useState<WordFreqDetailed[]>(() => getWordFrequencyDetailed());
  // 词频统计的语言范围：默认跟随站点当前语言，可手动切到英文或中英合并
  const [freqSource, setFreqSource] = useState<'zh' | 'en' | 'merged'>(() => (getLocale() === 'en' ? 'en' : 'zh'));
  const [enFrequencyReady, setEnFrequencyReady] = useState(false);
  const [mergedView, setMergedView] = useState<MergedFrequency>(() => buildMergedFrequency());
  const [freqMode, setFreqMode] = useState<'simple' | 'detailed'>('simple');
  const [alphaText, setAlphaText] = useState(String(DEFAULT_WORD_CLOUD_ALPHA));
  const [alpha, setAlpha] = useState(DEFAULT_WORD_CLOUD_ALPHA);
  // 词云按需加载：默认不生成，点击“刷新词云”后才加载；再次点击刷新（重挂载重排）
  const [cloudRequested, setCloudRequested] = useState(false);
  const [cloudRefreshKey, setCloudRefreshKey] = useState(0);
  const handleRefreshCloud = useCallback(() => {
    setCloudRequested(true);
    setCloudRefreshKey((key) => key + 1);
  }, []);

  const parsedAlpha = Number(alphaText.trim());
  const alphaInputIsValid = alphaText.trim() !== '' && Number.isFinite(parsedAlpha);
  const rangeAlpha = Math.min(2, Math.max(1, alpha));

  const handleAlphaInputChange = (value: string) => {
    setAlphaText(value);
    if (value.trim() !== '' && Number.isFinite(Number(value))) setAlpha(Number(value));
  };

  const handleAlphaInputBlur = () => {
    if (!alphaInputIsValid) setAlphaText(String(alpha));
  };

  const handleAlphaRangeChange = (value: string) => {
    const nextAlpha = Number(value);
    setAlpha(nextAlpha);
    setAlphaText(String(nextAlpha));
  };

  useEffect(() => {
    if (!showArchive) return;
    let cancelled = false;
    // 中文与英文统计并行加载；英文正文走网络 fetch，失败也不影响中文档案
    const zhReady = loadWordFrequency().then(() => true).catch(() => false);
    const enReady = loadWordFrequencyEn().then(() => true).catch(() => false);
    void Promise.all([zhReady, enReady]).then(([zhOk, enOk]) => {
      if (cancelled) return;
      if (zhOk) {
        setFrequencyClouds(getWordFrequencyClouds());
        setFrequencyDetailed(getWordFrequencyDetailed());
      }
      if (enOk) setEnFrequencyReady(true);
      setMergedView(buildMergedFrequency());
    });
    return () => { cancelled = true; };
  }, [showArchive]);

  if (!char) {
    return (
      <div className="min-h-screen flex items-center justify-center text-nc-text-muted">
        <div className="text-center">
          <p className="text-lg mb-4">{L("角色未找到")}</p>
          <Link to="/characters" className="text-nc-cyan hover:underline">
            {L("返回角色总览\n          ")}</Link>
        </div>
      </div>
    );
  }

  const isMain = 'group' in char;
  const mainChar = isMain ? (char as Character) : null;
  const localSrc = getCharacterImageLocal(char.id);
  const localImages = getCharacterImageSetLocal(char.id);
  const legacyImages = getCharacterLegacyImages(char.id);
  const localVideos = getCharacterVideoSetLocal(char.id);

  const related = characterRelations.filter((r) => r.from === id || r.to === id);
  const isEn = getLocale() === 'en';
  const localizedBio = isEn && !supplementaryZero && char.id !== 'zero'
    ? ((isMain ? charactersEn : extraCharactersEn).find(c => c.id === char.id)?.bio ?? char.bio)
    : char.bio;
  const editorial = isEn || supplementaryZero ? undefined : characterEditorial[char.id];
  const charStories = supplementaryZero ? [] : stories.filter((story) => storyEditorial[story.id]?.characterIds.includes(char.id));
  const additionalAppearances = isEn || supplementaryZero ? [] : (additionalCharacterAppearances[char.id] ?? []);

  // 当前语言范围下实际展示的词频数据（云图 / 明细 / 汇总数字 / 文档篇数解析器）
  const activeFrequency = freqSource === 'en'
    ? {
        clouds: getWordFrequencyCloudsEn(),
        detailed: getWordFrequencyDetailedEn(),
        meta: frequencyMetaEn,
        resolveDocCount: getEnWordDocumentCount,
      }
    : freqSource === 'merged'
      ? {
          clouds: mergedView.clouds,
          detailed: mergedView.detailed,
          meta: mergedView.meta,
          resolveDocCount: getMergedWordDocumentCount,
        }
      : {
          clouds: frequencyClouds,
          detailed: frequencyDetailed,
          meta: frequencyMeta,
          resolveDocCount: getWordDocumentCount,
        };
  const freqSourceLabel = freqSource === 'en' ? '英文' : freqSource === 'merged' ? '中英合并' : '中文';
  return (
    <div className="aurora-ui aurora-generic-page aurora-detail-page" data-aurora-accent="characters">
      <div className="aurora-container aurora-generic-inner max-w-[900px]">
      <Link
        to="/characters"
        className="tap-safe inline-flex items-center gap-2 text-sm text-nc-text-muted hover:text-nc-cyan mb-8 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" /> {L("返回角色总览\n      ")}</Link>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="char-hero mb-10"
      >
        {localSrc && (
          <div className="char-hero-backdrop" aria-hidden="true">
            <SmartImage
              localSrc={localSrc}
              alt=""
              containerClassName="w-full h-full"
              className="object-cover"
              loading="eager"
            />
          </div>
        )}
        <div className="char-hero-content">
          <div className="shrink-0">
            <div className="char-portrait character-detail-portrait-motion">
              {localImages && localImages.length > 1 ? (
                <RotatingImage
                  localImages={localImages}
                  alt={char.name}
                  containerClassName="w-full h-full"
                  className="object-cover"
                />
              ) : localSrc ? (
                <SmartImage
                  localSrc={localSrc}
                  alt={char.name}
                  containerClassName="w-full h-full"
                  className="object-cover"
                  loading="eager"
                />
              ) : (
                <User className="w-16 h-16 text-nc-text-muted opacity-30" />
              )}
            </div>
            <p className="text-xs text-nc-text-muted mt-2 text-center">{L("示意图，非立绘")}</p>
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-3xl font-bold text-nc-text mb-1">
              {semanticHighlight(char.name)}{char.id === 'zero' && (supplementaryZero ? (isEn ? ' (supplementary archive)' : '（补充档案）') : (isEn ? ' (main archive)' : '（主档案）'))}
              {mainChar?.pinyin && (
                <span className="text-lg font-normal text-nc-text-muted ml-2">{mainChar.pinyin}</span>
              )}
            </h1>{char.id === 'zero' && <Link className="text-sm text-nc-cyan" to={supplementaryZero ? '/characters/zero' : '/characters/extra-zero'}>{isEn ? (supplementaryZero ? 'Open main archive' : 'Open supplementary archive') : (supplementaryZero ? '打开主档案' : '打开补充档案')}</Link>}
            {(mainChar?.title || char.alias) && (
              <p className="text-sm text-nc-text-muted mb-3">
                {[mainChar?.title, char.alias && char.alias !== char.name ? char.alias : null].filter(Boolean).join(' · ')}
              </p>
            )}
          <div className="flex flex-wrap gap-2 mb-4">
            {mainChar && (
              <>
                <span className="px-3 py-1 rounded-full liquid-glass-subtle border border-white/[0.06] text-xs text-nc-text-secondary">
                  {mainChar.groupLabel}
                </span>
                <span className="px-3 py-1 rounded-full liquid-glass-subtle border border-white/[0.06] text-xs text-nc-text-secondary">
                  {mainChar.approximateAge ? '约 ' : ''}{mainChar.age} {L("岁\n                ")}</span>
                {mainChar.species && (
                  <span className="px-3 py-1 rounded-full liquid-glass-subtle border border-emerald-400/15 text-xs text-emerald-300">
                    {mainChar.species}
                  </span>
                )}
                {mainChar.birthYear !== null && (
                  <span className="px-3 py-1 rounded-full liquid-glass-subtle border border-white/[0.06] text-xs text-nc-text-secondary">
                    {mainChar.approximateAge ? '约 ' : ''}{L("公元 ")}{mainChar.birthYear} {L("年生 ")}{mainChar.birthday ? `· ${mainChar.birthday}` : ''}
                  </span>
                )}
                {mainChar.birthYear === null && (
                  <span className="px-3 py-1 rounded-full liquid-glass-subtle border border-white/[0.06] text-xs text-nc-text-secondary">
                    {L("年龄只是形象年龄\n                  ")}</span>
                )}
                {mainChar.giantBirthYear !== undefined && !['miaowu', 'delivery-rider', 'zhouji', 'xiulan'].includes(mainChar.id) && (
                  <span className="px-3 py-1 rounded-full liquid-glass-subtle border border-sky-400/15 text-xs text-sky-300">
                    {mainChar.approximateAge ? '约 ' : ''}{L("大人国 ")}{mainChar.giantBirthYear} {L("年生\n                  ")}</span>
                )}
                {mainChar.fsiii && (() => {
                  const ts = getTierStyle(mainChar.fsiii);
                  const pct = getPositionPercent(mainChar.fsiii);
                  const barGradients: Record<string, string> = {
                    EX: 'linear-gradient(90deg, #e0b0c8, #f5e0b0, #a8d8c0)',
                    SS: 'linear-gradient(90deg, #dcb8c8, #f0d8a8, #c8d8b8)',
                    'S+': 'linear-gradient(90deg, #e0d8a8, #a8d0b8, #a0c8d8)',
                    S: 'linear-gradient(90deg, #e8c0a0, #a8d0b0)',
                    A: 'linear-gradient(90deg, #a8d0b0, #c0b0d8)',
                    B: 'linear-gradient(90deg, #a0c8e0, #c0b0e0)',
                    C: 'linear-gradient(90deg, #c0b0d8, #d8b0c0)',
                    D: 'linear-gradient(90deg, #8890a0, #a090a0)',
                    E: '#687078',
                  };
                  return (
                    <Link
                      to="/math/fsiii"
                      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs border transition-all hover:scale-105 group"
                      title={L(`FSIII ${mainChar.fsiii} · 等级 ${ts.tier} · 点击查看完整排名`)}
                    >
                      {/* Mini bar */}
                      <span className="w-10 h-1.5 rounded-full bg-nc-bg-tertiary overflow-hidden inline-block relative">
                        <span
                          className="absolute left-0 top-0 h-full rounded-full"
                          style={{ width: `${Math.min(pct, 100)}%`, background: barGradients[ts.tier] || '#8B5CF6' }}
                        />
                      </span>
                      <span className={`font-mono font-bold ${ts.scoreClass}`}>{mainChar.fsiii}</span>
                      <span className={`${ts.rankBadgeClass} px-1.5 py-0.5 rounded text-[10px] font-mono`}>{ts.tier}</span>
                    </Link>
                  );
                })()}
              </>
            )}
            {!isMain && 'category' in char && (
              <span className="px-3 py-1 rounded-full liquid-glass-subtle border border-white/[0.06] text-xs text-nc-text-secondary">
                {char.category}
              </span>
            )}
          </div>
          <p className="text-nc-text-secondary leading-relaxed">{localizedBio.replaceAll('巨人国', '大人国')}</p>
          </div>
        </div>
      </motion.div>

      {mainChar?.profile && mainChar.profile.length > 0 && (
        <section className="char-section">
          <h2 className="char-section-title">
            <Fingerprint className="w-5 h-5 text-nc-cyan" /> {L("档案\n          ")}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {mainChar.profile.map((item, index) => (
              <motion.div
                key={item.label}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.08 + Math.min(index * 0.04, 0.28), duration: 0.35 }}
                className="character-profile-item rounded-xl border border-white/[0.06] bg-white/[0.025] px-3.5 py-3"
              >
                <p className="text-[11px] text-nc-text-muted mb-1">{item.label.replaceAll('巨人国', '大人国')}</p>
                <p className="text-sm text-nc-text font-medium">{item.value.replaceAll('巨人国', '大人国')}</p>
              </motion.div>
            ))}
          </div>
        </section>
      )}

      {editorial && (
        <section className="char-section" aria-labelledby={`character-editorial-${char.id}`}>
          <h2 id={`character-editorial-${char.id}`} className="char-section-title">
            <BookOpen className="w-5 h-5 text-nc-cyan" /> 人物导读 · 无剧透
          </h2>
          <p className="max-w-3xl text-sm leading-[1.95] text-nc-text-secondary">{semanticHighlight(editorial.introduction)}</p>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-nc-cyan/10 bg-nc-cyan/[0.025] p-4">
              <h3 className="mb-3 text-sm font-semibold text-nc-text">目标与创造</h3>
              <ul className="space-y-2.5 text-xs leading-[1.85] text-nc-text-secondary">
                {editorial.motivations.map((item) => <li key={item} className="flex gap-2"><span className="text-nc-cyan">·</span><span>{semanticHighlight(item)}</span></li>)}
              </ul>
            </div>
            <div className="rounded-xl border border-nc-violet/10 bg-nc-violet/[0.025] p-4">
              <h3 className="mb-3 text-sm font-semibold text-nc-text">内在矛盾</h3>
              <ul className="space-y-2.5 text-xs leading-[1.85] text-nc-text-secondary">
                {editorial.tensions.map((item) => <li key={item} className="flex gap-2"><span className="text-nc-violet">·</span><span>{semanticHighlight(item)}</span></li>)}
              </ul>
            </div>
          </div>
          <div className="mt-4 grid gap-2 sm:grid-cols-3">
            {editorial.reading.map((entry) => (
              <Link key={entry.href} to={entry.href} className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3.5 transition-colors hover:border-nc-cyan/25 hover:bg-nc-cyan/[0.035]">
                <strong className="block text-xs font-medium text-nc-text">{entry.title}</strong>
                <small className="mt-1.5 block text-[10px] leading-[1.7] text-nc-text-muted">{entry.description}</small>
              </Link>
            ))}
          </div>
          {editorial.future && (
            <details className="mt-4 overflow-hidden rounded-xl border border-fuchsia-300/15 bg-fuchsia-300/[0.025]">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-xs font-medium text-fuchsia-100">
                <span>未来线 · 含剧透 · 默认折叠</span><ChevronDown className="h-4 w-4" aria-hidden="true" />
              </summary>
              <div className="space-y-3 border-t border-fuchsia-300/10 px-4 py-4">
                {editorial.future.map((event) => (
                  <div key={event.year} className="text-xs leading-[1.8] text-nc-text-secondary">
                    <p><strong className="mr-2 font-mono text-fuchsia-100">{event.year}</strong><strong className="text-nc-text">{event.title}</strong></p>
                    <p className="mt-1">{event.description}</p>
                    <p className="mt-1 text-[10px] text-nc-text-muted">来源：{event.source}</p>
                  </div>
                ))}
              </div>
            </details>
          )}
        </section>
      )}

      {(id === 'miia' || mainChar?.extra || extraCharacters.find((c) => c.id === id)?.hidden) && (
        <section className="char-section">
          {id === 'miia' && (
            <button
              onClick={() => setShowArchive(!showArchive)}
              className="inline-flex items-center gap-1.5 text-xs text-nc-text-muted hover:text-nc-gold mb-4 transition-colors group"
            >
              <FolderKanban className="w-3.5 h-3.5 opacity-50 group-hover:opacity-100" />
              {L("深层档案\n            ")}</button>
          )}
          {mainChar?.extra && (
            <div className="space-y-1">
              {mainChar.extra.filter((ex) => !['miaowu', 'delivery-rider', 'zhouji', 'xiulan'].includes(mainChar.id) || !ex.includes('巨人国')).map((ex, i) => (
                <p key={i} className="text-sm text-nc-text-muted font-mono">{ex}</p>
              ))}
            </div>
          )}

          {/* ASI隐藏档案 — 折叠组件 */}
          {(() => {
            const extra = extraCharacters.find((c) => c.id === id);
            if (!extra?.hidden) return null;
            return <AsiHiddenLog title={L("系统日志")} content={extra.hidden} />;
          })()}
        </section>
      )}

      {localImages && localImages.length > 0 && (
        <section className="char-section">
          <h2 className="char-section-title">
            <Images className="w-5 h-5 text-nc-violet" /> {L("形象图集\n          ")}</h2>
          <div className="char-gallery-grid">
            {localImages.map((src, i) => (
              <div key={src} className="char-gallery-item">
                <SmartImage
                  localSrc={src}
                  alt={L(`${char.name} 形象 ${i + 1}`)}
                  containerClassName="w-full h-full"
                  className="object-cover w-full h-full"
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {legacyImages.length > 0 && (
        <section className="char-section" data-legacy-gallery={char.id}>
          <h2 className="char-section-title">
            <Images className="w-5 h-5 text-nc-violet" /> {isEn ? 'Early concepts & thematic art' : '早期设定与主题插画'}
          </h2>
          <p className="text-sm text-nc-text-muted mb-4">
            {isEn
              ? 'Archived early generations tied to character traits. They do not replace the default portrait.'
              : '以下早期生成图与角色设定特征对应，仅作历史设定参考，不替换当前默认头像与立绘。'}
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            {legacyImages.map((item) => (
              <figure key={item.src} className="m-0 rounded-xl overflow-hidden border border-white/10 bg-black/20">
                <a href={item.src} target="_blank" rel="noreferrer">
                  <img src={item.src} alt={isEn ? item.captionEn : item.captionZh} loading="lazy" className="w-full h-72 object-contain" />
                </a>
                <figcaption className="p-3 text-xs text-nc-text-muted leading-relaxed">{isEn ? item.captionEn : item.captionZh}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {localVideos && localVideos.length > 0 && (
        <section className="char-section">
          <h2 className="char-section-title">
            <Video className="w-5 h-5 text-nc-violet" /> {L("影像素材\n          ")}</h2>
          <div className="char-video-grid">
            {localVideos.map((video) => (
              <figure key={video.src} className="char-video-item">
                <video
                  className="char-video-player"
                  src={video.src}
                  {...(video.poster ? { poster: video.poster } : {})}
                  controls
                  playsInline
                  preload="metadata"
                />
                {video.caption && (
                  <figcaption className="char-video-caption">{L(video.caption)}</figcaption>
                )}
              </figure>
            ))}
          </div>
        </section>
      )}

      {related.length > 0 && (
        <section className="char-section">
          <h2 className="char-section-title">
            <Network className="w-5 h-5 text-nc-violet" /> {L("关联\n          ")}</h2>
          <p className="mb-4 text-[11px] leading-relaxed text-nc-text-muted">连线只表示档案中已有记录的亲友、创造或指导关联；具体关系以角色档案和故事原文为准。</p>
          <div className="char-relation-grid">
            {related.map((r, i) => {
              const otherId = r.from === id ? r.to : r.from;
              const other = all.find((c) => c.id === otherId);
              if (!other) return null;
              const otherImage = getCharacterImageLocal(otherId);
              return (
                <Link
                  key={i}
                  to={`/characters/${otherId}`}
                  className="char-relation-card"
                  data-motion-interactive="true"
                >
                  <span className="char-relation-avatar">
                    {otherImage ? (
                      <SmartImage
                        localSrc={otherImage}
                        alt={other.name}
                        containerClassName="w-full h-full"
                        className="object-cover w-full h-full"
                      />
                    ) : (
                      <User className="w-5 h-5 text-nc-text-muted opacity-40" />
                    )}
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block text-sm text-nc-text truncate">{semanticHighlight(other.name)}</span>
                    <span
                      className="inline-block mt-1 text-[11px] px-1.5 py-0.5 rounded-full"
                      style={{
                        backgroundColor: relationColors[r.type] + '20',
                        color: relationColors[r.type],
                      }}
                    >
                      {relationLabels[r.type]}
                    </span>
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {(charStories.length > 0 || additionalAppearances.length > 0) && (
        <section className="char-section">
          <h2 className="char-section-title">
            <BookOpen className="w-5 h-5 text-nc-cyan" /> {L("出场故事\n          ")}</h2>
          <p className="mb-4 text-[11px] leading-relaxed text-nc-text-muted">按作品正文与栏目来源人工整理，覆盖主故事、长篇和角色专栏，不再依赖姓名自动匹配。</p>
          <div className="char-story-grid">
            {charStories.map((s) => {
              const cover = getStoryCover(s.id);
              return (
                <Link
                  key={s.id}
                  to={`/stories/${s.id}`}
                  className="char-story-card"
                  data-motion-interactive="true"
                >
                  {cover && (
                    <SmartImage
                      localSrc={cover}
                      alt={s.title}
                      containerClassName="char-story-cover"
                      className="object-cover w-full h-full"
                    />
                  )}
                  <span className="char-story-body block">
                    <h3 className="text-base font-medium text-nc-text mb-1">{s.title}</h3>
                    {s.subtitle && <p className="text-sm text-nc-text-secondary">{s.subtitle}</p>}
                  </span>
                </Link>
              );
            })}
          </div>
          {additionalAppearances.length > 0 && (
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {additionalAppearances.map((entry) => (
                <Link key={`${entry.href}-${entry.title}`} to={entry.href} className="rounded-xl border border-white/[0.07] bg-white/[0.02] px-4 py-3 transition-colors hover:border-nc-violet/25 hover:bg-nc-violet/[0.035]">
                  <strong className="block text-xs font-medium text-nc-text">{entry.title}</strong>
                  <small className="mt-1 block text-[10px] leading-relaxed text-nc-text-muted">{entry.description}</small>
                </Link>
              ))}
            </div>
          )}
        </section>
      )}

      {/* 深层档案 — 词频统计面板 */}
      <AnimatePresence>
        {showArchive && (
          <motion.div
            id="deep-archive"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="rounded-2xl border border-nc-gold/15 p-6 relative">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-nc-text-muted flex items-center gap-2">
                  <FolderKanban className="w-4 h-4 text-nc-gold" />
                  {L("词云与月\n                ")}</h3>
                <button
                  onClick={() => setShowArchive(false)}
                  className="text-nc-text-muted hover:text-nc-text transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-nc-text-muted mb-4 leading-relaxed">
                {L("当前范围：")}{freqSourceLabel} {L("· 从 ")}{activeFrequency.meta.sourceItems} {L("条站内内容实时统计：\n                ")}{activeFrequency.meta.totalWords.toLocaleString('zh-CN')} {L("次有效用词，\n                ")}{activeFrequency.meta.uniqueWords.toLocaleString('zh-CN')} {L("个唯一词汇。\n                这张 WordClouds 风格的词云与月覆盖完整词频集；文字实际面积按“词频^alpha”分配。\n                ")}{freqSource === 'merged' && ' 合并口径：中文 +1、英文 +1 计为两个词，不做翻译归并。'}
              </p>
              <div className="word-frequency-lang-switch" role="group" aria-label={L("词频统计语言范围切换")}>
                <button
                  type="button"
                  className={freqSource === 'zh' ? 'is-active' : ''}
                  onClick={() => setFreqSource('zh')}
                  aria-pressed={freqSource === 'zh'}
                >
                  {L("中文统计\n                ")}</button>
                <button
                  type="button"
                  className={freqSource === 'en' ? 'is-active' : ''}
                  onClick={() => setFreqSource('en')}
                  disabled={!enFrequencyReady}
                  title={enFrequencyReady ? '只看英文版词频' : '英文统计仍在加载…'}
                  aria-pressed={freqSource === 'en'}
                >
                  English
                </button>
                <button
                  type="button"
                  className={`is-merged ${freqSource === 'merged' ? 'is-active' : ''}`}
                  onClick={() => setFreqSource('merged')}
                  disabled={!enFrequencyReady}
                  title={enFrequencyReady ? '中英文词频直接相加（中文 +1、英文 +1 算两个词）' : '合并统计仍在加载…'}
                  aria-pressed={freqSource === 'merged'}
                >
                  {L("合并总结果\n                ")}</button>
              </div>
              <div className="word-frequency-alpha-control" aria-label={L("词云与月面积权重控制")}>
                <div className="word-frequency-alpha-heading">
                  <label htmlFor="word-frequency-alpha-range">{L("面积权重 alpha")}</label>
                  <output htmlFor="word-frequency-alpha-range">{L("当前 ")}{alpha}</output>
                </div>
                <input
                  id="word-frequency-alpha-range"
                  type="range"
                  min="1"
                  max="2"
                  step="0.01"
                  value={rangeAlpha}
                  onChange={(event) => handleAlphaRangeChange(event.target.value)}
                  aria-label={L("alpha 滑条范围 1 到 2")}
                />
                <div className="word-frequency-alpha-input-row">
                  <label htmlFor="word-frequency-alpha-input">{L("自定义 alpha")}</label>
                  <input
                    id="word-frequency-alpha-input"
                    type="text"
                    inputMode="text"
                    value={alphaText}
                    onChange={(event) => handleAlphaInputChange(event.target.value)}
                    onBlur={handleAlphaInputBlur}
                    aria-invalid={!alphaInputIsValid}
                  />
                </div>
              </div>
              <div className="space-y-6 mb-5">
                <WordFrequencyCloud
                  key={cloudRefreshKey}
                  requested={cloudRequested}
                  onRequestRefresh={handleRefreshCloud}
                  id={freqSource === 'en' ? 'all-word-cloud-en' : freqSource === 'merged' ? 'all-word-cloud-merged' : 'all-word-cloud'}
                  title={freqSource === 'en' ? '总云图 · English' : freqSource === 'merged' ? '总云图 · 中英合并' : '总云图'}
                  entries={activeFrequency.clouds.all}
                  alpha={alpha}
                  shape="wordclouds"
                  shapeLabel="WordClouds 风格自然词团"
                  emptyText="正在自动生成总云图"
                />
              </div>
              <div className="word-frequency-mode-switch" role="group" aria-label={L("词频明细模式")}>
                <button type="button" className={freqMode === 'simple' ? 'is-active' : ''} onClick={() => setFreqMode('simple')}>{L("简洁")}</button>
                <button type="button" className={freqMode === 'detailed' ? 'is-active' : ''} onClick={() => setFreqMode('detailed')}>{L("详细")}</button>
              </div>
              {freqMode === 'simple' ? (
                <WordFrequencyTable entries={activeFrequency.clouds.all} resolveDocCount={activeFrequency.resolveDocCount} />
              ) : (
                <WordFrequencyDetailedList entries={activeFrequency.detailed} totalWords={activeFrequency.meta.totalWords} />
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════
   ASI隐藏档案 — 折叠组件
   ═══════════════════════════════════════════ */

function AsiHiddenLog({ title, content }: { title: string; content: string }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="mt-4 border border-nc-violet/10 rounded-lg overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-4 py-2.5 text-xs text-nc-text-muted hover:text-nc-text hover:bg-nc-bg-tertiary/50 transition-colors"
      >
        <span className="flex items-center gap-1.5">
          <EyeOff className="w-3 h-3" />
          {title}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="px-4 py-4 border-t border-nc-violet/10">
              <div className="text-sm text-nc-text-secondary leading-relaxed whitespace-pre-wrap">
                {content}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
