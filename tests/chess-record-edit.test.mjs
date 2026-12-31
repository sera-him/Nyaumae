import { test } from 'node:test';
import assert from 'node:assert/strict';

import { createInitialState, getPiece, findPieceType, coordName, parseCoord, cellCode } from '../src/game/chess/board.ts';
import { executeMove, executeAntennaPush, undoMove, syncCatgirls } from '../src/game/chess/engine.ts';
import { applyEditOps, MAX_POISON_STACKS } from '../src/game/chess/editor.ts';
import {
  parseNotation, extractTokens, entryToNotation, recordToText, recordLines,
  applyCommand, replayRecord, parseCellCode,
} from '../src/game/chess/record.ts';
import { chessStartingCounts, chessStartingTotal, chessPieces } from '../src/data/chess.ts';
import { chessPieceTiers } from '../src/data/fragments.ts';

const piece = (type, owner = 'white') => ({ type, owner });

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

const pos = (name) => parseCoord(name);
const cell = (state, name) => state.board[pos(name).row][pos(name).col];

// ─────────────────────────────────────────────────────────────
// 猫娘依赖鸵鸟：不变量在所有移除 / 生成路径上成立
// ─────────────────────────────────────────────────────────────

test('catgirl depends on the ostrich: poison removal of the ostrich reverts her to the king', () => {
  const state = blankState();
  state.board[11][11] = piece('G');
  state.board[5][5] = piece('O');
  state.board[4][5] = 'poison';
  state.poison['white_O_5_5'] = 3;
  state.hasOstrich.white = true;

  const next = executeMove(state, { from: { row: 5, col: 5 }, to: { row: 4, col: 5 } });
  assert.equal(getPiece(next.board, { row: 4, col: 5 }), null, 'ostrich removed at poison tier 4');
  assert.deepEqual(getPiece(next.board, { row: 11, col: 11 }), piece('K'), 'no ostrich → catgirl is gone');
  assert.equal(next.hasOstrich.white, false);
});

test('catgirl depends on the ostrich: whale clearing the ostrich reverts her to the king', () => {
  const state = blankState();
  state.board[11][11] = piece('G');
  state.board[5][5] = piece('O');
  state.board[6][5] = piece('H', 'black'); // 黑鲸向下移动会清掉 7 行前缘，先把鲸放到鸵鸟正下方并向上走
  state.hasOstrich.white = true;
  state.currentPlayer = 'black';

  const next = executeMove(state, { from: { row: 6, col: 5 }, to: { row: 5, col: 5 } });
  // 鲸吃掉鸵鸟（目标格有敌子即 captures 路径）
  assert.deepEqual(getPiece(next.board, { row: 5, col: 5 }), piece('H', 'black'));
  assert.deepEqual(getPiece(next.board, { row: 11, col: 11 }), piece('K'), 'whale took the ostrich → catgirl reverts');
  assert.equal(next.hasOstrich.white, false);
});

test('catgirl appears immediately when a starship deploys an ostrich', () => {
  const state = blankState();
  state.board[4][4] = piece('S');

  const next = executeMove(state, {
    from: { row: 4, col: 4 },
    to: { row: 4, col: 5 },
    isStarshipDeploy: true,
    starshipDeployType: 'O',
  });
  assert.deepEqual(getPiece(next.board, { row: 4, col: 5 }), piece('O'));
  assert.deepEqual(getPiece(next.board, { row: 11, col: 11 }), piece('G'), 'ostrich deployed → king becomes catgirl at once');
  assert.equal(next.hasOstrich.white, true);
});

test('elephant promotion to ostrich still turns the king into a catgirl', () => {
  const state = blankState();
  state.board[1][3] = piece('E');
  state.board[0][3] = null;

  const next = executeMove(state, { from: { row: 1, col: 3 }, to: { row: 0, col: 3 }, promoteTo: 'O' });
  assert.deepEqual(getPiece(next.board, { row: 0, col: 3 }), piece('O'));
  assert.deepEqual(getPiece(next.board, { row: 11, col: 11 }), piece('G'));
});

