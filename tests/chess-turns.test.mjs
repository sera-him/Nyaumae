import test from 'node:test';
import assert from 'node:assert/strict';
import { getPiece, parseCoord as at, computeStateHash } from '../src/game/chess/board.ts';
import { executeMove, executeAntennaPush, undoMove, getLegalMoves, isCheck } from '../src/game/chess/engine.ts';
import { applyCommand, parseNotation, recordToText, replayRecord } from '../src/game/chess/record.ts';
import { setupScene } from '../src/game/chess/theater.ts';
import { useChessStore } from '../src/stores/chessStore.ts';

function play(state, line) {
  const cmd = parseNotation(line);
  assert.ok(cmd.ok, line);
  const result = applyCommand(state, cmd.cmd);
  assert.ok(result.ok, line + ' ' + result.code);
  return result.state;
}
function prepare(white, black) {
  const s = setupScene({white:{L12:'K', ...white}, black:{L1:'K', ...black}});
  s.stateHashes = [computeStateHash(s)];
  return s;
}

test('spells, transformation, deployment and the antenna sequence spend a full action and release expired status', () => {
  for (const [command, layout] of [
    ['PSN F6 F7', {F6:'W'}], ['CHS F6 F7 CY', {F6:'IW'}], ['BOM F6', {F6:'W'}],
    ['SAC F6 G6', {F6:'W', G6:'IZ'}], ['TRF F6 O', {F6:'Q'}],
    ['DEP F6 G6 N', {F6:'S'}], ['CRY W', {F6:'A', H6:'A', G8:'X'}],
  ]) {
    const s = prepare({...layout, C11:'M'}, {B1:'M'});
    s.blueCheeseControl = 'white';
    s.blueCheeseMouseKey = 'black_M_0_1';
    s.fears = {white_M_10_2:1, black_M_0_1:2};
    s.stateHashes = [computeStateHash(s)];
    const original = structuredClone(s);
    const next = play(s, command);
    assert.deepEqual(next.fears, {black_M_0_1:1}, command);
    assert.equal(next.blueCheeseControl, null, command);
    assert.equal(next.blueCheeseMouseKey, null);
    assert.equal(next.currentPlayer, 'black');
    assert.equal(next.moveCount, 1);
    assert.equal(next.history.length, 1);
    assert.equal(next.stateHashes.at(-1), computeStateHash(next));
    assert.deepEqual(executeMove(s, next.history[0].move, 'search'), {...next, history:[]});
    assert.deepEqual(undoMove(next), original);
    assert.deepEqual(s, original);
  }
});

test('the 1-2-4-3 order also applies when all three replies are skills, with accurate replay and undo', () => {
  const s = prepare({F6:'A', H6:'A', G8:'X', F10:'W'}, {B4:'W', B5:'Z'});
  const one = play(s, 'CRY W');
  const two = play(one, 'SAC B4 B5');
  const four = play(two, 'CHS B4 C4 CO');
  const three = play(four, 'PSN F10 G10');
  assert.deepEqual([one,two,four,three].map(g => [g.currentPlayer, g.decryptionStep, g.moveCount]), [
    ['black',2,1], ['black',4,2], ['white',3,3], ['black',0,4],
  ]);
  assert.equal(three.decryptionActive, false);
  assert.equal(three.sacrificeCount.black, 0);
  assert.deepEqual(undoMove(three), four);
  assert.deepEqual(undoMove(four), two);
  const replay = replayRecord(s, [recordToText(three.history)]);
  assert.ok(replay.ok);
  assert.deepEqual(replay.state, three);
});

test('invalid spell and promotion notation cannot create pieces, consume time or change a turn', () => {
  const s = prepare({F6:'IW', I6:'IZ', A2:'P', E2:'Z', G5:'M'});
  s.clockConfigId = 3;
  s.clock = {white:120000, black:120000};
  const before = structuredClone(s);
  for (const line of ['SAC F6 I6', 'PSN F6 C3', 'CHS F6 C3 CY', 'MOV A2 A1 M',
    'MOV A2 A1 K', 'MOV E2 E1 S', 'MOV G5 G6 Q', 'CRY W']) {
    const result = replayRecord(s, [line]);
    assert.equal(result.ok, false, line);
    assert.equal(result.applied, 0);
    assert.deepEqual(s, before);
  }
  useChessStore.setState({gameState:s, selectedPos:at('F6'), witchSkillMode:'sacrifice', gameStarted:true});
  useChessStore.getState().executeWitchSkill(at('I6'));
  assert.deepEqual(useChessStore.getState().gameState, before);
  const legal = play(s, 'MOV A2 A1 Q');
  assert.equal(getPiece(legal.board, at('A1')).type, 'Q');
});

test('the rocket position follows promotion, mutual destruction, a second rocket and whale clearance', () => {
  const s = prepare({F2:'E', K10:'X'}, {B1:'R'});
  const next = play(s, 'MOV F2 F1 X');
  assert.deepEqual(next.rocketPos.white, at('F1'));
  const gone = play(next, 'CAP B1 F1');
  assert.deepEqual(gone.rocketPos.white, at('K10'));
  assert.deepEqual(undoMove(gone), next);
  const whale = prepare({F7:'H'}, {G5:'X'});
  assert.deepEqual(whale.rocketPos.black, at('G5'));
  const cleared = play(whale, 'MOV F7 F6');
  assert.equal(getPiece(cleared.board, at('G5')), null);
  assert.equal(cleared.rocketPos.black, null);
});

test('a human throw, a notation throw and an AI jump obey the same self-check constraint', () => {
  const s = setupScene({white:{A8:'K', F8:'P', E11:'A'}, black:{L1:'K', L8:'R'}});
  const jump = {from:at('E11'), to:at('F9')};
  assert.equal(isCheck(s.board, 'white', s.poison), false);
  const action = { from:at('F8'), to:at('F10') };
  const landing = executeMove(s, jump);
  assert.equal(landing.phase, 'playing');
  assert.equal(executeAntennaPush(landing, jump.to, action.from, action.to), null);
  assert.equal(executeMove(s, {...jump,throwAfterJump:action}), s);
  assert.equal(replayRecord(landing, ['THR F9 F8 F10']).ok, false);
});

test('an unrelated mouse stays available when only its companion is controlled', () => {
  const s = prepare({D5:'M', B10:'M'});
  s.blueCheeseControl = 'black';
  s.blueCheeseMouseKey = 'white_M_4_3';
  assert.equal(getLegalMoves(s, at('D5')).length, 0);
  assert.ok(getLegalMoves(s, at('B10')).length > 0);
});

test('a spell must answer an existing check, but can block an open line', () => {
  const s = setupScene({white:{L12:'K', F6:'W', C6:'S'},black:{A1:'K', H8:'M'}});
  assert.equal(isCheck(s.board, 'white', s.poison), true);
  assert.equal(replayRecord(s, ['BOM F6']).ok, false);
  assert.equal(replayRecord(s, ['PSN F6 G6']).ok, false);
  // A starship on E9 can deploy a screen at I9 and free the king.
  const defense = setupScene({white:{L12:'K', E9:'S'},black:{A1:'K', H8:'M'}});
  assert.equal(isCheck(defense.board, 'white', defense.poison), true);
  const blocked = play(defense,'DEP E9 I9 P');
  assert.equal(isCheck(blocked.board,'white',blocked.poison), false);
  assert.equal(blocked.currentPlayer, 'black');
});
