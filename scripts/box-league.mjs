// node --import ./tests/ts-resolve-hooks.mjs scripts/box-league.mjs OLD_AI.ts OUTPUT.json FIRST PAIRS LEVEL [ROUNDS]
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { setPriority, constants } from 'node:os';
import { createSeededRandom } from '../src/game/ai/difficulty.ts';
import { actingSeat,cents,startBox,playBox,publicView,otherSeat } from '../src/game/boxDuel/engine.ts';
import { boxBot } from '../src/game/boxDuel/player.ts';
import { moveRandom } from '../src/game/boxDuel/random.ts';

const [baseline,out,begin,count,difficulty,roundCount='4'] = process.argv.slice(2);
const first=+begin, pairs=+count, level=+difficulty, rounds=+roundCount;
assert.ok(out && Number.isSafeInteger(first) && Number.isInteger(pairs) && pairs>0 && [4,5].includes(level));
const old = await import(pathToFileURL(baseline));
setPriority(constants.priority.PRIORITY_BELOW_NORMAL);
const output=[], samples=[], distributions={};
let wins=0,losses=0,draws=0,actions=0,negotiations=0,decisions=0,ms=0;
const controls={ accept:0,agree:0,keep:0 }, candidates={ ...controls };
function original(view, rng) {
  const { phase,stage,offer,counter,energy }=view;
  const pool=view.amounts.map(amount=>({amount,opened:false,isPlayer:false}));
  if (phase==='select'||phase==='opening') {
    const boxes=view.available.map(()=>({opened:false,isPlayer:false}));
    return {type:phase==='select'?'select':'open',id:view.available[old.chooseCaseIndex(boxes,level,rng,true)]};
  }
  if (phase==='offer') return {type:'offer',price:old.chooseCapitalistOffer(pool,stage,level,rng)};
  if (phase==='capDecide') return {type:old.chooseCapitalistCounterDecision(counter,pool,stage,level,rng)?'agree':'decline'};
  assert.equal(phase,'decide');
  const move=old.chooseContestantAction(offer,pool,energy,stage,level,rng);
  return move.action==='negotiate'?{type:'negotiate',price:move.counter}:{type:move.action};
}

for (let seed=first; seed<first+pairs; seed++) {
  const paired=[], drawsByRound=new Map();
  for (const side of [0,1]) {
    let s=startBox(seed,rounds);
    const steps=[], once=new Set(), balances=[0,0];
    while (s.phase!=='result') {
      const actor=actingSeat(s);
      const view=publicView(s), rng=moveRandom(seed,s);
      const t0=performance.now();
      const move=actor===null?{type:'next'}:actor===side?boxBot(view,level,rng):original(view,rng);
      if (actor===side && view.stage>=0 && s.phase!=='opening') {
        ms+=performance.now()-t0;
        decisions++;
      }
      const next=playBox(s,move,seed);
      assert.notEqual(s,next);
      assert.ok(steps.length<rounds*48);
      if (move.type==='select'||move.type==='open') {
        const key=[s.round,s.phase,s.opened].join('/');
        const outcome=[move.id,s.cases[move.id-1].amount].join('/');
        if (drawsByRound.has(key)) assert.equal(drawsByRound.get(key),outcome);
        drawsByRound.set(key,outcome);
      }
      if (move.type==='negotiate') {
        assert.ok(!once.has(s.round) && move.price>=s.offer);
        once.add(s.round); negotiations++;
      }
      if (next.phase==='end') {
        const h=next.history.at(-1);
        const lucky=s.cases.find(c=>c.isPlayer);
        assert.equal(h.actual,lucky.amount);
        assert.equal(h.con,(s.round-1)%2);
        const gain=h.type==='agree'?s.counter:h.type==='accept'?s.offer:h.actual;
        const banker=otherSeat(h.con);
        balances[h.con]+=cents(gain);
        balances[banker]+=cents(h.actual)-cents(gain);
        assert.equal(cents(next.scores[0]),balances[0]);
        assert.equal(cents(next.scores[1]),balances[1]);
        (h.con===side?candidates:controls)[h.type]++;
      }
      steps.push(move); actions++;
      s=next;
    }
    assert.equal(s.history.length,rounds);
    const diff=balances[side]-balances[otherSeat(side)];
    if (diff>0) wins++;
    else if (diff===0) draws++;
    else losses++;
    paired.push((Math.sign(diff)+1)/2);
    output.push({seed,side,scores:s.scores,history:s.history,steps});
  }
  const value=(paired[0]+paired[1])/2;
  samples.push(value);
  distributions[value]=(distributions[value]??0)+1;
  if ((seed-first+1)%500===0) console.log('pairs',seed-first+1,'wins/draws/losses',wins,draws,losses);
}
const rand=createSeededRandom(72);
const boot=Array.from({length:4000},()=>{
  let score=0;
  for (let i=0;i<pairs;i++) score+=samples[Math.floor(rand()*pairs)];
  return score/pairs;
}).sort((a,b)=>a-b);
const raw=output.map(g=>JSON.stringify(g)).join('\n')+'\n';
const report={first,pairs,level,rounds,wins,draws,losses,score:(wins+draws/2)/(2*pairs),paired95:[boot[99],boot[3899]],
  distributions,actions,negotiations,contestant:{candidate:candidates,previous:controls},
  candidateDecisions:decisions,meanMs:ms/decisions,sha256:createHash('sha256').update(raw).digest('hex')};
writeFileSync(out+'.jsonl',raw);
writeFileSync(out,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
