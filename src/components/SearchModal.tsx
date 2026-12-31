import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X, User, BookOpen, Sparkles, Settings, Swords, BookMarked, BarChart3, ArrowUpRight, RotateCcw, Gamepad2, BrainCircuit, MessageCircle } from 'lucide-react';
import { useNavigate } from 'react-router';
import PageState from '@/components/PageState';
import { matchesQuickSearchGroup, type QuickSearchGroup } from '@/lib/searchContentGroups';
import { getPopularWords, getRelatedWords, getWordFreqScore, type WordFreq } from '@/data/wordFrequency';
import { getWordFrequencyCloudsEn, getEnWordFreqScore } from '@/data/wordFrequencyEn';
import { loadSearchData } from '@/lib/searchDataLoader';
import { foldSearchLigatures } from '@/lib/searchText';
import { recordSearch } from '@/lib/analytics';
import { useSearchSession } from '@/hooks/useSearchSession';
import { useLocale } from '@/hooks/useLocale';
import type { Locale } from '@/lib/i18n';

interface FullSearchItem {
  id: string;
  title: string;
  content: string;
  category: string;
  href: string;
}

const categoryIcons: Record<string, React.ElementType> = {
  '角色': User, '故事': BookOpen, '技能': Sparkles,
  '设定': Settings, '棋子': Swords, '词典': BookMarked, '页面': BookOpen,
};

const categoryColors: Record<string, string> = {
  '角色': 'bg-nc-cyan/15 text-nc-cyan',
  '故事': 'bg-nc-rose/15 text-nc-rose',
  '技能': 'bg-nc-gold/15 text-nc-gold',
  '设定': 'bg-nc-violet/15 text-nc-violet',
  '棋子': 'bg-orange-500/15 text-orange-400',
  '词典': 'bg-green-500/15 text-green-400',
  '页面': 'bg-blue-500/15 text-blue-400',
};

const EN_CATEGORY_LABELS: Record<string, string> = {
  '角色': 'Character', '故事': 'Story', '技能': 'Skill', '设定': 'Lore',
  '棋子': 'Chess', '词典': 'Dictionary', '页面': 'Page', '游戏': 'Game', '测评': 'Assessment',
};

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

function getSnippet(content: string, query: string, maxLen = 80): string {
  const lowerContent = foldSearchLigatures(content.toLowerCase());
  const lowerQuery = foldSearchLigatures(query.toLowerCase().trim());
  const words = lowerQuery.split(/[\s·.\-—]+/).filter(w => w.length > 0);
  let bestIdx = -1;
  for (const word of words) {
    const idx = lowerContent.indexOf(word);
    if (idx !== -1) { bestIdx = idx; break; }
  }
  if (bestIdx === -1) return content.slice(0, maxLen) + (content.length > maxLen ? '...' : '');
  const start = Math.max(0, bestIdx - 25);
  const end = Math.min(content.length, bestIdx + query.length + 45);
  let snippet = content.slice(start, end);
  if (start > 0) snippet = '...' + snippet;
  if (end < content.length) snippet = snippet + '...';
  return snippet;
}

function HighlightText({ text, query }: { text: string; query: string }) {
  if (!query.trim()) return <>{text}</>;
  const words = foldSearchLigatures(query.toLowerCase().trim()).split(/[\s·.\-—]+/).filter(w => w.length > 0);
  if (words.length === 0) return <>{text}</>;
  const escapedWords = words.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ae/g, '(?:ae|æ)'));
  const pattern = new RegExp('(' + escapedWords.join('|') + ')', 'gi');
  const parts = text.split(pattern);
  return (
    <>
      {parts.map((part, i) => {
        const isMatch = words.some(w => foldSearchLigatures(part.toLowerCase()) === w);
        return isMatch ? (
          <mark key={i} className="bg-nc-text-muted/25 text-nc-text rounded px-0.5">{part}</mark>
        ) : (
          <span key={i}>{part}</span>
        );
      })}
    </>
  );
}

