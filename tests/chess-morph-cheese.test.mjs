import { test } from 'node:test';
import assert from 'node:assert/strict';

import { createInitialState, getPiece } from '../src/game/chess/board.ts';
import { executeMove, getLegalMoves } from '../src/game/chess/engine.ts';
import { getRawMoves } from '../src/game/chess/moves.ts';
import { getNonCriticalVariety, isPoisonedRemoved } from '../src/game/chess/rules.ts';
import { CHESS_PIECE_VALUES } from '../src/game/chess/values.ts';

const piece = (type, owner = 'white') => ({ type, owner });
const at = (row, col) => ({ row, col });
const key = (owner, type, row, col) => `${owner}_${type}_${row}_${col}`;

function blankState() {
  const state = createInitialState();
  const board = Array.from({ length: 12 }, () => Array(12).fill(null));
  board[0][11] = piece('K', 'black');
  board[11][11] = piece('K', 'white');
  return {
    ...state,
    board,
    currentPlayer: 'white',
    phase: 'playing',
    moveCount: 0,
    poison: {},
    fears: {},
    history: [],
    stateHashes: [],
    hasOstrich: { white: false, black: false },
    sacrificeCount: { white: 0, black: 0 },
    blueCheeseControl: null,
    blueCheeseMouseKey: null,
  };
}

function hasMove(moves, row, col, isCapture) {
  return moves.some((move) => move.to.row === row && move.to.col === col && move.isCapture === isCapture);
}

function comparableMoves(moves) {
  return moves
    .map((move) => `${move.to.row},${move.to.col}:${move.isCapture ? 1 : 0}`)
    .sort();
}

test('witch spends one skeleton sacrifice to create morphing cheese CM', () => {
  const state = blankState();
  state.board[5][5] = piece('W');
  state.board[5][6] = piece('Z');
  state.poison[key('white', 'Z', 5, 6)] = 2;

  const sacrificed = executeMove(state, {
    from: at(5, 5), to: at(5, 5), isWitchSkill: 'sacrifice', witchSkillTarget: at(5, 6),
  });
  assert.equal(getPiece(sacrificed.board, at(5, 6)), null);
  assert.equal(sacrificed.sacrificeCount.white, 1);
  assert.equal(sacrificed.poison[key('white', 'Z', 5, 6)], undefined);

  const made = executeMove({ ...sacrificed, currentPlayer: 'white' }, {
    from: at(5, 5), to: at(5, 5), isWitchSkill: 'make_cheese',
    witchSkillTarget: at(5, 4), cheeseType: 'CM',
  });
  assert.equal(made.board[5][4], 'CM');
  assert.equal(made.sacrificeCount.white, 0);
});

test('morphing cheese cannot be created without a sacrifice charge', () => {
  const state = blankState();
  state.board[5][5] = piece('W');
  const move = {
    from: at(5, 5), to: at(5, 5), isWitchSkill: 'make_cheese',
    witchSkillTarget: at(5, 4), cheeseType: 'CM',
  };
  assert.equal(executeMove(state, move), state, 'engine must reject CM even if UI validation is bypassed');
});

test('M -> RB preserves poison stacks and uses the identical poison movement ladder', () => {
  const state = blankState();
  state.board[5][5] = piece('M');
  state.board[5][6] = 'CM';
  state.poison[key('white', 'M', 5, 5)] = 3;

  const result = executeMove(state, { from: at(5, 5), to: at(5, 6) });
  assert.deepEqual(getPiece(result.board, at(5, 6)), piece('RB'));
  assert.equal(result.poison[key('white', 'RB', 5, 6)], 3);
  assert.equal(result.poison[key('white', 'M', 5, 5)], undefined);
  assert.equal(result.poison[key('white', 'M', 5, 6)], undefined);

  for (let poisonCount = 0; poisonCount <= 7; poisonCount += 1) {
    const mouse = getRawMoves(result.board, at(5, 6), piece('M'), poisonCount);
    const rabbit = getRawMoves(result.board, at(5, 6), piece('RB'), poisonCount);
    assert.deepEqual(comparableMoves(rabbit), comparableMoves(mouse), `poison tier ${poisonCount}`);
  }
  assert.equal(isPoisonedRemoved(piece('RB'), 7), false);
  assert.equal(isPoisonedRemoved(piece('RB'), 8), true);
});

