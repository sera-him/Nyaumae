export type QuickSearchGroup = 'all' | 'miia' | 'stories' | 'characters' | 'world' | 'games' | 'ai' | 'lab';

export const QUICK_SEARCH_GROUP_CATEGORIES: Record<Exclude<QuickSearchGroup, 'all'>, readonly string[]> = {
  miia: [],
  stories: ['故事'],
  characters: ['角色'],
  world: ['设定', '词典'],
  games: ['游戏', '棋子'],
  ai: ['技能'],
  lab: ['测评'],
};

export function matchesQuickSearchGroup(category: string, group: QuickSearchGroup, route?: string): boolean {
  if (group === 'all') return true;
  if (route) {
    if (/^\/miia(\/|\?|$)/.test(route)) return group === 'miia';
    if (/^\/(lab|math|nctb|ocr|okcomputer|codex)(\/|\?|$)/.test(route)) return group === 'lab';
    if (/^\/(chat|settings|api)(\/|\?|$)/.test(route)) return group === 'ai';
    if (route.startsWith('/characters')) return group === 'characters' || group === 'world';
    if (/^\/stories(\/|\?|$)/.test(route)) return group === 'stories';
    if (/^\/world(\/|\?|$)/.test(route)) return group === 'world';
    if (/^\/(playground|cat-mouse)(\/|\?|$)/.test(route)) return group === 'games';
  }
  return QUICK_SEARCH_GROUP_CATEGORIES[group].includes(category);
}
