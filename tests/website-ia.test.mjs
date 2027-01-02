import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fullSearchIndex, fullSearchIndexEn, fullTextSearch } from '../src/data/fullSearchIndex.ts';
import { frequencyCorpusZh, frequencyCorpusEn } from '../src/data/generated/frequencyCorpus.ts';
import { NAVIGATION_GROUPS, ROOT_DIRECTORY_ITEMS, navigationGroupFor, resolveAlias, getCanonicalInfo, isKnownCharacterId, getStoryArchiveAnchor, exportRouteManifest, exportPlaygroundItems, isNavigationExcluded } from '../src/lib/routeManifest.ts';
import { GAME_CATALOG } from '../src/content/games.ts';
import { storyGuardData } from '../src/lib/generated/routeGuardData.generated.ts';
import { matchesQuickSearchGroup } from '../src/lib/searchContentGroups.ts';
import { validateSave } from '../src/game/openWorld/storage.ts';

test('six editorial hubs and one independent world route', () => {
  assert.deepEqual(NAVIGATION_GROUPS.map(g=>g.id), ['miia','world','stories','playground','ai','lab']);
  assert.ok(NAVIGATION_GROUPS.every(g=>g.items.every(i=>i.to !== '/open-world')));
  assert.equal(navigationGroupFor('/stories/little-girl-in-giant-country/parts/1/chapters/1').id,'stories');
  assert.equal(navigationGroupFor('/characters/extra-zero').id,'world');
  assert.equal(navigationGroupFor('/playground/games/compound-chess').id,'playground');
  assert.equal(navigationGroupFor('/chat/ocean').id,'ai');
  assert.equal(navigationGroupFor('/nctb').id,'lab');
  assert.equal(navigationGroupFor('/miia/math').id,'miia');
  assert.equal(navigationGroupFor('/open-world'),undefined);
  assert.match(readFileSync('src/pages/WorldPage.tsx','utf8'), /<NavLink to="\/open-world" className="aurora-hero-signal min-h-11"/);
  assert.equal(resolveAlias('/other'),'/lab');
  assert.equal(resolveAlias('/world'),'/world/overview');
  assert.equal(resolveAlias('/playground/chess'),'/playground/games/compound-chess');
});
test('both zero archive view routes are retained, and search can reach each', () => {
  assert.ok(isKnownCharacterId('zero'));
  assert.ok(isKnownCharacterId('extra-zero'));
  for(const file of ['src/components/SearchModal.tsx','src/pages/CodexPage.tsx']) {
    assert.match(readFileSync(file,'utf8'), /extra_char_zero.*?characters\/extra-zero/);
  }
  assert.equal(matchesQuickSearchGroup('测评','lab','/nctb'),true);
  assert.equal(matchesQuickSearchGroup('页面','ai','/chat'),true);
});
test('legacy save is still accepted without changing the storage schema', () => {
  const prior={version:3,playerX:2,playerZ:15,yaw:.33,stardust:17,visited:[]};
  const restored=validateSave(prior);
  assert.equal(restored.version,5);
  assert.equal(restored.stardust,17);
  assert.equal(restored.playerX,2);
  assert.equal(restored.playerZ,15);
});
test('legacy verification title retains its launch and city journey', () => {
  const source=readFileSync('src/pages/OpenWorld.tsx','utf8');
  const title=source.slice(source.indexOf('phase === \'title\' && ('),source.indexOf('className="ow-hud"'));
  assert.doesNotMatch(title,/data-donghai\s+className/);
  assert.match(title,/continueSaved/);
  assert.match(source,/data-donghai className/);
  assert.match(source,/onPortConnection=.*wg2a-0090/);
});

