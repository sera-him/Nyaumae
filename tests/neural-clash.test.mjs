import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createSeededRandom } from '../src/game/ai/difficulty.ts';
import {
  applyAction, createGame, endAction, finishLockedClash, isClashLocked, legalTargets, previewNode,
  previewPulse, resolveFinalPulse, resolvePulse, scoreGame,
} from '../src/game/neuralClash/engine.ts';
import { chooseClashTurn, generateClashActions, planClashTurn, settleClashTurn } from '../src/game/neuralClash/ai.ts';
import { computeClashFrames } from '../src/game/neuralClash/timeline.ts';

function play(state, action) {
  const { source, target, mode } = action;
  assert.equal(state.map.nodes[source].owner, state.active);
  assert.equal(state.roundStartOwners[source], state.active);
  assert.ok(legalTargets(state, source, mode).includes(target ?? source));
  const input = { ...state, mode };
  const next = applyAction(input, source, target);
  assert.notEqual(next, input);
  return next;
}

function fresh(state) {
  return { ...state, roundStartOwners: state.map.nodes.map(n => n.owner) };
}

test('simultaneous edge counting matches each individual vote with or without skills', () => {
  const s = createGame(70884);
  const rng = createSeededRandom(36129);
  for (let i = 0; i < 50; i++) {
    const index = () => Math.floor(rng() * 100);
    for (const n of s.map.nodes) n.owner = ['blue', 'red', 'dead', 'neutral'][Math.floor(rng() * 4)];
    s.reverseCenters = { blue: index(), red: index() };
    s.discharges = ['blue', 'red'].map(side => ({ side, source: index(), target: index() }));
    s.shocks = ['blue', 'red'].map(attacker => ({ attacker, source: index(), target: index() }));
    for (const temp of [true, false]) {
      assert.deepEqual(previewPulse(s, temp), s.map.nodes.map(n => previewNode(s, n.id, temp)));
    }
  }
});

test('AI cannot repeat a discharge, use up AP twice or expand from a new node', () => {
  let state = createGame(763);
  const source = state.map.spawnBlue;
  const target = legalTargets(state, source, 'discharge')[0];
  state = play(state, { mode: 'discharge', source, target });
  assert.ok(!generateClashActions(state).some(a => a.mode === 'discharge' && a.target === target));
  assert.ok(!generateClashActions(state).some(a => a.mode === 'reverse'));
  const expansion = generateClashActions(state).find(a => a.mode === 'expand');
  state = play(state, expansion);
  assert.ok(!generateClashActions(state).some(a => a.source === expansion.target));
  state = play(state, generateClashActions(state)[0]);
  assert.equal(state.ap.blue, 0);
  assert.deepEqual(generateClashActions(state), []);
  assert.deepEqual(legalTargets(state, source, 'expand'), []);
});

test('a winning tenth core is committed immediately, with no artificial reply or extra pulse', () => {
  const state = createGame(3981);
  for (const n of state.map.nodes) n.owner = n.id === 11 ? 'neutral' : n.id === 10 || n.core ? 'blue' : 'dead';
  for (const tier of [3, 4, 5]) {
    const { actions, after, reply } = planClashTurn(fresh(state), 'blue', tier, () => 0.8);
    assert.equal(actions.length, 1);
    assert.equal(after.winner, 'blue');
    assert.equal(after.phase, 'finished');
    assert.equal(after.active, null);
    assert.equal(after.ap.blue, 2);
    assert.equal(reply, null);
    assert.equal(settleClashTurn(after), after);
  }
});

// Isolate the votes on core 12. Blue has 3 normal votes, red has 2.
function coreScenario() {
  const state = createGame(1937);
  state.round = 24;
  state.active = 'blue';
  state.reverseAvailable = { blue: false, red: false };
  const map = state.map;
  for (const n of map.nodes) n.owner = [9, 10].includes(n.id) ? 'blue' : [11, 12].includes(n.id) ? 'red' : 'dead';
  map.edges = [];
  map.edgeLookup = new Map();
  map.adjacency = map.nodes.map(() => []);
  for (const [a, b, enhanced] of [[9, 11, false], [10, 11, true], [11, 12, true]]) {
    const edge = { id: map.edges.length, a, b, enhanced };
    map.edges.push(edge);
    map.edgeLookup.set(a + ':' + b, edge);
    map.adjacency[a].push(b);
    map.adjacency[b].push(a);
  }
  return fresh(state);
}

