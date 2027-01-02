import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSeededRandom } from '../src/game/ai/difficulty.ts';
import { chooseChessAiMove, generateChessAiMoves } from '../src/game/chess/ai.ts';
import {
  computeStateHash, coordName, createInitialState, findCriticalPieces,
  getPiece, opponent, parseCoord, pieceKey,
} from '../src/game/chess/board.ts';
import { evaluatePosition, exchangeValue } from '../src/game/chess/evaluation.ts';
import { probeEndgame } from '../src/game/chess/endgame.ts';
import { executeMove, getLegalMoves, hasNoLegalMoves, isCheck } from '../src/game/chess/engine.ts';
import { getAttackRange } from '../src/game/chess/rules.ts';
import { ALL_PIECE_TYPES, BOARD_SIZE } from '../src/game/chess/types.ts';
import { examples, lessons, match, replayScene, setupScene } from '../src/game/chess/theater.ts';
import { CHESS_MATE_SCORE } from '../src/game/chess/values.ts';

const position = (white, black) => setupScene({ white, black });
const moveAt = (from, to) => ({ from: parseCoord(from), to: parseCoord(to) });
const notation = move => coordName(move.from) + ' ' + coordName(move.to);
const at = (state, square) => getPiece(state.board, parseCoord(square));
const choose = (state, tier = 4) => {
  const original = structuredClone(state);
  const answer = chooseChessAiMove(state, tier, () => 0.42);
  assert.deepEqual(state, original, 'search must not change the game or the history');
  assert.ok(answer && Number.isFinite(answer.score) && answer.nodes >= 1);
  return answer;
};

test('check fast path agrees with the attack map on mixed boards, including poison', () => {
  const rng = createSeededRandom(193);
  const next = n => Math.floor(rng() * n);
  for (let sample = 0; sample < 400; sample++) {
    const state = position({ C9: 'K' }, { K3: 'K' });
    for (let i = 0; i < 30; i++) {
      const row = next(BOARD_SIZE), col = next(BOARD_SIZE);
      const p = { owner: next(2) ? 'white' : 'black', type: ALL_PIECE_TYPES[next(ALL_PIECE_TYPES.length)] };
      state.board[row][col] = p;
      state.poison[pieceKey(p, { row, col })] = next(5);
    }
    for (const side of ['white', 'black']) {
      const critical = findCriticalPieces(state.board, side);
      const area = getAttackRange(state.board, opponent(side), state.poison);
      const expected = !critical.length || critical.some(p => area.has(p.row + ',' + p.col));
      assert.equal(isCheck(state.board, side, state.poison), expected, 'sample ' + sample + ' ' + side);
    }
  }
});

test('checkmate outranks stalemate and a draw is neutral for either player', () => {
  const state = position({ C3: 'K', B5: 'Q' }, { A1: 'K' });
  const draw = executeMove(state, moveAt('B5', 'B3'));
  assert.equal(draw.phase, 'draw');
  assert.equal(evaluatePosition(draw, 'white'), 0);
  assert.equal(evaluatePosition(draw, 'black'), 0);
  const win = choose(state);
  assert.equal(win.score, CHESS_MATE_SCORE);
  assert.equal(executeMove(state, win.move).phase, 'white_wins');
  assert.equal(chooseChessAiMove(draw, 5), null);
});

test('a forced draw at the turn limit is not mistaken for winning material', () => {
  const state = position({ B11: 'K', D9: 'Q' }, { K1: 'K', D5: 'R' });
  state.moveCount = 19;
  state.maxRounds = 10;
  const result = choose(state);
  assert.equal(result.score, 0);
  assert.equal(executeMove(state, result.move).phase, 'draw');
});

