import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  applyReachFinishCombatAction,
  availableReachFinishDirections,
  buyReachFinishUpgrade,
  collectReachFinishAreaResource,
  continueAlongReachFinishPath,
  createInitialReachFinishState,
  getHonorLevel,
  getMaxPlayerHp,
  moveReachFinish,
  normalizeReachFinishState,
  performReachFinishWork,
  REACH_FINISH_BOSS_MAX_HP,
  recruitReachFinishCompanion,
  repairReachFinishBridge,
  startReachFinishBossCombat,
} from '../src/game/reachFinishEngine.ts';

function at(state, zone) {
  return { ...state, zone };
}

function preparedState() {
  const state = {
    ...createInitialReachFinishState(),
    zone: 'guardian',
    combatLevel: 8,
    companions: 3,
    workLevel: 3,
    money: 4000,
    totalEarned: 4000,
    potions: 5,
  };
  return { ...state, playerHp: getMaxPlayerHp(state) };
}

test('the starting camp exposes directions without exposing a map or destination names', () => {
  const state = createInitialReachFinishState();
  assert.equal(state.zone, 'camp');
  assert.deepEqual(new Set(availableReachFinishDirections(state.zone)), new Set(['up', 'down', 'left', 'right']));
  assert.equal(moveReachFinish(state, 'up').zone, 'market');
  assert.equal(moveReachFinish(state, 'down').zone, 'old-grove');
});

test('a player can reach the finish through exploration with the guardian untouched', () => {
  const initial = createInitialReachFinishState();
  const grove = moveReachFinish(initial, 'down');
  const path = moveReachFinish(grove, 'left');
  const result = continueAlongReachFinishPath(path);
  assert.equal(grove.zone, 'old-grove');
  assert.equal(path.zone, 'south-path');
  assert.equal(result.phase, 'won');
  assert.equal(result.ending, 'path');
  assert.equal(result.boss.hp, REACH_FINISH_BOSS_MAX_HP);
  assert.equal(result.bossDefeated, false);
  assert.equal(result.combatLog.length, 0);
});

test('an unprepared player is immediately repelled and the guardian fully resets', () => {
  const initial = at(createInitialReachFinishState(), 'guardian');
  const combat = startReachFinishBossCombat(initial);
  const result = applyReachFinishCombatAction(combat, 'attack');
  assert.equal(combat.focus, 3);
  assert.equal(result.phase, 'explore');
  assert.equal(result.zone, 'camp');
  assert.equal(result.ending, null);
  assert.equal(result.boss.hp, REACH_FINISH_BOSS_MAX_HP);
  assert.ok(result.money < initial.money);
  assert.match(result.log.at(-1), /你带着伤返回营地/);
});

test('even a fully prepared guardian fight cannot be won by repeating attacks', () => {
  let state = startReachFinishBossCombat(preparedState());
  for (let index = 0; index < 8 && state.phase === 'combat'; index += 1) {
    state = applyReachFinishCombatAction(state, 'attack');
  }
  assert.equal(state.phase, 'explore');
  assert.equal(state.zone, 'camp');
  assert.equal(state.ending, null);
  assert.equal(state.boss.hp, REACH_FINISH_BOSS_MAX_HP);
  assert.match(state.log.at(-1), /你被同行者送回营地/);
});

test('the difficult guardian remains beatable with a deliberate skill and guard sequence', () => {
  let state = startReachFinishBossCombat(preparedState());
  for (const action of ['skill', 'guard', 'potion', 'skill', 'attack']) {
    state = applyReachFinishCombatAction(state, action);
  }
  assert.equal(state.phase, 'won');
  assert.equal(state.ending, 'guardian');
  assert.equal(state.boss.hp, 0);
  assert.equal(state.bossDefeated, true);
  assert.ok(state.playerHp > 0);
});

test('work advances income, honor, cooldowns and combat-training requirements', () => {
  let state = at(createInitialReachFinishState(), 'income');
  state = performReachFinishWork(state, 'gather');
  assert.equal(state.wood, 1);
  assert.equal(state.money, 120);
  assert.equal(state.gatherRemaining, 2);
  assert.equal(state.gatherCooldown, 2);
  assert.equal(performReachFinishWork(state, 'gather'), state);
  state = performReachFinishWork(state, 'delivery');
  state = performReachFinishWork(state, 'delivery');
  assert.equal(state.gatherCooldown, 0);
  state = performReachFinishWork(state, 'delivery');
  assert.equal(state.totalEarned, 205);
  assert.equal(getHonorLevel(state), 2);
  const trained = buyReachFinishUpgrade(at(state, 'market'), 'combat');
  assert.equal(trained.combatLevel, 2);
  assert.ok(trained.playerHp > state.playerHp);
});

test('companions and bridge resources have real costs and effects', () => {
  const initial = { ...at(createInitialReachFinishState(), 'recruit'), money: 500 };
  const recruited = recruitReachFinishCompanion(initial);
  assert.equal(recruited.companions, 1);
  assert.equal(recruited.money, 320);
  assert.equal(recruited.playerHp, initial.playerHp + 15);
  const river = { ...at(createInitialReachFinishState(), 'river'), wood: 4, money: 0 };
  const repaired = repairReachFinishBridge(river);
  assert.equal(repaired.bridgeRepaired, true);
  assert.equal(repaired.wood, 0);
  assert.equal(repaired.money, 250);
  assert.equal(repaired.potions, 2);
  assert.equal(collectReachFinishAreaResource(repaired).wood, 2);
});

test('area resources cannot be collected twice', () => {
  const initial = at(createInitialReachFinishState(), 'old-grove');
  const collected = collectReachFinishAreaResource(initial);
  assert.equal(collected.wood, 1);
  assert.equal(collectReachFinishAreaResource(collected), collected);
});

test('save normalization recovers from corrupt data and clamps impossible health', () => {
  const valid = createInitialReachFinishState();
  assert.deepEqual(normalizeReachFinishState(valid), valid);
  assert.deepEqual(normalizeReachFinishState({ version: 1, zone: 'not-a-zone' }), valid);
  assert.deepEqual(normalizeReachFinishState('broken'), valid);
  const clamped = normalizeReachFinishState({ ...valid, playerHp: 99999, money: -20 });
  assert.equal(clamped.playerHp, getMaxPlayerHp(clamped));
  assert.equal(clamped.money, 0);
});

test('the player-facing implementation contains neither a map nor the hidden-route answer', () => {
  const component = readFileSync(new URL('../src/sections/ReachFinishGame.tsx', import.meta.url), 'utf8');
  const directory = readFileSync(new URL('../src/pages/Playground.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(component, /暗道|绕开\s*(?:the\s*)?boss|dodge\s+the\s+boss/i);
  assert.doesNotMatch(directory, /暗道|绕开\s*(?:the\s*)?boss|dodge\s+the\s+boss/i);
  assert.doesNotMatch(component, /1\s+-\s+2|地图/);
  assert.match(component, /目标 \/ 到达终点/);
});
