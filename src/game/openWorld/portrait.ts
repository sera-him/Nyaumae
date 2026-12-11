import { getCharacterImageLocal } from '@/data/characterImages';

/**
 * Portraits must be requested from `/optimized/`: `prepare-sites` prunes every
 * original that has optimized variants, so `/characters/<id>.jpg` is a 404 on
 * the deployed site even though the file exists in `public/`.
 *
 * Returns the optimized variant first and the original as a fallback.
 */
export function portraitCandidates(id: string): string[] {
  const local = getCharacterImageLocal(id);
  if (!local) return [];
  const base = local.replace(/^\//, '').replace(/\.[a-z0-9]+$/i, '');
  return [`/optimized/${base}-640.webp`, local];
}