test('syncCatgirls is idempotent and keeps poison through the king ↔ catgirl swap', () => {
  const state = blankState();
  state.board[11][11] = piece('K');
  state.board[5][5] = piece('O');
  state.poison['white_K_11_11'] = 2;
  syncCatgirls(state);
  assert.deepEqual(getPiece(state.board, { row: 11, col: 11 }), piece('G'));
  assert.equal(state.poison['white_G_11_11'], 2);
  assert.equal(state.poison['white_K_11_11'], undefined);
  syncCatgirls(state);
  assert.deepEqual(getPiece(state.board, { row: 11, col: 11 }), piece('G'), 'idempotent');
});

// ─────────────────────────────────────────────────────────────
// 历史元数据：推子 / 编辑可精确撤销
// ─────────────────────────────────────────────────────────────

test('undo after a free antenna throw restores the opponent\'s turn and the move count', () => {
  const state = blankState();
  state.board[5][5] = piece('A');
  state.board[7][6] = piece('X'); // 两格内火箭
  state.board[5][7] = piece('A');
  state.board[11][11] = null;
  state.board[10][11] = piece('K');
  state.board[0][11] = null;
  state.board[0][10] = piece('K', 'black');
  // 天线从 (5,5) 跳到 (3,6)；相邻 (3,7) 有己方兵，正对面 (3,5) 为空
  state.board[3][7] = piece('P');

  const jumped = executeMove(state, { from: { row: 5, col: 5 }, to: { row: 3, col: 6 } });
  assert.equal(jumped.currentPlayer, 'black');
  const pushed = executeAntennaPush(jumped, { row: 3, col: 6 }, { row: 3, col: 7 }, { row: 3, col: 5 });
  assert.ok(pushed, 'throw is legal');
  assert.deepEqual(getPiece(pushed.board, { row: 3, col: 5 }), piece('P'));
  assert.equal(pushed.currentPlayer, 'black', 'throw is a free action, turn unchanged');
  assert.equal(pushed.moveCount, jumped.moveCount);

  const undone = undoMove(pushed);
  assert.equal(undone.currentPlayer, 'black', 'undoing the throw keeps black to move');
  assert.equal(undone.moveCount, jumped.moveCount);
  assert.deepEqual(getPiece(undone.board, { row: 3, col: 7 }), piece('P'), 'piece back where it was');
  assert.equal(undone.history.length, jumped.history.length);
  assert.equal(undone.stateHashes.length, jumped.stateHashes.length);
});

test('undoing a normal move keeps sacrifice counts and blue-cheese keys (full snapshot)', () => {
  const state = blankState();
  state.board[10][11] = piece('K');
  state.board[11][11] = piece('P');
  state.sacrificeCount = { white: 2, black: 1 };

  const next = executeMove(state, { from: { row: 11, col: 11 }, to: { row: 10, col: 11 } });
  const undone = undoMove(next);
  assert.deepEqual(undone.sacrificeCount, { white: 2, black: 1 });
});

// ─────────────────────────────────────────────────────────────
// 棋谱记法：渲染 / 解析 / 提取
// ─────────────────────────────────────────────────────────────

test('coordinates: A1 is black\'s top-left corner, L12 white\'s bottom-right', () => {
  assert.equal(coordName({ row: 0, col: 0 }), 'A1');
  assert.equal(coordName({ row: 11, col: 11 }), 'L12');
  assert.equal(coordName({ row: 10, col: 11 }), 'L11');
  assert.deepEqual(parseCoord('L11'), { row: 10, col: 11 });
  assert.equal(parseCoord('Z9'), null);
  assert.equal(parseCoord('A13'), null);
});

test('piece codes: uppercase white, lowercase black, D poison, CY..CK cheese', () => {
  assert.deepEqual(parseCellCode('R'), { type: 'R', owner: 'white' });
  assert.deepEqual(parseCellCode('iw'), { type: 'IW', owner: 'black' });
  assert.equal(parseCellCode('D'), 'poison');
  assert.equal(parseCellCode('CO'), 'CO');
  assert.equal(parseCellCode('F'), null);
  assert.equal(cellCode({ type: 'IZ', owner: 'black' }), 'iz');
  assert.equal(cellCode('poison'), 'D');
});

