import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { L } from '@/lib/translations/manual';
import { MediaImage } from '@/components/AmbientMedia';
import { getLocale } from '@/lib/i18n';

import { useLocation, useNavigate } from 'react-router';
import { ExternalLink, ArrowLeft, ArrowRight, CircleHelp, Clock3, LoaderCircle, LogOut, Pause, Play, RotateCcw, Save, Search, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  filterPlaygroundEntries,
  readLastOpenedPlayground,
  rememberLastOpenedPlayground,
  type LastOpenedPlayground,
  type PlaygroundCategory,
} from '@/lib/playgroundDirectory';
import { GAME_CATALOG } from '@/content/games';
import '@/styles/playground-lab.css';
const LazyChessRules = lazy(() => import('@/sections/ChessRules'));
const LazySkillTicTacToe = lazy(() => import('@/sections/SkillTicTacToe'));
const LazyProblems = lazy(() => import('@/sections/Problems'));
const LazyBoxDuel = lazy(() => import('@/sections/BoxDuel'));
const LazySuper24 = lazy(() => import('@/sections/Super24'));
const LazyHellMaze = lazy(() => import('@/sections/HellMaze'));
const LazyThreeHoles = lazy(() => import('@/sections/ThreeHoles'));
const LazySpaceGame = lazy(() => import('@/sections/SpaceGame'));
const LazyFractalEcho = lazy(() => import('@/sections/FractalEcho'));
const LazyGiantCatch = lazy(() => import('@/sections/GiantCatch'));
const LazyNeuralEcho = lazy(() => import('@/sections/NeuralEcho'));
const LazyCatMachine = lazy(() => import('@/sections/CatMachine'));
const LazyNeuralClash = lazy(() => import('@/pages/NeuralClash'));
const LazyCatMouseGame = lazy(() => import('@/pages/CatMouseGame'));
const LazyCityBuilder = lazy(() => import('@/pages/CityBuilderGame'));
const LazyReachFinishGame = lazy(() => import('@/sections/ReachFinishGame'));
const LazyFemmeLibrary = lazy(() => import('@/sections/FemmeLibrary'));

/* ─── Types ─── */

interface GameEntry {
  id: string;
  name: string;
  desc: string;
  category: PlaygroundCategory;
  icon: string;
  color: string;
  component?: React.ComponentType;
  scratchId?: number;
  sessionNote?: string;
  sessionNoteEn?: string;
  rulesText?: string;
  /** 主视觉封面路径（站点根目录起算），仅用于有明确视觉设定的作品。 */
  cover?: string;
  coverAlt?: string;
  coverAltEn?: string;
  /** 外部作品入口：存在时详情页展示跳转卡片，在新标签页打开。 */
  externalUrl?: string;
  externalNote?: string;
  externalNoteEn?: string;
}

const CATEGORIES: { key: GameEntry['category']; label: string }[] = [
  { key: 'games', label: '可玩游戏' },
  { key: 'scratch', label: 'Scratch 小游戏' },
];

/* ─── Game data（唯一数据源：src/content/games.ts） ─── */

/** 页面组件只在这里按 id 绑定；名称、简介、图标、颜色全部来自统一游戏目录。 */
const GAME_COMPONENTS: Record<string, React.ComponentType> = {
  'cat-machine': LazyCatMachine,
  'city-builder': LazyCityBuilder,
  stellar: LazySpaceGame,
  'compound-chess': LazyChessRules,
  'box-battle': LazyBoxDuel,
  'super-24': LazySuper24,
  'skill-tic-tac-toe': LazySkillTicTacToe,
  'hell-maze-vi': LazyHellMaze,
  'cunning-rabbit': LazyThreeHoles,
  'fractal-echo': LazyFractalEcho,
  'neural-echo': LazyNeuralEcho,
  'neural-clash': LazyNeuralClash,
  'cat-mouse': LazyCatMouseGame,
  'giant-catch': LazyGiantCatch,
  'reach-finish': LazyReachFinishGame,
  'femme-library': LazyFemmeLibrary,
};