test('search avoids a poisoned pawn and accounts for an immediate recapture', () => {
  const state = position({ B11: 'K', D8: 'Q' }, { L1: 'K', G4: 'R', D4: 'P' });
  const greedy = choose(state, 2);
  assert.equal(notation(greedy.move), 'D8 D4');
  for (const tier of [3, 4, 5]) {
    const best = choose(state, tier);
    assert.notEqual(notation(best.move), 'D8 D4');
    assert.ok(best.depth >= 2);
  }
});

test('poison changes exchanges at actual ability thresholds', () => {
  assert.ok(exchangeValue('R', 3) < exchangeValue('P'));
  assert.equal(exchangeValue('T', 3), exchangeValue('T', 0));
  assert.ok(exchangeValue('T', 4) < exchangeValue('T', 3));
  assert.equal(exchangeValue('J', 7), exchangeValue('J', 0));
  const state = position({ A11: 'K', F7: 'Q' }, { L2: 'K', F4: 'R', H7: 'B' });
  state.poison.black_R_3_5 = 3;
  assert.equal(notation(choose(state, 2).move), 'F7 H7');
  assert.equal(evaluatePosition(state, 'white'), -evaluatePosition(state, 'black'));
});

test('the whale can win on an empty destination and enemy rockets are not free gains', () => {
  const whale = position({ A12: 'K', F7: 'H' }, { F5: 'K', L1: 'N' });
  const result = choose(whale, 3);
  assert.equal(notation(result.move), 'F7 F6');
  assert.equal(executeMove(whale, result.move).phase, 'white_wins');
  const rocket = position({ B11: 'K', D7: 'Q' }, { L1: 'K', D4: 'X' });
  assert.notEqual(notation(choose(rocket).move), 'D7 D4');
});

test('starship uses legal deployments and its estimate never books dozens of future moves', () => {
  const state = position({ F7: 'S' }, { L1: 'K' });
  const open = evaluatePosition(state, 'white');
  assert.ok(open > 0 && open < 3 * exchangeValue('M'));
  const best = choose(state, 2);
  assert.equal(best.move.isStarshipDeploy, true);
  const next = executeMove(state, best.move);
  assert.equal(getPiece(next.board, best.move.to).owner, 'white');
  assert.equal(at(next, 'F7').type, 'S');
  state.moveCount = 649;
  assert.ok(evaluatePosition(state, 'white') < open);
});

test('each animated lesson starts from its own position and executes a real move', () => {
  const frames = lessons.map(lesson => {
    const steps = replayScene(lesson);
    assert.equal(steps[0].state.stateHashes[0], computeStateHash(steps[0].state));
    assert.equal(steps.at(-1).state.moveCount, lesson.path.length);
    assert.equal(steps.length, lesson.notes.length + 1);
    return steps.at(-1).state;
  });
  assert.equal(isCheck(frames[0].board, 'white'), false);
  assert.equal(at(frames[1], 'J7').type, 'C');
  assert.equal(at(frames[2], 'G6').type, 'T');
  assert.equal(at(frames[3], 'G6').type, 'RB');
  assert.equal(frames[4].poison.white_R_4_5, 1);
  for (const square of ['E5','F5','G5']) assert.equal(at(frames[5], square), null);
  assert.equal(at(frames[6], 'F7').type, 'U');
});

for (const example of examples) {
  test('recorded AI game is reproducible with the advertised levels: ' + example.title[0], () => {
    const rng = createSeededRandom(example.players.seed);
    let state = setupScene(example);
    assert.equal(example.notes.length, example.path.length);
    for (const line of example.path) {
      const result = chooseChessAiMove(state, example.players[state.currentPlayer], rng);
      assert.equal(notation(result.move), line);
      state = executeMove(state, result.move);
    }
    assert.equal(state.phase, 'white_wins');
    assert.deepEqual(state.board, replayScene(example).at(-1).state.board);
  });
}

