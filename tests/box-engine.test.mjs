import {test} from 'node:test';
import assert from 'node:assert/strict';
import {AMOUNTS,OFFER_NODES,actingSeat,cents,startBox,playBox,publicView,remainingAmounts,validPrice} from '../src/game/boxDuel/engine.ts';
import {boxForecast} from '../src/game/boxDuel/forecast.ts';
import {boxBot} from '../src/game/boxDuel/player.ts';
import {beginBox,advanceBox,EXHIBITION,recordMatch} from '../src/game/boxDuel/record.ts';
import {moveRandom} from '../src/game/boxDuel/random.ts';
import {chooseCapitalistCounterDecision,chooseCapitalistOffer,chooseContestantAction} from '../src/game/boxDuel/ai.ts';

const seed=124;
const apply=(s,move)=>playBox(s,move,seed);
function firstOffer() {
  let s=apply(startBox(seed,2),{type:'select',id:26});
  for(let id=1;id<=6;id++) s=apply(s,{type:'open',id});
  return s;
}
const pricePool=amounts=>amounts.map(amount=>({amount,isPlayer:false,opened:false}));

test('26 unique fixed amounts, all nine offers, then the reserved case with no bank payment',()=>{
  const init=startBox(seed,2);
  assert.equal(new Set(init.cases.map(x=>x.amount)).size,26);
  assert.deepEqual(init.cases.map(x=>x.amount).sort((a,b)=>a-b),AMOUNTS);
  assert.equal(apply(init,{type:'open',id:1}),init);
  assert.equal(apply(init,{type:'select',id:27}),init);
  let s=apply(init,{type:'select',id:1});
  assert.equal(apply(s,{type:'select',id:2}),s);
  assert.equal(apply(s,{type:'open',id:1}),s);
  const stops=[];
  for(let id=2;id<=26;id++) {
    s=apply(s,{type:'open',id});
    assert.equal(s.opened,id-1);
    assert.equal(apply(s,{type:'open',id}),s);
    if (s.phase==='offer') {
      stops.push(s.opened);
      assert.equal(actingSeat(s),1);
      assert.equal(apply(s,{type:'open',id:id+1}),s);
      s=apply(s,{type:'offer',price:0});
      assert.equal(actingSeat(s),0);
      s=apply(s,{type:'reject'});
    }
  }
  assert.deepEqual(stops,OFFER_NODES);
  assert.deepEqual(s.scores,[init.cases[0].amount,0]);
  assert.equal(s.history[0].type,'keep');
  assert.deepEqual(remainingAmounts(s),[s.cases[0].amount]);
  assert.equal(init.cases.some(x=>x.opened||x.isPlayer),false);
});

test('a refused counter consumes exactly one point for the whole round, across later offers',()=>{
  let s=apply(firstOffer(),{type:'offer',price:12.01});
  assert.equal(apply(s,{type:'negotiate',price:12}),s);
  s=apply(s,{type:'negotiate',price:12.01});
  assert.equal(actingSeat(s),1);
  assert.equal(s.energy,0);
  assert.equal(apply(s,{type:'accept'}),s);
  s=apply(s,{type:'decline'});
  for (let id=7;id<=11;id++) s=apply(s,{type:'open',id});
  s=apply(s,{type:'offer',price:1});
  assert.equal(s.phase,'decide');
  assert.equal(s.energy,0);
  assert.equal(apply(s,{type:'negotiate',price:42}),s);
  assert.notEqual(boxBot(publicView(s),5,()=>0).type,'negotiate');
  s=apply(s,{type:'accept'});
  assert.equal(s.scores[0],1);
  assert.equal(apply(s,{type:'accept'}),s);
  const n=apply(s,{type:'next'});
  assert.equal(n.energy,1);
  assert.equal(actingSeat(n),1);
  assert.equal(n.cases.some(c=>c.isPlayer||c.opened),false);
});

test('net totals stay in cents and follow seats through losses, a role swap, and the last result',()=>{
  let s=firstOffer();
  const first=s.cases[25].amount;
  s=apply(apply(s,{type:'offer',price:1000000.01}),{type:'accept'});
  assert.deepEqual(s.scores,[1000000.01,(cents(first)-100000001)/100]);
  s=apply(s,{type:'next'});
  assert.equal(s.round,2);
  const second=s.cases[5].amount;
  s=apply(s,{type:'select',id:6});
  for (const id of [1,2,3,4,5,7]) s=apply(s,{type:'open',id});
  assert.equal(actingSeat(s),0);
  s=apply(apply(apply(s,{type:'offer',price:.02}),{type:'negotiate',price:.11}),{type:'agree'});
  assert.deepEqual(s.history[1].gains,[(cents(second)-11)/100,.11]);
  assert.equal(cents(s.scores[0])+cents(s.scores[1]),cents(first)+cents(second));
  assert.equal(s.history[1].actual,second);
  s=apply(s,{type:'next'});
  assert.equal(s.phase,'result');
  assert.equal(apply(s,{type:'next'}),s);
});

test('invalid money and invalid rounds do not start or advance transactions',()=>{
  const s=firstOffer();
  for(const value of [-1,Infinity,NaN,1e22,.005,1.234]) {
    assert.equal(validPrice(value),false);
    assert.equal(apply(s,{type:'offer',price:value}),s);
  }
  for(const value of [0,.01,1.23,1000000.1]) assert.ok(validPrice(value));
  assert.throws(()=>startBox(seed,3));
});