const games: GameEntry[] = GAME_CATALOG.map((entry) => ({
  id: entry.id,
  name: entry.name.zh,
  desc: entry.desc.zh,
  category: entry.category,
  icon: entry.icon,
  color: entry.color,
  component: GAME_COMPONENTS[entry.id],
  scratchId: entry.scratchId,
  sessionNote: entry.sessionNote?.zh,
  sessionNoteEn: entry.sessionNote?.en,
  cover: entry.cover,
  coverAlt: entry.coverAlt?.zh,
  coverAltEn: entry.coverAlt?.en,
  externalUrl: entry.externalUrl,
  externalNote: entry.externalNote?.zh,
  externalNoteEn: entry.externalNote?.en,
}));

/* ─── English overrides（从统一游戏目录派生） ─── */

const EN_CATEGORY: Record<GameEntry['category'], string> = {
  games: 'Playable games',
  scratch: 'Scratch mini-games',
  rules: 'Game rules',
};

interface GameEn { name?: string; desc?: string; sessionNote?: string; }

const EN_GAMES: Record<string, GameEn> = Object.fromEntries(
  GAME_CATALOG.map((entry) => [
    entry.id,
    { name: entry.name.en, desc: entry.desc.en, sessionNote: entry.sessionNote?.en },
  ]),
);

const EN_LEGACY: Record<string, GameEn> = {
  quiz: {
    name: 'Quizzes',
    desc: 'Each item has a passage followed by several choices. Read the passage and pick the best answer.',
  },
};

/* ─── Legacy alias map (backward compat) ─── */

const NAV_ALIAS: Record<string, { category: GameEntry['category']; id: string }> = {
  'combo-chess': { category: 'games', id: 'compound-chess' },
  'box-duel': { category: 'games', id: 'box-battle' },
  'super24': { category: 'games', id: 'super-24' },
  'skill-ttt': { category: 'games', id: 'skill-tic-tac-toe' },
  'hell-maze': { category: 'games', id: 'hell-maze-vi' },
  'three-holes': { category: 'games', id: 'cunning-rabbit' },
  'fractal-war': { category: 'games', id: 'fractal-echo' },
  'neural': { category: 'games', id: 'neural-clash' },
  'neural-echo': { category: 'games', id: 'neural-echo' },
  'quiz': { category: 'games', id: 'quiz' },
  'problems': { category: 'games', id: 'quiz' },
  'more': { category: 'scratch', id: 'scratch' },
  'chess': { category: 'games', id: 'compound-chess' },
  'space': { category: 'games', id: 'stellar' },
};

const KEPT_LEGACY_GAMES: GameEntry[] = [
  {
    id: 'quiz', name: '题目',
    desc: '由语段和题项两部分组成。阅读语段后，从多个题项中选择一个最合适的答案。',
    category: 'games', icon: '?', color: '#ef4444',
    component: LazyProblems,
  },
];

function resolvePlaygroundPath(pathname: string) {
  const rest = pathname.replace(/^\/playground/, '');
  const parts = rest.split('/').filter(Boolean);

  if (parts.length === 0) return { category: null as GameEntry['category'] | null, item: null as string | null };

  const rawCategory = parts[0];
  const category = (rawCategory === 'games' || rawCategory === 'scratch' || rawCategory === 'rules') ? rawCategory as GameEntry['category'] : null;
  const item = parts.length > 1 ? parts.slice(1).join('/') : null;

  if (category) return { category, item };

  /* Legacy single-segment path like /playground/stellar */
  const alias = NAV_ALIAS[rawCategory];
  if (alias) return { category: alias.category, item: alias.id };

  const game = games.find(g => g.id === rawCategory);
  if (game) return { category: game.category, item: game.id };

  return { category: 'games' as GameEntry['category'], item: rawCategory };
}

/* ─── Helpers ─── */

const scratchUrl = (id: number) => `https://www.haohaodada.com/new/Scratch3/index.html?id=${id}`;
const SCRATCH_DESKTOP_WIDTH = 1200;
const SCRATCH_DESKTOP_HEIGHT = 650;

