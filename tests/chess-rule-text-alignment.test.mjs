import { test } from 'node:test';
import assert from 'node:assert/strict';

import { createInitialState, findCriticalPieces, getPiece } from '../src/game/chess/board.ts';
import { executeMove, getLegalMoves } from '../src/game/chess/engine.ts';
import { getRawMoves } from '../src/game/chess/moves.ts';
import { CRITICAL_PIECES } from '../src/game/chess/types.ts';

const piece = (type, owner = 'white') => ({ type, owner });
const key = (pos) => `${pos.row},${pos.col}`;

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
    decryptionActive: false,
    decryptionStep: 0,
    hasOstrich: { white: false, black: false },
    sacrificeCount: { white: 0, black: 0 },
  };
}

function hasMove(moves, row, col, isCapture) {
  return moves.some((move) => move.to.row === row && move.to.col === col && move.isCapture === isCapture);
}

test('U and S stay critical: a lone spaceman/starship is not auto-checkmate', () => {
  assert.deepEqual(CRITICAL_PIECES, ['K', 'G', 'U', 'S']);

  for (const type of ['U', 'S']) {
    const state = blankState();
    state.board[11][11] = null;
    state.board[5][5] = piece(type);
    assert.ok(
      findCriticalPieces(state.board, 'white').some((pos) => key(pos) === '5,5'),
      `${type} must remain a critical piece`,
    );
  }
});

test('king merging with its own rocket becomes U instead of losing the king', () => {
  const state = blankState();
  state.board[11][11] = null;
  state.board[5][5] = piece('K');
  state.board[5][6] = piece('X');

  const result = executeMove(state, { from: { row: 5, col: 5 }, to: { row: 5, col: 6 } });
  assert.deepEqual(getPiece(result.board, { row: 5, col: 6 }), piece('U'));
  assert.equal(result.phase, 'playing', 'merging must not be treated as losing the king');
  assert.equal(result.currentPlayer, 'black');
  assert.ok(findCriticalPieces(result.board, 'white').some((pos) => key(pos) === '5,6'));
});

test('catgirl retains 5x5 cat moves through dose three, king-only from dose four', () => {
  const state = blankState();
  state.board[5][5] = piece('G');
  state.board[3][4] = piece('R', 'black'); // 猫只能吃老鼠，不能吃车
  state.board[3][3] = null;

  const clean = getRawMoves(state.board, { row: 5, col: 5 }, piece('G'), 0);
  assert.ok(hasMove(clean, 3, 3, false), 'clean catgirl reaches the 5x5 outer ring like a cat');
  assert.equal(hasMove(clean, 3, 4, true), false, 'catgirl cat-side cannot eat a non-mouse');

  state.board[3][4] = null;
  state.board[3][3] = piece('M', 'black');
  const capture = getRawMoves(state.board, { row: 5, col: 5 }, piece('G'), 0);
  assert.equal(hasMove(capture, 3, 3, true), true, 'catgirl cat-side can eat a mouse');

  for (const dose of [1,2,3]) {
    const immune = getRawMoves(state.board, { row: 5, col: 5 }, piece('G'), dose);
    assert.deepEqual(immune, capture);
  }
  const poisoned = getRawMoves(state.board, { row: 5, col: 5 }, piece('G'), 4);
  assert.equal(hasMove(poisoned, 3, 3, true), false, 'poisoned catgirl loses the cat reach');
  assert.ok(hasMove(poisoned, 4, 4, false), 'poisoned catgirl still moves like a king');
});

test('cannon captures only over a mount in its adjacent four squares', () => {
  const board = blankState().board;
  board[5][5] = piece('C');
  board[5][6] = piece('P');
  board[5][8] = piece('R', 'black');

  const adjacentMount = getRawMoves(board, { row: 5, col: 5 }, piece('C'));
  assert.equal(hasMove(adjacentMount, 5, 8, true), true, 'adjacent mount supports the capture');

  board[5][6] = null;
  board[5][7] = piece('P');
  board[5][9] = piece('R', 'black');
  const farMount = getRawMoves(board, { row: 5, col: 5 }, piece('C'));
  assert.equal(hasMove(farMount, 5, 9, true), false, 'a mount two squares away is not a mount');

  board[5][7] = null;
  board[5][8] = null;
  board[5][7] = piece('R', 'black');
  const noMount = getRawMoves(board, { row: 5, col: 5 }, piece('C'));
  assert.equal(hasMove(noMount, 5, 7, true), false, 'without an adjacent mount the cannon cannot capture');
});

test('other pieces cannot capture a unit inside a whale exclusion zone', () => {
  const state = blankState();
  state.board[5][5] = piece('H', 'black');
  state.board[5][6] = piece('P', 'black');
  state.board[5][8] = piece('R');

  const moves = getLegalMoves(state, { row: 5, col: 8 });
  assert.equal(hasMove(moves, 5, 6, true), false, 'capturing the piece inside the whale zone is illegal');
});

