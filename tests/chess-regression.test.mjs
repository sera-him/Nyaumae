import { test } from 'node:test';
import assert from 'node:assert/strict';

import { isPoisonedRemoved, getAntennaPushTargets, canDecrypt } from '../src/game/chess/rules.ts';
import { getRawMoves } from '../src/game/chess/moves.ts';
import { executeMove } from '../src/game/chess/engine.ts';
import { createInitialBoard, createInitialState } from '../src/game/chess/board.ts';
import { chessInitialPositionText, chessPieces } from '../src/data/chess.ts';
import { fullTextSearch } from '../src/data/fullSearchIndex.ts';

// 复合象棋中毒机制回归测试（P1-2）。
// 权威依据：玩家可见规则面板 src/sections/chessRulesModel.ts 的 poisonData。
// 这些用例在旧代码（按 −2/−3/−7 旧边界实现）上应当失败，在对齐面板的新代码上通过。

const piece = (type, owner = 'white') => ({ type, owner });

function emptyBoard() {
  const board = Array.from({ length: 12 }, () => Array(12).fill(null));
  board[0][11] = piece('K', 'black');
  board[11][11] = piece('K', 'white');
  return board;
}

const poisonKey = (owner, type, row, col) => `${owner}_${type}_${row}_${col}`;

test('elephant survives tiers 1-3 and is removed only at tier 4', () => {
  // 面板象(E)：−1～−3 不可吃子，−4 被移除。旧代码第 2 层即移除。
  for (const count of [1, 2, 3]) {
    assert.equal(isPoisonedRemoved(piece('E'), count), false, `E must survive tier ${count}`);
  }
  assert.equal(isPoisonedRemoved(piece('E'), 4), true, 'E is removed at tier 4');
});

test('removal thresholds match the poisonData panel', () => {
  // 面板：P/E/Z/IZ/N/B/R/Q/O/C 第 4 层移除；T/Y/L/A 第 7 层；H 第 1 层；M 第 8 层。
  const removedAtFour = ['P', 'E', 'Z', 'IZ', 'N', 'B', 'R', 'Q', 'O', 'C'];
  for (const type of removedAtFour) {
    assert.equal(isPoisonedRemoved(piece(type), 3), false, `${type} survives tier 3`);
    assert.equal(isPoisonedRemoved(piece(type), 4), true, `${type} is removed at tier 4`);
  }
  for (const type of ['T', 'Y', 'L', 'A']) {
    assert.equal(isPoisonedRemoved(piece(type), 6), false, `${type} survives tier 6`);
    assert.equal(isPoisonedRemoved(piece(type), 7), true, `${type} is removed at tier 7`);
  }
  assert.equal(isPoisonedRemoved(piece('H'), 1), true, 'H is removed at tier 1');
  assert.equal(isPoisonedRemoved(piece('M'), 7), false, 'M survives tier 7');
  assert.equal(isPoisonedRemoved(piece('M'), 8), true, 'M is removed at tier 8');
});

test('cat cannot catch mice once poisoned to tier 4', () => {
  // 面板猫(T)：−4～−6 不能捕鼠。旧代码任何毒层都仍可吃老鼠。
  const board = emptyBoard();
  board[5][5] = piece('T');
  board[5][6] = piece('M', 'black');

  const clean = getRawMoves(board, { row: 5, col: 5 }, piece('T'), 0);
  assert.ok(
    clean.some((m) => m.isCapture && m.to.row === 5 && m.to.col === 6),
    'healthy cat can catch the adjacent mouse',
  );

  const poisoned = getRawMoves(board, { row: 5, col: 5 }, piece('T'), 4);
  assert.equal(poisoned.some((m) => m.isCapture), false, 'tier-4 cat cannot capture');
});

test('antenna loses push and decrypt once poisoned to tier 4', () => {
  // 面板天线(A)：−4～−6 失去推子/破译。
  const board = emptyBoard();
  board[5][5] = piece('A');
  board[5][4] = piece('P');

  const cleanPush = getAntennaPushTargets(board, { row: 5, col: 5 });
  assert.equal(cleanPush.length, 1, 'healthy antenna can push the adjacent piece');

  const poisonedPush = getAntennaPushTargets(board, { row: 5, col: 5 }, {
    [poisonKey('white', 'A', 5, 5)]: 4,
  });
  assert.equal(poisonedPush.length, 0, 'tier-4 antenna cannot push');

  // 两枚天线 + 一枚己方火箭，破译条件成立；两枚天线都中毒 ≥4 后不再计入。
  board[5][7] = piece('A');
  board[7][6] = piece('X');
  assert.equal(canDecrypt(board, 'white'), true, 'healthy antennas satisfy decrypt');
  assert.equal(
    canDecrypt(board, 'white', {
      [poisonKey('white', 'A', 5, 5)]: 4,
      [poisonKey('white', 'A', 5, 7)]: 4,
    }),
    false,
    'poisoned antennas do not count toward decrypt',
  );
});