const gameOverride = (game: GameEntry): GameEn | undefined => EN_GAMES[game.id] ?? EN_LEGACY[game.id];
const displayGameName = (game: GameEntry, en: boolean) => (en ? (gameOverride(game)?.name ?? game.name) : game.name);
const displayGameDescription = (game: GameEntry, en: boolean) =>
  en ? (gameOverride(game)?.desc ?? game.desc) : game.desc;

/* ─── GameIcon ─── */

function GameIcon({ icon, color }: { icon: string; color: string }) {
  return (
    <div
      className="playground-game-icon w-10 h-10 rounded-lg flex items-center justify-center text-lg font-bold shrink-0"
      style={{ background: `linear-gradient(135deg, ${color}33, ${color}88)`, color }}
    >{icon}</div>
  );
}

/* ─── GameCard ─── */

function GameCard({ game, onClick }: { game: GameEntry; onClick: () => void }) {
  const en = getLocale() === 'en';
  const sessionNote = game.externalUrl
    ? (en ? (game.externalNoteEn ?? game.externalNote ?? 'External work') : (game.externalNote ?? '外部作品'))
    : game.category === 'games'
      ? (en ? (game.sessionNoteEn ?? game.sessionNote ?? 'This session stays on this page') : (game.sessionNote ?? '当前局仅在本页保留'))
      : game.scratchId
        ? (en ? 'Managed by the third-party platform' : '存档由第三方平台管理')
        : null;
  return (
    <button
      type="button"
      onClick={onClick}
      className="playground-aurora-card playground-game-card motion-signal-card flex items-center gap-3 px-4 py-3 text-left w-full text-nc-text-secondary hover:text-nc-text"
      style={{ '--game-accent': game.color } as React.CSSProperties}
      data-game={game.id}
      data-motion-interactive="true"
    >
      {game.cover ? (
        <MediaImage
          src={game.cover}
          alt={en ? (game.coverAltEn ?? game.coverAlt ?? game.name) : (game.coverAlt ?? game.name)}
          aspectRatio="16 / 9"
          className="playground-game-cover w-20 shrink-0 rounded-md"
        />
      ) : (
        <GameIcon icon={game.icon} color={game.color} />
      )}
      <div className="min-w-0 flex-1">
        <div className="playground-game-title text-sm font-medium truncate">{displayGameName(game, en)}</div>
        <div className="playground-game-description text-xs text-nc-text-muted/60">{displayGameDescription(game, en)}</div>
        {sessionNote && <span className="playground-session-badge">{game.externalUrl ? <ExternalLink aria-hidden="true" /> : <Save aria-hidden="true" />}{sessionNote}</span>}
      </div>
      <ArrowRight className="playground-game-arrow" aria-hidden="true" />
    </button>
  );
}

/* ─── Scratch detail ─── */