// 原新手档在此残局只有一枚王。保留原位置排序、吃子偏好及随机序列，避免更换对手。
function originalDefender(state, rng) {
  const value = ({ to }) => {
    const center = Math.max(0, 5.5 - (Math.abs(to.row - 5.5) + Math.abs(to.col - 5.5)));
    const edge = Math.max(0, Math.abs(to.col - 5.5) - 2);
    return (getPiece(state.board, to) ? 980 : 0) + (center * .32 * 10 + edge * .18 * 10) * .2;
  };
  const moves = generateChessAiMoves(state).sort((a, b) => value(b) - value(a));
  const captures = moves.filter(m => getPiece(state.board, m.to));
  const pool = captures.length > 0 && rng() < .25 ? captures : moves;
  return pool[Math.floor(rng() * pool.length)];
}

test('hard AI closes the two-rook ending across the twelve original defender seeds', () => {
  for (let seed = 1; seed <= 12; seed++) {
    let n = seed;
    let state = setupScene(match);
    const rng = () => (n = n * 16807 % 2147483647) / 2147483647;
    while (state.phase === 'playing' && state.moveCount < 16) {
      const move = state.currentPlayer === 'white' ? chooseChessAiMove(state, 4).move : originalDefender(state, rng);
      state = executeMove(state, move);
    }
    assert.equal(state.phase, 'white_wins', 'seed ' + seed);
  }
});

test('rotated black-side rook ending can be converted too', () => {
  let state = position({ E10: 'K' }, { G3: 'K', J5: 'R', I4: 'R' });
  state.currentPlayer = 'black';
  state.stateHashes = [computeStateHash(state)];
  const rng = createSeededRandom(42);
  while (state.phase === 'playing' && state.moveCount < 16) {
    const result = chooseChessAiMove(state, state.currentPlayer === 'black' ? 4 : 1, rng);
    state = executeMove(state, result.move);
  }
  assert.equal(state.phase, 'black_wins');
});

test('opening moves stay inside the legal move list or trigger a real, safe ability', () => {
  const initial = createInitialState();
  for (const move of generateChessAiMoves(initial)) {
    const next = executeMove(initial, move);
    assert.equal(next.moveCount, 1);
    assert.equal(isCheck(next.board, 'white', next.poison), false);
    if (!move.isWitchSkill && !move.isQueenToOstrich) {
      const legal = getLegalMoves(initial, move.from).map(m => coordName(m.to));
      assert.ok(legal.includes(coordName(move.to)));
    }
  }
});

test('starships cannot capture any of the four critical identities', () => {
  for (const target of ['U', 'S', 'K', 'G']) {
    const s = position({ D5: 'S' }, { F6: target });
    assert.ok(!getLegalMoves(s, parseCoord('D5')).some(m => coordName(m.to) === 'F6'));
  }
});

test('temporary control of a mouse is a legal reply when a king has no escapes', () => {
  const state = position({ C3: 'K', B3: 'Q', H7: 'M' }, { A1: 'K' });
  state.currentPlayer = 'black';
  assert.ok(hasNoLegalMoves(state, 'black'));
  state.blueCheeseMouseKey = 'white_M_6_7';
  state.blueCheeseControl = 'black';
  assert.equal(hasNoLegalMoves(state, 'black'), false);
  const best = choose(state, 3);
  assert.equal(coordName(best.move.from), 'H7');
  const next = executeMove(state, best.move);
  assert.equal(next.blueCheeseControl, null);
  assert.equal(next.currentPlayer, 'white');
  assert.equal(getPiece(next.board, best.move.to)?.owner, 'white');
});

test('a third repetition is a draw even when a capture looks profitable', () => {
  const s = position({ B11: 'K', D9: 'Q' }, { K1: 'K', D5: 'R' });
  const capture = moveAt('D9','D5');
  const repeated = computeStateHash(executeMove(s, capture));
  s.stateHashes.push(repeated, repeated);
  assert.equal(executeMove(s, capture).phase, 'draw');
  assert.notEqual(notation(choose(s, 2).move), 'D9 D5');
});

