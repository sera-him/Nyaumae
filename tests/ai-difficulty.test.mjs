import { test } from 'node:test';
import assert from 'node:assert/strict';

import { createInitialState } from '../src/game/chess/board.ts';
import { chooseChessAiMove } from '../src/game/chess/ai.ts';
import { createBoardStore } from '../src/game/recursiveEcho/engine.ts';
import { chooseEchoAiCoordinate } from '../src/game/recursiveEcho/ai.ts';
import { createGame as createClashGame } from '../src/game/neuralClash/engine.ts';
import { chooseClashTurn } from '../src/game/neuralClash/ai.ts';
import { seedBranches } from '../src/game/neuralEcho/engine.ts';
import { chooseNeuralEchoMove } from '../src/game/neuralEcho/ai.ts';
import { chooseCapitalistOffer, chooseContestantAction, chooseCaseIndex } from '../src/game/boxDuel/ai.ts';
import { createCityBuilderGame, runAutomatedCityStep } from '../src/game/cityBuilder/engine.ts';
import { AI_DIFFICULTIES, DEFAULT_AI_DIFFICULTY, normalizeAiDifficulty } from '../src/game/ai/difficulty.ts';

const LEVELS = [1, 2, 3, 4, 5];

test('AI 难度统一为五档，默认普通', () => {
  assert.equal(DEFAULT_AI_DIFFICULTY, 3);
  assert.deepEqual(AI_DIFFICULTIES.map((item) => item.level), LEVELS);
  assert.equal(normalizeAiDifficulty(0), 1);
  assert.equal(normalizeAiDifficulty(9), 5);
});

test('复合象棋五档都返回当前行棋方的合法走法', () => {
  for (const level of LEVELS) {
    const state = createInitialState();
    const result = chooseChessAiMove(state, level, () => 0.42);
    assert.ok(result, `Lv${level} 应返回走法`);
    assert.equal(result.move.from.row >= 0 && result.move.from.row < 12, true);
    assert.equal(result.move.to.row >= 0 && result.move.to.row < 12, true);
  }
});

test('递归回响五档都落在 3×3 的九个坐标内', () => {
  for (const level of LEVELS) {
    const store = createBoardStore();
    const result = chooseEchoAiCoordinate(store.empty, 'blue', level, store, () => 0.37);
    assert.ok(Number.isInteger(result.coordinate));
    assert.ok(result.coordinate >= 0 && result.coordinate <= 8, `Lv${level} 坐标越界`);
  }
});

test('神经交锋五档都会结束本方行动并把回合交给红方', () => {
  for (const level of LEVELS) {
    const state = createClashGame(123456);
    const beforeLog = state.log.length;
    const next = chooseClashTurn(state, 'blue', level, () => 0.33);
    assert.ok(next.log.length >= beforeLog, `Lv${level} 不应丢日志`);
    assert.equal(next.active, 'red', `Lv${level} 行动后应轮到红方`);
  }
});

test('神经回响五档都返回合法的生长点与子枝', () => {
  for (const level of LEVELS) {
    const state = {
      branches: seedBranches(),
      turnIndex: 1,
      echoes: { A: 1, B: 1 },
      lastPattern: { A: [0, 2], B: [0, 2] },
    };
    const result = chooseNeuralEchoMove(state, 'B', level, () => 0.4);
    assert.ok(result, `Lv${level} 应返回生长方案`);
    const tip = state.branches.find((branch) => branch.id === result.move.tipId);
    assert.ok(tip, `Lv${level} 生长点不存在`);
    assert.ok(result.move.children.length >= 1);
  }
});

test('箱子对决五档的出价、开箱和参赛者决策都在合法范围内', () => {
  const cases = Array.from({ length: 26 }, (_, i) => ({
    id: i + 1,
    amount: (i + 1) * 1000,
    opened: false,
    isPlayer: false,
  }));
  for (const level of LEVELS) {
    const offer = chooseCapitalistOffer(cases, 0, level, () => 0.4);
    assert.ok(Number.isFinite(offer) && offer >= 0, `Lv${level} 出价非法`);
    const index = chooseCaseIndex(cases, level, () => 0.4, true);
    assert.ok(index >= 0 && index < cases.length, `Lv${level} 开箱索引越界`);
    const action = chooseContestantAction(offer, cases, 1, 0, level, () => 0.4);
    assert.ok(['accept', 'reject', 'negotiate'].includes(action.action));
  }
});

test('建设城市五档都能安全执行一次自动决策', () => {
  for (const level of LEVELS) {
    const state = createCityBuilderGame({ playerCore: 'technology', aiCount: 2, durationSeconds: 360 });
    const aiId = state.cities.find((city) => !city.isHuman)?.id;
    assert.ok(aiId);
    const next = runAutomatedCityStep(state, aiId, undefined, level);
    assert.equal(next.status, 'running');
    assert.ok(next.cities.some((city) => city.id === aiId));
  }
});
