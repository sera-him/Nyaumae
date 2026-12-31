import { useEffect, useMemo, useRef, useState } from 'react';
import { L } from '@/lib/translations/manual';
import { useLocale } from '@/hooks/useLocale';

import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  BookOpen, ExternalLink, Gamepad2, Globe2, Menu, Music2,
  MessageCircleMore, Search, Sigma, Sparkles, Compass, UserRound, VolumeX, X,
} from 'lucide-react';
import { Link, useLocation } from 'react-router';
import { useMusic } from '@/contexts/MusicContext';
import { isNavigationExcluded, NAVIGATION_GROUPS, navigationGroupFor } from '@/lib/routeManifest';

interface NavigationProps {
  onSearchClick: () => void;
  onSearchIntent: () => void;
}

interface PrimaryItem {
  label: string;
  to: string;
  icon: React.ElementType;
  paths?: string[];
  /** Directory-panel description, surfaced as a tooltip/accessible name. */
  description?: string;
}

const groupIconMap: Record<(typeof NAVIGATION_GROUPS)[number]['id'], React.ElementType> = {
  miia: Sparkles, world: Globe2, stories: BookOpen, playground: Gamepad2, ai: MessageCircleMore, lab: Sigma,
};

const navigationGroups = NAVIGATION_GROUPS
  .map((group) => ({
    ...group,
    items: group.items.filter((item) => !isNavigationExcluded(item.to)),
  }))
  .filter((group) => !isNavigationExcluded(group.root) && group.items.length > 0);

const navigationGroupCount = navigationGroups.length;
// Derived from the live directory so adding/removing a route never leaves the
// advertised entry count stale.

function routeIsActive(pathname: string, to: string, paths?: string[]) {
  const candidates = paths ?? [to.split('?')[0].split('#')[0]];
  return candidates.some((path) => path === '/' ? pathname === '/' : pathname === path || pathname.startsWith(`${path}/`));
}