test('a transformation during the search must not change the previous position', () => {
  const state = position({ C11: 'K', D9: 'Q' }, { K1: 'K' });
  const next = executeMove(state, { ...moveAt('D9', 'D9'), isQueenToOstrich: true });
  assert.equal(next.hasOstrich.white, true);
  assert.equal(state.hasOstrich.white, false);
  assert.equal(at(state, 'C11').type, 'K');
  assert.equal(at(next, 'C11').type, 'G');
});

test('rook closing technique works with a stronger defense and new positions', () => {
  for (const [white, black, tier, defender] of [
    [match.white, match.black, 4, 3],
    [match.white, match.black, 5, 4],
    [{ B10: 'K', E7: 'R', I9: 'R' }, { F5: 'K' }, 4, 3],
    [{ A12: 'K', B9: 'R', K9: 'R' }, { F6: 'K' }, 4, 3],
    [{ J11: 'K', B7: 'R', D9: 'R' }, { F4: 'K' }, 4, 3],
    [{ J2: 'K', H5: 'R', I4: 'R' }, { C8: 'K' }, 4, 3],
  ]) {
    let s = position(white, black);
    assert.equal(isCheck(s.board, 'black'), false);
    while (s.phase === 'playing' && s.moveCount < 24) {
      const best = chooseChessAiMove(s, s.currentPlayer === 'white' ? tier : defender);
      s = executeMove(s, best.move);
    }
    assert.equal(s.phase, 'white_wins', JSON.stringify(white));
  }
});

test('a crowded midgame still budgets replies before spending nodes on exchanges', () => {
  let state = createInitialState();
  for (const line of ['B9 B7', 'G3 G5', 'E9 E7', 'I3 I5', 'H9 H7', 'J1 H5', 'E10 E8', 'H5 H7', 'G11 F9', 'B4 B6', 'F9 F7']) {
    const [from, to] = line.split(' ');
    assert.ok(getLegalMoves(state, parseCoord(from)).some(m => coordName(m.to) === to));
    state = executeMove(state, moveAt(from, to));
  }
  const best = choose(state);
  assert.ok(best.depth >= 2);
  assert.ok(best.nodes <= 1500);
});

test('equal material is worth more with a real shot, promotion lane, prey or sweep', () => {
  const pairs = [
    [position({ A12: 'K', D7: 'C', E7: 'P' }, { L1: 'K', J7: 'R' }),
      position({ A12: 'K', D7: 'C', F7: 'P' }, { L1: 'K', J7: 'R' })],
    [position({ A12: 'K', F2: 'P' }, { L1: 'K', G1: 'X' }),
      position({ A12: 'K', F2: 'P' }, { L1: 'K', F1: 'X' })],
    [position({ A12: 'K', F7: 'T' }, { K2: 'K', G6: 'M' }),
      position({ A12: 'K', F7: 'T' }, { K2: 'K', J6: 'M' })],
    [position({ A12: 'K', F7: 'H' }, { K2: 'K', E5: 'R', F5: 'Q' }),
      position({ A12: 'K', F7: 'H' }, { K2: 'K', E4: 'R', F4: 'Q' })],
  ];
  for (const [active, passive] of pairs) {
    assert.ok(evaluatePosition(active, 'white') > evaluatePosition(passive, 'white'));
    assert.equal(evaluatePosition(active, 'white'), -evaluatePosition(active, 'black'));
  }
  assert.ok(exchangeValue('M', 7) < exchangeValue('M', 6));
  assert.equal(exchangeValue('RB', 8), 0);
  assert.equal(exchangeValue('R', 4), 0);
});

