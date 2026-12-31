import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { setTimeout as wait } from 'node:timers/promises';
import { createInitialState, startOfTurn, applySkill, endTurn, buyProfession,
  hasLegalCellMove, findStallReason, handleGridRewriteKey, checkWinner,
  computeDisplayProb, applyAssassinBonus, placePiece } from '../src/game/ttt3/engine.ts';
import { Skill, Profession } from '../src/game/ttt3/types.ts';
import { aiChooseMove, aiDecideAction, getLegalMoves } from '../src/game/ttt3/ai.ts';
import { perceivedState, searchPlacements } from '../src/game/ttt3/planner.ts';
import { requestTTTMove } from '../src/game/ttt3/request.ts';
import { rand, srand } from '../src/game/ttt3/probGen.ts';
import { useTTT3Store as store } from '../src/stores/ttt3Store.ts';

const rates = [50, 75, 25, 55, 35, 80, 65, 90, 45];
function start(o = 5, x = 4) {
  const s = createInitialState(o, x, rates);
  s.phase = 'playing';
  return startOfTurn(s, 0);
}

test('two winning moves: prefer the more likely win even under fear', () => {
  const s = start();
  s.board = [1,1,0,2,1,2,2,0,0];
  s.fear[0] = true;
  for (const lv of [3,4,5]) {
    assert.equal(aiChooseMove(s, 0, lv), 7);
    assert.deepEqual(aiDecideAction(s, 0, lv), { type:'move', move:7 });
  }
});

test('forced fork defense: seal one line and block the second', () => {
  const s = start();
  s.board = [2,2,0,2,1,0,0,0,1];
  s.sp[0] = 8;
  const decision = aiDecideAction(s, 0, 5);
  assert.equal(decision.skill, Skill.SPATIAL_SEAL);
  assert.equal(decision.params.pos, 2);
  const {state: sealed} = applySkill(s, decision.skill, 0, decision.params);
  assert.equal(sealed.sp[0], 0);
  assert.equal(aiChooseMove(sealed, 0, 5), 6);
  assert.ok(!getLegalMoves(sealed, 0).includes(2));
  assert.equal(endTurn(sealed).spatialSealPos, 2);
  assert.equal(endTurn(endTurn(sealed)).spatialSealPos, -1);
});

test('public projection: Decoy, Wheel, rounded numbers, overload and maze', () => {
  const s = start();
  s.decoyPos[1] = 1;
  s.displayR[1] = 65;
  s.wheelHidden[3] = true;
  const altered = structuredClone(s);
  altered.trueR[1] = 1;
  altered.trueR[3] = 2;
  altered.trueR[5] = 81.9;
  const before = perceivedState(s, 0);
  assert.deepEqual(before.trueR, perceivedState(altered, 0).trueR);
  assert.deepEqual(aiDecideAction(s, 0, 5), aiDecideAction(altered, 0, 5));
  assert.equal(before.trueR[1], 65);
  altered.profs[0].push(Profession.MATHEMATICIAN);
  assert.equal(perceivedState(altered, 0).trueR[5], 81.9);
  s.infoOverload[0] = altered.infoOverload[0] = true;
  altered.trueR.fill(0.01);
  assert.deepEqual(perceivedState(s, 0).trueR, perceivedState(altered, 0).trueR);
  s.mindMaze[0] = 1;
  s.mazeAllowed[0] = [2,7];
  s.spatialSealPos = 7;
  assert.deepEqual(getLegalMoves(s, 0), [2]);
  assert.equal(aiChooseMove(s, 0, 5), 2);
});

test('probability search consumes neither game RNG nor the live board', () => {
  const s = start();
  const copy = structuredClone(s);
  srand(812);
  const expected = [rand(),rand()];
  srand(812);
  aiDecideAction(s, 0, 5);
  aiChooseMove(s, 0, 3);
  assert.deepEqual([rand(),rand()], expected);
  assert.deepEqual(s, copy);
});

test('rewritten keyboard decisions cannot see the hidden permutation or replay used keys', () => {
  const s = start();
  s.gridRewriteActive[0] = true;
  s.gridRewriteKeysUsed[0][0] = true;
  s.gridRewriteUnlocked[0][0] = true;
  s.gridRewriteMap[0] = [0,1,2,3,4,5,6,7,8];
  s.fear[0] = true;
  const expected = { type:'key', key:1 };
  assert.deepEqual(aiDecideAction(s, 0, 5), expected);
  s.gridRewriteMap[0] = [0,6,2,3,4,5,1,7,8];
  assert.deepEqual(aiDecideAction(s, 0, 5), expected);
  assert.deepEqual(getLegalMoves(s, 0), []);
  assert.equal(hasLegalCellMove(s, 0), true);
  s.board[6] = 2;
  const next = handleGridRewriteKey(s, 0, expected.key);
  assert.equal(next.canPlace, false);
  assert.deepEqual(aiDecideAction(next.state, 0, 4), {type:'key',key:2});
  s.gridRewriteUnlocked[0].fill(true);
  s.gridRewriteKeysUsed[0].fill(true);
  assert.equal(hasLegalCellMove(s, 0), false);
  assert.deepEqual(aiDecideAction(s, 0, 4), {type:'pass'});
});