test('mouse at poison -1 can make only one knight hop, not a repeated knight ride', () => {
  const state = blankState();
  state.board[5][5] = piece('M');

  const clean = getRawMoves(state.board, { row: 5, col: 5 }, piece('M'), 0);
  assert.ok(hasMove(clean, 9, 7, false), 'clean mouse can repeat the same knight vector');

  const poisoned = getRawMoves(state.board, { row: 5, col: 5 }, piece('M'), 1);
  assert.ok(hasMove(poisoned, 7, 6, false), 'poison -1 keeps exactly one knight hop');
  assert.equal(hasMove(poisoned, 9, 7, false), false, 'poison -1 forbids a second knight hop');
});

test('sacrifice accepts both Z and IZ and clears their poison keys', () => {
  const state = blankState();
  state.board[5][5] = piece('W');
  state.board[5][6] = piece('Z');
  state.board[5][8] = piece('IZ');
  state.poison['white_Z_5_6'] = 2;
  state.poison['white_IZ_5_8'] = 1;

  const zResult = executeMove(state, {
    from: { row: 5, col: 5 },
    to: { row: 5, col: 5 },
    isWitchSkill: 'sacrifice',
    witchSkillTarget: { row: 5, col: 6 },
  });
  assert.equal(getPiece(zResult.board, { row: 5, col: 6 }), null);
  assert.equal(zResult.sacrificeCount.white, 1);
  assert.equal(zResult.poison['white_Z_5_6'], undefined);

  // A sacrifice is local to the witch, for both Z and IZ.
  assert.equal(executeMove(state, {
    from: { row: 5, col: 5 }, to: { row: 5, col: 5 },
    isWitchSkill: 'sacrifice', witchSkillTarget: { row: 5, col: 8 },
  }), state, 'a distant skeleton cannot be sacrificed');
  const izState = structuredClone(state);
  izState.board[5][7] = piece('W');
  const izResult = executeMove(izState, {
    from: { row: 5, col: 7 },
    to: { row: 5, col: 7 },
    isWitchSkill: 'sacrifice',
    witchSkillTarget: { row: 5, col: 8 },
  });
  assert.equal(getPiece(izResult.board, { row: 5, col: 8 }), null);
  assert.equal(izResult.sacrificeCount.white, 1);
  assert.equal(izResult.poison['white_IZ_5_8'], undefined);
});

test('decryption runs the player-facing order 1 -> 2 -> 4 -> 3', () => {
  const state = blankState();
  state.board[5][5] = piece('A');
  state.board[5][7] = piece('A');
  state.board[7][6] = piece('X');
  state.board[0][0] = piece('R', 'black');

  const activated = executeMove(state, {
    from: { row: -1, col: -1 },
    to: { row: -1, col: -1 },
    isDecryption: true,
  });
  assert.equal(activated.decryptionActive, true);
  assert.equal(activated.decryptionStep, 2);
  assert.equal(activated.currentPlayer, 'black', 'opponent takes action 2');

  const action2 = executeMove(activated, { from: { row: 0, col: 0 }, to: { row: 0, col: 1 } });
  assert.equal(action2.decryptionStep, 4);
  assert.equal(action2.currentPlayer, 'black', 'same opponent immediately takes action 4');

  const action4 = executeMove(action2, { from: { row: 0, col: 1 }, to: { row: 0, col: 2 } });
  assert.equal(action4.decryptionStep, 3);
  assert.equal(action4.currentPlayer, 'white', 'decipherer now takes action 3');

  const action3 = executeMove(action4, { from: { row: 11, col: 11 }, to: { row: 10, col: 10 } });
  assert.equal(action3.decryptionActive, false);
  assert.equal(action3.decryptionStep, 0);
  assert.equal(action3.currentPlayer, 'black', 'normal turn order resumes after action 3');
});

test('starship deployment rejects X (rocket is promotion-only) and accepts non-critical IW', () => {
  const state = blankState();
  state.board[4][4] = piece('S');

  const rocket = executeMove(state, {
    from: { row: 4, col: 4 },
    to: { row: 4, col: 5 },
    isStarshipDeploy: true,
    starshipDeployType: 'X',
  });
  assert.equal(rocket, state, 'X deployment must be rejected without consuming the turn');

  const antiWitch = executeMove(state, {
    from: { row: 4, col: 4 },
    to: { row: 4, col: 5 },
    isStarshipDeploy: true,
    starshipDeployType: 'IW',
  });
  assert.deepEqual(getPiece(antiWitch.board, { row: 4, col: 5 }), piece('IW'));
});
