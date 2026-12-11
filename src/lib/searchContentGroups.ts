export type QuickSearchGroup = 'all' | 'stories' | 'characters' | 'world' | 'games';

export const QUICK_SEARCH_GROUP_CATEGORIES: Record<Exclude<QuickSearchGroup, 'all'>, readonly string[]> = {
  stories: ['故事'],
  characters: ['角色'],
  world: ['设定', '词典'],
  games: ['游戏', '棋子'],
};

export function matchesQuickSearchGroup(category: string, group: QuickSearchGroup): boolean {
  return group === 'all' || QUICK_SEARCH_GROUP_CATEGORIES[group].includes(category);
}
