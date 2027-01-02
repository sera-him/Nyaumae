import { characterGuardData } from './generated/routeGuardData.generated';

export type RouteDomain = 'root' | 'world' | 'characters' | 'stories' | 'miia' | 'math' | 'playground' | 'api' | 'chat' | 'settings' | 'codex' | 'analytics' | 'other';

export interface RouteInfo {
  canonical: string;
  domain: RouteDomain;
  kind: 'page' | 'section' | 'detail' | 'reader';
  label?: string;
}

export interface RouteDirectoryItem {
  label: string;
  to: string;
}

export interface RouteDirectoryGroup {
  id: 'miia' | 'world' | 'stories' | 'playground' | 'ai' | 'lab';
  labelEn: string;
  descriptionEn: string;
  root: string;
  /**
   * Target the top bar and the homepage directory open for this space. Defaults
   * to `root`; set it when a space opens on a section other than its root (the
   * world space opens on 世界设定, `/world` itself is only a bare alias).
   */
  landing?: string;
  label: string;
  caption: string;
  description: string;
  items: RouteDirectoryItem[];
}

// API remains a routable reference surface, but it is never part of the site's
// editorial navigation or the homepage directory. Keep this rule here so a
// future route/group cannot accidentally promote API back into either surface.
const NAVIGATION_EXCLUDED_DOMAINS: ReadonlySet<RouteDomain> = new Set(['api']);
const NAVIGATION_EXCLUDED_PREFIXES = ['/api'];

