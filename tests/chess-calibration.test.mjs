import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ChessPieceIcon } from '../src/sections/ChessPieceIcon.tsx';
import { chessPieces } from '../src/data/chess.ts';
import { ALL_PIECE_TYPES, CRITICAL_PIECES, POISON_IMMUNE } from '../src/game/chess/types.ts';
import { createInitialState, pieceKey } from '../src/game/chess/board.ts';
import { legalMoveBatch, getLegalMoves, controllablePieces, executeMove } from '../src/game/chess/engine.ts';
import { generateChessAiMoves } from '../src/game/chess/ai.ts';
import { boardPopulation, exchangeValue, evaluatePosition } from '../src/game/chess/evaluation.ts';
import { values } from '../src/game/chess/calibration.ts';
import { isPoisonedRemoved } from '../src/game/chess/rules.ts';
import { loadEngine, randomFrom, start } from '../scripts/chess-lab/arena.mjs';

test('the live catalog, original icons and phase model cover the same 25 pieces', () => {
  assert.deepEqual(Object.keys(values).sort(),[...ALL_PIECE_TYPES].sort());
  assert.deepEqual(chessPieces.map(p=>p.letter).sort(),[...ALL_PIECE_TYPES].sort());
  const shapes = new Set();
  for (const type of ALL_PIECE_TYPES) {
    for (const side of ['white','black']) {
      const svg = renderToStaticMarkup(createElement(ChessPieceIcon,{type,side}));
      assert.ok(svg.includes('data-type="'+type+'"') && svg.includes('data-side="'+side+'"'));
      assert.equal(svg.includes('#ffd376'),CRITICAL_PIECES.includes(type));
      assert.doesNotMatch(svg,/<text|<image|href=|script/i);
      shapes.add(svg.replace(/data-(type|side)="[^"]+"/g,''));
    }
  }
  assert.equal(shapes.size,50);
});

test('stage bounds, normalization and linked forms hold throughout a 12×12 board', () => {
  assert.equal(boardPopulation(createInitialState()),64);
  for (const [n,m] of [[0,1818],[4,1818],[26,1466],[48,1114],[144,1114]]) {
    assert.equal(exchangeValue('M',0,n),m);
  }
  for (let n=0;n<=144;n++) {
    const v = t=>exchangeValue(t,0,n);
    assert.equal(v('P'),100);
    assert.ok(v('E')>=100);
    assert.equal(v('RB')-v('M'),112);
    assert.equal(v('RB')+v('M'),2*Math.round(1522-352*Math.max(-1,Math.min(1,(n-26)/22))));
    assert.equal(v('W'),v('IW'));
    assert.equal(v('Z'),v('IZ'));
    assert.equal(v('Q')-v('O'),175);
    assert.ok(ALL_PIECE_TYPES.every(t=>Number.isSafeInteger(v(t)) && v(t)>=0));
  }
});

test('poison discounts never increase material and use the actual removal thresholds', () => {
  for (const type of ALL_PIECE_TYPES) for (const n of [4,26,48]) {
    for (let k=1;k<=9;k++) {
      const v = exchangeValue(type,k,n);
      assert.ok(v>=0 && v<=exchangeValue(type,k-1,n),type+' at '+k);
      if (POISON_IMMUNE.includes(type)) assert.equal(v,exchangeValue(type,0,n));
      if (isPoisonedRemoved({type},k)) assert.equal(v,0);
    }
  }
});

test('search and live engine give the same states, history stays private to actual play',async () => {
  const engine = await loadEngine('.');
  const random = randomFrom(8419);
  for (let seed=9102;seed<9114;seed++) {
    let {state} = start(engine,seed);
    for (let turn=0;turn<5 && state.phase==='playing';turn++) {
      const before = structuredClone(state);
      const batch = legalMoveBatch(state);
      for (const {pos} of controllablePieces(state)) {
        for (const mode of ['all','tactical']) assert.deepEqual(batch(pos,mode),getLegalMoves(state,pos,mode));
      }
      for (const active of [true,false]) {
        assert.equal(evaluatePosition(state,'white',0,active)+evaluatePosition(state,'black',0,active),0);
      }
      const candidates = generateChessAiMoves(state);
      const m = candidates[Math.floor(random()*candidates.length)];
      const actual = executeMove(state,m);
      const projected = executeMove(state,m,'search');
      assert.deepEqual(projected,{...actual,history:[]});
      assert.deepEqual(state,before);
      assert.equal(actual.history.length,state.history.length+1);
      state=actual;
    }
  }
});

test('a blue-cheese-controlled mouse and a poisoned piece take the correct side', () => {
  const state=createInitialState();
  const mouse={type:'M',owner:'black'};
  const pos={row:5,col:6};
  state.board[pos.row][pos.col]=mouse;
  const key=pieceKey(mouse,pos);
  state.blueCheeseMouseKey=key;
  state.blueCheeseControl='white';
  state.poison[key]=2;
  assert.ok(controllablePieces(state).some(c=>c.pos.row===5 && c.pos.col===6));
  const batch=legalMoveBatch(state);
  assert.deepEqual(batch(pos),getLegalMoves(state,pos));
  assert.equal(evaluatePosition(state,'white')+evaluatePosition(state,'black'),0);
});
