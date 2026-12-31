// Run against a pre-change snapshot. Compare legal move lists and all persisted fields.
import assert from 'node:assert/strict';
import { loadEngine, randomFrom, start, step } from './arena.mjs';

const baseline = await loadEngine(process.argv[2]);
const current = await loadEngine(process.argv[3] ?? '.');
const random = randomFrom(1000000);
let positions = 0, actions = 0, rejected = 0;
// Skill candidates can fail the final self-check. Compare both engines on the
// rejection as well, then keep sampling until a genuine legal step is found.
function compare(state, move) {
  const clean = { ...state, history: [] };
  const expected = baseline.executeMove(clean, move);
  const actual = current.executeMove(clean, move);
  assert.deepEqual(actual, expected);
  const search = current.executeMove(clean, move, 'search');
  assert.deepEqual(search, { ...actual, history: [] });
  if (expected.moveCount === state.moveCount) {
    assert.equal(expected, clean);
    assert.equal(actual, clean);
    rejected++;
    return null;
  }
  if (move.throwAfterJump) assert.deepEqual(actual, step(baseline, state, move));
  actions++;
  return expected;
}
for (let id = 60000; id < 60120; id++) {
  let { state } = start(baseline, id);
  for (let i = 0; i < 16 && state.phase === 'playing'; i++) {
    const before = JSON.stringify(state);
    if (process.argv.includes('--full')) {
      for (const owner of ['white', 'black']) {
        assert.equal(current.isCheck(state.board, owner, state.poison), baseline.isCheck(state.board, owner, state.poison));
        assert.equal(current.hasNoLegalMoves(state, owner), baseline.hasNoLegalMoves(state, owner));
        assert.equal(current.evaluatePosition(state, owner), baseline.evaluatePosition(state, owner));
      }
    }
    const moves = baseline.generateChessAiMoves(state);
    assert.deepEqual(current.generateChessAiMoves(state), moves);
    assert.deepEqual(current.generateChessAiMoves(state, true), baseline.generateChessAiMoves(state, true));
    if (!moves.length) throw new Error('No moves during play');
    for (const m of [moves[Math.floor(random() * moves.length)], moves.at(-1)]) {
      compare(state, m);
    }
    assert.equal(JSON.stringify(state), before);
    positions++;
    let next;
    const index = Math.floor(random() * moves.length);
    for (let j = 0; !next && j < moves.length; j++) next = compare(state, moves[(index + j) % moves.length]);
    assert.ok(next, 'At least one valid action required');
    state = next;
  }
}
console.log('Matched normal/tactical lists in', positions, 'positions and', actions, 'accepted actions and', rejected, 'rejections');