export default function Navigation({ onSearchClick, onSearchIntent }: NavigationProps) {
  const locale = useLocale();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(() => new Set(['miia']));
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const menuPanelRef = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const { isPlaying, isMuted, toggleMusic } = useMusic();
  const musicOn = isPlaying && !isMuted;
  const prefersReducedMotion = useReducedMotion();
  // Rebuild the top-bar entries on every locale change so the eight primary
  // shortcuts re-translate immediately instead of waiting for a page reload.
  const primaryItems = useMemo<PrimaryItem[]>(() => navigationGroups.map((group) => ({
    label: locale === 'en' ? group.labelEn : group.label,
    to: group.landing ?? group.root,
    icon: groupIconMap[group.id],
    paths: [group.root, ...group.items.map((item) => item.to)],
    description: locale === 'en' ? group.descriptionEn : group.description,
  })), [locale]);
  const activeGroup = navigationGroupFor(location.pathname);
  const activeArea = activeGroup ? (locale === 'en' ? activeGroup.labelEn : activeGroup.label) : L('主页');

  useEffect(() => {
    let frame = 0;
    const updateScrolled = () => {
      frame = 0;
      setScrolled(window.scrollY > 24);
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(updateScrolled);
    };
    updateScrolled();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  const closeMenu = () => {
    setMenuOpen(false);
    window.requestAnimationFrame(() => menuButtonRef.current?.focus());
  };

  useEffect(() => {
    const closeFrame = window.requestAnimationFrame(() => {
      if (menuOpen) closeMenu();
    });
    return () => window.cancelAnimationFrame(closeFrame);
    // The route effect intentionally only reacts to navigation changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!menuOpen) return;
    const panel = menuPanelRef.current;
    const focusableSelector = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';
    const focusable = () => Array.from(panel?.querySelectorAll<HTMLElement>(focusableSelector) ?? []);
    const focusFrame = window.requestAnimationFrame(() => focusable()[0]?.focus());
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); closeMenu(); return; }
      if (event.key !== 'Tab') return;
      const items = focusable();
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => { window.cancelAnimationFrame(focusFrame); document.removeEventListener('keydown', onKeyDown); };
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previousOverflow; };
  }, [menuOpen]);

  const toggleGroup = (id: string) => setExpandedGroups((current) => {
    const next = new Set(current);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });

  return (
    <>
      <motion.nav initial={{ y: -80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={prefersReducedMotion ? { duration: 0 } : { duration: .3, ease: [0.22, 1, 0.36, 1] }} className={`aurora-nav aurora-site-navigation ${scrolled || menuOpen ? 'aurora-nav-scrolled' : ''} ${menuOpen ? 'aurora-nav-open' : ''}`} aria-label={L("全站导航")} data-active-area={activeArea} data-motion-loop data-motion-kind="ambient">
        <div className="aurora-nav-inner">
          <Link to="/" className="aurora-brand" aria-label={L("Neural Connection 主页")}><span className="aurora-brand-mark"><BookOpen /></span><span className="aurora-brand-copy"><strong>NEURAL CONNECTION</strong><small>ACTIVE SPACE / {activeArea}</small></span></Link>
          <div className="aurora-primary-links" aria-label={L(`${navigationGroupCount}个空间导航`)}>
            {primaryItems.map(({ label, to, icon: Icon, description }) => { const isActive = activeGroup?.root === navigationGroupFor(to)?.root && !!activeGroup; return <Link key={to} to={to} className={isActive ? 'is-active' : ''} aria-current={isActive ? 'page' : undefined} title={description ? `${label} · ${description}` : undefined} aria-label={description ? `${label}：${description}` : undefined}><Icon /><span>{label}</span>{isActive && <motion.span className="aurora-nav-active-indicator" layoutId="aurora-nav-active-indicator" transition={{ type: 'spring', stiffness: 420, damping: 34 }} aria-hidden="true" />}</Link>; })}
          </div>
          <div className="aurora-nav-actions">
            <Link to="/open-world" className="aurora-world-enter" aria-label={locale === 'en' ? 'Enter open world' : '进入开放世界'}><Compass /><span>{locale === 'en' ? 'Open world' : '开放世界'}</span></Link>
            <button type="button" onClick={onSearchClick} onPointerEnter={onSearchIntent} onFocus={onSearchIntent} className="aurora-nav-search" data-motion-ripple="true" aria-label={L("搜索全站")}><Search /><span>{L("搜索")}</span><kbd>/</kbd></button>
            <Link to="/settings/ai" className="aurora-icon-button" aria-label={L("设置")} title={L("设置")}><UserRound /></Link>
            <button ref={menuButtonRef} type="button" onClick={() => setMenuOpen((open) => !open)} className={`aurora-menu-button ${menuOpen ? 'is-active' : ''}`} data-motion-ripple="true" aria-label={menuOpen ? L('关闭全站导航') : L('打开全站导航')} aria-expanded={menuOpen} aria-controls="aurora-navigation-panel" aria-haspopup="dialog"><span>{menuOpen ? L('关闭') : L('导航')}</span>{menuOpen ? <X /> : <Menu />}</button>
          </div>
        </div>
      </motion.nav>

      <AnimatePresence>
        {menuOpen && <motion.div className="aurora-menu-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={prefersReducedMotion ? { duration: 0 } : { duration: .18 }} onClick={(event) => { if (event.target === event.currentTarget) closeMenu(); }}>
          <motion.div id="aurora-navigation-panel" ref={menuPanelRef} role="dialog" aria-modal="true" aria-label={L("全站内容目录")} className="aurora-menu-shell" data-motion-loop data-motion-kind="ambient" initial={{ opacity: 0, y: -18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={prefersReducedMotion ? { duration: 0 } : { duration: .24, ease: [0.22, 1, 0.36, 1] }}>
            <div className="aurora-menu-heading"><div><span>NEURAL CONNECTION / {navigationGroupCount} AREAS</span><h2>{locale === 'en' ? 'Explore Nyaumæ' : '探索站点'}</h2></div><p>{locale === 'en' ? 'Miia, world, reading, games, AI and experiments.' : '咪呀、世界、阅读、游戏、AI 与实验室。' }</p></div>
            <div className="aurora-menu-grid">
              {navigationGroups.map(({ id, label, labelEn, caption, description, descriptionEn, items }, groupIndex) => { const Icon = groupIconMap[id]; const expanded = expandedGroups.has(id); return <section key={id} className={`aurora-menu-group ${expanded ? 'is-expanded' : ''}`}><button type="button" className="aurora-menu-group-header" onClick={() => toggleGroup(id)} aria-expanded={expanded}><span className="aurora-menu-index">{String(groupIndex + 1).padStart(2, '0')}</span><Icon /><span className="aurora-menu-group-copy"><strong>{locale === 'en' ? labelEn : label}</strong><small>{caption}</small><em>{locale === 'en' ? descriptionEn : description}</em></span><span className="aurora-menu-group-chevron" aria-hidden="true">{expanded ? '−' : '+'}</span></button><div className="aurora-menu-links">{items.map((item) => { const isActive = routeIsActive(location.pathname, item.to); return <Link key={item.to} to={item.to} className={isActive ? 'is-active' : ''} aria-current={isActive ? 'page' : undefined}><span>{L(item.label)}</span><span aria-hidden="true">↗</span></Link>; })}</div></section>; })}
            </div>
            <div className="aurora-menu-system"><div><span>SITE CONTROL</span><strong>{L("站点偏好")}</strong></div><div className="aurora-menu-system-links"><Link to="/open-world"><Compass /><span>{locale === 'en' ? 'Enter open world' : '进入开放世界'}</span></Link><Link to="/analytics"><UserRound /><span>{locale === 'en' ? 'My data' : '我的数据'}</span></Link><Link to="/settings/ai"><UserRound /><span>{L('设置')}</span></Link><button type="button" onClick={toggleMusic}>{musicOn ? <Music2 /> : <VolumeX />}<span>{musicOn ? L('关闭声音') : L('打开声音')}</span></button></div></div>
            <div className="aurora-menu-footer"><a href="https://space.bilibili.com/396073700" target="_blank" rel="noopener noreferrer">nyaumæ <ExternalLink /></a></div>
          </motion.div>
        </motion.div>}
      </AnimatePresence>
    </>
  );
}