test('temporary seal, full board and skill affordability give different stall states', () => {
  const s = start();
  s.board = [1,2,1,1,2,2,2,1,0];
  s.sp = [0,0];
  s.spatialSealPos = s.prevSealPos = 8;
  assert.equal(findStallReason(s),null);
  assert.deepEqual(getLegalMoves(endTurn(s), 1), [8]);
  s.board[8] = 1;
  s.gridRewriteActive[0] = true;
  s.sp[0] = 6;
  assert.match(findStallReason(s),/棋盘已无空格/);
  s.sp[0] = 30;
  assert.equal(findStallReason(s),null);
});

test('Surge and Venture expire after a skipped turn and Surge is spent on a miss', () => {
  const s = start();
  s.sp[0] = 40;
  const surge = applySkill(s, Skill.PROB_SURGE, 0).state;
  const both = applySkill(surge, Skill.VENTURE, 0).state;
  assert.equal(computeDisplayProb(both,0,2), 60);
  const next = endTurn(both);
  assert.equal(computeDisplayProb(next,0,2), 25);
  srand(2);
  const miss = placePiece(surge,0,2);
  assert.equal(miss.success,false);
  assert.equal(miss.state.probSurge[0],false);
});

test('Assassin allocates exactly 33 points and losing it removes its bonus', () => {
  const s = start();
  s.profs[1] = [Profession.ASSASSIN];
  s.profCount[1] = 1;
  s.sp[0] = 200;
  for (let seed = 1; seed < 101; seed++) {
    srand(seed);
    applyAssassinBonus(s,1);
    assert.equal(s.assassinBonus[1].reduce((x,y) => x+y), 33);
  }
  const captured = buyProfession(s,0,Profession.ASSASSIN,true);
  assert.equal(captured.success,true);
  assert.equal(captured.state.assassinBonus[1].reduce((x,y) => x+y),0);
  assert.deepEqual(captured.state.assassinSaved[1],s.assassinBonus[1]);
});

test('SP, simultaneous threats and one remaining low-odds cell', () => {
  const s = start();
  s.sp[0] = 10;
  s.board = [1,2,1,1,2,2,2,1,0];
  s.trueR[8] = 3;
  assert.equal(aiDecideAction(s,0,5).skill,Skill.RENEW);
  s.board = [1,1,0,2,2,0,0,0,0];
  s.trueR[2] = 60;
  const ranked = searchPlacements(perceivedState(s,0),0,getLegalMoves(s,0),5,true);
  assert.equal(ranked[0].skill,Skill.PROB_SURGE);
  assert.equal(ranked[0].move,2);
  assert.equal(ranked[0].probability,.8);
  assert.ok(ranked.every(choice => Number.isFinite(choice.score)));
});

test('store rejects stale and human moves, handles Lv4 & Lv5 until a real end', () => {
  for (const [o,x,seed] of [[4,5,21],[5,4,32],[5,5,322],[4,4,827]]) {
    srand(seed);
    const s = start(o,x);
    store.setState({gameState:s,phase:'playing',controllerO:0,controllerX:0});
    assert.equal(store.getState().isHumanTurn(),false);
    store.getState().advanceAi(structuredClone(s),{type:'move',move:2});
    assert.equal(store.getState().gameState,s);
    for (let i=0; i<150; i++) {
      const live = store.getState();
      if (live.phase === 'ended' || live.getStallReason()) break;
      live.advanceAi(live.gameState);
      assert.notEqual(store.getState().gameState,live.gameState);
    }
    assert.equal(store.getState().phase,'ended');
    assert.notEqual(checkWinner(store.getState().gameState.board).winner,null);
  }
  const s = start(0,5);
  store.setState({gameState:s, phase:'playing'});
  store.getState().advanceAi(s);
  assert.equal(store.getState().gameState,s);
});

test('Worker fallback remains cancellable and commits exactly one decision', async () => {
  const s = start();
  const received = [];
  const cancel = requestTTTMove(s,0,a => received.push(a));
  cancel();
  await wait(20);
  assert.deepEqual(received,[]);
  const action = await new Promise(resolve => requestTTTMove(s,0,resolve));
  assert.deepEqual(action,aiDecideAction(s,0,5));
});

test('seeded live Lv4 vs Lv5 game reproduces every published teaching frame', () => {
  const example = JSON.parse(readFileSync(new URL('../src/game/ttt3/exhibition.json',import.meta.url),'utf8'));
  srand(example.seed);
  store.getState().setControllerO(4);
  store.getState().setControllerX(5);
  store.getState().startGame();
  for (let i=1;i<example.frames.length;i++) {
    const live = store.getState();
    live.advanceAi(live.gameState);
  }
  const {phase,frames} = store.getState();
  assert.equal(phase,'ended');
  assert.deepEqual(frames,example.frames);
  assert.deepEqual(frames[21].line,[2,4,6]);
  assert.equal(frames[0].cells[3],'100%');
  assert.equal(frames[11].cells[6],'封印');
  assert.equal(frames[19].cells[6],'40%');
  assert.equal(frames[20].cells[6],'60%');
});
