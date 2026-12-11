/**
 * Fold the "ae" ligature so the search index and the query agree.
 *
 * The site name is written "Nyaumæ", but most people type "nyaumae".
 * NFKC does not decompose "æ", so without this fold a query for "nyaumae"
 * never matches the indexed "nyaumæ".
 */
export function foldSearchLigatures(value: string): string {
  return value.replace(/æ/gi, 'ae');
}