test('three-piece endings agree with all engine replies on sampled boards, including draws', () => {
  const rng = createSeededRandom(9623);
  const square = () => coordName({ row: Math.floor(12 * rng()), col: Math.floor(12 * rng()) });
  let samples = 0, draws = 0;
  for (const type of ['R', 'Q', 'M', 'RB']) {
    for (let i = 0; i < 80; i++) {
      const s = position({ [square()]: 'K', [square()]: type }, { [square()]: 'K' });
      if (i % 2) s.currentPlayer = 'black';
      const entry = probeEndgame(s);
      if (!entry || isCheck(s.board, opponent(s.currentPlayer))) continue;
      const replies = generateChessAiMoves(s).filter(m => !m.isQueenToOstrich);
      if (!replies.length) continue;
      const distances = replies.map(move => {
        const next = executeMove(s, move);
        if (next.phase === 'white_wins') return 0;
        if (next.phase === 'draw') return Infinity;
        return probeEndgame(next)?.plies ?? Infinity;
      });
      const backedUp = (i % 2 ? Math.max(...distances) : Math.min(...distances)) + 1;
      assert.equal(entry.plies ?? Infinity, backedUp);
      if (!Number.isFinite(backedUp)) draws++;
      samples++;
    }
  }
  assert.ok(samples > 200 && draws > 0);
});

test('a single major piece converts against a resisting king on either side', () => {
  for (const [k, p, b, type, attacker] of [
    ['C8', 'H6', 'B2', 'Q', 'white'], ['D7', 'F6', 'B3', 'Q', 'black'],
    ['J9', 'C9', 'F4', 'Q', 'white'], ['C6', 'D6', 'A2', 'R', 'black'],
    ['F10', 'C8', 'H3', 'R', 'white'], ['F10', 'B8', 'H3', 'RB', 'black'],
  ]) {
    const strong = { [k]: 'K', [p]: type }, weak = { [b]: 'K' };
    let s = attacker === 'white' ? position(strong, weak) : position(weak, strong);
    s.currentPlayer = attacker;
    s.stateHashes = [computeStateHash(s)];
    const distance = probeEndgame(s).plies;
    assert.ok(distance > 0 && distance <= 60);
    for (let i = 0; i < distance; i++) {
      const answer = chooseChessAiMove(s, 4);
      s = executeMove(s, answer.move);
      assert.equal(probeEndgame(s).plies, distance - i - 1);
    }
    assert.equal(s.phase, attacker + '_wins');
  }
});

test('table ignores neither poisoned pieces nor items, turn limits or immediate draws', () => {
  const s = position({ F10: 'K', C8: 'R' }, { H3: 'K' });
  s.poison.white_R_7_2 = 1;
  assert.equal(probeEndgame(s), null);
  s.poison = {};
  s.board[4][4] = 'CM';
  assert.equal(probeEndgame(s), null);
  s.board[4][4] = null;
  s.maxRounds = 2;
  assert.equal(choose(s).score, 0);
  const draw = position({ K11: 'K', C5: 'Q' }, { C4: 'K' });
  draw.currentPlayer = 'black';
  assert.equal(probeEndgame(draw).plies, null);
  assert.equal(notation(choose(draw).move), 'C4 C5');
});

test('the same K+E and K+P boards distinguish sidesteps, double steps and rook underpromotion', () => {
  for (const level of [4, 5]) {
    for (const [a, p, b, type, expected, promote] of [
      ['B2', 'D3', 'D2', 'E', 'D3 C3'],
      ['A1', 'A9', 'B9', 'P', 'A9 A7'],
      ['A5', 'B2', 'A3', 'P', 'B2 B1', 'R'],
    ]) {
      const s = position({ [a]: 'K', [p]: type }, { [b]: 'K' });
      const response = choose(s, level);
      assert.equal(notation(response.move), expected);
      assert.equal(response.move.promoteTo, promote);
      assert.equal(response.score, CHESS_MATE_SCORE - probeEndgame(s).plies);
      const next = executeMove(s, response.move);
      assert.equal(probeEndgame(next).plies, probeEndgame(s).plies - 1);
      if (promote) {
        assert.equal(executeMove(s, { ...response.move, promoteTo: 'Q' }).phase, 'draw');
        assert.equal(probeEndgame(next).plies, 12);
      } else {
        const other = position({ [a]: 'K', [p]: type === 'P' ? 'E' : 'P' }, { [b]: 'K' });
        assert.equal(probeEndgame(other).plies, null);
      }
    }
  }
  const defense = position({ B10: 'K', E6: 'E' }, { H7: 'K' });
  defense.currentPlayer = 'black';
  defense.stateHashes = [computeStateHash(defense)];
  assert.equal(notation(choose(defense).move), 'H7 G6');
  assert.equal(probeEndgame(executeMove(defense, moveAt('H7', 'H6'))).attacker, 'white');
  assert.ok(probeEndgame(executeMove(defense, moveAt('H7', 'H6'))).plies > 0);
});