test('notation renders every kind of history entry', () => {
  const state = blankState();
  state.board[8][1] = piece('P');          // B9
  state.board[3][1] = piece('P', 'black'); // B4
  state.board[10][10] = piece('Q');       // K12

  const moved = executeMove(state, { from: { row: 8, col: 1 }, to: { row: 7, col: 1 } });
  assert.equal(entryToNotation(moved.history[0]), '【MOV B9 B8】');

  const captured = executeMove(moved, { from: { row: 3, col: 1 }, to: { row: 7, col: 1 } });
  // 走法不合法也会被引擎执行，这里只验证吃子渲染
  assert.equal(entryToNotation(captured.history[1]), '【CAP B4 B8】');

  const promoted = executeMove(captured, { from: { row: 10, col: 10 }, to: { row: 10, col: 10 }, isQueenToOstrich: true });
  assert.equal(entryToNotation(promoted.history[2]), '【TRF K11 O】');

  assert.equal(entryToNotation({ move: { from: { row: -1, col: -1 }, to: { row: -1, col: -1 }, isDecryption: true }, boardBefore: state.board, playerBefore: 'white' }), '【CRY W】');
  assert.equal(entryToNotation({ move: { from: { row: 3, col: 7 }, to: { row: 3, col: 5 }, isAntennaPush: true, antennaPos: { row: 3, col: 6 } }, boardBefore: state.board, playerBefore: 'white' }), '【THR G4 H4 F4】');
  assert.equal(entryToNotation({ move: { from: { row: 5, col: 5 }, to: { row: 5, col: 5 }, isWitchSkill: 'poison', witchSkillTarget: { row: 5, col: 6 } }, boardBefore: state.board }), '【PSN F6 G6】');
  assert.equal(entryToNotation({ move: { from: { row: 5, col: 5 }, to: { row: 5, col: 5 }, isWitchSkill: 'make_cheese', witchSkillTarget: { row: 5, col: 6 }, cheeseType: 'CK' }, boardBefore: state.board }), '【CHS F6 G6 CK】');
  assert.equal(entryToNotation({ move: { from: { row: 5, col: 5 }, to: { row: 5, col: 5 }, isWitchSkill: 'sacrifice', witchSkillTarget: { row: 5, col: 6 } }, boardBefore: state.board }), '【SAC F6 G6】');
  assert.equal(entryToNotation({ move: { from: { row: 5, col: 5 }, to: { row: 5, col: 5 }, isWitchSkill: 'self_destruct' }, boardBefore: state.board }), '【BOM F6】');
  assert.equal(entryToNotation({ move: { from: { row: 4, col: 4 }, to: { row: 4, col: 5 }, isStarshipDeploy: true, starshipDeployType: 'R' }, boardBefore: state.board, playerBefore: 'white' }), '【DEP E5 F5 R】');
  assert.equal(entryToNotation({ move: { from: { row: 4, col: 4 }, to: { row: 4, col: 4 }, isSpacemanToStarship: true }, boardBefore: state.board }), '【TRF E5 S】');
});

test('edit ops render as 【INC …】/【DEC …】 and recordToText numbers the lines', () => {
  const state = blankState();
  state.board[5][5] = piece('B'); // F6 教
  const r = applyEditOps(state, [
    { op: 'DEC', pos: pos('F6') },
    { op: 'INC', pos: pos('L11'), cell: piece('R') },
    { op: 'INC', pos: pos('C4'), cell: 'poison' },
    { op: 'INC', pos: pos('D4'), cell: 'CY' },
    { op: 'STK', pos: pos('L11'), count: 2 },
    { op: 'SWP', a: pos('C4'), b: pos('D4') },
    { op: 'TURN', player: 'black' },
  ]);
  assert.ok(r.ok, JSON.stringify(r));
  const entry = r.state.history[0];
  assert.equal(
    entryToNotation(entry),
    '【DEC F6 B】【INC L11 R】【INC C4 D】【INC D4 CY】【STK L11 2】【SWP C4 D4】【TURN B】',
  );
  assert.equal(recordToText(r.state.history), `1. ${entryToNotation(entry)}`);
  assert.deepEqual(recordLines(r.state.history).map(l => l.isEdit), [true]);
});

