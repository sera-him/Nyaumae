// Exhaustive independent reference: direct coordinate arithmetic, no production
// move generators or planner tables in the reference recurrence.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { setPriority, constants } from 'node:os';
import { forcedContact, planChase } from '../src/game/giantCatch/planner.ts';
import { cellId, chaseStart, chaseStep, coordLabel, legalSteps, point } from '../src/game/giantCatch/engine.ts';
setPriority(constants.priority.PRIORITY_BELOW_NORMAL);
const [out] = process.argv.slice(2);
assert.ok(out, 'OUTPUT.json');
const blocked = new Set([3+3*9,5+6*9,2+5*9,6+3*9,4+8*9,1+2*9,7+6*9]);
const number = (runner,finger,stock) => (runner*81+finger)*4+stock;
function reference(runner,finger,stock,giant) {
  const start = giant ? finger : runner;
  const results = [];
  for (const [x,y] of [[1,0],[0,1],[-1,0],[0,-1]]) {
    let touch = false;
    for (let i=1; i<=(giant||stock ? 2 : 1); i++) {
      const col = start%9 + x*i, row = Math.floor(start/9)+y*i;
      if (col<0 || row<0 || col>=9 || row>=9) break;
      const square = col+9*row;
      if (!giant && (blocked.has(square) || square===finger)) break;
      if (giant && square===runner) touch = true;
      const next = giant ? number(runner,square,stock) : number(square,finger,stock-i+1);
      results.push({square,child:touch ? -1 : next, dash:!giant && i===2});
    }
  }
  if (!results.length) results.push({square:runner,child:number(runner,finger,stock),dash:false});
  return results;
}
const names = s=>[coordLabel(s.mouse),coordLabel(s.giant),s.dashesLeft,s.turn];
const summary = {fullPositions:0, decisions:0, options:0, layers:[], examples:{}, openings:[]};
const t=performance.now();
const opening=chaseStart({x:0,y:7},{x:8,y:1},32);
const firstChoice=planChase(opening,5);
const initMs=performance.now()-t;
console.log('first expert decision',Math.round(initMs),'ms',coordLabel(firstChoice.target));
const cases=[];
for (let runner=0;runner<81;runner++) {
  if (blocked.has(runner)) continue;
  for(let finger=0; finger<81; finger++) {
    if (runner===finger) continue;
    for(let stock=0; stock<=3; stock++) {
      const state={mouse:point(runner),giant:point(finger),turn:1,dashesLeft:stock,limit:32,outcome:null};
      const replies = [false,true].map(giant=>reference(runner,finger,stock,giant));
      for (const idx of [0,1]) {
        state.turn=idx+1;
        const actual=legalSteps(state);
        const options=replies[idx];
        assert.equal(options.length,actual.length);
        for (const a of actual) {
          const r=options.find(b=>cellId(a.target)===b.square);
          assert.ok(r);
          assert.equal(r.dash,a.dash);
          const step=chaseStep(state,a.target);
          assert.equal(step.after.outcome,r.child===-1?'caught':null);
          if (r.child!==-1) assert.equal(number(cellId(step.after.mouse),cellId(step.after.giant),step.after.dashesLeft),r.child);
        }
      }
      cases.push({state,replies,id:number(runner,finger,stock)});
    }
  }
}
summary.fullPositions=cases.length;
assert.equal(summary.fullPositions,74*80*4);
let previous = new Uint8Array(81*81*4).fill(99);
const selected=summary.examples;
for (let left=1;left<=32;left++) {
  const giant = left%2===1;
  const current = new Uint8Array(previous.length).fill(99);
  const layer = {left,side:giant?'giant':'mouse',forced:0,surviving:0,immediate:0,forcedByDash:[0,0,0,0],latest:0};
  for (const {state,replies,id} of cases) {
    state.turn=33-left;
    const options=replies[+giant];
    const childValue = move=>move.child===-1 ? 1 : previous[move.child]===99 ? 99 : 1+previous[move.child];
    const values=options.map(childValue);
    const best=giant?Math.min(...values):Math.max(...values);
    current[id]=best;
    const solved=forcedContact(state);
    if (solved!==(best===99?0:best)) throw new Error('Wrong distance '+names(state)+' '+solved+' '+best);
    const choice=planChase(state,5);
    const idx=options.findIndex(o=>o.square===cellId(choice.target));
    if (idx<0 || values[idx]!==best) throw new Error('Non-optimal move '+names(state));
    summary.decisions++;
    summary.options+=options.length;
    if (best===99) layer.surviving++;
    else {
      layer.forced++; layer.forcedByDash[state.dashesLeft]++;
      layer.latest=Math.max(layer.latest,best);
      if(best===1) layer.immediate++;
    }
    function example(key) {
      if (selected[key]) return;
      selected[key]={cells:names(state),left,ideal:coordLabel(choice.target),
        routes:options.map((o,i)=>[coordLabel(point(o.square)),o.dash,values[i]===99?0:values[i]])};
    }
    const optimal=options.filter((_,i)=>values[i]===best);
    if (!giant && best===99 && optimal.length===1 && optimal[0].dash && options.length>=3) example('onlyDash');
    if (!giant && best===99 && state.dashesLeft===1 && left>=6 && optimal.length===1 && !optimal[0].dash && options.some(o=>o.dash)) example('saveDash');
    if (!giant && best===99 && state.dashesLeft===0 && left>=6 && optimal.length===1 && values.some(v=>v>2 && v<99)) example('avoidTrap');
    if (giant && best>=5 && best<99 && optimal.length===1 && !blocked.has(cellId(state.giant))) example('setTrap');
    if (giant && best===3 && optimal.length===1 && options.length>=5 && !blocked.has(cellId(state.giant))) example('inThree');
    if (!giant && best>2 && best<99 && state.dashesLeft>0) example('doomed');
  }
  previous=current;
  summary.layers.push(layer);
  if (left%4===0) console.log('verified',left,summary.decisions,'forced',layer.forced,layer.forcedByDash);
}
for (const limit of [16,24,32]) {
  let state=chaseStart({x:0,y:7},{x:8,y:1},limit);
  const initial=forcedContact(state), moves=[];
  while (!state.outcome) {
    const pick=planChase(state,5);
    moves.push(coordLabel(pick.target));
    state=chaseStep(state,pick.target).after;
  }
  assert.equal(state.outcome,initial?'caught':'survived');
  if (initial) assert.equal(state.turn,initial);
  summary.openings.push({limit,initial,moves,outcome:state.outcome});
}
summary.initMs=initMs;
summary.elapsedMs=performance.now()-t;
console.log('Finished',summary.decisions,summary.options,Object.keys(selected));
writeFileSync(out,JSON.stringify(summary,null,2)+'\n');