const canonicalRoutes: Record<string, RouteInfo> = {
  '/': { canonical: '/', domain: 'root', kind: 'page', label: '首页' },
  '/open-world': { canonical: '/open-world', domain: 'other', kind: 'page', label: '开放世界' },
  '/world/overview': { canonical: '/world/overview', domain: 'world', kind: 'section', label: '世界概览' },
  '/world/places': { canonical: '/world/places', domain: 'world', kind: 'section', label: '地点' },
  '/world/qet': { canonical: '/world/qet', domain: 'world', kind: 'section', label: 'QET选拔' },
  '/world/timeline': { canonical: '/world/timeline', domain: 'world', kind: 'section', label: '编年史' },
  '/world/organizations': { canonical: '/world/organizations', domain: 'world', kind: 'section', label: '组织机构' },
  '/world/settings': { canonical: '/world/settings', domain: 'world', kind: 'section', label: '世界设定' },
  '/world/dictionary': { canonical: '/world/dictionary', domain: 'world', kind: 'section', label: '词典与诗歌' },
  '/world/prime-focus': { canonical: '/world/prime-focus', domain: 'world', kind: 'section', label: '未来线' },
  '/world/pacific-islands': { canonical: '/world/pacific-islands', domain: 'world', kind: 'section', label: '西太平洋诸岛国' },
  '/characters': { canonical: '/characters', domain: 'characters', kind: 'section', label: '全部角色' },
  '/characters?group=mia-family': { canonical: '/characters?group=mia-family', domain: 'characters', kind: 'section', label: 'M/I/A 家族' },
  '/characters?group=zhehua': { canonical: '/characters?group=zhehua', domain: 'characters', kind: 'section', label: '哲华系' },
  '/characters?group=yin': { canonical: '/characters?group=yin', domain: 'characters', kind: 'section', label: '因派系' },
  '/characters?group=delansi': { canonical: '/characters?group=delansi', domain: 'characters', kind: 'section', label: '德澜思拓' },
  '/characters?group=grownup-country': { canonical: '/characters?group=grownup-country', domain: 'characters', kind: 'section', label: '大人国篇' },
  '/characters?group=other': { canonical: '/characters?group=other', domain: 'characters', kind: 'section', label: '其他' },
  '/stories': { canonical: '/stories', domain: 'stories', kind: 'page', label: '故事目录' },
  '/stories/mia-world': { canonical: '/stories/mia-world', domain: 'stories', kind: 'detail', label: "M/I/As' World" },
  '/stories/fox-penguin': { canonical: '/stories/fox-penguin', domain: 'stories', kind: 'detail', label: '狐狸与企鹅的彩虹泡泡海' },
  '/stories/zhenhai-refining': { canonical: '/stories/zhenhai-refining', domain: 'stories', kind: 'detail', label: '镇海炼化录' },
  '/stories/agi-land': { canonical: '/stories/agi-land', domain: 'stories', kind: 'detail', label: 'AGI 应许之地' },
  '/stories/star-child': { canonical: '/stories/star-child', domain: 'stories', kind: 'detail', label: '星尘之子' },
  '/stories/little-girl-in-giant-country': { canonical: '/stories/little-girl-in-giant-country', domain: 'stories', kind: 'detail', label: '大人国的小女孩' },
  '/stories/delan-succession': { canonical: '/stories/delan-succession', domain: 'stories', kind: 'detail', label: '德澜思拓继位事件' },
  '/miia/world': { canonical: '/miia/world', domain: 'miia', kind: 'section', label: '咪呀的世界' },
  '/miia/math': { canonical: '/miia/math', domain: 'miia', kind: 'section', label: '数学笔记' },
  '/miia/poems': { canonical: '/miia/poems', domain: 'miia', kind: 'section', label: '诗歌碎片' },
  '/math/fsiii': { canonical: '/math/fsiii', domain: 'math', kind: 'section', label: 'FSIII 排名' },
  '/math/fla': { canonical: '/math/fla', domain: 'math', kind: 'section', label: 'PEMS-L FLA' },
  '/math/height-weight': { canonical: '/math/height-weight', domain: 'math', kind: 'section', label: '身高体重模型' },
  '/playground/games': { canonical: '/playground/games', domain: 'playground', kind: 'section', label: '可玩游戏' },
  '/playground/games/cat-machine': { canonical: '/playground/games/cat-machine', domain: 'playground', kind: 'detail', label: '猫咪机' },
  '/playground/games/city-builder': { canonical: '/playground/games/city-builder', domain: 'playground', kind: 'detail', label: '建设城市' },
  '/playground/games/giant-catch': { canonical: '/playground/games/giant-catch', domain: 'playground', kind: 'detail', label: '大人国抓小人' },
  '/playground/scratch': { canonical: '/playground/scratch', domain: 'playground', kind: 'section', label: 'Scratch 小游戏' },
  '/api': { canonical: '/api', domain: 'api', kind: 'page', label: 'API 目录' },
  '/chat': { canonical: '/chat', domain: 'chat', kind: 'page', label: '星海甜梦舱' },
  '/chat/ocean': { canonical: '/chat/ocean', domain: 'chat', kind: 'page', label: '星海甜梦 · 海洋' },
  '/chat/sweetdream': { canonical: '/chat/sweetdream', domain: 'chat', kind: 'page', label: '甜梦小屋 · 粉色' },
  '/chat/aurora': { canonical: '/chat/aurora', domain: 'chat', kind: 'page', label: '极光星语 · 极光' },
  '/settings/ai': { canonical: '/settings/ai', domain: 'settings', kind: 'page', label: 'AI 设置' },
  '/codex': { canonical: '/codex', domain: 'codex', kind: 'page', label: '全站搜索' },
  '/nctb': { canonical: '/nctb', domain: 'math', kind: 'page', label: 'NCTB 认知实验室' },
  '/analytics': { canonical: '/analytics', domain: 'analytics', kind: 'page', label: '数据统计' },
  '/lab': { canonical: '/lab', domain: 'math', kind: 'page', label: '实验室' },
  '/characters/zero': { canonical: '/characters/zero', domain: 'characters', kind: 'detail', label: '零（主档案）' },
  '/characters/extra-zero': { canonical: '/characters/extra-zero', domain: 'characters', kind: 'detail', label: '零（补充档案）' },
  '/okcomputer': { canonical: '/okcomputer', domain: 'other', kind: 'page', label: '自我观察档案' },
  '/ocr': { canonical: '/ocr', domain: 'other', kind: 'page', label: '手写识别' },
  '/about': { canonical: '/about', domain: 'other', kind: 'page', label: '关于本站' },
};

