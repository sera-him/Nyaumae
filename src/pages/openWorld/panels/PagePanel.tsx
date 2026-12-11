import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import type { PageId } from '@/game/openWorld/types';

type AnyPanel = LazyExoticComponent<ComponentType<Record<string, unknown>>>;

const MathModelsEmbedded = lazy(() => import('@/pages/MathModelsPage'));

const PAGES: Partial<Record<PageId, AnyPanel>> = {
  'world-settings': lazy(() => import('@/sections/WorldSettings')),
  'world-overview': lazy(() => import('@/sections/WorldOverview')),
  'world-qet': lazy(() => import('@/sections/QETSection')),
  'world-timeline': lazy(() => import('@/sections/Timeline')),
  'world-organizations': lazy(() => import('@/sections/Organizations')),
  'world-dictionary': lazy(() => import('@/sections/Dictionary')),
  'world-prime-focus': lazy(() => import('@/sections/PrimeFocus')),
  'world-pacific': lazy(() => import('@/sections/PacificIslands')),
  'miia-math': lazy(() => import('@/sections/MiiaMathNotes')),
  'miia-poems': lazy(() => import('@/sections/ExtraStories')),
  'math-fla': lazy(() => import('@/sections/FLAModel')),
  'math-height-weight': lazy(() => import('@/sections/HeightWeightChart')),
  'math-nctb': lazy(() => import('@/pages/NctbPage')),
  'characters-network': lazy(() => import('@/sections/CharacterNetwork')),
  'ai-settings': lazy(() => import('@/pages/AISettingsPage')),
  'other-codex': lazy(() => import('@/pages/CodexPage')),
  'other-analytics': lazy(() => import('@/pages/DataStatsPage')),
  'other-okcomputer': lazy(() => import('@/pages/OKComputer')),
  'other-about': lazy(() => import('@/pages/AboutPage')),
};

export default function PagePanel({ page }: { page: PageId }) {
  if (page === 'math-fsiii') return <MathModelsEmbedded embeddedSection="fsiii" />;
  const Component = PAGES[page];
  if (!Component) return null;
  return <Component />;
}
