import InformationBreadcrumbs from '@/components/InformationBreadcrumbs';
import { lazy, Suspense, useState, useEffect, useCallback, useLayoutEffect, useRef } from 'react';
import { MotionConfig, motion } from 'framer-motion';
import { useLocation, useNavigate, useNavigationType } from 'react-router';
import Navigation from '@/sections/Navigation';
import Footer from '@/sections/Footer';
import { MusicProvider } from '@/contexts/MusicContext';
import { OverloadProvider } from '@/contexts/OverloadContext';
import PageState from '@/components/PageState';
import SiteAids from '@/components/SiteAids';
import SiteMotionController from '@/components/SiteMotionController';
import RouteMetadata from '@/components/RouteMetadata';
import ResilienceNotices from '@/components/ResilienceNotices';
import AppRoutes from '@/routes';
import { resolveSiteTheme, normalizePathname } from '@/lib/visualTheme';
import { loadSearchData } from '@/lib/searchDataLoader';
import { preloadRoute, scheduleRouteHierarchyPreload } from '@/lib/routePreload';
import { recordLastViewed } from '@/lib/lastViewed';
import { finishPageView, startPageView, type ActivePageView } from '@/lib/analytics';
import { SearchSessionProvider } from '@/contexts/SearchSessionContext';
import { readJsonStorage, writeJsonStorage } from '@/lib/browserStorage';
import { useLocale } from '@/hooks/useLocale';

const SCROLL_STORAGE_KEY = 'kimi:scrollPositions';

// 沉浸式/无页脚布局的路径。线上 Cloudflare Pages 会给预渲染目录补尾斜杠
// （/chat/ocean → /chat/ocean/），所以比对前必须走 normalizePathname。
const THEMED_CHAT_PATHS = new Set(['/chat/ocean', '/chat/sweetdream', '/chat/aurora']);
const SearchModal = lazy(() => import('@/components/SearchModal'));
const loadSearchModal = () => import('@/components/SearchModal');

interface ScrollPosition {
  scrollX: number;
  scrollY: number;
}

function getScrollPositions(): Record<string, ScrollPosition> {
  return readJsonStorage<Record<string, ScrollPosition>>(SCROLL_STORAGE_KEY, {}, { area: 'session' }).value;
}

function saveScrollPosition(key: string, pos: ScrollPosition): void {
  const all = getScrollPositions();
  all[key] = pos;
  const keys = Object.keys(all);
  if (keys.length > 100) {
    keys.slice(0, keys.length - 100).forEach((staleKey) => delete all[staleKey]);
  }
  writeJsonStorage(SCROLL_STORAGE_KEY, all, 'session');
}

function getSavedScrollPosition(key: string): ScrollPosition | null {
  const all = getScrollPositions();
  return all[key] ?? null;
}

