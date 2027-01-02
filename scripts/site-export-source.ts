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
  NAVIGATION_GROUPS,
  ROOT_DIRECTORY_ITEMS,
  isNavigationExcluded,
} from '../src/lib/routeManifest';
import { getPageMetadata as getCanonicalMetadata, characterGuardData as canonicalGuards } from './seo-route-source';
import { zeroChar } from '../src/data/characters';
// Static route keys are unique even when the canonical data has two zero IDs.
// This does not change either source ID, client route guard, or native panel.
const primaryZero = { id: zeroChar.id, name: zeroChar.name, bio: zeroChar.bio, ...(zeroChar.title ? { title: zeroChar.title } : {}) };
export const characterGuardData = canonicalGuards.flatMap(entry => entry.id === 'zero'
  ? [primaryZero, { ...entry, id: 'extra-zero' }]
  : [entry]);
if (characterGuardData.length !== canonicalGuards.length + 1 || new Set(characterGuardData.map(row => row.id)).size !== characterGuardData.length) throw Error('Static role archive identity mismatch');
export function getPageMetadata(pathname: string, search = '') {
  const meta = getCanonicalMetadata(pathname, search);
  return meta.canonicalPath === '/characters'
    ? { ...meta, description: meta.description.replace(`${canonicalGuards.length}份`, `${characterGuardData.length}份`) }
    : meta;
}
export { storyGuardData } from '../src/lib/generated/routeGuardData.generated';

export { characters, zeroChar } from '../src/data/characters';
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
