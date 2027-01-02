// Shared prose-scanning primitives for the frequency-corpus pipeline.
// Used by BOTH scripts/generate-frequency-corpus.mjs (producer) and
// scripts/verify-corpus-coverage.mjs (coverage gate) so the two can never
// drift apart: whatever the producer scans, the gate checks.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

// scripts/prose-scan-lib.mjs -> <repo>/src
export const SRC = resolve(fileURLToPath(import.meta.url), '../../src');

// Directories that hold rendered prose but are NOT already structured-indexed.
export const SCAN_DIRS = [
  'sections',
  'pages',
  'components',
  'nctb/interactive',
];

// Individual files outside SCAN_DIRS that carry rendered prose and are NOT
// imported by src/data/fullSearchIndex.ts (verified 2026-10-12 — see
// scripts/verify-corpus-coverage.mjs, which fails when a prose-bearing file is
// covered by neither channel).
//
// RED LINE: a file must never be both manually add()'d in fullSearchIndex and
// scanned here. The engine de-duplicates only byte-identical segments, while a
// manual add() emits composite segments (e.g. storyText split per line) that
// never match the corpus literals — double registration double-counts.
// pacificIslands.en.ts / hyperCommunication.en.tsx are deliberately absent:
// fullSearchIndex imports and registers them directly (replacing the old
// hand-written condensed shadow entries).
export const EXTRA_SCAN_FILES = [
  '../public/world/places/sea-breeze-park.zh.json',
  '../public/world/places/sea-breeze-park.en.json',
  'data/characterLegacyImages.ts',
  'content/games.ts',
  'data/miiaMathNotes.en.ts',
  'nctb/review/formal-a.v1.ts',
  'nctb/banks/formal-a.v2.ts',
  'nctb/banks/formal-a.v2.en.ts',
  'nctb/indices.ts',
  'nctb/ReportCard.tsx',
  'conversation/promptRegistry.ts',
  'conversation/localModelCatalog.ts',
  'conversation/modelAdapters.ts',
  'conversation/conversationEngine.ts',
  'conversation/embeddingClient.ts',
  'conversation/canonGuard.ts',
  'conversation/privacy.ts',
  'conversation/syncBridge.ts',
  'conversation/syncSnapshots.ts',
  'conversation/storage.ts',
  'conversation/stickers.ts',
  'conversation/contextBuilder.ts',
  'conversation/modelDownload.ts',
  'lib/puzzleEngine.ts',
  'lib/routeBaseline.ts',
  'data/okcomputerObservations.ts',
  'lib/routeManifest.ts',
  'lib/analytics.ts',
  'lib/i18n.ts',
  'lib/browserStorage.ts',
  'data/worldRuleCalculators.ts',
  'data/worldRuleCalculatorPlacements.ts',
  'lib/worldRuleCalculatorEngine.ts',
  'lib/remoteCloudAdapter.ts',
  'lib/corpusExport.ts',
  'game/ttt3/engine.ts',
  'game/femmeLibrary/engine.ts',
  'game/femmeLibrary/questions.ts',
  'game/femmeLibrary/ReadingRoom.tsx',
  'game/boxDuel/format.ts',
  'game/chess/problems.ts',
  'game/ttt3/types.ts',
  'game/ai/difficulty.ts',
  'game/neuralEcho/engine.ts',
  'game/neuralClash/engine.ts',
  'game/recursiveEcho/engine.ts',
  'game/hellMaze/mazeGen.ts',
  'game/threeHoles/puzzleGen.ts',
  'game/data.ts',
  'game/stores/gameStore.ts',
  'stores/ttt3Store.ts',
  'game/chess/clockPresets.ts',
  'game/chess/rules.ts',
  'game/chess/theater.ts',
  'game/cityBuilder/engine.ts',
  'routes.tsx',
];