function App() {
  // Locale lives outside React state, but parts of the tree localise while
  // rendering (see semanticHighlight). Subscribing at the root makes one
  // re-render cascade through every section on a language switch.
  useLocale();
  const [searchOpen, setSearchOpen] = useState(false);
  // Keep the modal mounted after its first use so AnimatePresence can finish
  // the closing transition, without paying for its code on the initial route.
  const [searchMounted, setSearchMounted] = useState(false);
  const activePageViewRef = useRef<ActivePageView | null>(null);
  const location = useLocation();
  const previousLocationRef = useRef({ pathname: location.pathname, search: location.search });
  const navigate = useNavigate();
  const navigationType = useNavigationType();
  const siteTheme = resolveSiteTheme(location.pathname);
  const routeScrollKey = `route:${location.pathname}${location.search}`;
  const historyScrollKey = `history:${location.key}`;
  const normalizedPathname = normalizePathname(location.pathname);
  const immersive = normalizedPathname === '/neural-clash' || normalizedPathname === '/open-world';
  const isThemedChatRoute = THEMED_CHAT_PATHS.has(normalizedPathname);

  const handleSearchIntent = useCallback(() => {
    void Promise.all([loadSearchData(), loadSearchModal()]).catch(() => {
      // Opening the search remains the user-visible retry path.
    });
  }, []);
  const handleSearchOpen = useCallback(() => {
    handleSearchIntent();
    setSearchMounted(true);
    setSearchOpen(true);
  }, [handleSearchIntent]);
  const handleSearchClose = useCallback(() => setSearchOpen(false), []);

  useEffect(() => {
    window.history.scrollRestoration = 'manual';
    const open = () => handleSearchOpen();
    window.addEventListener('nc:open-search', open);
    return () => window.removeEventListener('nc:open-search', open);
  }, [handleSearchOpen]);

  useEffect(() => {
    // Keep the selected tab discoverable after a route change on narrow screens.
    // Scrolling the tab strip itself avoids moving the document viewport.
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    requestAnimationFrame(() => {
      document.querySelectorAll<HTMLElement>('.aurora-tabs .aurora-tab-active, .aurora-tabs [aria-selected="true"]').forEach((tab) => {
        const strip = tab.parentElement;
        if (!strip || strip.scrollWidth <= strip.clientWidth) return;
        const left = tab.offsetLeft - (strip.clientWidth - tab.offsetWidth) / 2;
        strip.scrollTo({
          left: Math.max(0, Math.min(left, strip.scrollWidth - strip.clientWidth)),
          behavior: reduceMotion ? 'auto' : 'smooth',
        });
      });
    });
  }, [location.pathname]);

  useEffect(() => {
    recordLastViewed(location.pathname);
  }, [location.pathname]);

  useEffect(() => {
    const view = startPageView(location.pathname);
    activePageViewRef.current = view;

    const finishActiveView = () => {
      if (activePageViewRef.current !== view) return;
      finishPageView(view);
      activePageViewRef.current = null;
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        finishActiveView();
      } else if (!activePageViewRef.current) {
        activePageViewRef.current = startPageView(location.pathname);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', finishActiveView);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', finishActiveView);
      finishActiveView();
    };
  }, [location.pathname]);

  // 全站搜索只用 `/` 打开（SiteAids 派发 nc:open-search），Ctrl+K 已让给对话页的新建对话。

  useEffect(() => {
    // The playground list is intentionally metadata-only. Search data (which
    // also contains game rules and puzzle text) can wait for an explicit
    // search gesture or for a non-game route's idle window.
    const tailTasks = location.pathname.startsWith('/playground') || normalizedPathname === '/open-world'
      ? []
      : [loadSearchData];
    return scheduleRouteHierarchyPreload(location.pathname, tailTasks);
  }, [location.pathname, normalizedPathname]);

  useEffect(() => {
    // Legacy HashRouter anchors (href="#/...") may still appear inside rendered
    // content. Route them through the router now that URLs are clean paths.
    const routeLegacyHashLink = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return;
      const anchor = event.target.closest<HTMLAnchorElement>('a[href]');
      if (!anchor || anchor.target === '_blank' || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const href = anchor.getAttribute('href');
      if (!href?.startsWith('#/')) return;
      event.preventDefault();
      navigate(href.slice(1));
    };

    document.addEventListener('click', routeLegacyHashLink);
    return () => document.removeEventListener('click', routeLegacyHashLink);
  }, [navigate]);

  useEffect(() => {
    const preloadLinkTarget = (event: Event) => {
      if (!(event.target instanceof Element)) return;
      const anchor = event.target.closest<HTMLAnchorElement>('a[href]');
      if (!anchor || anchor.target === '_blank') return;
      const href = anchor.getAttribute('href');
      if (!href) return;
      // Router links render as normal paths ("/world"); legacy hash links
      // ("#/world") take the same loader after stripping the "#".
      const target = href.startsWith('#/') ? href.slice(1) : href;
      if (!target.startsWith('/') || target.startsWith('//')) return;
      void preloadRoute(target).catch(() => {
        // Navigation itself owns user-visible loading and recovery.
      });
    };

    document.addEventListener('pointerover', preloadLinkTarget, { passive: true });
    document.addEventListener('focusin', preloadLinkTarget);
    return () => {
      document.removeEventListener('pointerover', preloadLinkTarget);
      document.removeEventListener('focusin', preloadLinkTarget);
    };
  }, []);

  useEffect(() => {
    const handleBeforeUnload = () => {
      const position = { scrollX: window.scrollX, scrollY: window.scrollY };
      saveScrollPosition(historyScrollKey, position);
      saveScrollPosition(routeScrollKey, position);
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [historyScrollKey, routeScrollKey]);

  useEffect(() => {
    const persistPosition = () => {
      const position = { scrollX: window.scrollX, scrollY: window.scrollY };
      saveScrollPosition(historyScrollKey, position);
      saveScrollPosition(routeScrollKey, position);
    };
    let frame = 0;
    let lastPersistedAt = 0;
    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const now = performance.now();
        // sessionStorage is synchronous; avoid serialising the position map on
        // every animation frame during a smooth scroll.
        if (now - lastPersistedAt < 140) return;
        lastPersistedAt = now;
        persistPosition();
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (frame) window.cancelAnimationFrame(frame);
      // Preserve the final position when navigating between routes.
      persistPosition();
    };
  }, [historyScrollKey, routeScrollKey]);

  useLayoutEffect(() => {
    const previousLocation = previousLocationRef.current;
    const isQueryOnlyPush = navigationType === 'PUSH'
      && previousLocation.pathname === location.pathname
      && previousLocation.search !== location.search;
    previousLocationRef.current = { pathname: location.pathname, search: location.search };
    const saved = navigationType === 'POP'
      ? getSavedScrollPosition(historyScrollKey) ?? getSavedScrollPosition(routeScrollKey)
      : null;
    const frame = requestAnimationFrame(() => {
      if (saved) {
        window.scrollTo(saved.scrollX, saved.scrollY);
      } else if (navigationType === 'PUSH' && !isQueryOnlyPush) {
        // Only a genuinely new page returns to the top. Filter/search query
        // updates and REPLACE navigation keep the visitor's reading position.
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [historyScrollKey, location.pathname, location.search, navigationType, routeScrollKey]);

  return (
    <MotionConfig reducedMotion="user">
      {!immersive && <SiteAids />}
      <SiteMotionController />
      <RouteMetadata />
      <MusicProvider>
        <SearchSessionProvider>
          <OverloadProvider>
          <div
            className="aurora-app-shell site-theme-shell min-h-screen bg-nc-bg text-nc-text antialiased selection:bg-nc-violet/30 selection:text-nc-text"
            data-site-theme={siteTheme}
          >
            <div className="aurora-app-atmosphere" data-motion-loop data-motion-kind="ambient" aria-hidden="true" />
            {!immersive && <Navigation onSearchClick={handleSearchOpen} onSearchIntent={handleSearchIntent} />}
            <main id="main" tabIndex={-1} className={`aurora-site-main relative z-[1]${isThemedChatRoute ? ' aurora-site-main--chat' : ''}`}>
              {!immersive && !isThemedChatRoute && <InformationBreadcrumbs />}
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
              >
                <AppRoutes />
              </motion.div>
            </main>
            {!immersive && !isThemedChatRoute && <Footer />}
            {!immersive && searchMounted && <div className="aurora-search-host">
              <Suspense fallback={<div className="site-search-overlay fixed inset-0 z-[60] grid place-items-center bg-nc-bg/80 px-4"><PageState kind="loading" compact /></div>}>
                <SearchModal isOpen={searchOpen} onClose={handleSearchClose} />
              </Suspense>
            </div>}
            <ResilienceNotices />
          </div>
          </OverloadProvider>
        </SearchSessionProvider>
      </MusicProvider>
    </MotionConfig>
  );
}

export default App;
