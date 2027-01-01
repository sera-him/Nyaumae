/**
 * esbuild entry used by scripts/generate-seo-files.mjs to reuse the app's own
 * routing/metadata logic in Node without duplicating route strings.
 */
export { exportRouteManifest as routeManifest } from '../src/lib/routeManifest';
import { getPageMetadata as getMetadata } from '../src/components/RouteMetadata';
import { characters } from '../src/data/characters';
import { extraCharacters } from '../src/data/extraCharacters';
import { characterGuardData as compactGuards } from '../src/lib/generated/routeGuardData.generated';

// Restore the full original metadata from the canonical source at build time.
// This module is never imported by the browser entry bundle.
const rows = [...characters, ...extraCharacters];
if (rows.length !== compactGuards.length) throw Error('Character guard/source count mismatch');
export const characterGuardData = compactGuards.map((entry, i) => {
  const row = rows[i];
  if (row.id !== entry.id || row.name !== entry.name) throw Error('Character guard/source identity mismatch');
  return { ...entry, bio: row.bio };
});
const bios = new Map(characterGuardData.map(row => [row.id, row.bio]));
export function getPageMetadata(pathname: string, search = '') {
  return getMetadata(pathname, search, id => bios.get(id));
}