// Optional links for files collected via either SCAN_DIRS or EXTRA_SCAN_FILES.
export const EXTRA_HREF = {
  'sections/WorldPlaces.tsx': '/world/places',
  '../public/world/places/sea-breeze-park.zh.json': '/world/places#donghai-sea-breeze-park',
  '../public/world/places/sea-breeze-park.en.json': '/world/places#donghai-sea-breeze-park',
  'conversation/syncBridge.ts': '/settings/ai',
  'conversation/syncSnapshots.ts': '/settings/ai',
  'conversation/storage.ts': '/settings/ai',
  'lib/remoteCloudAdapter.ts': '/settings/ai',
  'data/characterLegacyImages.ts': '/characters',
  'content/games.ts': '/playground/games',
  'game/ttt3/engine.ts': '/playground/games/skill-tic-tac-toe',
  'game/femmeLibrary/engine.ts': '/playground/games/femme-library',
  'game/femmeLibrary/questions.ts': '/playground/games/femme-library',
  'game/femmeLibrary/ReadingRoom.tsx': '/playground/games/femme-library',
  'game/boxDuel/format.ts': '/playground/games/box-battle',
  'game/chess/problems.ts': '/playground/games/compound-chess',
  'sections/FemmeLibrary.tsx': '/playground/games/femme-library',
  'game/ttt3/types.ts': '/playground/games/skill-tic-tac-toe',
  'game/neuralClash/engine.ts': '/playground/games/neural-clash',
  'game/recursiveEcho/engine.ts': '/playground/games/fractal-echo',
  'game/hellMaze/mazeGen.ts': '/playground/games/hell-maze-vi',
  'game/threeHoles/puzzleGen.ts': '/playground/games',
  'game/data.ts': '/playground/games/stellar',
  'game/stores/gameStore.ts': '/playground',
  'stores/ttt3Store.ts': '/playground/games/skill-tic-tac-toe',
  'game/chess/clockPresets.ts': '/playground/games/compound-chess',
  'game/chess/rules.ts': '/playground/games/compound-chess',
  'game/chess/theater.ts': '/playground/games/compound-chess',
  'sections/ChessTheater.tsx': '/playground/games/compound-chess',
  'sections/ChessDiagram.tsx': '/playground/games/compound-chess',
  'sections/ChessGameBoard.tsx': '/playground/games/compound-chess',
  'sections/ChessRules.tsx': '/playground/games/compound-chess',
  'sections/ChessTierSheet.tsx': '/playground/games/compound-chess',
  'sections/ChessExchange.tsx': '/playground/games/compound-chess',
  'sections/chessRulesModel.ts': '/playground/games/compound-chess',
  'pages/NeuralClash.tsx': '/playground/games/neural-clash',
  'game/cityBuilder/engine.ts': '/playground/games/city-builder',
  'data/okcomputerObservations.ts': '/okcomputer',
};

// Skip pure code / mapping tables / generated files.
export const SKIP_PATH = /(node_modules|lib[\\/]translations|generated[\\/]|\.test\.|__tests__)/;
export const CJK = /[㐀-䶿一-鿿豈-﫿]/;
// English prose: at least 3 ASCII-letter words and no CJK. The character class
// admits the math notation that appears in real site prose (×, @, <, >, =, °,
// ≤, ≥, ±, ÷) —咪娅数学独白与 NCTB 题库题干大量使用，早期版本把它们整段
// 拒之门外（约 1,600 词不可见）。
export const EN_PROSE = /^[A-Za-z0-9][A-Za-z0-9 ,.;:!?'"()/&%#+\-–—@<>=\\×÷°≤≥±\n]{8,}$/;
// …but still reject technical strings that happen to look prose-shaped:
// URLs, data URIs, absolute paths, url(...) wrappers, MIME types, email
// addresses and hex colors.
// NOTE: never write these as `/a/ || /b/` — a RegExp object is always truthy,
// so the `||` chain silently keeps only the FIRST pattern (that bug let
// `application/json;charset=utf-8` and contact emails into the corpus).
const TECHNICAL_EN_PATTERNS = [
  /^(?:https?:\/\/|data:|\/)/iu,                          // URLs / data URIs / absolute paths
  /^url\(/iu,                                             // url("data:image/svg+xml,…")
  /^[a-z]+(?:-[a-z0-9+]+)*\/[a-z0-9.+-]+(?:;|,|$)/iu,     // MIME types
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/u,                          // email addresses
  /^#[\da-f]{3,8}$/iu,                                    // hex colors
];
export function isTechnicalEn(s) {
  return TECHNICAL_EN_PATTERNS.some((re) => re.test(s));
}
// Full EN acceptance test, shared by the corpus producer and the coverage gate.
export function isEnProseLiteral(s) {
  return !CJK.test(s) && EN_PROSE.test(s) && /[A-Za-z]/.test(s)
    && !isTechnicalEn(s)
    && (s.match(/[A-Za-z]+/g)?.length ?? 0) >= 3;
}

export function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) { yield* walk(p); continue; }
    if (/\.(ts|tsx)$/.test(p) && !SKIP_PATH.test(p)) yield p;
  }
}