function ScratchFrame({ src, title }: { src: string; title: string }) {
  const en = getLocale() === 'en';
  const hostRef = useRef<HTMLDivElement>(null);
  const timeoutRef = useRef<number>(0);
  const [scale, setScale] = useState(1);
  const [status, setStatus] = useState<'loading' | 'ready' | 'timeout' | 'offline' | 'failed'>(() => (
    typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'loading'
  ));
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;
    const updateScale = () => {
      const availableWidth = host.getBoundingClientRect().width;
      setScale(Math.min(1, Math.max(0.2, availableWidth / SCRATCH_DESKTOP_WIDTH)));
    };
    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(host);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    window.clearTimeout(timeoutRef.current);
    if (!navigator.onLine) return undefined;
    timeoutRef.current = window.setTimeout(() => setStatus('timeout'), 15_000);
    return () => window.clearTimeout(timeoutRef.current);
  }, [reloadKey, src]);

  const handleLoad = () => {
    window.clearTimeout(timeoutRef.current);
    setStatus('ready');
  };

  const frameSrc = `${src}${src.includes('?') ? '&' : '?'}reload=${reloadKey}`;
  const ready = status === 'ready';
  const reload = () => {
    setStatus(navigator.onLine ? 'loading' : 'offline');
    setReloadKey((key) => key + 1);
  };

  return (
    <div
      ref={hostRef}
      className="relative w-full overflow-hidden bg-black/30"
      style={{ height: `${SCRATCH_DESKTOP_HEIGHT * scale}px` }}
      aria-busy={status === 'loading'}
    >
      {status === 'loading' && <div className="scratch-load-state" role="status" aria-live="polite">
        <LoaderCircle className="h-7 w-7 animate-spin text-nc-violet" aria-hidden="true" />
        <div><p>{L("正在加载 Scratch 游戏…")}</p><small>{L("页面收到第三方框架的实际加载信号后才会进入游戏。")}</small></div>
      </div>}
      {status !== 'loading' && status !== 'ready' && <div className="scratch-load-state is-timeout" role="alert">
        <CircleHelp aria-hidden="true" />
        <div>
          <p>{en
            ? (status === 'offline' ? "Can't open Scratch while offline" : status === 'failed' ? 'Scratch embed failed to load' : 'Scratch took too long to load')
            : (status === 'offline' ? '离线时无法打开 Scratch' : status === 'failed' ? 'Scratch 嵌入加载失败' : 'Scratch 加载时间过长')}</p>
          <small>{en
            ? (status === 'offline' ? 'Reconnect and retry here.' : 'The project may be blocked by the network, your browser or the third-party service. Other pages are unaffected.')
            : (status === 'offline' ? '恢复联网后可在这里重试。' : '项目可能被网络、浏览器拦截或第三方服务阻塞。站内其他页面不受影响。')}</small>
        </div>
        <div className="scratch-load-actions">
          <button type="button" data-action="retry" onClick={reload}><RotateCcw />{L("重新加载")}</button>
          <a href={src} target="_blank" rel="noopener noreferrer"><ExternalLink />{L("在外部打开")}</a>
        </div>
      </div>}
      <iframe
        key={reloadKey}
        src={frameSrc}
        title={title}
        width={SCRATCH_DESKTOP_WIDTH}
        height={SCRATCH_DESKTOP_HEIGHT}
        className="absolute left-0 top-0 border-0"
        style={{
          width: `${SCRATCH_DESKTOP_WIDTH}px`,
          maxWidth: 'none',
          height: `${SCRATCH_DESKTOP_HEIGHT}px`,
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
          visibility: ready ? 'visible' : 'hidden',
        }}
        allow="fullscreen"
        onLoad={handleLoad}
        onError={() => {
          window.clearTimeout(timeoutRef.current);
          setStatus('failed');
        }}
        tabIndex={ready ? 0 : -1}
      />
    </div>
  );
}

function ScratchDetail({ game, onBack }: { game: GameEntry; onBack: () => void }) {
  const en = getLocale() === 'en';
  const name = displayGameName(game, en);
  const desc = displayGameDescription(game, en);
  return (
    <div
      className="rounded-2xl overflow-hidden border border-white/[0.06] pg-lab-frame"
      data-game={game.id}
      data-motion-loop
      style={{ '--game-accent': game.color } as React.CSSProperties}
    >
      <div className="pg-experiment-bar">
        <span className="pg-status-dot" style={{ backgroundColor: game.color }} />
        <span className="text-xs font-mono font-semibold" style={{ color: game.color }}>{name}</span>
        <span className="text-xs text-nc-text-muted/50">EXPERIMENT / {game.id.toUpperCase()}</span>
      </div>
      <div className="flex items-center justify-between px-4 py-2.5 bg-nc-bg-tertiary/50">
        <div className="flex items-center gap-2">
          <GameIcon icon={game.icon} color={game.color} />
          <div>
            <div className="text-sm font-medium">{name}</div>
            <div className="text-xs text-nc-text-muted/50">{desc}</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {game.scratchId && (
            <a href={scratchUrl(game.scratchId)} target="_blank" rel="noopener noreferrer"
              data-action="exit"
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs bg-nc-violet/20 text-nc-violet hover:bg-nc-violet/30 transition-colors">
              <ExternalLink className="w-3 h-3" /> {L("在好好搭搭上打开\r\n            ")}</a>
          )}
          <button type="button" data-action="back" onClick={onBack} aria-label={L("返回 Scratch 游戏列表")} className="flex items-center gap-1 text-xs text-nc-text-muted hover:text-nc-text transition-colors px-2 py-1">
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>{L("返回")}</span>
          </button>
        </div>
      </div>
      <div className="scratch-session-note"><CircleHelp /><span><strong>{L("玩法说明")}</strong>{desc}</span><small><Save />{L("第三方项目，存档由外部平台管理")}</small></div>
      {game.scratchId && <ScratchFrame key={game.id} src={scratchUrl(game.scratchId)} title={name} />}
    </div>
  );
}