test('runner endings honor color symmetry, items, poison, special states, blocked advances and time', () => {
  const normal = position({ B2: 'K', D3: 'E' }, { D2: 'K' });
  const flipped = position({ I11: 'K' }, { K11: 'K', I10: 'E' });
  flipped.currentPlayer = 'black';
  flipped.stateHashes = [computeStateHash(flipped)];
  assert.equal(probeEndgame(normal).plies, probeEndgame(flipped).plies);
  assert.equal(notation(choose(flipped).move), 'I10 J10');
  const limited = { ...normal, maxRoundsEnabled:true, maxRounds:2 };
  assert.equal(choose(limited).score, 0);
  assert.equal(probeEndgame({ ...normal, decryptionActive:true }), null);
  assert.equal(probeEndgame({ ...normal, blueCheeseControl:'white' }), null);
  assert.equal(probeEndgame({ ...normal, poison:{ white_E_2_3:1 } }), null);
  normal.board[11][7] = 'poison';
  assert.equal(probeEndgame(normal), null);
  assert.equal(probeEndgame(position({ A1:'K', C1:'E' }, { E3:'K' })), null);
  const blocked = position({ A8:'K', A9:'P' }, { E3:'K' });
  assert.notEqual(notation(choose(blocked).move), 'A9 A7');
  for (const [side,type] of [['white','E'],['black','P']]) {
    let s = side==='white' ? position({ B2:'K', D3:type }, { D2:'K' })
      : position({ K4:'K' }, { L12:'K', L4:type });
    s.currentPlayer=side;
    s.stateHashes=[computeStateHash(s)];
    const plies=probeEndgame(s).plies;
    assert.ok(plies > 0);
    for (let i=0;i<plies;i++) {
      s=executeMove(s, chooseChessAiMove(s,4).move);
      assert.equal(probeEndgame(s).plies,plies-i-1);
    }
    assert.equal(s.phase,side+'_wins');
  }
});

test('stored endgame data is interchangeable with the generated tables', async () => {
  const { readFileSync } = await import('node:fs');
  const { gunzipSync } = await import('node:zlib');
  const { installEndgame, missingEndgames } = await import('../src/game/chess/endgame.ts');
  const states = [
    position({ B2:'K', D3:'E' }, { D2:'K' }),
    position({ A1:'K', A9:'P' }, { B9:'K' }),
    position({ A5:'K', B2:'P' }, { A3:'K' }),
    position({ C6:'K', D6:'R' }, { A2:'K' }),
    position({ B7:'K', A4:'M' }, { F2:'K' }),
    position({ B7:'K', A4:'Q' }, { F2:'K' }),
  ];
  const before=states.map(probeEndgame);
  assert.throws(()=>installEndgame('E',new Uint8Array(123)), /Invalid endgame/);
  for (const [name,file] of [['majors','majors'],['P','pawn'],['E','elephant']]) {
    const data=readFileSync(new URL('../src/game/chess/tables/'+file+'.bin',import.meta.url));
    installEndgame(name,gunzipSync(data));
  }
  assert.deepEqual(states.map(probeEndgame),before);
  for (const s of states) assert.deepEqual(missingEndgames(s),[]);
});