// Pull every string literal out of source, using the TypeScript parser.
//
// This used to be a hand-rolled quote scanner. That desynchronised on any
// apostrophe inside a comment (don't, it's) and on JSX text, so it reported
// non-literal source code as prose and fed identifiers like `listRef` and
// `useKeepActiveEntryVisible` into the published word-frequency table. The AST
// makes the class of bug impossible: we only ever visit real StringLiteral,
// NoSubstitutionTemplateLiteral and TemplateExpression nodes.
export function extractLiterals(source, fileName) {
  const out = [];
  const gameView = /[\\/](?:sections[\\/](?:Chess(?:Theater|Diagram|GameBoard|Rules|TierSheet|Exchange)|FemmeLibrary)|game[\\/]femmeLibrary[\\/]ReadingRoom|pages[\\/]NeuralClash)\.tsx$/.test(fileName);
  const sf = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true,
    fileName.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);

  const push = (text) => {
    // CSS values and canvas font declarations stored outside JSX attributes.
    if (gameView && /^(?:text-nc-|bg-[a-z]+-\d+|min\(calc\(|(?:bold )?\d+px\s)/.test(text)) return;
    // Template heads/middles/tails: substitute a space for each hole so the
    // surrounding prose stays separated instead of being glued together.
    const value = text.replace(/\$\{[^{}]*\}/gu, ' ');
    out.push(value);
  };

  const visit = (node) => {
    // SVG coordinates, CSS classes and event names can pass the English word test.
    if (gameView && ts.isJsxAttribute(node)
        && ['className', 'd', 'style', 'id', 'aria-describedby'].includes(node.name.getText(sf))) return;
    if (gameView && ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression)
        && ['addEventListener', 'removeEventListener'].includes(node.expression.name.text)) return;
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      // Skip import/export module specifiers — they are paths, not prose.
      const parent = node.parent;
      // Legacy art notes record internal matching evidence. Only captions appear in the gallery.
      if (fileName.endsWith('characterLegacyImages.ts') && ts.isPropertyAssignment(parent)
          && parent.name.getText(sf) === 'note') return;
      const isModuleSpecifier = (ts.isImportDeclaration(parent) || ts.isExportDeclaration(parent))
        && parent.moduleSpecifier === node;
      const isImportTypeSpecifier = ts.isImportTypeNode(parent) || ts.isExternalModuleReference(parent);
      if (!isModuleSpecifier && !isImportTypeSpecifier) push(node.text);
    } else if (ts.isTemplateExpression(node)) {
      push(node.head.text);
      for (const span of node.templateSpans) push(span.literal.text);
    } else if (ts.isJsxText(node)) {
      // Visible JSX copy (button labels, paragraphs). Collapse the whitespace
      // that JSX formatting introduces.
      const text = node.text.replace(/\s+/gu, ' ').trim();
      if (text) out.push(text);
    }
    ts.forEachChild(node, visit);
  };

  visit(sf);
  return out;
}

export function clean(s) {
  return s.replace(/\s+/g, ' ').trim();
}

// The replay viewer renders [zh, en] captions. Short titles such as "Ladder
// mate" are prose here, while move notation and replay errors are not.
function chessCaptions(source, file) {
  const zh = [], en = [];
  const sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest);
  function visit(node) {
    if (ts.isPropertyAssignment(node) && ts.isIdentifier(node.name)
        && ['title', 'cue', 'hint', 'notes', 'route', 'explanation'].includes(node.name.text)) {
      const pairs = node.name.text === 'notes' && ts.isArrayLiteralExpression(node.initializer)
        ? node.initializer.elements : [node.initializer];
      for (const pair of pairs) {
        if (!ts.isArrayLiteralExpression(pair) || pair.elements.length !== 2
            || !pair.elements.every(ts.isStringLiteralLike)) {
          throw new Error(`Expected a bilingual chess caption in ${file} at ${pair.pos}`);
        }
        zh.push(clean(pair.elements[0].text));
        en.push(clean(pair.elements[1].text));
      }
      return;
    }
    ts.forEachChild(node, visit);
  }
  visit(sf);
  return { zh, en };
}

export function readProse(file) {
  const source = readFileSync(file, 'utf8');
  // Canonical public place archive. Never consume a free-form private document.
  for (const locale of ['zh', 'en']) {
    if (file !== join(SRC, `../public/world/places/sea-breeze-park.${locale}.json`)) continue;
    const archive = JSON.parse(source);
    if (archive.schema !== 1 || archive.id !== 'donghai-sea-breeze-park' || archive.sections.length !== 5
        || archive.sections[2].rows.length !== 35 || archive.sections[3].rows.length !== 6) throw Error('Invalid public park archive');
    const segments = [archive.notice, ...archive.sections.flatMap(section => [section.heading,
      ...section.intro, ...section.rows.flat(), ...section.after])];
    if (segments.some(s => typeof s !== 'string')) throw Error('Non-text park archive row');
    return { zh: locale === 'zh' ? segments.map(clean) : [], en: locale === 'en' ? segments.map(clean) : [] };
  }
  // Only headings belong to the public index, including generated families.
  // No question bodies, worked solutions or answer keys.
  if (file === join(SRC, 'game/femmeLibrary/questions.ts')) {
    const papers = JSON.parse(readFileSync(join(SRC, 'game/femmeLibrary/papers.json'), 'utf8'));
    const titles = new Set(papers.map(paper => paper.title));
    const sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest);
    function collectTitles(node) {
      if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === 'alt') {
        const title = node.arguments[2];
        if (ts.isStringLiteralLike(title)) titles.add(title.text);
        return;
      }
      ts.forEachChild(node, collectTitles);
    }
    collectTitles(sf);
    return { zh: [...titles], en: [] };
  }
  if (file === join(SRC, 'game/chess/theater.ts') || file === join(SRC, 'game/chess/problems.ts')) return chessCaptions(source, file);
  const literals = extractLiterals(source, file).map(clean).filter(Boolean);
  return { zh: literals.filter(s => CJK.test(s)), en: literals.filter(isEnProseLiteral) };
}