test('bot view never reads an unopened amount or knows the lucky position',()=>{
  const s=firstOffer();
  const strict={...s,cases:s.cases.map(c=>c.opened?c:{...c,get amount(){throw new Error('hidden access')}})};
  assert.deepEqual(publicView(strict),publicView(s));
  const swap={...s,cases:s.cases.map((c,i)=>i<6?c:{...c,amount:s.cases[31-i].amount})};
  assert.deepEqual(publicView(swap),publicView(s));
  for(const lv of [1,2,3,4,5]) {
    assert.deepEqual(boxBot(publicView(strict),lv,()=>.4),boxBot(publicView(swap),lv,()=>.4));
    const view=publicView(s);
    assert.deepEqual(boxBot(view,lv,()=>.6),boxBot({...view,amounts:[...view.amounts].reverse()},lv,()=>.6));
  }
});

test('tie and win counts use the two-sided net price, including one-cent boundaries',()=>{
  const ctx={lead:-100,remainingRounds:0};
  const hold=boxForecast([1,100,1000],ctx);
  assert.deepEqual([hold.wins,hold.draws,hold.outcomes,hold.score],[1,1,3,.5]);
  assert.equal(boxForecast([1,100,1000],ctx,100).score,.5);
  assert.equal(boxForecast([1,100,1000],ctx,99.99).score,1/3);
  assert.equal(boxForecast([1,100,1000],ctx,100.01).score,2/3);
  assert.equal(boxForecast([.01],{lead:-.01,remainingRounds:0},.01).draws,1);
});

test('future role swaps agree with independent enumeration up to three future rounds',()=>{
  for (let n=0;n<=3;n++) {
    const a=[.01,500,400000];
    let wins=0,draws=0;
    function visit(diff,r) {
      if (r===n) { wins+=+(diff>0);draws+=+(diff===0);return; }
      for(const x of AMOUNTS) visit(diff+(r%2?1:-1)*cents(x),r+1);
    }
    for(const x of a) visit(-100 + 50000 - cents(x),0);
    const q=boxForecast(a,{lead:-1,remainingRounds:n},250);
    assert.deepEqual([q.wins,q.draws,q.outcomes],[wins,draws,3*26**n]);
  }
  for(let n=4;n<=7;n++) {
    const q=boxForecast([1,2],{lead:4000,remainingRounds:n},3);
    assert.deepEqual(q,boxForecast([1,2],{lead:4000,remainingRounds:n},3));
    assert.equal(q.outcomes,2*8192);
  }
});

test('a last-round lead changes the cash decision, and banker protects the same win threshold',()=>{
  const c=pricePool([1,100,1000]);
  const ctx={lead:-100,remainingRounds:0};
  const pick=lead=>chooseContestantAction(110,c,0,7,5,()=>.5,{...ctx,lead}).action;
  assert.equal(pick(-100),'accept');
  assert.equal(pick(0),'reject');
  assert.equal(chooseCapitalistCounterDecision(110,c,7,5,()=>.5,ctx),false);
  assert.equal(chooseCapitalistCounterDecision(90,c,7,5,()=>.5,ctx),true);
  for(const level of [4,5]) {
    assert.equal(chooseCapitalistCounterDecision(370,c,7,level),false);
    assert.ok(chooseCapitalistOffer(c,7,level)<=367);
  }
});

test('human and automatic actions cannot substitute for one another, action RNG does not change a deal',()=>{
  const settings={seed,rounds:4,seats:[0,5]};
  let frame=beginBox(settings);
  assert.equal(advanceBox(settings,frame),frame);
  frame=advanceBox(settings,frame,{type:'select',id:26});
  for(let i=1;i<=6;i++) frame=advanceBox(settings,frame,{type:'open',id:i});
  assert.equal(advanceBox(settings,frame,{type:'offer',price:.01}),frame);
  assert.equal(advanceBox(settings,frame).state.phase,'decide');
  const a=recordMatch({...settings,seats:[2,5]});
  const b=recordMatch({...settings,seats:[5,3]});
  for(const r of [1,2,3,4]){
    const deal=t=>t.find(f=>f.state.round===r).state.cases;
    assert.deepEqual(deal(a),deal(b));
    assert.equal(a.at(-1).state.history[r-1].lucky,b.at(-1).state.history[r-1].lucky);
  }
  assert.equal(moveRandom(seed,frame.state)(),moveRandom(seed,frame.state)());
});

test('showcase has a refused negotiation and a 4/20 to 12/20 last-round decision in the actual engine',()=>{
  const frames=recordMatch(EXHIBITION);
  assert.equal(frames.length,47);
  assert.equal(frames[22].state.counter,167811.95);
  assert.equal(frames[23].move.type,'decline');
  assert.equal(frames[23].state.energy,0);
  assert.equal(frames[35].state.history[0].actual,400000);
  const v=publicView(frames[44].state);
  assert.equal(v.offer,98000);
  assert.equal(boxForecast(v.amounts,v).wins,4);
  assert.equal(boxForecast(v.amounts,v,v.offer).wins,12);
  assert.equal(frames[45].move.type,'accept');
  assert.deepEqual(frames.at(-1).state.scores,[191939.02,208135.98]);
  assert.deepEqual(recordMatch(EXHIBITION),frames);
});

test('all five levels finish every allowed match length and replay to identical totals',()=>{
  for(const level of [1,2,3,4,5]) for(const rounds of [2,4,6,8]) {
    const settings={seed:rounds*3001+level,rounds,seats:[level,6-level]};
    const tape=recordMatch(settings);
    let s=startBox(settings.seed,rounds);
    for(const frame of tape.slice(1)){
      s=playBox(s,frame.move,settings.seed);
      assert.equal(s.phase,frame.state.phase);
      assert.ok(s.energy===0||s.energy===1);
    }
    assert.equal(s.phase,'result');
    assert.equal(s.history.length,rounds);
    assert.deepEqual(s.scores,tape.at(-1).state.scores);
  }
});