test('mouse poison ladder follows the panel: knight/diagonal off at 4, movement off at 5, capture off at 6', () => {
  const board = emptyBoard();
  board[5][5] = piece('M');
  board[7][6] = piece('N', 'black'); // 马步目标
  board[6][6] = piece('P', 'black'); // 斜线目标
  board[5][6] = piece('R', 'black'); // 直线目标

  // 第 4 层：无法马步、无法斜线（直线 1 格保留）
  const tier4 = getRawMoves(board, { row: 5, col: 5 }, piece('M'), 4);
  assert.equal(
    tier4.some((m) => Math.abs(m.to.row - 5) === 2 && Math.abs(m.to.col - 5) === 1),
    false,
    'knight moves gone at tier 4',
  );
  assert.equal(
    tier4.some((m) => m.isCapture && m.to.row === 6 && m.to.col === 6),
    false,
    'diagonal captures gone at tier 4',
  );

  // 第 5 层：无法移动
  const tier5 = getRawMoves(board, { row: 5, col: 5 }, piece('M'), 5);
  assert.equal(tier5.length, 0, 'mouse cannot move at tier 5');

  // 第 6 层：不可吃子
  const tier6 = getRawMoves(board, { row: 5, col: 5 }, piece('M'), 6);
  assert.equal(tier6.some((m) => m.isCapture), false, 'mouse cannot capture at tier 6');
});

test('mouse poison under tier 7 inherits to the capturer; tier 7+ does not pass on poison', () => {
  // 面板老鼠(M)：−7 失去"被吃后继承毒"（chessRulesModel.ts:151）。
  const buildState = (mousePoison) => {
    const state = createInitialState();
    const board = state.board.map((r) => [...r]);
    board[5][4] = piece('P', 'white');
    board[5][5] = piece('M', 'black');
    const next = { ...state, board, poison: { ...state.poison } };
    if (mousePoison > 0) next.poison['black_M_5_5'] = mousePoison;
    return next;
  };

  // 第 3 层：被吃后毒层传给吃子方
  const inherited = executeMove(buildState(3), {
    from: { row: 5, col: 4 },
    to: { row: 5, col: 5 },
  });
  assert.equal(inherited.poison['white_P_5_5'] || 0, 3, 'tier-3 mouse poison inherits');

  // 第 7 层：失去继承毒，吃子方不带毒
  const notInherited = executeMove(buildState(7), {
    from: { row: 5, col: 4 },
    to: { row: 5, col: 5 },
  });
  assert.equal(notInherited.poison['white_P_5_5'] || 0, 0, 'tier-7 mouse poison does not inherit');
});

// 全文搜索原本读不到初始局面（棋盘是字母矩阵，不是散文），
// 于是「初始局面 / 开局摆法 / 某个坐标」搜不出任何东西。索引里补了一条由
// chessBoardLayout 渲染的文本；这两条用例守住「文本 = 真实初始局面」和「能搜到」。
test('searchable starting-position text matches createInitialBoard square by square', () => {
  const board = createInitialBoard();
  const columns = 'ABCDEFGHIJKL';
  const nameByLetter = new Map(chessPieces.map((piece) => [piece.letter, piece.name]));
  const lines = chessInitialPositionText.split('\n');
  let occupied = 0;

  for (let row = 1; row <= 12; row += 1) {
    const line = lines.find((candidate) => candidate.startsWith(`第 ${row} 行：`));
    assert.ok(line, `missing row ${row} in the starting-position text`);
    for (let col = 0; col < 12; col += 1) {
      const coordinate = `${columns[col]}${row}`;
      const piece = board[row - 1][col];
      if (!piece) {
        assert.ok(
          !new RegExp(`${coordinate}(?!\\d)`).test(line),
          `row ${row} lists a piece on empty square ${coordinate}`,
        );
        continue;
      }
      occupied += 1;
      const expected = `${coordinate} ${piece.owner === 'white' ? '白' : '黑'}${nameByLetter.get(piece.type)}`;
      assert.ok(line.includes(expected), `row ${row} is missing "${expected}"`);
    }
  }

  assert.equal(occupied, 64, 'the starting position should place 64 pieces');
});

test('full-text search reaches the compound chess starting position', () => {
  for (const query of ['初始局面', '开局摆法', 'K12']) {
    const hits = fullTextSearch(query);
    assert.ok(
      hits.some((hit) => hit.item.id === 'chess-initial-position'),
      `"${query}" does not return the starting-position entry`,
    );
  }
});