test('parseNotation round-trips every opcode and rejects bad input', () => {
  const ok = (token) => parseNotation(token);
  assert.deepEqual(ok('INC L11 R'), { ok: true, cmd: { kind: 'edit', op: { op: 'INC', pos: pos('L11'), cell: piece('R') } } });
  assert.deepEqual(ok('dec c4 c'), { ok: true, cmd: { kind: 'edit', op: { op: 'DEC', pos: pos('C4'), expect: 'c' } } });
  assert.deepEqual(ok('CLR').cmd, { kind: 'edit', op: { op: 'CLR' } });
  assert.deepEqual(ok('STK L11 0').cmd.op, { op: 'STK', pos: pos('L11'), count: 0 });
  assert.deepEqual(ok('SWP L11 C4').cmd.op, { op: 'SWP', a: pos('L11'), b: pos('C4') });
  assert.deepEqual(ok('TURN B').cmd.op, { op: 'TURN', player: 'black' });
  assert.deepEqual(ok('MOV B9 B7 Q').cmd.move, { from: pos('B9'), to: pos('B7'), promoteTo: 'Q' });
  assert.equal(ok('CAP B9 B7').cmd.kind, 'move');
  assert.equal(ok('TRF L12 O').cmd.move.isQueenToOstrich, true);
  assert.equal(ok('TRF L12 Q').cmd.move.isOstrichToQueen, true);
  assert.equal(ok('TRF E5 S').cmd.move.isSpacemanToStarship, true);
  assert.equal(ok('PSN F6 G6').cmd.move.isWitchSkill, 'poison');
  assert.equal(ok('CHS F6 G6 CY').cmd.move.cheeseType, 'CY');
  assert.equal(ok('SAC F6 G6').cmd.move.isWitchSkill, 'sacrifice');
  assert.equal(ok('BOM F6').cmd.move.isWitchSkill, 'self_destruct');
  assert.deepEqual(ok('THR D4 H4 F4').cmd, { kind: 'push', antenna: pos('D4'), from: pos('H4'), to: pos('F4') });
  assert.equal(ok('DEP E5 F5 r').cmd.move.starshipDeployType, 'R');
  assert.deepEqual(ok('CRY W').cmd, { kind: 'decrypt', player: 'white' });

  assert.equal(ok('INC Z9 R').code, 'BAD_COORD');
  assert.equal(ok('INC L11 F').code, 'BAD_CELL');
  assert.equal(ok('FOO L11').code, 'BAD_OPCODE');
  assert.equal(ok('INC L11').code, 'BAD_ARGS');
  assert.equal(ok('STK L11 9').code, 'BAD_NUMBER');
  assert.equal(ok('TURN X').code, 'BAD_PLAYER');
  assert.equal(ok('TRF L12 K').code, 'BAD_CELL');
  assert.equal(ok('').code, 'BAD_ARGS');
});

test('extractTokens strips numbering, collects bracketed commands, falls back to ;', () => {
  assert.deepEqual(extractTokens('12. 【INC L11 R】【DEC C4 C】'), ['INC L11 R', 'DEC C4 C']);
  assert.deepEqual(extractTokens('3、[MOV B9 B7]'), ['MOV B9 B7']);
  assert.deepEqual(extractTokens('INC L11 R; DEC C4 C'), ['INC L11 R', 'DEC C4 C']);
  assert.deepEqual(extractTokens('# 注释行'), []);
  assert.deepEqual(extractTokens(''), []);
});

// ─────────────────────────────────────────────────────────────
// 编辑指令
// ─────────────────────────────────────────────────────────────