function resolveRoute(item: FullSearchItem): string {
  const id = item.id;
  const href = item.href;

  if (id.startsWith('char_')) return '/characters/' + id.replace('char_', '');
  if (id.startsWith('extra_char_')) return id === 'extra_char_zero' ? '/characters/extra-zero' : '/characters/' + id.slice('extra_char_'.length);
  if (id.startsWith('story_')) return '/stories/' + id.replace('story_', '');
  if (id.startsWith('fsiii_')) return '/math/fsiii';
  if (id.startsWith('miia_')) return '/miia/world';

  if (id.startsWith('page_') || id.startsWith('nav_')) {
    const target = href.replace('#', '');
    const pageMap: Record<string, string> = {
      'hero': '/', 'footer': '/', 'worldview': '/world/overview',
      'characters': '/characters', 'extra-characters': '/characters?group=other', 'character-network': '/characters',
      'stories': '/stories', 'extra-stories': '/miia/poems', 'miia-world': '/miia/world',
      'miia-math-notes': '/miia/math', 'organizations': '/world/organizations',
      'prime-focus': '/world/prime-focus', 'world-settings': '/world/settings',
      'dictionary': '/world/dictionary', 'qet': '/world/qet', 'timeline': '/world/timeline',
      'math': '/math/fsiii', 'math-models': '/math/fsiii',
      'chess': '/playground/games/compound-chess', 'chess-rules': '/playground/games/compound-chess',
      'skill-ttt': '/playground/games/skill-tic-tac-toe', 'skill-tic-tac-toe': '/playground/games/skill-tic-tac-toe',
      'problems': '/playground/games', 'overload': '/world/settings',
    };
    if (pageMap[target]) return pageMap[target];
  }

  const anchor = href.replace('#', '');
  const anchorMap: Record<string, string> = {
    'hero': '/', 'footer': '/', 'worldview': '/world/overview',
    'characters': '/characters', 'extra-characters': '/characters?group=other', 'character-network': '/characters',
    'stories': '/stories', 'extra-stories': '/miia/poems', 'miia-world': '/miia/world',
    'miia-math-notes': '/miia/math', 'organizations': '/world/organizations',
    'prime-focus': '/world/prime-focus', 'world-settings': '/world/settings',
    'dictionary': '/world/dictionary', 'qet': '/world/qet', 'timeline': '/world/timeline',
    'math': '/math/fsiii', 'math-models': '/math/fsiii',
    'chess': '/playground/games/compound-chess', 'chess-rules': '/playground/games/compound-chess',
    'skill-ttt': '/playground/games/skill-tic-tac-toe', 'skill-tic-tac-toe': '/playground/games/skill-tic-tac-toe',
    'problems': '/playground/games', 'overload': '/world/settings',
  };
  if (anchorMap[anchor]) return anchorMap[anchor];

  if (anchor.startsWith('dict-') || anchor.startsWith('term-')) return '/world/dictionary?target=' + anchor;
  if (anchor.startsWith('poison-')) return '/playground/games/compound-chess?target=' + anchor;
  if (anchor.startsWith('ttt-')) return '/playground/games/skill-tic-tac-toe?target=' + anchor;
  if (anchor.startsWith('setting-') || anchor.startsWith('autism-') || anchor.startsWith('caregiver-') || anchor.startsWith('moral-') || anchor.startsWith('qet-')) return '/world/settings?target=' + anchor;
  if (anchor.startsWith('formula-') || anchor.startsWith('model-')) return '/math/fsiii?target=' + anchor;
  if (anchor.startsWith('chess-')) return '/playground/games/compound-chess?target=' + anchor;

  if (href.startsWith('/')) return href;
  return '/' + anchor;
}

