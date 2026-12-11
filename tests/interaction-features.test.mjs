import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import {
  filterPlaygroundEntries,
  normalizeLastOpenedPlayground,
} from '../src/lib/playgroundDirectory.ts';
import { matchesQuickSearchGroup } from '../src/lib/searchContentGroups.ts';
import { summarizeAiConfig } from '../src/lib/aiConfigSummary.ts';
import { createNctbSession } from '../src/nctb/sessionEngine.ts';
import { NCTB_DIMENSION_IDS, questionsRequiredForDimension } from '../src/nctb/catalog.ts';
import { scoreNctbSession } from '../src/nctb/scoring.ts';

test('playground directory search matches every token in localized names and descriptions', () => {
  const entries = [
    { id: 'cat', name: '猫咪机', desc: '九只猫与三层工位' },
    { id: 'maze', name: '地狱迷宫', desc: '全盲六边形迷宫' },
    { id: 'rabbit', name: '狡兔三窟', desc: '每行每列逻辑推理' },
  ];
  assert.deepEqual(filterPlaygroundEntries(entries, '猫 工位').map((entry) => entry.id), ['cat']);
  assert.deepEqual(filterPlaygroundEntries(entries, '逻辑').map((entry) => entry.id), ['rabbit']);
  assert.equal(filterPlaygroundEntries(entries, '').length, 3);
  assert.equal(filterPlaygroundEntries(entries, '不存在的项目').length, 0);
  assert.equal(entries[0].name, '猫咪机');
});

test('last-opened playground records accept only canonical existing-entry shapes', () => {
  assert.deepEqual(normalizeLastOpenedPlayground({
    id: 'cat-machine', category: 'games', href: '/playground/games/cat-machine', openedAt: 123,
  }), { id: 'cat-machine', category: 'games', href: '/playground/games/cat-machine', openedAt: 123 });
  assert.equal(normalizeLastOpenedPlayground(null), null);
  assert.equal(normalizeLastOpenedPlayground({ id: '../secret', category: 'games', href: '/playground/games/../secret', openedAt: 123 }), null);
  assert.equal(normalizeLastOpenedPlayground({ id: 'cat-machine', category: 'games', href: 'https://example.com', openedAt: 123 }), null);
  assert.equal(normalizeLastOpenedPlayground({ id: 'cat-machine', category: 'other', href: '/playground/other/cat-machine', openedAt: 123 }), null);
  assert.equal(normalizeLastOpenedPlayground({ id: 'cat-machine', category: 'games', href: '/playground/games/cat-machine', openedAt: -1 }), null);
});

test('quick search groups include their established secondary categories', () => {
  assert.equal(matchesQuickSearchGroup('故事', 'stories'), true);
  assert.equal(matchesQuickSearchGroup('角色', 'characters'), true);
  assert.equal(matchesQuickSearchGroup('设定', 'world'), true);
  assert.equal(matchesQuickSearchGroup('词典', 'world'), true);
  assert.equal(matchesQuickSearchGroup('游戏', 'games'), true);
  assert.equal(matchesQuickSearchGroup('棋子', 'games'), true);
  assert.equal(matchesQuickSearchGroup('词典', 'games'), false);
  assert.equal(matchesQuickSearchGroup('页面', 'all'), true);
});

test('AI configuration summaries identify all providers without leaking secrets', () => {
  const base = { enabled: true, model: 'gpt-example', apiKey: 'must-not-leak', baseUrl: 'https://secret.example' };
  assert.equal(summarizeAiConfig({ ...base, provider: 'openai-compatible' }).kind, 'cloud');
  assert.equal(summarizeAiConfig({ ...base, provider: 'local' }).kind, 'device');
  const browser = summarizeAiConfig({ ...base, provider: 'browser', model: 'nyaumae-gpt-storyteller-5m' });
  assert.equal(browser.kind, 'browser');
  assert.equal(browser.hasModel, true);
  assert.notEqual(browser.model, 'nyaumae-gpt-storyteller-5m');
  assert.equal(summarizeAiConfig({ ...base, provider: 'browser', model: ' ' }).hasModel, false);
  const serialized = JSON.stringify(browser);
  assert.equal(serialized.includes('must-not-leak'), false);
  assert.equal(serialized.includes('secret.example'), false);
  assert.equal('apiKey' in browser, false);
  assert.equal('baseUrl' in browser, false);
});

test('NCTB focused sessions and reports retain only their selected dimension', () => {
  const session = createNctbSession({ focusDimension: 'memory' });
  assert.deepEqual(session.dimensionOrder, ['memory']);
  assert.equal(session.focusDimension, 'memory');
  const report = scoreNctbSession({
    ...session,
    phase: 'completed',
    responses: [{
      id: 'response-memory', itemId: 'memory-item', dimensionId: 'memory', optionId: 'a',
      isCorrect: true, activeMs: 1200, difficulty: 3, answeredAt: new Date().toISOString(), superseded: false,
    }],
  });
  assert.equal(report.focusDimension, 'memory');
  assert.equal(report.dimensions.length, 1);
  assert.equal(report.dimensions[0].dimensionId, 'memory');
  assert.equal(report.composite, undefined);
});

test('NCTB complete coverage still produces a ten-dimension composite', () => {
  const session = createNctbSession({ focusDimension: 'all' });
  const report = scoreNctbSession({
    ...session,
    phase: 'completed',
    responses: NCTB_DIMENSION_IDS.map((dimensionId, index) => ({
      id: `response-${dimensionId}`, itemId: `item-${dimensionId}`, dimensionId, optionId: 'a',
      isCorrect: index % 2 === 0, activeMs: 1000 + index, difficulty: 3,
      answeredAt: new Date().toISOString(), superseded: false,
    })),
  });
  assert.equal(report.dimensions.length, 10);
  assert.equal(report.composite?.coverage, 10);
});

test('NCTB public question counts follow the engine and focused reports do not pad zeroes', () => {
  const fullCount = NCTB_DIMENSION_IDS.reduce(
    (total, dimensionId) => total + questionsRequiredForDimension(dimensionId, 'all', 'formal'),
    0,
  );
  assert.equal(fullCount, 80);
  const pageSource = readFileSync('src/pages/NctbPage.tsx', 'utf8');
  const toolsSource = readFileSync('src/pages/OtherSelect.tsx', 'utf8');
  const searchSource = readFileSync('src/data/fullSearchIndex.ts', 'utf8');
  for (const source of [pageSource, toolsSource, searchSource]) {
    assert.doesNotMatch(source, /五十道题|fifty questions|全部 50 道题/);
  }
  assert.match(pageSource, /FULL_EXAM_QUESTION_COUNT/);
  assert.match(pageSource, /focusedDimension && focusedResult/);
  assert.match(pageSource, /不用其他九维的零分补齐图形/);
  assert.match(pageSource, /createNctbSession\(\{ focusDimension \}\)/);
  assert.match(pageSource, /createSession\(activeReport\.focusDimension\)/);
});