/* ─── Game rules detail ─── */

function RulesDetail({ game, onBack }: { game: GameEntry; onBack: () => void }) {
  const en = getLocale() === 'en';
  const name = displayGameName(game, en);
  const desc = displayGameDescription(game, en);
  return (
    <div
      className="rounded-2xl overflow-hidden border border-white/[0.06] pg-lab-frame"
      data-game={game.id}
      data-motion-loop
      style={{ '--game-accent': game.color } as React.CSSProperties}
    >
      <div className="pg-experiment-bar">
        <span className="pg-status-dot" style={{ backgroundColor: game.color }} />
        <span className="text-xs font-mono font-semibold" style={{ color: game.color }}>{name}</span>
        <span className="text-xs text-nc-text-muted/50">GAME RULES / 规则说明</span>
      </div>
      <div className="flex items-center justify-between px-4 py-2.5 bg-nc-bg-tertiary/50">
        <div className="flex items-center gap-2">
          <GameIcon icon={game.icon} color={game.color} />
          <div>
            <div className="text-sm font-medium">{name}</div>
            <div className="text-xs text-nc-text-muted/50">{desc}</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" data-action="back" onClick={onBack} aria-label={L("返回游戏规则列表")} className="flex items-center gap-1 text-xs text-nc-text-muted hover:text-nc-text transition-colors px-2 py-1">
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>{L("返回")}</span>
          </button>
        </div>
      </div>
      <div className="p-6">
        <pre className="text-sm sm:text-base text-nc-text-secondary leading-[1.9] whitespace-pre-wrap font-mono">{game.rulesText}</pre>
      </div>
    </div>
  );
}

/* ─── Playable game component ─── */