const QUICK_GROUP_LABELS: Record<QuickSearchGroup, { zh: string; en: string }> = {
  all: { zh: '全部', en: 'All' },
  miia: { zh: '咪呀', en: 'Miia' },
  world: { zh: '世界', en: 'World' },
  characters: { zh: '角色', en: 'Characters' },
  stories: { zh: '阅读', en: 'Read' },
  games: { zh: '游戏', en: 'Games' },
  ai: { zh: 'AI', en: 'AI' },
  lab: { zh: '实验室', en: 'Lab' },
};

const SEARCH_FEATURES = [
  { href: '/playground', icon: Gamepad2, zh: '游戏目录', en: 'Playground', descZh: '查找站内游戏、Scratch 项目与规则', descEn: 'Browse in-site games, Scratch projects and rules' },
  { href: '/nctb', icon: BrainCircuit, zh: 'NCTB 认知实验室', en: 'NCTB Cognition Lab', descZh: '开始完整考试或单维专项，进度可恢复', descEn: 'Start a full or focused session with local resume support' },
  { href: '/chat', icon: MessageCircle, zh: 'AI 对话', en: 'AI Chat', descZh: '选择视觉主题，使用共享模型与会话设置', descEn: 'Choose a visual theme with shared model and conversation settings' },
] as const;