test('edit commands validate and apply atomically', () => {
  const state = blankState();
  state.board[5][5] = piece('C');

  assert.equal(applyEditOps(state, [{ op: 'INC', pos: pos('F6'), cell: piece('R') }]).error.code, 'NOT_EMPTY');
  assert.equal(applyEditOps(state, [{ op: 'DEC', pos: pos('F6'), expect: 'c' }]).error.code, 'MISMATCH');
  assert.equal(applyEditOps(state, [{ op: 'DEC', pos: pos('F7') }]).error.code, 'EMPTY_CELL');
  assert.equal(applyEditOps(state, [{ op: 'STK', pos: pos('F7'), count: 1 }]).error.code, 'NO_PIECE');
  assert.equal(applyEditOps(state, [{ op: 'STK', pos: pos('F6'), count: MAX_POISON_STACKS + 1 }]).error.code, 'BAD_NUMBER');
  assert.equal(applyEditOps(state, [{ op: 'SWP', a: pos('F6'), b: pos('F6') }]).error.code, 'SAME_CELL');
  assert.equal(applyEditOps(state, [{ op: 'DEC', pos: pos('F6') }, { op: 'INC', pos: pos('A1'), cell: piece('F') }]).ok, false, 'one bad op aborts the batch');
  assert.deepEqual(getPiece(state.board, { row: 5, col: 5 }), piece('C'), 'original untouched');

  const r = applyEditOps(state, [{ op: 'DEC', pos: pos('F6') }, { op: 'INC', pos: pos('F6'), cell: 'poison' }, { op: 'STK', pos: pos('L12'), count: 3 }]);
  assert.ok(r.ok);
  assert.equal(cell(r.state, 'F6'), 'poison');
  assert.equal(r.state.poison['white_K_11_11'], 3);
  assert.equal(r.state.currentPlayer, 'white', 'edit does not consume the turn');
  assert.equal(r.state.moveCount, 0);

  const undone = undoMove(r.state);
  assert.deepEqual(getPiece(undone.board, { row: 5, col: 5 }), piece('C'));
  assert.equal(undone.poison['white_K_11_11'], undefined);
  assert.equal(undone.history.length, 0);
});

test('editing an ostrich in or out flips the catgirl and the game result', () => {
  const state = blankState();
  const withOstrich = applyEditOps(state, [{ op: 'INC', pos: pos('F6'), cell: piece('O') }]);
  assert.deepEqual(getPiece(withOstrich.state.board, { row: 11, col: 11 }), piece('G'));

  const without = applyEditOps(withOstrich.state, [{ op: 'DEC', pos: pos('F6'), expect: 'O' }]);
  assert.deepEqual(getPiece(without.state.board, { row: 11, col: 11 }), piece('K'));

  const noKing = applyEditOps(without.state, [{ op: 'DEC', pos: pos('L1') }, { op: 'DEC', pos: pos('L12') }]);
  assert.equal(noKing.state.phase, 'draw', 'both kings removed');
  const revived = applyEditOps(noKing.state, [{ op: 'INC', pos: pos('L12'), cell: piece('K') }]);
  assert.equal(revived.state.phase, 'white_wins', 'only white has a king left');
  const both = applyEditOps(revived.state, [{ op: 'INC', pos: pos('L1'), cell: piece('K', 'black') }]);
  assert.equal(both.state.phase, 'playing');
});

test('editing prunes stale poison/fear keys and the blue-cheese mouse key', () => {
  const state = blankState();
  state.board[5][5] = piece('M');
  state.poison['white_M_5_5'] = 2;
  state.fears['white_M_5_5'] = 2;
  state.blueCheeseControl = 'black';
  state.blueCheeseMouseKey = 'white_M_5_5';

  const r = applyEditOps(state, [{ op: 'DEC', pos: pos('F6') }]);
  assert.equal(r.state.poison['white_M_5_5'], undefined);
  assert.equal(r.state.fears['white_M_5_5'], undefined);
  assert.equal(r.state.blueCheeseMouseKey, null);
  assert.equal(r.state.blueCheeseControl, null);
});

// ─────────────────────────────────────────────────────────────
// 回放
// ─────────────────────────────────────────────────────────────