function PlayableGame({ game, onBack }: { game: GameEntry; onBack: () => void }) {
  const GameComponent = game.component;
  const en = getLocale() === 'en';
  const name = displayGameName(game, en);
  const desc = displayGameDescription(game, en);
  const sessionFallback = en ? 'This session stays on this page' : '当前局仅在本页保留';
  const [paused, setPaused] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [confirmRestart, setConfirmRestart] = useState(false);
  const [restartKey, setRestartKey] = useState(0);

  useEffect(() => {
    if (!paused) return undefined;
    const blockInput = (event: KeyboardEvent) => {
      if (['Escape', 'Tab', 'Enter', ' '].includes(event.key)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    };
    window.addEventListener('keydown', blockInput, true);
    return () => window.removeEventListener('keydown', blockInput, true);
  }, [paused]);

  useEffect(() => {
    window.dispatchEvent(new CustomEvent('nc-game-session-state', {
      detail: { gameId: game.id, paused },
    }));
    return () => {
      window.dispatchEvent(new CustomEvent('nc-game-session-state', {
        detail: { gameId: game.id, paused: false },
      }));
    };
  }, [game.id, paused]);

  const togglePaused = () => {
    if (game.id === 'stellar') {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'p' }));
    }
    setPaused((value) => !value);
  };

  const restart = () => {
    setConfirmRestart(false);
    setPaused(false);
    setRestartKey((key) => key + 1);
    // 通用重开事件：各游戏 store 自行按 gameId 决定是否复位；未订阅的游戏不受影响。
    window.dispatchEvent(new CustomEvent('nc-game-restart', {
      detail: { gameId: game.id },
    }));
  };

  if (game.externalUrl) {
    return (
      <div
        className="rounded-2xl overflow-hidden border border-white/[0.06] pg-lab-frame"
        data-game={game.id}
        data-motion-loop
        style={{ '--game-accent': game.color } as React.CSSProperties}
      >
        <div className="pg-experiment-bar">
          <span className="pg-status-dot" style={{ backgroundColor: game.color }} />
          <span className="text-xs font-mono font-semibold" style={{ color: game.color }}>{name}</span>
          <span className="text-xs text-nc-text-muted/50">{en ? 'EXTERNAL / EXTERNAL WORK' : 'EXTERNAL / 外部作品'}</span>
        </div>
        <div className="flex flex-col items-center gap-4 px-6 py-12 text-center sm:px-12 sm:py-16">
          <GameIcon icon={game.icon} color={game.color} />
          <h2 className="text-2xl font-bold text-nc-text">{name}</h2>
          <p className="max-w-xl text-sm leading-relaxed text-nc-text-secondary">{desc}</p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <a
              href={game.externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-black transition hover:brightness-110"
              style={{ background: game.color }}
            >
              <ExternalLink className="w-4 h-4" aria-hidden="true" />
              {en ? 'Open on Xiaohongshu' : '前往小红书查看'}
            </a>
            <button
              type="button"
              data-action="exit"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-5 py-2.5 text-sm text-nc-text-secondary transition-colors hover:border-white/30 hover:text-nc-text"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              {L("返回")}
            </button>
          </div>
          <p className="pt-1 text-[11px] text-nc-text-muted/50">
            {en ? 'Opens in a new tab and leaves Neural Connection.' : '将在新标签页打开并离开本站。'}
          </p>
        </div>
      </div>
    );
  }

  if (GameComponent) {
    return (
      <div
        className="relative pg-lab-frame"
        data-game={game.id}
        data-motion-loop
        style={{ '--game-accent': game.color } as React.CSSProperties}
      >
        <div className="pg-experiment-bar">
          <span className="pg-status-dot" style={{ backgroundColor: game.color }} />
          <span className="text-xs font-mono font-semibold" style={{ color: game.color }}>{name}</span>
          <span className="text-xs text-nc-text-muted/50">{L("PLAYABLE / 站内游戏")}</span>
        </div>
        {game.cover && (
          <MediaImage
            src={game.cover}
            alt={en ? (game.coverAltEn ?? game.coverAlt ?? name) : (game.coverAlt ?? name)}
            aspectRatio="16 / 9"
            className="playable-game-cover w-full"
            priority
          />
        )}
        <div className="game-session-toolbar">
          <div className="game-session-title"><GameIcon icon={game.icon} color={game.color} /><span><strong>{name}</strong><small><Save />{en ? (game.sessionNoteEn ?? sessionFallback) : (game.sessionNote ?? sessionFallback)}</small></span></div>
          <div className="game-session-actions">
            <button type="button" onClick={() => setRulesOpen((value) => !value)} aria-expanded={rulesOpen}><CircleHelp />{L("玩法说明")}</button>
            <button type="button" onClick={togglePaused}>{paused ? <Play /> : <Pause />}{paused ? (en ? 'Resume' : '继续') : (en ? 'Pause' : '暂停')}</button>
            <button type="button" data-action="reset" onClick={() => setConfirmRestart(true)}><RotateCcw />{L("重新开始")}</button>
            <button type="button" data-action="exit" onClick={onBack}><LogOut />{L("退出")}</button>
          </div>
        </div>
        {rulesOpen && <section className="game-session-rules" aria-label={L(`${game.name}玩法说明`)}><strong>{L("玩法说明")}</strong><p>{desc}</p><small>{L("游戏内如有专用按键或规则面板，以其提示为准。暂停后页面会拦截键盘、鼠标与触控操作。")}</small><button type="button" data-action="close" onClick={() => setRulesOpen(false)} aria-label={L("关闭玩法说明")}><X /></button></section>}
        <Suspense fallback={<div className="flex min-h-[320px] items-center justify-center gap-3 text-sm text-nc-text-muted" role="status"><LoaderCircle className="h-5 w-5 animate-spin" aria-hidden="true" />{L("正在下载游戏模块…")}</div>}>
          <div className={`game-session-stage${paused ? ' is-paused' : ''}`} aria-hidden={paused || undefined} inert={paused || undefined}>
            <GameComponent key={`${game.id}-${restartKey}`} />
          </div>
        </Suspense>
        {paused && <div className="game-session-pause" role="status"><Pause /><strong>{L("游戏已暂停")}</strong><p>{L("当前输入已锁定，点击继续返回游戏。")}</p><button type="button" onClick={togglePaused}><Play />{L("继续游戏")}</button></div>}
        {confirmRestart && <div className="game-session-dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.currentTarget === event.target) setConfirmRestart(false); }}><section className="game-session-dialog" role="dialog" aria-modal="true" aria-labelledby="game-restart-title"><header><strong id="game-restart-title">{L("重新开始当前游戏？")}</strong><button type="button" data-action="close" onClick={() => setConfirmRestart(false)} aria-label={L("关闭")}><X /></button></header><p>{game.id === 'cat-machine'
              ? (en ? 'Your automatic save is handled by the game\'s own rules.' : '当前自动存档会由游戏自身规则处理。')
              : (en ? 'Your current progress on this page will be cleared.' : '当前页面中的本局进度会被清空。')}</p><footer><button type="button" data-action="cancel" onClick={() => setConfirmRestart(false)}>{L("取消")}</button><button type="button" data-action="reset" onClick={restart}>{L("确认重新开始")}</button></footer></section></div>}
      </div>
    );
  }
  return null;
}

