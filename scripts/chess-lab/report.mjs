// Verify paired games against the independent rules in BASE_DIR before measuring scores.
// node --import ./tests/ts-resolve-hooks.mjs scripts/chess-lab/report.mjs BASE_DIR OUTPUT.json GAMES.jsonl FIRST COUNT
import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { setPriority, constants } from 'node:os';
import { start, step, fingerprint, loadEngine, randomFrom, endReason } from './arena.mjs';
import { createInitialState, startOfTurn, findStallReason, placePiece, applySkill, endTurn, buyProfession,
  handleGridRewriteKey } from '../../src/game/ttt3/engine.ts';
import { srand } from '../../src/game/ttt3/probGen.ts';
import { Skill } from '../../src/game/ttt3/types.ts';
import { aiDecideAction } from '../../src/game/ttt3/ai.ts';

const [root,output,file,first,count,referee] = process.argv.slice(2);
assert.ok(file && Number.isSafeInteger(+first) && +count>0,'BASE_DIR OUTPUT FILE FIRST COUNT');
setPriority(constants.priority.PRIORITY_BELOW_NORMAL);
const raw = readFileSync(file);
const games = raw.toString().split('\n').filter(Boolean).map(s=>JSON.parse(s));
const ttt = !!games[0].decisions;
const difficulty = ttt ? games[0].level : games[0].policy;
assert.equal(games.length,2*Number(count));
const opening = ttt ? null : await loadEngine(root);
const engine = referee ? await loadEngine(referee) : opening;
const pairs = new Map();
const rows = [];
const outcomes = {};
const work = {candidate:[],control:[]};
let plies = 0;
const sides = ttt ? [0,1] : ['white','black'];
const stamp = (id,turn,stream) => (Math.imul(id,0x6afa29d1)^Math.imul(turn,0x13ae6c37)^Math.imul(stream,0x81faf6d1))>>>0;
const ends = [Skill.SP_SIPHON,Skill.SKIP_PROTOCOL,Skill.CAPACITOR];

function replayTTT(game, initial) {
  const {id,level,side,decisions,result} = game;
  assert.deepEqual(initial.trueR, game.board);
  let s = startOfTurn(initial,0), retry = 0;
  for (const [i,d] of decisions.entries()) {
    const {action:a,p,turn,ms} = d;
    const ours = p === side;
    assert.equal(s.phase,'playing');
    assert.equal(findStallReason(s),null);
    assert.equal(s.turnCount,turn);
    assert.equal(s.currentPlayer,p);
    assert.ok(ms>=0);
    work[ours ? 'candidate':'control'].push(ms);
    if (ours) {
      srand(stamp(id,turn,i+100));
      assert.deepEqual(JSON.parse(JSON.stringify(aiDecideAction(s,p,level))),a,'candidate changed at '+id+' action '+i);
    }
    srand(stamp(id,turn,1+(a.skill??0)*50+retry));
    let pos;
    if (a.type==='move') pos=a.move;
    else if (a.type==='skill') {
      const r = applySkill(s,a.skill,p,a.params);
      assert.equal(r.success,true);
      s = ends.includes(a.skill) ? endTurn(r.state) : r.state;
    } else if (a.type==='buy_prof') {
      const r = buyProfession(s,p,a.prof,a.snatch);
      assert.equal(r.success,true);
      s = r.state;
    } else if (a.type==='key') {
      assert.ok(s.gridRewriteActive[p] && !s.gridRewriteKeysUsed[p][a.key]);
      const r = handleGridRewriteKey(s,p,a.key);
      s=r.state;
      if (r.canPlace) pos=r.physicalPos;
    } else {
      assert.equal(a.type,'pass');
      s=endTurn(s);
    }
    if (pos!==undefined) {
      assert.equal(s.board[pos],0);
      assert.notEqual(s.spatialSealPos,pos);
      const r = placePiece(s,p,pos);
      assert.equal(r.success,d.success);
      if (r.gamblerRetry) retry++;
      s = r.gamblerRetry ? r.state : endTurn(r.state);
    }
    if (s.currentPlayer!==p) retry=0;
  }
  assert.ok(result==='new'||result==='old');
  assert.equal(s.phase,((result==='new')===!!side)?'x_wins':'o_wins');
  return +(result==='new');
}