export default function SearchModal({ isOpen, onClose }: SearchModalProps) {
  const { query, setQuery, setSearchState } = useSearchSession();
  const locale = useLocale();
  const isEn = locale === 'en';
  const [results, setResults] = useState<{ item: FullSearchItem; score: number }[]>([]);
  const [activeGroup, setActiveGroup] = useState<QuickSearchGroup>('all');
  const [popularWords, setPopularWords] = useState<WordFreq[]>([]);
  const [isIndexReady, setIsIndexReady] = useState(false);
  const [searchedQuery, setSearchedQuery] = useState('');
  const [searchLoadError, setSearchLoadError] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  // WG6-O04：结果列表的键盘导航高亮位（-1 = 未选中，键盘焦点仍在输入框）。
  const [selection, setSelection] = useState<{ results: typeof results; group: QuickSearchGroup; query: string; index: number } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const navigate = useNavigate();
  const trimmedQuery = query.trim();
  const activeIndex = selection?.results === results && selection.group === activeGroup && selection.query === trimmedQuery ? selection.index : -1;
  // Discard the old selection, including a quick change back to the same query.
  if (selection && activeIndex < 0) setSelection(null);
  const setActiveIndex = useCallback((update: (previous: number) => number) => {
    setSelection(previous => {
      const previousIndex = previous?.results === results && previous.group === activeGroup && previous.query === trimmedQuery ? previous.index : -1;
      return { results, group: activeGroup, query: trimmedQuery, index: update(previousIndex) };
    });
  }, [results, activeGroup, trimmedQuery]);
  const isIndexLoading = isOpen && !isIndexReady && !searchLoadError;
  const isSearchLoading = Boolean(trimmedQuery && trimmedQuery !== searchedQuery);

  const ui = useMemo(() => ({
    modeLabel: isEn ? 'Quick search' : '快捷搜索',
    modeHint: isEn ? 'Jump straight to results' : '快速定位并打开结果',
    placeholder: isEn ? 'Search all content... (fuzzy match)' : '搜索全站内容...（支持模糊匹配）',
    ariaSearch: isEn ? 'Search' : '搜索',
    ariaClose: isEn ? 'Close quick search' : '关闭快捷搜索',
    loadingTitle: isEn ? 'Loading search content' : '正在加载搜索内容',
    loadingDesc: isEn ? 'Results appear automatically once the index is ready.' : '索引准备好后会自动显示结果。',
    offlineTitle: isEn ? 'Search index unavailable offline' : '离线时无法加载搜索索引',
    errorTitle: isEn ? 'Failed to load search content' : '搜索内容加载失败',
    errorDesc: isEn ? 'Check your network connection, or reopen search later.' : '请检查网络连接，或稍后重新打开搜索。',
    retry: isEn ? 'Retry' : '重新加载',
    related: isEn ? 'Related high-frequency words:' : '高频关联：',
    totalLabel: isEn ? (count: number) => `${count} item${count === 1 ? '' : 's'} found` : (count: number) => `找到 ${count} 篇`,
    totalTimes: isEn ? (n: number) => `, ${n.toLocaleString('en-US')} occurrences` : (n: number) => `，共 ${n.toLocaleString('zh-CN')} 次`,
    sortNote: isEn ? ' · sorted by relevance' : ' · 按匹配度排序',
    notFound: (q: string) => isEn ? `No results for "${q}"` : `未找到“${q}”`,
    notFoundDesc: isEn ? 'Try shorter keywords, or search with a different name.' : '尝试简化关键词，或换一个名称搜索。',
    popularTitle: isEn ? 'Site high-frequency words · live' : '全站高频词 · 随内容更新',
    popularCount: isEn ? (n: number) => `${n} occurrences across the site` : (n: number) => `全站出现 ${n} 次`,
    fullPageTitle: isEn ? 'Full search page' : '完整搜索页面',
    fullPageDesc: isEn ? 'For filtering and sharing; continues after refresh.' : '适合筛选、分享，刷新后仍可继续。',
    openFullPage: isEn ? 'Open full search' : '打开完整搜索页',
    discoveryTitle: isEn ? 'Or explore an interactive feature' : '也可以直接进入互动功能',
    discoveryDesc: isEn ? 'These are feature links, not search results.' : '以下是功能入口，不是搜索结果。',
    clearSearch: isEn ? 'Clear search' : '清除搜索',
    emptyFullSearch: isEn ? 'Try full search' : '去完整搜索页',
    filterAria: isEn ? 'Filter current search results' : '筛选当前搜索结果',
    scoreLabel: (score: number) => isEn
      ? (score >= 1400 ? 'exact match' : score >= 850 ? 'phrase match' : score >= 700 ? 'prefix match' : score >= 500 ? 'title match' : score >= 400 ? 'word match' : score >= 250 ? 'content match' : score >= 150 ? 'prefix match' : score >= 100 ? 'fuzzy match' : 'related')
      : (score >= 1400 ? '完全匹配' : score >= 850 ? '短语匹配' : score >= 700 ? '前缀匹配' : score >= 500 ? '标题匹配' : score >= 400 ? '整词匹配' : score >= 250 ? '内容匹配' : score >= 150 ? '前缀匹配' : score >= 100 ? '模糊匹配' : '相关'),
    enHintTitle: isEn ? 'English mode searches the English corpus only' : '',
    enHintDesc: isEn ? 'Chinese words are not indexed in English mode. Try English keywords, or switch to Chinese mode to search them.' : '',
  }), [isEn]);

  const hasCjkQuery = /[\u3400-\u9fff]/.test(trimmedQuery);

  const popularWordsFor = useCallback((target: Locale): WordFreq[] => (
    target === 'en' ? getWordFrequencyCloudsEn().all.slice(0, 18) : getPopularWords(18)
  ), []);

  const relatedWordsFor = useCallback((searchQuery: string, target: Locale, max = 5): WordFreq[] => {
    if (target === 'zh-CN') return getRelatedWords(searchQuery, max);
    const tokens = searchQuery.toLocaleLowerCase('en-US').split(/[\s·.,，。！？：；/()（）-]+/).filter(Boolean);
    if (tokens.length === 0) return [];
    const all = getWordFrequencyCloudsEn().all;
    const hits: WordFreq[] = [];
    for (const entry of all) {
      const lower = entry.word.toLocaleLowerCase('en-US');
      const matched = tokens.some((token) => lower.includes(token) || token.includes(lower));
      if (matched) {
        hits.push(entry);
        if (hits.length >= max) break;
      }
    }
    return hits;
  }, []);

  useEffect(() => {
    if (isOpen) {
      const activeElement = document.activeElement;
      returnFocusRef.current = activeElement instanceof HTMLElement && activeElement !== document.body
        ? activeElement
        : null;
      const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 100);
      return () => {
        window.clearTimeout(focusTimer);
      };
    }
    const trigger = returnFocusRef.current;
    returnFocusRef.current = null;
    if (trigger?.isConnected) {
      const frame = window.requestAnimationFrame(() => trigger.focus());
      return () => window.cancelAnimationFrame(frame);
    }
    return undefined;
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    void loadSearchData().then(() => {
      if (!cancelled) {
        setPopularWords(popularWordsFor(locale));
        setIsIndexReady(true);
        setSearchLoadError(false);
      }
    }).catch(() => {
      if (!cancelled) {
        setPopularWords([]);
        setSearchLoadError(true);
        setSearchState({ status: 'error', resultCount: null });
      }
    });
    return () => { cancelled = true; };
  }, [isOpen, loadAttempt, locale, popularWordsFor, setSearchState]);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      if (!isOpen) return;
      setActiveGroup('all');
      if (!trimmedQuery) {
        setResults([]);
        setSearchedQuery('');
        setSearchLoadError(false);
        setSearchState({ status: 'idle', resultCount: 0 });
        return;
      }
      setSearchState({ status: 'loading', resultCount: null });
      const searchQuery = query.toLowerCase().trim() === 'sera-him' ? query + ' nyaumae' : query;
      try {
        const { fullTextSearch } = await loadSearchData();
        if (!cancelled) {
          setPopularWords(popularWordsFor(locale));
          const r = fullTextSearch(searchQuery, locale);
          setResults(r);
          setSearchedQuery(trimmedQuery);
          recordSearch(trimmedQuery, r.length);
          setSearchLoadError(false);
          setSearchState({ status: 'success', resultCount: r.length });
        }
      } catch {
        if (!cancelled) {
          setResults([]);
          setSearchedQuery(trimmedQuery);
          setSearchLoadError(true);
          setSearchState({ status: 'error', resultCount: null });
        }
      }
    }, trimmedQuery ? 80 : 0);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [isOpen, query, setSearchState, trimmedQuery, locale, popularWordsFor]);

  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKey = (event: KeyboardEvent) => {
      // 输入法组词期间按 Escape 是取消组词，不应关闭搜索弹窗
      if (event.key === 'Escape' && !event.isComposing && event.keyCode !== 229) {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== 'Tab') return;
      const focusable = Array.from(panelRef.current?.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ) ?? []).filter((element) => element.getClientRects().length > 0);
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) {
        event.preventDefault();
        panelRef.current?.focus();
        return;
      }
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [isOpen, onClose]);

  const handleClick = useCallback((item: FullSearchItem) => {
    if (item.href === '#') return; // Reference-only corpus record, not a fictional page.
    onClose();
    if (item.href.startsWith('http')) {
      window.open(item.href, '_blank', 'noopener,noreferrer');
      return;
    }
    const route = resolveRoute(item);
    navigate(route);
  }, [onClose, navigate]);

  /* ─── WG6-O04：结果列表键盘导航 ────────────────────────────────────────────
   * 之前弹窗只处理 Escape 与 Tab 焦点陷阱，键盘用户无法在结果间移动、也无法用
   * 回车打开结果，只能靠鼠标。这里补上 ↑/↓ 循环高亮 + Enter 打开，并给输入框挂
   * aria-activedescendant，让读屏软件能播报当前高亮项。
   *
   * 两条约束：
   *  - 输入法组词期间（isComposing / keyCode 229）的方向键与回车属于候选窗操作，不拦截。
   *  - 回车只在焦点位于输入框时生效；焦点在筛选按钮/结果按钮上时，浏览器自己的
   *    click 才是用户期望的行为，不能被这里的导航顶掉。 */
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.isComposing || event.keyCode === 229) return;
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp' && event.key !== 'Enter') return;
      const active = document.activeElement;
      if (!panelRef.current?.contains(active)) return;
      const visible = results.filter(({ item }) => matchesQuickSearchGroup(item.category, activeGroup, resolveRoute(item)));
      if (visible.length === 0) return;
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        setActiveIndex((prev) => (prev + 1) % visible.length);
        return;
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        setActiveIndex((prev) => (prev <= 0 ? visible.length - 1 : prev - 1));
        return;
      }
      if (active !== inputRef.current) return;
      if (activeIndex < 0 || activeIndex >= visible.length) return;
      event.preventDefault();
      handleClick(visible[activeIndex].item);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, results, activeGroup, activeIndex, setActiveIndex, handleClick]);

  // 高亮项滚进可视区（结果区是 max-h-[60vh] 的滚动容器）。
  useEffect(() => {
    if (activeIndex < 0) return;
    document.getElementById(`site-search-option-${activeIndex}`)?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

  const openFullSearch = useCallback(() => {
    const params = new URLSearchParams();
    if (trimmedQuery) params.set('q', query);
    onClose();
    navigate({ pathname: '/codex', search: params.toString() ? `?${params.toString()}` : '' });
  }, [navigate, onClose, query, trimmedQuery]);

  const getScoreLabel = (score: number): string => ui.scoreLabel(score);
  const displayedResults = results.filter(({ item }) => matchesQuickSearchGroup(item.category, activeGroup, resolveRoute(item)));
  const groupOptions = (Object.keys(QUICK_GROUP_LABELS) as QuickSearchGroup[])
    .filter((group) => group === 'all' || results.some(({ item }) => matchesQuickSearchGroup(item.category, group, resolveRoute(item))));

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="site-search-overlay fixed inset-0 z-[60] flex items-start justify-center pt-[15vh] px-4 bg-nc-bg/80 backdrop-blur-xl"
          onClick={onClose}
          role="dialog" aria-modal="true" aria-label={ui.ariaSearch}
        >
          <motion.div
            ref={panelRef}
            tabIndex={-1}
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            transition={{ duration: 0.22 }}
            onClick={(e) => e.stopPropagation()}
            className="site-search-panel w-[calc(100%-1.5rem)] sm:w-full sm:max-w-xl mx-3 sm:mx-0 bg-nc-bg-secondary border border-nc-violet/20 rounded-xl shadow-2xl shadow-black/50 overflow-hidden"
          >
            <div className="site-search-mode-label"><span>{ui.modeLabel}</span><small>{ui.modeHint}</small></div>
            <div className="flex items-center gap-3 px-4 py-3 border-b border-nc-violet/10">
              <Search className="site-search-input-icon w-5 h-5 text-nc-text-muted shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={ui.placeholder}
                aria-label={ui.ariaSearch}
                role="combobox"
                aria-expanded={displayedResults.length > 0}
                aria-autocomplete="list"
                aria-activedescendant={activeIndex >= 0 ? `site-search-option-${activeIndex}` : undefined}
                aria-controls="site-search-results"
                aria-busy={isIndexLoading || isSearchLoading}
                autoComplete="off"
                spellCheck={false}
                className="flex-1 min-w-0 bg-transparent text-nc-text placeholder:text-nc-text-muted outline-none text-sm"
              />
              <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[11px] font-mono bg-nc-bg-tertiary border border-nc-violet/20 rounded text-nc-text-muted">
                ESC
              </kbd>
              <button type="button" data-action="close" onClick={onClose} className="site-search-close p-1 hover:text-nc-text text-nc-text-muted" aria-label={ui.ariaClose}>
                <X className="w-4 h-4" />
              </button>
            </div>

            <div id="site-search-results" className="site-search-results max-h-[60vh] overflow-y-auto">
              {isIndexLoading || isSearchLoading ? (
                <PageState kind="loading" title={ui.loadingTitle} description={ui.loadingDesc} compact />
              ) : searchLoadError ? (
                <PageState
                  kind={typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'error'}
                  title={typeof navigator !== 'undefined' && !navigator.onLine ? ui.offlineTitle : ui.errorTitle}
                  description={ui.errorDesc}
                  actions={<button type="button" data-action="retry" onClick={() => {
                    setSearchLoadError(false);
                    setIsIndexReady(false);
                    setLoadAttempt((attempt) => attempt + 1);
                  }}><RotateCcw />{ui.retry}</button>}
                  compact
                />
              ) : results.length > 0 ? (
                <div className="py-2">
                  {query.toLowerCase().trim() === 'sera-him' && (
                    <div className="mx-4 mb-2 px-3 py-2 rounded-lg bg-nc-rose/10 border border-nc-rose/20 text-xs">
                      <span className="text-nc-rose font-medium">{isEn ? 'Easter egg found!' : '发现彩蛋！'}</span>
                      <span className="text-nc-text-secondary ml-1">sera-him → nyaumae</span>
                    </div>
                  )}
                  {(() => {
                    const related = relatedWordsFor(query, locale, 5);
                    return related.length > 0 ? (
                      <div className="mx-4 mb-2 px-3 py-2 rounded-lg bg-nc-gold/5 border border-nc-gold/15 text-xs flex items-center gap-2">
                        <BarChart3 className="w-3 h-3 text-nc-gold shrink-0" />
                        <span className="text-nc-text-muted">{ui.related}</span>
                        <div className="flex flex-wrap gap-1">
                          {related.map(rw => (
                            <button
                              key={rw.word}
                              onClick={() => setQuery(rw.word)}
                              className="site-search-chip px-1.5 py-0.5 rounded bg-nc-bg-tertiary/50 text-nc-text-secondary hover:text-nc-text hover:bg-nc-bg-tertiary transition-colors"
                            >
                              {rw.word}({rw.count})
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : null;
                  })()}
                  {groupOptions.length > 1 && <div className="site-search-group-filters" role="group" aria-label={ui.filterAria}>
                    {groupOptions.map((group) => {
                      const count = group === 'all' ? results.length : results.filter(({ item }) => matchesQuickSearchGroup(item.category, group, resolveRoute(item))).length;
                      return <button key={group} type="button" aria-pressed={activeGroup === group} onClick={() => setActiveGroup(group)}>
                        {isEn ? QUICK_GROUP_LABELS[group].en : QUICK_GROUP_LABELS[group].zh}<span>{count}</span>
                      </button>;
                    })}
                  </div>}
                  {(() => {
                    const totalOccurrences = trimmedQuery.split(/[\s·.,，。！？：；/()（）-]+/).filter(Boolean).reduce((s, w) => s + (isEn ? getEnWordFreqScore(w) : getWordFreqScore(w)), 0);
                    return (
                      <p className="px-4 py-1 text-xs text-nc-text-muted">
                        {ui.totalLabel(displayedResults.length)}{activeGroup !== 'all' ? ` / ${results.length}` : ''}{totalOccurrences ? ui.totalTimes(totalOccurrences) : ''}{ui.sortNote}
                      </p>
                    );
                  })()}
                  <div role="listbox" id="site-search-result-list" aria-label={ui.ariaSearch}>
                  {displayedResults.map(({ item, score }, idx) => {
                    const Icon = categoryIcons[item.category] || Search;
                    const snippet = getSnippet(item.content, query);
                    return (
                      <button
                        key={item.id + idx}
                        id={`site-search-option-${idx}`}
                        role="option"
                        aria-selected={idx === activeIndex}
                        disabled={item.href === '#'}
                        aria-disabled={item.href === '#' || undefined}
                        onClick={() => handleClick(item)}
                        className={`site-search-result w-full text-left px-4 py-2.5 hover:bg-nc-bg-tertiary/50 transition-colors flex items-start gap-3 group${idx === activeIndex ? ' bg-nc-bg-tertiary/70' : ''}`}
                      >
                        <span className={`mt-0.5 px-1.5 py-0.5 rounded text-[11px] font-medium shrink-0 ${categoryColors[item.category] || 'bg-nc-bg-tertiary text-nc-text-muted'}`}>
                          {isEn ? (EN_CATEGORY_LABELS[item.category] ?? item.category) : item.category}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <p className="text-sm text-nc-text truncate">
                              <HighlightText text={item.title + (item.id === 'char_zero' ? (locale === 'en' ? ' (main archive)' : '（主档案）') : item.id === 'extra_char_zero' ? (locale === 'en' ? ' (supplementary archive)' : '（补充档案）') : '')} query={query} />
                            </p>
                            <span className="text-[11px] text-nc-text-muted shrink-0">
                              {item.href === '#' ? (isEn ? 'Reference only · no page' : '资料记录 · 无独立页面') : getScoreLabel(score)}
                            </span>
                          </div>
                          <p className="text-xs text-nc-text-muted truncate leading-relaxed">
                            <HighlightText text={snippet} query={query} />
                          </p>
                        </div>
                        <Icon className="w-4 h-4 text-nc-text-muted shrink-0 mt-0.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </button>
                    );
                  })}
                  </div>
                </div>
              ) : query.trim() ? (
                <div>
                  {isEn && hasCjkQuery && (
                    <div className="mx-4 mt-3 px-3 py-2 rounded-lg bg-nc-violet/10 border border-nc-violet/25 text-xs">
                      <span className="text-nc-violet font-medium">{ui.enHintTitle}</span>
                      <span className="text-nc-text-secondary ml-1">{ui.enHintDesc}</span>
                    </div>
                  )}
                  <PageState kind="empty" title={ui.notFound(query)} description={ui.notFoundDesc} compact />
                  <div className="site-search-empty-actions">
                    <button type="button" onClick={() => setQuery('')}><X />{ui.clearSearch}</button>
                    <button type="button" onClick={openFullSearch}>{ui.emptyFullSearch}<ArrowUpRight /></button>
                  </div>
                </div>
              ) : (
                <div className="py-4 px-4">
                  <section className="site-search-feature-discovery" aria-labelledby="site-search-feature-title">
                    <header><strong id="site-search-feature-title">{ui.discoveryTitle}</strong><span>{ui.discoveryDesc}</span></header>
                    <div>
                      {SEARCH_FEATURES.map((feature) => {
                        const Icon = feature.icon;
                        return <button key={feature.href} type="button" onClick={() => { onClose(); navigate(feature.href); }}>
                          <Icon aria-hidden="true" />
                          <span><strong>{isEn ? feature.en : feature.zh}</strong><small>{isEn ? feature.descEn : feature.descZh}</small></span>
                          <ArrowUpRight aria-hidden="true" />
                        </button>;
                      })}
                    </div>
                  </section>
                  <p className="site-search-popular-title text-xs text-nc-text-muted mb-3">{ui.popularTitle}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {popularWords.map(({ word: tag, count }) => (
                      <button
                        key={tag}
                        onClick={() => setQuery(tag)}
                        title={ui.popularCount(count)}
                        className="site-search-chip px-2 py-1 rounded-md bg-nc-bg-tertiary border border-nc-violet/10 text-xs text-nc-text-secondary hover:text-nc-text hover:border-nc-violet/30 transition-colors"
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className="site-search-full-page">
              <div><strong>{ui.fullPageTitle}</strong><span>{ui.fullPageDesc}</span></div>
              <button type="button" onClick={openFullSearch}>{ui.openFullPage}<ArrowUpRight /></button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