test('RB -> M also preserves poison instead of cleansing it', () => {
  const state = blankState();
  state.board[5][5] = piece('RB');
  state.board[5][6] = 'CM';
  state.poison[key('white', 'RB', 5, 5)] = 6;

  const result = executeMove(state, { from: at(5, 5), to: at(5, 6) });
  assert.deepEqual(getPiece(result.board, at(5, 6)), piece('M'));
  assert.equal(result.poison[key('white', 'M', 5, 6)], 6);
  assert.equal(result.poison[key('white', 'RB', 5, 5)], undefined);
});

test('other pieces spoil CM; rabbit on ordinary cheese has no mouse cheese effect', () => {
  const rookState = blankState();
  rookState.board[5][5] = piece('R');
  rookState.board[5][6] = 'CM';
  const rookResult = executeMove(rookState, { from: at(5, 5), to: at(5, 6) });
  assert.deepEqual(getPiece(rookResult.board, at(5, 6)), piece('R'));
  assert.notEqual(rookResult.board[5][6], 'CM');

  const rabbitState = blankState();
  rabbitState.board[5][5] = piece('RB');
  rabbitState.board[5][6] = 'CY';
  rabbitState.poison[key('white', 'RB', 5, 5)] = 2;
  const rabbitResult = executeMove(rabbitState, { from: at(5, 5), to: at(5, 6) });
  assert.deepEqual(getPiece(rabbitResult.board, at(5, 6)), piece('RB'));
  assert.equal(rabbitResult.poison[key('white', 'RB', 5, 6)], 2, 'yellow cheese must not cleanse a rabbit');
});

test('cat cannot eat rabbit; Maine Coon eats rabbit only', () => {
  const state = blankState();
  state.board[5][4] = piece('M', 'black');
  state.board[5][6] = piece('RB', 'black');
  state.board[5][7] = piece('P', 'black');

  state.board[5][5] = piece('T');
  const catMoves = getRawMoves(state.board, at(5, 5), piece('T'), 0);
  assert.equal(hasMove(catMoves, 5, 4, true), true, 'cat still eats mouse');
  assert.equal(hasMove(catMoves, 5, 6, true), false, 'cat cannot eat rabbit');

  state.board[5][5] = piece('Y');
  const maineMoves = getRawMoves(state.board, at(5, 5), piece('Y'), 0);
  assert.equal(hasMove(maineMoves, 5, 6, true), true, 'Maine Coon eats rabbit');
  assert.equal(hasMove(maineMoves, 5, 4, true), false, 'Maine Coon still cannot eat mouse');
  assert.equal(hasMove(maineMoves, 5, 7, true), false, 'Maine Coon cannot eat other pieces');
});

test('Maine Coon rays never frighten rabbit but still frighten mouse', () => {
  const state = blankState();
  state.board[5][5] = piece('Y');
  state.board[5][7] = piece('RB', 'black');
  state.board[7][4] = piece('M', 'black');

  const result = executeMove(state, { from: at(5, 5), to: at(5, 4) });
  assert.equal(result.fears[key('black', 'RB', 5, 7)], undefined);
  assert.ok((result.fears[key('black', 'M', 7, 4)] || 0) > 0, 'mouse is frightened');
  assert.ok(getLegalMoves(result, at(5, 7)).length > 0, 'rabbit remains movable after the ray');
});

test('eating a poisoned rabbit inherits poison exactly like eating a mouse', () => {
  const state = blankState();
  state.board[5][4] = piece('R');
  state.board[5][5] = piece('RB', 'black');
  state.poison[key('black', 'RB', 5, 5)] = 3;

  const result = executeMove(state, { from: at(5, 4), to: at(5, 5) });
  assert.equal(result.poison[key('white', 'R', 5, 5)], 3);
  assert.equal(result.poison[key('black', 'RB', 5, 5)], undefined);
});

test('rabbit is a mouse-form for starship materials and has the same AI value', () => {
  const state = blankState();
  state.board[5][5] = piece('RB');
  assert.deepEqual(getNonCriticalVariety(state.board, 'white'), { current: 1, total: 18 });
  assert.equal(CHESS_PIECE_VALUES.RB, CHESS_PIECE_VALUES.M);
});
