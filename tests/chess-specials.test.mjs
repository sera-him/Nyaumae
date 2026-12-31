import test from 'node:test';
import assert from 'node:assert/strict';
import { computeStateHash, getPiece, parseCoord } from '../src/game/chess/board.ts';
import { executeMove, executeAntennaPush, undoMove, isCheck } from '../src/game/chess/engine.ts';
import { getAntennaPushTargets } from '../src/game/chess/rules.ts';
import { chooseChessAiMove, generateChessAiMoves } from '../src/game/chess/ai.ts';
import { entryToNotation, replayRecord, recordToText, applyCommand } from '../src/game/chess/record.ts';
import { setupScene } from '../src/game/chess/theater.ts';
import { specialProblems, trySpecial } from '../src/game/chess/problems.ts';
import { useChessStore } from '../src/stores/chessStore.ts';

const at=parseCoord;
for (const [i,p] of specialProblems.entries()) test('all proposed lines are legal and only one wins · '+p.title[1],()=>{
  const s=trySpecial(p)[0].state;
  assert.equal(isCheck(s.board,'white'),false);
  assert.equal(isCheck(s.board,'black'),false);
  const results=p.choices.map(c=>trySpecial(p,c).at(-1).state);
  assert.equal(results.filter(f=>f.phase==='white_wins').length,1);
  if (i===2) assert.deepEqual(results.map(f=>f.phase),['white_wins','draw','draw']);
  for (const level of [4,5]) {
    const prev=structuredClone(s);
    const decision=chooseChessAiMove(s,level,()=>.42);
    const next=executeMove(s,decision.move);
    assert.equal(next.phase,'white_wins');
    assert.equal(next.moveCount,1);
    assert.deepEqual(next,results.find(f=>f.phase==='white_wins'));
    assert.deepEqual(executeMove(s,decision.move,'search'),{...next,history:[]});
    const check=replayRecord(s,recordToText(next.history).split('\n'));
    assert.ok(check.ok);
    assert.deepEqual(check.state,next);
    assert.deepEqual(s,prev);
    assert.equal(next.stateHashes.at(-1),computeStateHash(next));
    if (i===0) {
      assert.deepEqual(next.history.map(entryToNotation),['【MOV C4 D2】','【THR D2 D3 D1】']);
      assert.deepEqual(next.rocketPos.white,at('D1'));
      const jump=undoMove(next);
      assert.deepEqual(jump.rocketPos.white,at('D3'));
      assert.equal(jump.currentPlayer,'black');
      assert.equal(jump.moveCount,1);
      assert.deepEqual(undoMove(jump),s);
    }
  }
});

function fresh() {
  const s=setupScene({white:{L12:'K',F6:'A',H4:'P'},black:{L1:'K'}});
  s.clockConfigId=3; s.clock={white:120000,black:120000};
  s.stateHashes=[computeStateHash(s)];
  return s;
}
function reset(s) {
  useChessStore.setState({gameState:s,sessionPaused:false,antennaPushMode:false,gameStarted:true,clockRunning:false,
    recordOpen:false,editMode:false,selectedPos:null,legalMoves:[],witchSkillMode:'none'});
}
const jump={from:at('F6'),to:at('G4')};
const push={from:at('H4'),to:at('F4')};
const plan={...jump,throwAfterJump:push};
test('human and AI throw use one turn and one clock increment, with separate undo checkpoints',()=>{
  const s=fresh();
  reset(s);
  useChessStore.getState().applyAiMove(plan);
  const ai=useChessStore.getState().gameState;
  assert.deepEqual(ai.clock,{white:121000,black:120000});
  assert.deepEqual(undoMove(ai).clock,ai.clock);
  assert.deepEqual(undoMove(undoMove(ai)).clock,s.clock);
  assert.equal(ai.history.length,2);
  assert.equal(ai.moveCount,1);
  assert.equal(ai.currentPlayer,'black');
  reset(fresh());
  const store=useChessStore.getState();
  store.selectCell(jump.from);
  useChessStore.getState().confirmMove(jump.to);
  assert.equal(useChessStore.getState().antennaPushMode,true);
  useChessStore.getState().executeAntennaPush(push.from);
  assert.deepEqual(useChessStore.getState().gameState,ai);
});