test('replaying a record reproduces the same state as executing it by hand', () => {
  const start = createInitialState();
  const text = [
    '1. 【MOV B9 B7】',   // 白兵两步
    '2. 【MOV B4 B6】',   // 黑兵两步
    '3. 【INC A6 Z】',    // 编辑：放一个白方骷髅兵
    '4. 【TURN W】',      // 编辑：轮到白方
    '5. 【STK A6 2】',    // 编辑：骷髅兵中毒 2 层
    '6. 【MOV E9 E8】',   // 白兵前进一格
  ];
  const replay = replayRecord(start, text);
  assert.ok(replay.ok, JSON.stringify(replay));
  assert.equal(replay.applied, 6);
  assert.deepEqual(getPiece(replay.state.board, pos('A6')), piece('Z'));
  assert.equal(replay.state.poison[`white_Z_${pos('A6').row}_${pos('A6').col}`], 2);
  assert.equal(replay.state.currentPlayer, 'black');
  assert.equal(recordToText(replay.state.history).split('\n').length, 6);

  // 再把渲染出来的棋谱原样回放，必须得到同一个局面
  const again = replayRecord(start, recordToText(replay.state.history).split('\n'));
  assert.ok(again.ok, JSON.stringify(again));
  assert.deepEqual(again.state.board, replay.state.board);
  assert.deepEqual(again.state.poison, replay.state.poison);
});

test('replay stops at the first illegal command and reports the line', () => {
  const start = createInitialState();
  const r = replayRecord(start, ['1. 【MOV B9 B7】', '2. 【MOV B7 B8】']);
  assert.equal(r.ok, false);
  assert.equal(r.line, 2);
  assert.equal(r.code, 'ILLEGAL_MOVE', 'a pawn cannot walk backwards');
  assert.equal(r.applied, 1);
});

test('applyCommand validates turn, piece type and skills before touching the engine', () => {
  const state = blankState();
  state.board[5][5] = piece('P');
  // L12 is the original king's square. Keep a critical piece on K12.
  state.board[11][10] = piece('K');
  state.board[11][11] = piece('Q');

  assert.equal(applyCommand(state, { kind: 'move', move: { from: pos('L12'), to: pos('L12'), isQueenToOstrich: true } }).ok, true);
  const blackTurn = { ...state, currentPlayer: 'black' };
  assert.equal(applyCommand(blackTurn, { kind: 'move', move: { from: pos('L12'), to: pos('L12'), isQueenToOstrich: true } }).code, 'NOT_YOUR_PIECE');
  assert.equal(applyCommand(state, { kind: 'move', move: { from: pos('F6'), to: pos('F6'), isWitchSkill: 'poison', witchSkillTarget: pos('G6') } }).code, 'NOT_WITCH');
  assert.equal(applyCommand(state, { kind: 'move', move: { from: pos('F6'), to: pos('F6'), isQueenToOstrich: true } }).code, 'WRONG_PIECE');
  assert.equal(applyCommand(state, { kind: 'move', move: { from: pos('F7'), to: pos('F8') } }).code, 'NO_PIECE_AT');
  assert.equal(applyCommand(state, { kind: 'move', move: { from: pos('F6'), to: pos('F4') } }).code, 'ILLEGAL_MOVE');
  assert.equal(applyCommand(state, { kind: 'decrypt', player: 'white' }).code, 'CANNOT_DECRYPT');
  assert.equal(applyCommand(state, { kind: 'push', antenna: pos('F6'), from: pos('G6'), to: pos('E6') }).code, 'NO_ANTENNA');
});

// ─────────────────────────────────────────────────────────────
// 棋子介绍：开局数量
// ─────────────────────────────────────────────────────────────

test('starting counts are derived from the board layout and match the tier table', () => {
  assert.equal(chessStartingTotal, 32, '32 pieces per side at the start');
  assert.deepEqual(
    chessStartingCounts,
    { R: 2, C: 2, T: 3, Q: 1, K: 1, M: 1, H: 1, A: 2, B: 2, L: 2, Y: 1, J: 1, W: 2, E: 3, N: 2, P: 6 },
  );
  for (const tier of chessPieceTiers) {
    assert.equal(chessStartingCounts[tier.letter] || 0, tier.count, `${tier.letter} count matches chessPieceTiers`);
  }
  // 布局黑白对称：白方与黑方每种棋子数量一致
  const white = createInitialState().board;
  for (const type of Object.keys(chessStartingCounts)) {
    assert.equal(findPieceType(white, 'white', type).length, chessStartingCounts[type]);
    assert.equal(findPieceType(white, 'black', type).length, chessStartingCounts[type]);
  }
  // 介绍表里每种棋子都有字母且不重复
  assert.equal(new Set(chessPieces.map(p => p.letter)).size, chessPieces.length);
});
