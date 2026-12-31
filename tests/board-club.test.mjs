import test from 'node:test';
import assert from 'node:assert/strict';
import { ENTITY_BY_ID, ENTITIES } from '../src/game/openWorld/atlas.ts';
import { clubTransition, emptyClub, isHost, clubGames, rank, venue, clubView, nearby,
  restoreClub, destination } from '../src/game/openWorld/boardClub.ts';
import { defaultSave, validateSave } from '../src/game/openWorld/storage.ts';
import { clubBoards, clubOpening, moveText } from '../src/game/openWorld/clubPositions.ts';
import { chooseChessAiMove } from '../src/game/chess/ai.ts';
import { executeMove, getLegalMoves } from '../src/game/chess/engine.ts';
import { posEq } from '../src/game/chess/board.ts';
import { createTTT3Store, useTTT3Store } from '../src/stores/ttt3Store.ts';
import { srand, rand } from '../src/game/ttt3/probGen.ts';

const hosts=ENTITIES.filter(e=>e.kind==='npc');
const [host,other]=hosts.map(h=>h.id);
const [chess,ttt]=clubGames;
const challenge=(s,game=chess,id=host)=>clubTransition(s,id,{type:'accept',game}).next;
const doIt=(s,at,type)=>clubTransition(s,at,{type,invite:s.active});

test('real characters, including both Zero records, offer both cabinet tracks',()=>{
  assert.ok(hosts.length>0);
  assert.ok(isHost('characters:zero') && isHost('characters:extra:zero'));
  assert.ok(!isHost('characters:index'));
  for (const {id} of hosts) for (const game of clubGames) {
    const s=challenge(emptyClub(),game,id);
    assert.equal(s.active.host,id);
    assert.equal(destination(s.active),venue(game));
    assert.equal(ENTITY_BY_ID[venue(game)].panel.id,game);
  }
  assert.equal(clubTransition(emptyClub(),'hub:atlas',{type:'accept',game:chess}),null);
});

test('one invitation at a time, revisit the right host, never double award',()=>{
  const s=challenge(emptyClub());
  assert.equal(clubTransition(s,other,{type:'accept',game:ttt}),null);
  assert.equal(doIt(s,host,'claim'),null);
  assert.equal(doIt(s,venue(ttt),'win'),null);
  assert.equal(doIt(s,host,'win'),null);
  const back=doIt(s,venue(chess),'win').next;
  assert.equal(destination(back.active),host);
  assert.equal(doIt(back,other,'claim'),null);
  assert.equal(doIt(back,host,'cancel'),null);
  const ok=doIt(back,host,'claim');
  assert.equal(ok.reward,12);
  assert.equal(rank(ok.next,chess),1);
  assert.equal(rank(ok.next,ttt),0);
  assert.equal(clubTransition(ok.next,host,{type:'claim',invite:back.active}),null);
  const next=challenge(ok.next,chess,other);
  assert.equal(next.active.tier,2);
  assert.equal(clubTransition(next,venue(chess),{type:'win',invite:s.active}),null);
});

test('adaptive rematch cannot farm cleared stages, and cancellation leaves records intact',()=>{
  let s=emptyClub();
  for (const [i,reward] of [12,18,24,0].entries()) {
    s=challenge(s);
    assert.equal(s.active.tier,Math.min(3,i+1));
    const result=doIt(doIt(s,venue(chess),'win').next,host,'claim');
    assert.equal(result.reward,reward);
    s=result.next;
  }
  const c=challenge(s,chess,other);
  assert.equal(doIt(c,venue(chess),'easier'),null);
  const loss=doIt(c,venue(chess),'loss').next;
  assert.equal(loss.active.losses,1);
  const practice=doIt(loss,venue(chess),'easier').next;
  assert.equal(practice.active.tier,2);
  const ok=doIt(doIt(practice,venue(chess),'win').next,other,'claim');
  assert.equal(ok.reward,0);
  assert.equal(ok.next.wins[chess][other],2);
  assert.equal(ok.next.wins[chess][host],3);
  assert.deepEqual(doIt(challenge(ok.next,ttt),host,'cancel').next,ok.next);
});

test('legacy saves, malformed invites and partially visited routes',()=>{
  const plain=defaultSave();
  delete plain.boardClub;
  for (const version of [3,4,5]) assert.deepEqual(validateSave({...plain,version}).boardClub,emptyClub());
  const s=challenge(emptyClub());
  assert.deepEqual(restoreClub(s,[]),emptyClub());
  const accepted=validateSave({...plain,visited:[host],boardClub:s}).boardClub;
  assert.deepEqual(accepted,s);
  const back=doIt(accepted,venue(chess),'win').next;
  assert.deepEqual(restoreClub(back,[host]),emptyClub());
  assert.deepEqual(restoreClub(back,[host,venue(chess)]),back);
  const verified=doIt(back,host,'claim').next;
  assert.deepEqual(restoreClub(verified,[host,venue(chess)]),verified);
  for (const invalid of [{tier:3},{tier:-1},{game:'constructor'},{host:'unknown'},{returning:'true'}]) {
    assert.deepEqual(restoreClub({...s,active:{...s.active,...invalid}},[host,venue(chess)]),emptyClub());
  }
  assert.deepEqual(restoreClub({wins:{[chess]:{[host]:Infinity,unknown:1}}},[host,venue(chess)]),emptyClub());
});

test('physical distance and camera-relative bearing follow the next destination',()=>{
  const s=challenge(emptyClub());
  const {x,z}=ENTITY_BY_ID[venue(chess)];
  const view=clubView(s,host,x,z+40,0,8);
  assert.ok(!view.here);
  assert.equal(view.cost,8);
  assert.equal(view.distance,40);
  assert.ok(Math.abs(view.bearing)<1e-9);
  assert.ok(Math.abs(clubView(s,null,x-30,z,0,8).bearing-Math.PI/2)<1e-9);
  assert.ok(nearby(ENTITY_BY_ID[venue(chess)],x,z+2));
  assert.ok(!nearby(undefined,x,z));
});

for (const [i,spec] of clubBoards.entries()) test('real responses and suggested moves solve stage '+(i+1),()=>{
  let state=clubOpening(i+1);
  const line=[];
  for (let j=0;j<2*spec.moves && state.phase==='playing';j++) {
    const best=chooseChessAiMove(state,state.currentPlayer==='white'?4:spec.level,()=>0.1);
    assert.ok(best);
    const {move}=best;
    line.push(moveText(move));
    assert.ok(getLegalMoves(state,move.from).some(m=>posEq(m.to,move.to)));
    state=executeMove(state,move);
  }
  assert.equal(state.phase,'white_wins',line.join(', '));
  assert.ok(Math.ceil(line.length/2)<=spec.moves);
});

test('independent probability matches leave the ordinary board, dice and history untouched',()=>{
  const original=useTTT3Store.getState();
  srand(871);
  const expected=[rand(),rand()];
  srand(871);
  const game=createTTT3Store(551);
  game.getState().setControllerX(4);
  game.getState().startGame();
  game.getState().makeMove(3);
  game.getState().advanceAi(game.getState().gameState);
  assert.deepEqual([rand(),rand()],expected);
  assert.equal(useTTT3Store.getState(),original);
  assert.ok(game.getState().frames.length>=3);
});