test('stationary or fake antennas, stale throws, repeated throws and illegal jump plans are rejected',()=>{
  const s=fresh();
  assert.deepEqual(getAntennaPushTargets(s.board,at('G4'),s.poison),[]);
  assert.equal(executeAntennaPush(s,at('G4'),push.from,push.to),null);
  const done=executeMove(s,plan);
  assert.equal(executeAntennaPush(done,at('G4'),push.to,push.from),null);
  const forged={...plan,from:at('H4')};
  assert.equal(executeMove(s,forged),s);
  const occupied=fresh();
  occupied.board[3][5]={owner:'white',type:'B'};
  assert.equal(executeMove(occupied,plan),occupied);
  assert.equal(applyCommand(occupied,{kind:'move',move:plan}).ok,false);
  const noCharge=fresh();
  noCharge.poison.white_A_5_5=3;
  noCharge.board[3][6]='poison';
  assert.equal(executeMove(noCharge,plan),noCharge);
  const noThrow=m=>m.throwAfterJump && m.to.row===3 && m.to.col===6;
  assert.ok(!generateChessAiMoves(noCharge).some(noThrow));
  const dr=fresh();
  dr.maxRoundsEnabled=true;
  dr.maxRounds=1;
  dr.moveCount=1;
  assert.equal(executeMove(dr,jump).phase,'draw');
  assert.equal(executeMove(dr,plan),dr);
});

test('a free throw moves the control, fear and poison keys with the displaced mouse',()=>{
  const s=fresh();
  s.board[3][7]={owner:'white',type:'M'};
  const old='white_M_3_7',after='white_M_3_5';
  s.poison[old]=3;
  s.fears[old]=2;
  s.blueCheeseControl='black';
  s.blueCheeseMouseKey=old;
  const n=executeMove(s,plan);
  assert.notEqual(n,s);
  assert.deepEqual(getPiece(n.board,push.to),s.board[3][7]);
  assert.equal(n.poison[after],3);
  assert.equal(n.fears[after],1);
  assert.equal(n.blueCheeseMouseKey,after);
  assert.equal(n.fears[old],undefined);
  assert.equal(n.poison[old],undefined);
  assert.deepEqual(n,executeMove(s,plan));
});

test('local witch plans respect adjacency, whale zones and sacrifice credits',()=>{
  // Keep the king off the H8 mouse's diagonal when testing local recipes.
  const s=setupScene({white:{K12:'K',F6:'W',F7:'Z',I6:'M',B2:'IZ'},black:{A1:'K',H8:'M',C4:'H'}});
  assert.equal(isCheck(s.board, 'white', s.poison), false);
  s.poison.white_M_5_8=2;
  const options=()=>generateChessAiMoves(s).filter(m=>m.isWitchSkill);
  const simple=options();
  assert.ok(simple.some(m=>m.isWitchSkill==='poison'));
  assert.equal(simple.filter(m=>m.isWitchSkill==='sacrifice').length,1);
  assert.ok(simple.every(m=>!['CO','CK','CM'].includes(m.cheeseType)));
  s.sacrificeCount.white=1;
  const charged=options();
  assert.deepEqual(new Set(charged.filter(m=>m.cheeseType).map(m=>m.cheeseType)),new Set(['CY','CO','CB','CP','CK','CM']));
  for (const m of charged) {
    const target=m.witchSkillTarget;
    if(target) assert.equal(Math.max(Math.abs(target.row-5),Math.abs(target.col-5)),1);
    const next=applyCommand(s,{kind:'move',move:m});
    assert.ok(next.ok,JSON.stringify(m));
    assert.deepEqual(executeMove(s,m,'search'),{...next.state,history:[]});
    if (['CO','CK','CM'].includes(m.cheeseType)) assert.equal(next.state.sacrificeCount.white,0);
  }
  s.board[3][3]={owner:'black',type:'H'};
  assert.ok(options().every(m=>!m.witchSkillTarget || m.witchSkillTarget.row!==4||m.witchSkillTarget.col!==4));
});
