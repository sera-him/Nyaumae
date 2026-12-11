import { readJsonStorage, writeJsonStorage } from '@/lib/browserStorage';

export type PlaygroundCategory = 'games' | 'scratch' | 'rules';

export interface PlaygroundSearchEntry {
  name: string;
  desc: string;
}

export interface LastOpenedPlayground {
  id: string;
  category: PlaygroundCategory;
  href: string;
  openedAt: number;
}

export const LAST_OPENED_PLAYGROUND_KEY = 'nyaumae:playground-last-opened:v1';

const CATEGORIES = new Set<PlaygroundCategory>(['games', 'scratch', 'rules']);
const ID_PATTERN = /^[a-z0-9-]+$/;

export function normalizeLastOpenedPlayground(value: unknown): LastOpenedPlayground | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const candidate = value as Partial<LastOpenedPlayground>;
  if (typeof candidate.id !== 'string' || !ID_PATTERN.test(candidate.id)) return null;
  if (typeof candidate.category !== 'string' || !CATEGORIES.has(candidate.category as PlaygroundCategory)) return null;
  const category = candidate.category as PlaygroundCategory;
  const expectedHref = `/playground/${category}/${candidate.id}`;
  if (candidate.href !== expectedHref) return null;
  if (typeof candidate.openedAt !== 'number' || !Number.isFinite(candidate.openedAt) || candidate.openedAt <= 0) return null;
  return { id: candidate.id, category, href: expectedHref, openedAt: candidate.openedAt };
}

export function readLastOpenedPlayground(): LastOpenedPlayground | null {
  return normalizeLastOpenedPlayground(readJsonStorage<unknown>(LAST_OPENED_PLAYGROUND_KEY, null).value);
}

export function rememberLastOpenedPlayground(id: string, category: PlaygroundCategory): LastOpenedPlayground {
  const entry: LastOpenedPlayground = {
    id,
    category,
    href: `/playground/${category}/${id}`,
    openedAt: Date.now(),
  };
  writeJsonStorage(LAST_OPENED_PLAYGROUND_KEY, entry);
  return entry;
}

/** Match every whitespace-separated token against the localized name or description. */
export function filterPlaygroundEntries<T extends PlaygroundSearchEntry>(entries: readonly T[], query: string): T[] {
  const tokens = query.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return [...entries];
  return entries.filter((entry) => {
    const haystack = `${entry.name}\n${entry.desc}`.toLocaleLowerCase();
    return tokens.every((token) => haystack.includes(token));
  });
}