/* ─── Landing Page (no category selected) ─── */

function LandingPage({
  entries,
  lastOpened,
  onCategory,
  onOpen,
}: {
  entries: readonly GameEntry[];
  lastOpened: LastOpenedPlayground | null;
  onCategory: (cat: PlaygroundCategory) => void;
  onOpen: (game: GameEntry) => void;
}) {
  const en = getLocale() === 'en';
  const recent = lastOpened
    ? entries.find((entry) => entry.id === lastOpened.id && entry.category === lastOpened.category) ?? null
    : null;
  return (
    <div className="playground-landing">
      {recent && <button type="button" className="playground-recent-entry" onClick={() => onOpen(recent)}>
        <Clock3 aria-hidden="true" />
        <span><small>{en ? 'Recently opened · entry only, not a save' : '最近打开 · 只记录入口，不代表游戏存档'}</small><strong>{displayGameName(recent, en)}</strong><p>{displayGameDescription(recent, en)}</p></span>
        <ArrowRight aria-hidden="true" />
      </button>}
      <div className="playground-category-grid">
        {CATEGORIES.map((category) => {
          const categoryEntries = entries.filter((entry) => entry.category === category.key);
          return <button
            key={category.key}
            type="button"
            onClick={() => onCategory(category.key)}
            className="playground-aurora-card playground-category-card motion-signal-card"
            data-motion-interactive="true"
          >
            <span><strong>{en ? EN_CATEGORY[category.key] : category.label}</strong><em>{categoryEntries.length}</em></span>
            <p>{categoryEntries.slice(0, 3).map((entry) => displayGameName(entry, en)).join(' · ')}</p>
            <small>{en ? 'Browse this category' : '查看这一类全部项目'}<ArrowRight aria-hidden="true" /></small>
          </button>;
        })}
      </div>
      <p className="playground-directory-note">{en
        ? 'In-site games keep their own session rules. Scratch projects load and save through the third-party platform.'
        : '站内游戏分别标明本局保存方式；Scratch 项目的加载与存档由第三方平台管理。'}</p>
    </div>
  );
}

/* ─── Main ─── */