test('expert spends all three AP to flip a core that a shock alone cannot take', () => {
  const state = coreScenario();
  const shocked = play(state, { mode: 'shock', source: 10, target: 11 });
  assert.equal(previewNode(shocked, 11).outcome, 'red');
  const { actions, after, reply } = planClashTurn(state, 'blue', 5);
  assert.deepEqual(actions.map(a => a.mode).sort(), ['discharge', 'shock']);
  assert.equal(after.ap.blue, 0);
  assert.equal(after.phase, 'pulse-ready');
  assert.equal(reply, null);
  assert.equal(previewNode(after, 11).outcome, 'blue');
  const result = settleClashTurn(after);
  assert.equal(result.winner, 'blue');
  assert.deepEqual(result, resolveFinalPulse(resolvePulse(after)));
});

test('a remaining reverse can break a position, so it must not be skipped', () => {
  const state = coreScenario();
  state.map.nodes[9].owner = 'dead';
  state.reverseAvailable.blue = true;
  const start = fresh(state);
  assert.equal(isClashLocked(start), false);
  assert.equal(finishLockedClash(start), start);
  const plan = planClashTurn(start, 'blue', 5);
  assert.equal(plan.actions[0].mode, 'reverse');
  assert.equal(settleClashTurn(plan.after).winner, 'blue');
});

test('first player anticipates actual opponent actions and never writes them to the board', () => {
  let state = createGame(729315);
  for (let round = 1; round <= 3; round++) {
    const actor = state.active;
    const original = structuredClone(state);
    const { actions, after, reply } = planClashTurn(state, actor, 5);
    assert.deepEqual(state, original);
    assert.deepEqual(after, endAction(actions.reduce(play, state)));
    assert.notEqual(after.active, actor);
    assert.ok(Array.isArray(reply));
    if (round === 1) assert.ok(reply.length);
    reply.reduce(play, after);
    const second = planClashTurn(after, after.active, 4);
    assert.equal(second.reply, null);
    assert.equal(second.after.phase, 'pulse-ready');
    state = resolvePulse(second.after);
  }
});

test('auto-finish requires a proof and exactly matches manually passing every turn', () => {
  let s = createGame(763);
  assert.equal(finishLockedClash(s), s);
  for (let i = 0; i < 15 && !isClashLocked(s); i++) {
    s = s.active ? chooseClashTurn(s, s.active, 5) : resolvePulse(s);
  }
  assert.ok(isClashLocked(s));
  assert.equal(isClashLocked({ ...s, reverseCenters: { red: 0 } }), false);
  const end = finishLockedClash(s);
  let manual = s;
  while (manual.phase !== 'finished') {
    manual = manual.active ? endAction(manual)
      : manual.phase === 'pulse-ready' ? resolvePulse(manual) : resolveFinalPulse(manual);
  }
  assert.deepEqual(end, manual);
  assert.equal(end.round, 24);
  for (const side of ['blue', 'red']) assert.deepEqual(scoreGame(end, side), scoreGame(s, side));
});

test('exhibition is reproducible, legal and separate from the game in progress', () => {
  const task = { kind: 'demo', seed: 614807, levels: { blue: 3, red: 5 } };
  const frames = computeClashFrames(task);
  assert.equal(frames.at(-1).state.phase, 'finished');
  assert.deepEqual(frames.map(f => f.action), computeClashFrames(task).map(f => f.action));
  for (let i = 1; i < frames.length; i++) {
    const prev = frames[i - 1].state;
    const { event, action, state } = frames[i];
    let expected;
    if (action) {
      expected = play(prev, action);
      if (state.active !== prev.active && expected.phase === 'actions') expected = endAction(expected);
    } else if (event === 'pass') expected = endAction(prev);
    else if (event === 'pulse') expected = resolvePulse(prev);
    else if (event === 'final') expected = resolveFinalPulse(prev);
    else if (event === 'skip') expected = finishLockedClash(prev);
    assert.deepEqual(state, expected);
  }
});
