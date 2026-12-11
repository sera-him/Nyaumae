/**
 * esbuild entry used by scripts/generate-static-pages.mjs.
 *
 * It re-exports the app's own routing/metadata logic plus the editorial data
 * needed to render crawlable HTML for every public page, so the build-time
 * exporter never duplicates route strings or content.
 */
export {
  exportRouteManifest as routeManifest,
  exportPlaygroundItems,
  exportAliasMap,
  exportProviderIds,
} from '../src/lib/routeManifest';
export { getPageMetadata } from '../src/components/RouteMetadata';
export { characterGuardData, storyGuardData } from '../src/lib/generated/routeGuardData.generated';

export { characters } from '../src/data/characters';
export { extraCharacters } from '../src/data/extraCharacters';
export { stories } from '../src/data/stories';
export { storyText } from '../src/data/storyText';

export {
  additionalCharacterAppearances,
  characterEditorial,
  miiaTextIndex,
  readingRoutes,
  siteAuthorNote,
  storyEditorial,
  worldConcepts,
} from '../src/data/contentGuide';

export { timelineEvents } from '../src/data/timeline';
export { organizations, zhihuaClasses } from '../src/data/organizations';
export { dictionary } from '../src/data/dictionary';
export { miiaTexts, miiaWish } from '../src/data/miiaTexts';
export { extraPoems, miiaStoryFragments, poems, primeFocus } from '../src/data/extraStories';
export { fsiiiRankings, heightWeightModel, modelNames, worldviewStats } from '../src/data/worldview';
export { mathFormulas } from '../src/data/fragments';
export { nationsZh, chinaPolicyZh } from '../src/data/pacificIslands.zh';
export { gameHintTexts } from '../src/data/gameHintTexts';
export { aboutBoundaries, aboutFacts, aboutFaqs, aboutSummary } from '../src/data/aboutPage';
export {
  hypothesis,
  worldviewNotes,
  citizenLevelSystem,
  aiEnergyNote,
  fairnessRulesNote,
  medicationAccessNote,
  meltdownFieldNote,
  muGuangPlan,
  miyaCircle,
  xinyuanLog,
  nyaumaeismPrinciples,
  destigmatizationNote,
} from '../src/data/worldSettings';
