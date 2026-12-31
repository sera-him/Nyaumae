import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL_PIECE_TYPES, CRITICAL_PIECES } from '../src/game/chess/types.ts';
import { createInitialState, pieceKey } from '../src/game/chess/board.ts';
import { attacksCritical } from '../src/game/chess/threats.ts';
import { getRawMoves } from '../src/game/chess/moves.ts';
import { isCheck, prunePoisonKeys } from '../src/game/chess/engine.ts';
import { boardActivity } from '../src/game/chess/activity.ts';
import { exchangeValue } from '../src/game/chess/evaluation.ts';

function blank() {
  const state = createInitialState();
  for (const row of state.board) row.fill(null);
  return state;
}
const coord = index => ({row:Math.floor(index / 12), col:index % 12});
function put(s, pos, p) { s.board[pos.row][pos.col] = p; }

test('direct check queries match raw captures for all 25 types, both colors, every destination and four poison levels', () => {
  const s = blank();
  let cases = 0;
  for (const owner of ['white', 'black']) {
    const other = owner === 'white' ? 'black' : 'white';
    for (const start of [0, 65]) {
      const pos = coord(start);
      for (const type of ALL_PIECE_TYPES) {
        const piece = {type, owner};
        put(s, pos, piece);
        for (const layers of [0, 1, 2, 4]) {
          const poison = layers ? { [pieceKey(piece, pos)]: layers } : {};
          for (let i = 0; i < 144; i++) {
            if (i === start) continue;
            const to = coord(i);
            put(s, to, {type:CRITICAL_PIECES[i % 4], owner:other});
            const expected = getRawMoves(s.board, pos, piece, layers)
              .some(m => m.isCapture && m.to.row === to.row && m.to.col === to.col);
            assert.equal(attacksCritical(s.board, pos, piece, [to], poison), expected,
              [type, owner, start, i, layers].join('/'));
            cases++;
            put(s, to, null);
          }
        }
        put(s, pos, null);
      }
    }
  }
  assert.equal(cases, 57200);
});

test('direct rays stop only at landing points and respect cannon screens, multiple criticals, extras and whale fronts', () => {
  const s = blank();
  const from = {row:4,col:4};
  function check(type, targets, blockers, expected) {
    for (const row of s.board) row.fill(null);
    const piece = {type, owner:'black'};
    put(s, from, piece);
    for (const [r,c,b] of blockers) s.board[r][c] = b === 'D' ? 'poison' :
      b === 'CY' ? 'CY' : {type:'X', owner:b || 'black'};
    const positions = targets.map(([row, col], i) => {
      s.board[row][col] = {type:CRITICAL_PIECES[i], owner:'white'};
      return {row,col};
    });
    const direct = attacksCritical(s.board, from, piece, positions, {});
    assert.equal(direct, expected, JSON.stringify({type, targets, blockers}));
    assert.equal(isCheck(s.board, 'white', {}), expected);
  }
  check('M', [[10,7]], [[5,4], [6,5,'D'], [8,6,'CY']], true);
  check('RB', [[10,7]], [[6,5,'white']], false);
  check('C', [[4,10]], [[4,6]], false);
  check('C', [[4,10]], [[4,5,'white'], [4,7,'CY']], true);
  check('C', [[4,10]], [[4,5], [4,8]], false);
  check('C', [[4,5],[4,10]], [], true);
  check('R', [[4,10],[4,0]], [[4,6]], true);
  check('B', [[8,8]], [[5,5,'D'], [6,6,'CY']], true);
  check('H', [[4,5]], [[3,6]], false);
  check('H', [[4,5]], [[3,6,'white']], true);
  check('G', [[2,2]], [], false);
  check('S', [[4,5]], [], false);
});

test('fast leaf features preserve both signed threats on mixed, controlled, poisoned and blocked boards', () => {
  let seed = 85888;
  const n = limit => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor(seed / 4294967296 * limit);
  };
  for (let i = 0; i < 700; i++) {
    const s = blank();
    for (let j = 0; j < 42; j++) {
      const pos = coord(n(144));
      const owner = n(2) ? 'white' : 'black';
      const type = ALL_PIECE_TYPES[n(ALL_PIECE_TYPES.length)];
      const p = {type, owner};
      put(s, pos, p);
      if (n(5) === 0) s.poison[pieceKey(p,pos)] = n(5) + 1;
      if (type === 'M') {
        if (n(2)) s.fears[pieceKey(p,pos)] = 2;
        else s.blueCheeseMouseKey = pieceKey(p,pos);
      }
    }
    s.board[6][5] = {type:'K', owner:'white'};
    s.board[1][10] = {type:'G', owner:'black'};
    if (i % 3 === 0) s.board[6][4] = {type:'H', owner:'white'};
    for (const side of ['white','black']) {
      s.currentPlayer = side;
      const full = boardActivity(s, exchangeValue);
      const fast = boardActivity(s, exchangeValue, true);
      assert.equal(fast.immediate, full.immediate);
      assert.equal(fast.check, full.check);
    }
  }
});

test('sparse mark pruning rejects malformed coordinates and stale identities after a capture', () => {
  const s = blank();
  s.board[11][0] = {type:'M',owner:'white'};
  s.poison = {white_M_11_0:2, white_R_11_0:1, white_M_11_00:3, bad:4, black_Q_12_10:1};
  s.fears = {white_M_11_0:1, black_M_11_0:1, white_M_0_11:2, 'x_y_a_b':2};
  prunePoisonKeys(s);
  assert.deepEqual(s.poison, {white_M_11_0:2});
  assert.deepEqual(s.fears, {white_M_11_0:1});
});