test('Miia owns all three archive tabs; the reading index never embeds duplicate short-work bodies', () => {
  const stories = readFileSync('src/pages/StoriesPage.tsx','utf8');
  const miia = readFileSync('src/pages/MiiaSpace.tsx','utf8');
  const portal = readFileSync('src/pages/Portal.tsx','utf8');
  assert.doesNotMatch(stories, /<ExtraStories\s*\/>/);
  assert.match(stories, /to="\/miia\/poems"/);
  assert.match(miia, /key: 'poems'.*component: ExtraStories/);
  assert.match(miia, /key: 'math'.*component: MiiaMathNotes/);
  assert.match(miia, /key: 'world'.*component: MiiaWorld/);
  assert.match(portal, /NAVIGATION_GROUPS\.map\(group/);
  assert.deepEqual(NAVIGATION_GROUPS.map(g => g.landing ?? g.root), ['/miia/world','/world/overview','/stories','/playground/games','/chat','/lab']);
  assert.equal(matchesQuickSearchGroup('页面','miia','/miia/math'),true);
  assert.equal(matchesQuickSearchGroup('故事','miia','/miia/poems'),true);
});
test('all five original short archive hashes keep exact compatibility', () => {
  for (const id of ['extra-stories','extra-free-buffet-secret','extra-grandma-cat-dream','extra-rocket-launch-hallucination','extra-app-store-nyau-mae']) assert.equal(getStoryArchiveAnchor('#'+id),id);
  for (const hash of ['', '#stories-fragments-title','#new-reader-guide-title','#unrelated','#%broken']) assert.equal(getStoryArchiveAnchor(hash),null);
  const reading = readFileSync('src/pages/StoriesPage.tsx','utf8');
  assert.match(reading,/Navigate replace to=\{\{ pathname: '\/miia\/poems', search: location.search, hash:/);
});


test('NCTB canonical article outranks source prose; generated records preserve real links and reference-only status', () => {
  for (const [locale, index, corpus] of [['zh-CN', fullSearchIndex, frequencyCorpusZh], ['en', fullSearchIndexEn, frequencyCorpusEn]]) {
    const first = fullTextSearch('NCTB', locale)[0].item;
    assert.equal(first.id, 'nctb-hero'); assert.equal(first.href, '/nctb');
    const source = index.filter(x=>x.id.startsWith('corpus_'));
    const internalId = 'corpus_pages/ApiDocs.tsx';
    const internalRoute = href => /^\/api(?:[/?#]|$)/.test(href);
    const visibleCorpus = corpus.filter(doc => doc.id !== internalId);
    assert.equal(corpus.length - visibleCorpus.length, 1);
    assert.equal(source.length, visibleCorpus.length);
    assert.ok(!index.some(item => internalRoute(item.href)));
    assert.ok(!fullTextSearch(locale === 'en' ? 'API reference' : 'API参考', locale).some(({item}) => internalRoute(item.href)));
    for (const doc of visibleCorpus) { const result = source.find(x=>x.id===doc.id); assert.ok(result); assert.equal(result.content,doc.content); assert.deepEqual(result.frequencySegments,doc.segments); }
    for (const id of ['corpus_nctb/indices.ts','corpus_pages/NctbPage.tsx','corpus_nctb/ReportCard.tsx']) assert.equal(index.find(x=>x.id===id).href,'/nctb');
    assert.equal(index.find(x=>x.id==='corpus_components/ui/button.tsx')?.href ?? '#','#');
    assert.ok(!source.some(x=>x.id.includes('giantCatch/practice')));
  }
  assert.equal(fullSearchIndex.find(x=>x.id==='extra-free-buffet-secret').href,'/miia/poems#extra-free-buffet-secret');
  for (const file of ['src/components/SearchModal.tsx','src/pages/CodexPage.tsx']) { const text=readFileSync(file,'utf8'); assert.match(text,/if \(item.href === '#'\) return;/); assert.match(text,/disabled=\{item.href === '#'\}/); }
});

import { runInNewContext } from 'node:vm';
import { normalizePathname } from '../src/lib/visualTheme.ts';

test('immersive world does not idle-fetch the site index; explicit search and normal routes still do', () => {
  const source = readFileSync('src/App.tsx', 'utf8');
  const expr = source.match(/const tailTasks = ([^;]+);\s*return scheduleRouteHierarchyPreload\(location\.pathname, tailTasks\);/);
  assert.ok(expr);
  const tasks = (pathname) => Array.from(runInNewContext(expr[1], {
    location: { pathname }, normalizedPathname: normalizePathname(pathname), loadSearchData: 'search',
  }));
  for (const path of ['/open-world', '/open-world/', '/playground', '/playground/chess']) assert.deepEqual(tasks(path), []);
  for (const path of ['/', '/world', '/stories', '/open-world-other']) assert.deepEqual(tasks(path), ['search']);
  assert.match(source, /const handleSearchIntent = useCallback\(\(\) => \{\s*void Promise\.all\(\[loadSearchData\(\), loadSearchModal\(\)\]\)/);
});

test('one canonical directory owner, no duplicate drawer tools, and lab links stay within Lab', () => {
  const canonical = (to) => getCanonicalInfo(to)?.canonical ?? resolveAlias(to) ?? to;
  const grouped = NAVIGATION_GROUPS.flatMap(group => group.items.map(item => ({
    to: canonical(item.to), label: item.label.trim(), owner: group.id,
  })));
  assert.equal(new Set(grouped.map(item => item.to)).size, grouped.length, 'canonical grouped directory targets must be unique');
  assert.equal(new Set(grouped.map(item => item.label)).size, grouped.length, 'grouped directory titles must not alias a second destination');
  for (const item of grouped) assert.equal(navigationGroupFor(item.to)?.id, item.owner, item.to);
  assert.equal(grouped.length, 26);
  for (const [to, owner] of [['/miia/math', 'miia'], ['/settings/ai', 'ai'], ['/codex', 'lab'], ['/world/settings', 'world'], ['/world/qet', 'world']]) {
    assert.deepEqual(grouped.filter(item => item.to === to).map(item => item.owner), [owner], to);
  }
  assert.deepEqual(ROOT_DIRECTORY_ITEMS.map(item => canonical(item.to)), ['/analytics', '/about']);
  const nav = readFileSync('src/sections/Navigation.tsx', 'utf8');
  const tools = nav.match(/<div className="aurora-menu-system">([\s\S]*?)<div className="aurora-menu-footer">/);
  assert.ok(tools);
  const toolLinks = [...tools[1].matchAll(/<Link to="([^"]+)"/g)].map(match => canonical(match[1]));
  assert.deepEqual(toolLinks, ['/open-world', '/analytics']);
  assert.equal(new Set([...grouped.map(item => item.to), ...toolLinks]).size, grouped.length + toolLinks.length);
  assert.match(nav, /<Link to="\/settings\/ai" className="aurora-icon-button"/, 'independent toolbar settings shortcut remains');
  assert.match(nav, /<Link to="\/open-world" className="aurora-world-enter"/);
  const labSource = readFileSync('src/pages/OtherSelect.tsx', 'utf8');
  const labRoutes = [...labSource.matchAll(/\[(['"])(\/[^'"]+)\1\s*,/g)].map(match => canonical(match[2]));
  assert.deepEqual(labRoutes, ['/math/fsiii', '/math/fla', '/math/height-weight', '/nctb', '/okcomputer', '/ocr', '/codex']);
  assert.equal(new Set(labRoutes).size, labRoutes.length);
  for (const route of labRoutes) assert.equal(navigationGroupFor(route)?.id, 'lab');
  const games = readFileSync('src/pages/Playground.tsx', 'utf8');
  assert.match(games, /const q = KEPT_LEGACY_GAMES\.find\(g => g\.id === 'quiz'\);\s*return q \? \[\.\.\.games, q\] : games;/);
  assert.match(games, /visibleGames\.map\(game =>/);
  assert.equal(resolveAlias('/playground/quiz'), '/playground/games/quiz');
  assert.equal(resolveAlias('/playground/problems'), '/playground/games/quiz');
  assert.equal(resolveAlias('/other'), '/lab');
  assert.equal(resolveAlias('/miia'), '/miia/world');
  assert.equal(resolveAlias('/settings'), '/settings/ai');
});

test('visitor resume has real keyboard-accessible cards while the explicit text edition stays plain', () => {
  const gen = readFileSync('scripts/generate-static-pages.mjs', 'utf8');
  const linkList = runInNewContext(gen.slice(gen.indexOf('function linkList('), gen.indexOf('function cardList(')) + '\nlinkList', {esc: value => String(value)});
  const items = [{href: '/stories', title: '故事目录', description: '原描述'}];
  assert.equal(linkList(items), '<ul class="seo-link-list"><li><a href="/stories">故事目录</a> <span>原描述</span></li></ul>');
  assert.equal(linkList(items, true), '<ul class="seo-link-list seo-resume-links"><li><a href="/stories"><strong>故事目录</strong><span>原描述</span></a></li></ul>');
  assert.equal(linkList([], true), '');
  assert.match(gen, /options\.textOnly\s*\?\s*`<section><h2>继续阅读<\/h2>\$\{linkList\(content\.links\)\}/);
  assert.match(gen, /class="seo-resume-panel" aria-labelledby="seo-resume-heading"[\s\S]{0,150}linkList\(content\.links, true\)/);
  assert.match(gen, /!options\.textOnly && \(content\.links\?\.length \|\| childLinks\.length\) \? RESUME_STYLE/);
  assert.match(gen, /\.seo-resume-panel\s*\{[^}]*border:[^}]*background:/);
  assert.match(gen, /\.seo-resume-panel h2\s*\{[^}]*color:/);
  assert.match(gen, /\.seo-page \.seo-resume-links a:focus-visible/);
  assert.match(gen, /@media\s*\(max-width: 560px\)\s*\{\s*\.seo-page \.seo-resume-links\s*\{[^}]*grid-template-columns: 1fr/);
  const gameBranch = gen.slice(gen.indexOf("case 'game': {"), gen.indexOf("case 'provider':"));
  const gamePage = runInNewContext("(page) => { switch ('game') {" + gameBranch + "} }", {gameHintTexts: [], esc: value => String(value)});
  const gameLinks = category => JSON.parse(JSON.stringify(gamePage({gameId: 'fixture', item: {category, label: 'Fixture'}}).links));
  assert.deepEqual(gameLinks('games'), [{href: '/playground/games', title: '可玩游戏', description: '返回游戏目录，查看全部游戏与规则。'}]);
  assert.deepEqual(gameLinks('scratch').map(item => item.href), ['/playground/scratch', '/playground/games']);
  const home = readFileSync('src/pages/Portal.tsx', 'utf8');
  const stories = readFileSync('src/pages/StoriesPage.tsx', 'utf8');
  assert.match(home, /reading && !isNavigationExcluded\(reading\.href\) && <Link to=\{reading\.href\} className="portal-activity-card portal-activity-resume/);
  assert.match(stories, /to=\{latestProgress\.href\} className="story-continue-card"/);
  assert.match(home, /<Link to=\{lastViewed\.path\} className="aurora-button/);
  const footer = readFileSync('src/sections/Footer.tsx', 'utf8');
  const tools = footer.match(/<nav aria-label=\{L\("站点工具"\)\}[^>]*>([\s\S]*?)<\/nav>/);
  assert.ok(tools);
  assert.deepEqual([...tools[1].matchAll(/<Link to="([^"]+)" className="aurora-button">/g)].map(match => match[1]), ['/about','/analytics','/settings/ai','/codex']);
});

test('every public editorial hub is permanent on the homepage; child links stay with real owners', () => {
  const manifest = exportRouteManifest();
  const paths = NAVIGATION_GROUPS.map(group => group.landing ?? group.root);
  assert.deepEqual(paths, ['/miia/world','/world/overview','/stories','/playground/games','/chat','/lab']);
  assert.equal(new Set(paths).size, paths.length);
  assert.ok(paths.every(path => manifest[path] && !isNavigationExcluded(path)));
  const home = readFileSync('src/pages/Portal.tsx', 'utf8');
  assert.match(home, /NAVIGATION_GROUPS\.map\(group/);
  assert.match(home, /to=\{group\.landing \?\? group\.root\}/);
  assert.match(home, /data-area=\{group\.id\}/);
  assert.match(home, /!isNavigationExcluded\(lastViewed\.path\)/);
  assert.equal([...home.matchAll(/to="\/open-world"/g)].length, 1);
  const css = readFileSync('src/pages/PortalAurora.css', 'utf8');
  assert.match(css, /portal-activity-grid\{grid-template-columns:repeat\(3,minmax\(0,1fr\)\)\}/);
  assert.match(css, /@media\(max-width:620px\)\{\.portal-activity-grid\{grid-template-columns:1fr\}/);

  const tabs = (file, prefix) => [...readFileSync(file, 'utf8').matchAll(/\{ key: '([^']+)', label: '[^']+', icon: \w+, component: \w+ \}/g)].map(match => prefix + match[1]).sort();
  assert.deepEqual(tabs('src/pages/MiiaSpace.tsx', '/miia/'), NAVIGATION_GROUPS.find(g => g.id === 'miia').items.map(i => i.to).sort());
  assert.deepEqual(tabs('src/pages/WorldPage.tsx', '/world/'), NAVIGATION_GROUPS.find(g => g.id === 'world').items.filter(i => i.to !== '/characters').map(i => i.to).sort());
  const world = readFileSync('src/pages/WorldPage.tsx','utf8');
  assert.match(world, /<NavLink to="\/characters"/);
  assert.match(world, /<NavLink to="\/open-world"/);
  const stories = readFileSync('src/pages/StoriesPage.tsx','utf8');
  assert.match(stories, /stories\.map\(\(story,/);
  assert.deepEqual(storyGuardData.map(story=>'/stories/'+story.id).sort(), Object.values(manifest).filter(route=>route.domain==='stories' && route.kind==='detail').map(route=>route.canonical).sort());
  assert.match(readFileSync('src/components/TextStoryReader.tsx','utf8'), /partItem\.chapters\.map/);
  assert.match(readFileSync('src/pages/StoryReader.tsx','utf8'), /goToChapter\(i\)/);
  const guardGames = exportPlaygroundItems();
  assert.deepEqual(Object.entries(guardGames).map(([id,item])=>[id,item.category]).sort(), [...GAME_CATALOG.map(item=>[item.id,item.category]),['quiz','games']].sort());
  assert.match(readFileSync('src/pages/Playground.tsx','utf8'), /goToGame\(game\)/);
  const chat = readFileSync('src/pages/ChatSelect.tsx','utf8');
  assert.deepEqual([...chat.matchAll(/to: '(\/chat\/[^']+)'/g)].map(match=>match[1]).sort(), Object.values(manifest).filter(route=>route.domain==='chat' && route.canonical!=='/chat').map(route=>route.canonical).sort());
  assert.match(chat, /to="\/settings\/ai"/);
  const lab = readFileSync('src/pages/OtherSelect.tsx','utf8');
  assert.deepEqual([...lab.matchAll(/\[(['"])(\/[^'"]+)\1\s*,/g)].map(match=>match[2]).sort(),NAVIGATION_GROUPS.find(g=>g.id==='lab').items.filter(i=>i.to!=='/lab').map(i=>i.to).sort());
});

test('visitor fallback exposes missing child links only; explicit text navigation does not change', () => {
  const gen = readFileSync('scripts/generate-static-pages.mjs','utf8');
  const helpers = runInNewContext(gen.slice(gen.indexOf('const TEXT_EDITION_NAV ='),gen.indexOf('function textEditionNote(')) + '\n({TEXT_EDITION_NAV, visitorHomeDirectory, visitorChildDirectory})');
  const data = {NAVIGATION_GROUPS,ROOT_DIRECTORY_ITEMS,isNavigationExcluded,routeManifest: exportRouteManifest};
  const hrefs = items => Array.from(items, item => item.href);
  assert.deepEqual(hrefs(helpers.TEXT_EDITION_NAV), ['/stories','/characters','/world/overview','/miia/world','/math/fsiii','/playground/games','/chat','/open-world','/about']);
  assert.deepEqual(hrefs(helpers.visitorHomeDirectory(data)), ['/miia/world','/world/overview','/stories','/playground/games','/chat','/lab','/open-world','/analytics','/about','/settings/ai','/codex']);
  const expected = {
    '/miia/world': ['/miia/math','/miia/poems'],
    '/world/overview': ['/world/places','/characters','/world/pacific-islands','/world/timeline','/world/organizations','/world/settings','/world/dictionary','/world/prime-focus','/world/qet','/open-world'],
    '/chat': ['/chat/ocean','/chat/sweetdream','/chat/aurora','/settings/ai'],
    '/lab': ['/math/fsiii','/math/fla','/math/height-weight','/nctb','/ocr','/codex','/okcomputer'],
  };
  for (const [path, children] of Object.entries(expected)) {
    assert.deepEqual(hrefs(helpers.visitorChildDirectory(data,path)), children);
    const [first,second,third] = children;
    const present = {body: '<p><a href="' + first + '#item">已有</a></p>',links: [{href:second}],crumbs: [{href:third}]};
    assert.deepEqual(hrefs(helpers.visitorChildDirectory(data,path,present)), children.slice(3));
    assert.ok(children.every(href=>!isNavigationExcluded(href)));
  }
  assert.deepEqual(hrefs(helpers.visitorChildDirectory(data,'/stories')),[]);
  assert.deepEqual(hrefs(helpers.visitorChildDirectory(data,'/playground/games')),[]);
  assert.match(gen, /options\.textOnly \? TEXT_EDITION_NAV : visitorHomeDirectory\(data\)/);
  assert.match(gen, /const childLinks = options\.textOnly \? \[\] : visitorChildDirectory/);
  assert.match(gen, /\$\{childDirectory\}\r?\n\$\{content\.body/);
});

test('the sole public open-world route renders a native district, preserves legacy save, and leaves the atlas in verification only', () => {
  const page = readFileSync('src/pages/OpenWorld.tsx', 'utf8');
  const game = readFileSync('src/game/openWorld/game.ts', 'utf8');
  const dh = readFileSync('src/pages/openWorld/Donghai.tsx', 'utf8');
  const storage = readFileSync('src/game/openWorld/storage.ts', 'utf8');
  const meta = readFileSync('src/components/RouteMetadata.tsx', 'utf8');
  assert.match(page, /\[legacyAtlas\] = useState\(\(\) => typeof window !== 'undefined' && new URLSearchParams\(window\.location\.search\)\.has\('verify'\)\)/);
  const gate = game.match(/private readonly nativeOnly = (!new URLSearchParams\(window\.location\.search\)\.has\('verify'\))/);
  assert.ok(gate);
  for (const query of ['', '?localScene=1', '?returnFrom=qichao']) assert.equal(runInNewContext(gate[1], {URLSearchParams, window:{location:{search:query}}}), true);
  assert.equal(runInNewContext(gate[1], {URLSearchParams, window:{location:{search:'?verify=1&localScene=1'}}}), false);
  assert.match(page, /if \(legacyAtlas\) return game\.resumeFromQichao\(reportTrip\(game\)\);[\s\S]{0,220}await game\.resumeFromQichao\(reportTrip\(game\), exitToSite\);[\s\S]{0,180}await game\.visitDonghai\('residence', reportTrip\(game\), undefined, exitToSite\)/);
  assert.match(page, /data-world-mode=\{legacyAtlas \? undefined : 'native'\}/);
  assert.match(page, /onExit=\{legacyAtlas \? undefined : exitToSite\}/);
  const legacyStart = page.indexOf("{legacyAtlas && <>", page.indexOf("onExit={legacyAtlas"));
  const legacyEnd = page.indexOf("{(legacyAtlas ? !snapshot", legacyStart);
  assert.ok(legacyStart >= 0 && legacyEnd > legacyStart);
  const legacyUi = page.slice(legacyStart, legacyEnd);
  assert.ok(legacyUi.includes('ow-title-screen') && legacyUi.includes('ow-hud'));
  assert.doesNotMatch(page.slice(0, legacyStart), /className="ow-title-screen"|className="ow-hud"/);
  assert.equal([...page.matchAll(/id="game-canvas"/g)].length, 1);
  assert.equal([...page.matchAll(/<Donghai game=/g)].length, 1);
  assert.match(game, /applySave\(this\.nativeOnly \? \(loadSave\(\) \?\? defaultSave\(\)\) : defaultSave\(\)\)/);
  assert.match(game, /if \(!this\.nativeOnly && isLocalSceneEnabled\(window\.location\.search\)\)/);
  assert.equal([...game.matchAll(/if \(this\.nativeOnly\) return;/g)].length, 2);
  assert.match(game, /onExit \?\? \(\(\) => this\.leaveDonghai\(\)\)/);
  assert.match(game, /!this\.nativeOnly&&origin\.atlasPhase==='playing'&&loadSave\(\)/);
  assert.match(game, /if\(rendered&&this\.nativeOnly\)window\.__GAME_READY__=true/);
  assert.match(game, /if\(rendered&&this\.completeQichaoReturn&&this\.district\?\.debug\(\)\.place==='port'/);
  const load = storage.slice(storage.indexOf('export function loadSave'), storage.indexOf('export function writeSave'));
  assert.doesNotMatch(load, /localStorage\.setItem|writeSave\(/);
  assert.match(dh,/const close=onExit \?\? \(\(\)=>game\.leaveDonghai\(\)\)/);
  assert.match(meta,/开放世界｜东海市/);
  assert.doesNotMatch(meta,/中央神经核心/);
});