for (const g of games) {
  const {id,side,result} = g;
  assert.ok(sides.includes(side) && id>=+first && id<+first + +count);
  assert.equal(ttt ? g.level : g.policy,difficulty);
  if (!pairs.has(id)) {
    let initial;
    if (ttt) {
      srand(stamp(id,0,0));
      initial=createInitialState(g.level,g.level);
      initial.phase='playing';
    } else initial=start(opening,id);
    pairs.set(id,{initial,scores:new Map()});
  }
  const pair=pairs.get(id);
  assert.ok(!pair.scores.has(side),'repeated color '+id);
  let score;
  if (ttt) {
    score=replayTTT(g,pair.initial);
    plies+=g.decisions.length;
  } else {
    assert.equal(pair.initial.family,g.family);
    let state=pair.initial.state;
    assert.equal(fingerprint(state),g.first);
    for (const [i,m] of g.moves.entries()) {
      assert.equal(state.phase,'playing');
      const piece=engine.getPiece(state.board,m.from);
      let found;
      if (m.isWitchSkill && m.isWitchSkill!=='self_destruct') {
        // Independently enforce the human board's adjacent-only rule, including
        // cases where a historical raw executor also accepts a distant target.
        found=piece?.owner===state.currentPlayer && ['W','IW'].includes(piece.type) &&
          engine.posEq(m.from,m.to) && m.witchSkillTarget && engine.chebyshev(m.from,m.witchSkillTarget)===1 &&
          ['poison','sacrifice','make_cheese'].includes(m.isWitchSkill) &&
          (m.isWitchSkill!=='make_cheese'||['CY','CO','CB','CP','CK','CM'].includes(m.cheeseType));
      } else if (m.isStarshipDeploy) {
        found=piece?.owner===state.currentPlayer && piece.type==='S' && engine.chebyshev(m.from,m.to)<=4 &&
          ['P','Q','R','B','N','O','Z','IZ','T','Y','E','M','W','IW','L','C','J','A','H'].includes(m.starshipDeployType);
      } else {
        const special = engine.posEq(m.from,m.to) || m.promoteTo;
        const moves = special ? engine.generateChessAiMoves(state) : engine.getLegalMoves(state,m.from);
        found = moves.some(candidate => special ? JSON.stringify(candidate)===JSON.stringify(m)
          : engine.posEq(candidate.to,m.to));
      }
      assert.ok(found,'illegal move '+id+' '+i+' '+JSON.stringify(m));
      const actor=state.currentPlayer;
      state=step(engine,state,m);
      if (m.isWitchSkill || m.isStarshipDeploy) assert.ok(!engine.isCheck(state.board,actor,state.poison));
      plies++;
    }
    assert.equal(state.phase,result);
    assert.equal(endReason(state),g.reason);
    assert.equal(fingerprint(state),g.last);
    assert.ok(['white_wins','black_wins','draw'].includes(result));
    score = result==='draw' ? .5 : +(result===side+'_wins');
    work.candidate.push(g.nodes[side]);
    work.control.push(g.nodes[side==='white'?'black':'white']);
    outcomes[g.reason]=(outcomes[g.reason]??0)+1;
  }
  pair.scores.set(side,score);
  rows.push({id,side,score,family:g.family});
  if (rows.length%40===0) console.log('verified',rows.length,plies);
}
assert.equal(pairs.size,+count);
const avg = a=>a.reduce((s,x)=>s+x,0)/a.length;
function group(r) {
  const ids = [...new Set(r.map(x=>x.id))];
  const rates=ids.map(id=>avg([...pairs.get(id).scores.values()]));
  const rng=randomFrom(922712);
  const sims=Array.from({length:10000},()=>avg(rates.map(()=>rates[Math.floor(rng()*rates.length)]))).sort((a,b)=>a-b);
  return {...record(r),pairs:rates.length,pairedBootstrap95:[sims[249],sims[9749]],
    better:rates.filter(x=>x>.5).length,equal:rates.filter(x=>x===.5).length,worse:rates.filter(x=>x<.5).length};
}
function record(r) {
  return {games:r.length,wins:r.filter(x=>x.score===1).length,draws:r.filter(x=>x.score===.5).length,
    losses:r.filter(x=>!x.score).length,score:avg(r.map(x=>x.score))};
}
function cost(a) {
  const sorted=a.slice().sort((x,y)=>x-y);
  return {samples:a.length,mean:avg(a),median:sorted[Math.floor(sorted.length/2)],p95:sorted[Math.ceil(sorted.length*.95)-1]};
}
const summary = {
  game:ttt?'skill-tic-tac-toe':'compound-chess',difficulty,first:+first,actions:plies,
  fileSHA256:createHash('sha256').update(raw).digest('hex'),all:group(rows),
  bySide:Object.fromEntries(sides.map(s=>[s,record(rows.filter(r=>r.side===s))])),
  ...(!ttt && {outcomes,byFamily:Object.fromEntries(['standard','middle','ending'].map(f=>[f,group(rows.filter(r=>r.family===f))]))}),
  work:{unit:ttt?'milliseconds per decision':'reported search nodes per game',candidate:cost(work.candidate),control:cost(work.control)}
};
writeFileSync(output,JSON.stringify(summary,null,2)+'\n');
console.log('Verified',summary.actions,summary.all);