function normalizePathname(pathname: string): string {
  const path = pathname.split(/[?#]/, 1)[0].replace(/\/+$/, '');
  return path || '/';
}

export function isNavigationExcluded(pathname: string): boolean {
  const normalized = normalizePathname(pathname);
  if (NAVIGATION_EXCLUDED_PREFIXES.some((prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`))) {
    return true;
  }
  const route = canonicalRoutes[normalized];
  return Boolean(route && NAVIGATION_EXCLUDED_DOMAINS.has(route.domain));
}

function directoryItems(paths: string[]): RouteDirectoryItem[] {
  return paths.filter((to) => !isNavigationExcluded(to)).map((to) => {
    const route = canonicalRoutes[to];
    if (!route?.label) throw new Error(`Directory route is missing from the canonical manifest: ${to}`);
    return { label: route.label, to };
  });
}

// One editorial navigation taxonomy; detailed catalogs live in their own hubs.
export const ROUTE_DIRECTORY_GROUPS: RouteDirectoryGroup[] = [
  { id: 'miia', root: '/miia', landing: '/miia/world', label: '咪呀', labelEn: 'Miia', caption: 'MIIA',
    description: '咪呀的独立空间：文本、数学与完整诗文档案', descriptionEn: 'Miia’s own space: texts, mathematics and the complete literary archive',
    items: directoryItems(['/miia/world', '/miia/math', '/miia/poems']) },
  { id: 'world', root: '/world', landing: '/world/overview', label: '世界', labelEn: 'World', caption: 'WORLD',
    description: '人物、地点、历史、组织和设定', descriptionEn: 'Characters, places, history, organizations and lore',
    items: directoryItems(['/world/overview', '/world/places', '/characters', '/world/pacific-islands', '/world/timeline', '/world/organizations', '/world/settings', '/world/dictionary', '/world/prime-focus', '/world/qet']) },
  { id: 'stories', root: '/stories', label: '阅读', labelEn: 'Read', caption: 'READING',
    description: '全部作品索引、短篇跨链和继续阅读', descriptionEn: 'All works, links to the short-work archive and reading progress',
    items: directoryItems(['/stories']) },
  { id: 'playground', root: '/playground', landing: '/playground/games', label: '游戏', labelEn: 'Games', caption: 'PLAY',
    description: '站内游戏和 Scratch 作品', descriptionEn: 'Browser games and Scratch projects',
    items: directoryItems(['/playground/games', '/playground/scratch']) },
  { id: 'ai', root: '/chat', label: 'AI', labelEn: 'AI', caption: 'AI',
    description: '对话、自研模型和模型设置', descriptionEn: 'Conversations, local models and model configuration',
    items: directoryItems(['/chat', '/settings/ai']) },
  { id: 'lab', root: '/lab', label: '实验室', labelEn: 'Lab', caption: 'LAB',
    description: '数学、认知实验、识别和词频工具', descriptionEn: 'Mathematics, cognition, recognition and word-frequency tools',
    items: directoryItems(['/lab', '/math/fsiii', '/math/fla', '/math/height-weight', '/nctb', '/ocr', '/codex', '/okcomputer']) },
];
export const NAVIGATION_GROUPS = ROUTE_DIRECTORY_GROUPS.filter(group => !isNavigationExcluded(group.root));

// Keep root utilities that have no editorial owner; owned entries stay in their group.
const ownedDirectoryTargets = new Set(NAVIGATION_GROUPS.flatMap(group => group.items.map(item => item.to)));
export const ROOT_DIRECTORY_ITEMS: RouteDirectoryItem[] = directoryItems(['/codex', '/settings/ai', '/analytics', '/about'])
  .filter(item => !ownedDirectoryTargets.has(item.to));

/** Map detail routes to the editorial hub without changing their IDs. */
export function navigationGroupFor(pathname: string): RouteDirectoryGroup | undefined {
  const p = normalizePathname(pathname);
  if (p === '/open-world' || p === '/analytics' || p === '/about' || p === '/') return undefined;
  const id = /^\/miia(\/|$)/.test(p) ? 'miia'
    : /^(\/world|\/characters)(\/|$)/.test(p) ? 'world'
    : /^\/stories(\/|$)/.test(p) ? 'stories'
    : /^(\/playground|\/cat-mouse|\/neural-clash)(\/|$)/.test(p) ? 'playground'
    : /^(\/chat|\/settings|\/api)(\/|$)/.test(p) ? 'ai'
    : /^(\/lab|\/math|\/nctb|\/ocr|\/codex|\/okcomputer|\/other)(\/|$)/.test(p) ? 'lab' : undefined;
  return NAVIGATION_GROUPS.find(group => group.id === id);
}

/** Old reading-page links to the one full short-work archive. These are all
 * original ExtraStories element IDs; unrelated page hashes are not redirected. */
const SHORT_ARCHIVE_ANCHORS = new Set([
  'extra-stories', 'extra-free-buffet-secret', 'extra-grandma-cat-dream',
  'extra-rocket-launch-hallucination', 'extra-app-store-nyau-mae',
]);
export function getStoryArchiveAnchor(hash: string): string | null {
  if (!hash.startsWith('#')) return null;
  try {
    const id = decodeURIComponent(hash.slice(1));
    return SHORT_ARCHIVE_ANCHORS.has(id) ? id : null;
  } catch {
    return null;
  }
}

const aliasMap: Record<string, string> = {
  '/world': '/world/overview',
  '/other': '/lab',
  '/miia': '/miia/world',
  '/math': '/math/fsiii',
  '/settings': '/settings/ai',
  '/playground': '/playground/games',
  '/sweetdream': '/chat/sweetdream',
  '/fsiii': '/math/fsiii',
  '/world/overload': '/world/settings',
  '/playground/combo-chess': '/playground/games/compound-chess',
  '/playground/cat-machine': '/playground/games/cat-machine',
  '/playground/box-duel': '/playground/games/box-battle',
  '/playground/super24': '/playground/games/super-24',
  '/playground/skill-ttt': '/playground/games/skill-tic-tac-toe',
  '/playground/hell-maze': '/playground/games/hell-maze-vi',
  '/playground/three-holes': '/playground/games/cunning-rabbit',
  '/playground/cat-mouse-mystery': '/cat-mouse',
  '/playground/fractal-war': '/playground/games/fractal-echo',
  '/playground/neural': '/playground/games/neural-clash',
  '/playground/neural-echo': '/playground/games/neural-echo',
  '/playground/quiz': '/playground/games/quiz',
  '/playground/problems': '/playground/games/quiz',
  '/playground/more': '/playground/scratch',
  '/playground/chess': '/playground/games/compound-chess',
  '/playground/space': '/playground/games/stellar',
};

const knownCharacterIds = new Set(characterGuardData.map((character) => character.id));
const providerLabels: Record<string, string> = {
  deepseek: 'DeepSeek',
  openai: 'OpenAI',
  claude: 'Anthropic Claude',
  gemini: 'Google Gemini',
  copilot: 'GitHub Copilot',
  glm: 'GLM（智谱）',
  mimo: 'MiMo',
  qwen: 'Qwen（通义千问）',
  moonshot: 'Moonshot（月之暗面）',
  baichuan: 'Baichuan（百川）',
  ernie: 'ERNIE（文心一言）',
  minimax: 'MiniMax',
  stepfun: 'StepFun（阶跃星辰）',
  coze: 'Coze（扣子）',
  groq: 'Groq',
  perplexity: 'Perplexity AI',
  opencode: 'OpenCode',
};
const knownProviderIds = new Set(Object.keys(providerLabels));

export interface PlaygroundItem {
  category: 'games' | 'scratch' | 'rules';
  label: string;
}

const playgroundItems: Record<string, PlaygroundItem> = {
  'cat-machine': { category: 'games', label: '猫咪机' },
  'city-builder': { category: 'games', label: '建设城市' },
  stellar: { category: 'games', label: '星际战线 Stellar' },
  'compound-chess': { category: 'games', label: '复合象棋' },
  'doomsday-chess': { category: 'games', label: '末日象棋：国王进化！' },
  'box-battle': { category: 'games', label: '箱子对决' },
  'super-24': { category: 'games', label: '超级24点' },
  'skill-tic-tac-toe': { category: 'games', label: '技能井字棋' },
  'hell-maze-vi': { category: 'games', label: '地狱迷宫·VI' },
  'cunning-rabbit': { category: 'games', label: '狡兔三窟' },
  quiz: { category: 'games', label: '题目' },
  'fractal-echo': { category: 'games', label: '递归回响' },
  'neural-echo': { category: 'games', label: '神经回响' },
  'neural-clash': { category: 'games', label: '神经交锋' },
  'cat-mouse': { category: 'games', label: '猫鼠迷踪' },
  'giant-catch': { category: 'games', label: '大人国抓小人' },
  'dont-touch-cat-2': { category: 'scratch', label: '别碰另一只猫和边缘2' },
  'knife-vs-archer': { category: 'scratch', label: 'Knife V.S Archer' },
  'royal-chess': { category: 'scratch', label: '皇家战棋' },
  'number-klotski': { category: 'scratch', label: '数字华容道' },
  'super-brain': { category: 'scratch', label: '最强大脑' },
  'red-vs-blue': { category: 'scratch', label: '红蓝之战（毒圈模式）' },
  'kitten-world-1': { category: 'scratch', label: '小猫闯天下1' },
  'welcome-to-1v1': { category: 'scratch', label: 'welcome to 1v1' },
  'cat-mouse-38': { category: 'scratch', label: '猫捉老鼠38' },
  'honeycomb-maze': { category: 'scratch', label: '蜂巢迷宫' },
  'reinforcement-simulator': { category: 'scratch', label: '强化模拟器' },
  'reach-finish': { category: 'games', label: '到达终点' },
  'femme-library': { category: 'games', label: '卷王女神的图书馆' },
};

const worldSections = new Set(['overview', 'places', 'qet', 'timeline', 'organizations', 'settings', 'dictionary', 'pacific-islands', 'prime-focus']);
const miiaSections = new Set(['world', 'math', 'poems']);
const mathSections = new Set(['fsiii', 'fla', 'height-weight']);
const characterFilters = new Set(['all', 'mia-family', 'zhehua', 'yin', 'delansi', 'grownup-country', 'other']);

export function isKnownWorldSection(s: string): boolean {
  return worldSections.has(s);
}

export function isKnownMiiaSection(s: string): boolean {
  return miiaSections.has(s);
}

export function isKnownMathSection(s: string): boolean {
  return mathSections.has(s);
}

export function isKnownCharacterFilter(s: string): boolean {
  return characterFilters.has(s);
}

export function isKnownCharacterId(id: string): boolean {
  return id === 'extra-zero' || id === 'extra:zero' || id === 'zero' || knownCharacterIds.has(id);
}

export function isKnownProviderId(id: string): boolean {
  return knownProviderIds.has(id);
}

export function getProviderLabel(id: string): string | null {
  return providerLabels[id] ?? null;
}

export function isKnownPlaygroundItem(id: string): boolean {
  return id in playgroundItems;
}

export function getPlaygroundItemCategory(id: string): 'games' | 'scratch' | 'rules' | null {
  return playgroundItems[id]?.category ?? null;
}

export function getPlaygroundItemLabel(id: string): string | null {
  return playgroundItems[id]?.label ?? null;
}

export function resolveAlias(pathname: string): string | null {
  return aliasMap[pathname] ?? null;
}

export function getCanonicalInfo(pathname: string): RouteInfo | null {
  return canonicalRoutes[pathname] ?? null;
}

export function exportRouteManifest(): Record<string, RouteInfo> {
  return { ...canonicalRoutes };
}

/** Used by the build-time site exporter to enumerate game/scratch detail pages. */
export function exportPlaygroundItems(): Record<string, PlaygroundItem> {
  return { ...playgroundItems };
}

/** Used by the build-time site exporter to emit legacy 301 redirects. */
export function exportAliasMap(): Record<string, string> {
  return { ...aliasMap };
}

/** Used by the build-time site exporter to enumerate /api/<provider> pages. */
export function exportProviderIds(): Array<{ id: string; label: string }> {
  return Object.entries(providerLabels).map(([id, label]) => ({ id, label }));
}