export default function Playground() {
  const location = useLocation();
  const navigate = useNavigate();
  const en = getLocale() === 'en';
  const { category, item } = useMemo(() => resolvePlaygroundPath(location.pathname), [location.pathname]);
  const [directoryQuery, setDirectoryQuery] = useState('');
  const lastOpened = useMemo(() => (
    location.pathname.startsWith('/playground') ? readLastOpenedPlayground() : null
  ), [location.pathname]);

  const allGames = useMemo(() => {
    const q = KEPT_LEGACY_GAMES.find(g => g.id === 'quiz');
    return q ? [...games, q] : games;
  }, []);

  const selectedGame = item ? allGames.find(g => g.id === item) ?? null : null;
  const directorySource = category ? allGames.filter((game) => game.category === category) : allGames;
  const localizedDirectory = directorySource.map((game) => ({
    ...game,
    name: displayGameName(game, en),
    desc: displayGameDescription(game, en),
  }));
  const visibleGames = filterPlaygroundEntries(localizedDirectory, directoryQuery);

  useEffect(() => {
    if (!selectedGame) return;
    rememberLastOpenedPlayground(selectedGame.id, selectedGame.category);
  }, [selectedGame]);

  /* Navigate helper */
  const goToCategory = (cat: PlaygroundCategory) => {
    setDirectoryQuery('');
    navigate(`/playground/${cat}`);
  };
  const goToGame = (game: GameEntry) => {
    setDirectoryQuery('');
    navigate(`/playground/${game.category}/${game.id}`);
  };
  const goBack = () => { if (category) navigate(`/playground/${category}`); else navigate('/playground'); };

  return (
    <div className="aurora-ui aurora-generic-page playground-aurora-page" data-aurora-accent="playground">
      <div className={`aurora-container aurora-generic-inner ${selectedGame?.id === 'city-builder' ? 'max-w-[1400px]' : 'max-w-5xl'}`}>
      {!selectedGame && <div className="aurora-simple-hero text-center"><p className="aurora-eyebrow">06 / INTERACTIVE LAB</p><h1 className="aurora-title">Playground</h1><p className="aurora-lead mx-auto">{L("探索各种游戏、实验与互动体验")}</p></div>}

      {category && !selectedGame && (
        /* Tabs */
        <div className="aurora-tabs justify-center mb-8" role="tablist" aria-label={L("游戏分类")}>
          {CATEGORIES.map(c => (
            <button key={c.key} onClick={() => goToCategory(c.key)}
              role="tab" aria-selected={category === c.key} className="aurora-tab"
            >{en ? EN_CATEGORY[c.key] : c.label}</button>
          ))}
        </div>
      )}

      {!selectedGame && <div className="playground-directory-search">
        <Search aria-hidden="true" />
        <input
          type="search"
          value={directoryQuery}
          onChange={(event) => setDirectoryQuery(event.target.value)}
          placeholder={en ? 'Search game names or descriptions…' : '搜索游戏名称或简介…'}
          aria-label={en ? 'Search playground directory' : '搜索游戏目录'}
        />
        {directoryQuery && <span role="status">{visibleGames.length} {en ? 'matches' : '个结果'}</span>}
        {directoryQuery && <button type="button" onClick={() => setDirectoryQuery('')} aria-label={en ? 'Clear game search' : '清除游戏搜索'}><X aria-hidden="true" /></button>}
      </div>}

      {!selectedGame && !directoryQuery.trim() && <LandingPage entries={allGames} lastOpened={lastOpened} onCategory={goToCategory} onOpen={goToGame} />}

      {!selectedGame && (category || directoryQuery.trim()) && visibleGames.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {visibleGames.map(game => (
            <GameCard key={game.id} game={game} onClick={() => goToGame(game)} />
          ))}
        </div>
      )}

      {!selectedGame && (category || directoryQuery.trim()) && visibleGames.length === 0 && <div className="playground-directory-empty" role="status">
        <CircleHelp aria-hidden="true" />
        <strong>{en ? 'No matching playground entries' : '没有找到匹配的游戏或规则'}</strong>
        <p>{en ? 'Try a shorter keyword, or clear the search to restore this directory.' : '可以试试更短的关键词，或清除搜索恢复完整目录。'}</p>
        <button type="button" onClick={() => setDirectoryQuery('')}>{en ? 'Clear search' : '清除搜索'}</button>
      </div>}

      {/* Selected game detail */}
      <AnimatePresence mode="wait">
        {selectedGame && category === 'games' && (
          <motion.div key={selectedGame.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
            <PlayableGame game={selectedGame} onBack={goBack} />
          </motion.div>
        )}
        {selectedGame && category === 'scratch' && (
          <motion.div key={selectedGame.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
            <ScratchDetail game={selectedGame} onBack={goBack} />
          </motion.div>
        )}
        {selectedGame && category === 'rules' && (
          <motion.div key={selectedGame.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
            <RulesDetail game={selectedGame} onBack={goBack} />
          </motion.div>
        )}
      </AnimatePresence>
      </div>
    </div>
  );
}
