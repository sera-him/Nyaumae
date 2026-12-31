// Paired decision timing on the same board. Candidate must match all moves,
// scores, reported depths and search node counts or the comparison fails.
// node --import ./tests/ts-resolve-hooks.mjs scripts/chess-lab/perf.mjs BASE CANDIDATE FIRST COUNT OUTPUT.json [LEVELS]
import { setPriority,constants } from 'node:os';
import { writeFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import assert from 'node:assert/strict';
import { loadEngine, start, randomFrom, fingerprint } from './arena.mjs';
const [base,candidate,first,count,output,levels='345']=process.argv.slice(2);
assert.ok(output && +count>=1);
setPriority(constants.priority.PRIORITY_BELOW_NORMAL);
const A=await loadEngine(base), B=await loadEngine(candidate);
const results=[];
function timed(E,state,id,level) {
  const rand=randomFrom(id^79);
  const t=performance.now(),u=process.cpuUsage();
  const pick=E.chooseChessAiMove(state,level,rand);
  const used=process.cpuUsage(u);
  return { wall:performance.now()-t,cpu:(used.user+used.system)/1000,pick };
}
for (const seed of [12001,12002,12006]) {
  const {state}=start(A,seed);
  for (const E of [A,B]) timed(E,state,seed,3);
}
for (let id=+first;id<+first + +count;id++) {
  const {state,family}=start(A,id);
  const origin=structuredClone(state);
  for (const l of levels) {
    const level=+l;
    const run=engine=>timed(engine,state,id,level);
    // Each family is assigned by id mod 6, so id parity alone would give
    // standard openings the same run order every time at a fixed level.
    const firstBaseline=(Math.floor(id/6)+id+level)%2===1;
    const [a,b]=firstBaseline?[run(A),run(B)]:[run(B),run(A)].reverse();
    assert.deepEqual(state,origin);
    if(!isDeepStrictEqual(a.pick,b.pick)) {
      console.error('First change',id,level);
      assert.deepEqual(b.pick,a.pick);
    }
    const {nodes,depth}=a.pick;
    results.push({id,family,level,hash:fingerprint(state),nodes,depth,firstBaseline,score:a.pick.score,move:a.pick.move,
      a:a.cpu,b:b.cpu,wallA:a.wall,wallB:b.wall});
  }
  if ((id+1-Number(first))%12===0) console.log(results.length,'decisions');
}
const sum=(list,k)=>list.reduce((v,r)=>v+r[k],0);
// One source board is the sampling unit. Keep all levels together.
function pairedRatioCI(rows, a, b) {
  const sources = new Map();
  for (const row of rows) {
    if (!sources.has(row.id)) sources.set(row.id, [0,0]);
    const values = sources.get(row.id);
    values[0] += row[a];
    values[1] += row[b];
  }
  const pairs = [...sources.values()];
  const rand = randomFrom(820151);
  const simulations = [];
  for (let j=0; j<10000; j++) {
    let x = 0, y = 0;
    for (let i=0; i<pairs.length; i++) {
      const pair = pairs[Math.floor(rand()*pairs.length)];
      x += pair[0];
      y += pair[1];
    }
    if (x>0) simulations.push(y/x);
  }
  simulations.sort((x,y)=>x-y);
  return [simulations[Math.floor(simulations.length*.025)],simulations[Math.ceil(simulations.length*.975)-1]];
}
const groups={};
for(const name of ['all','standard','middle','ending',...levels]) {
  const r=results.filter(a=>name==='all'||a.family===name||a.level===+name);
  if (!r.length) continue;
  const stats=k=>{
    const v=r.map(a=>a[k]).sort((a,b)=>a-b);
    return {mean:sum(r,k)/r.length,median:v[Math.floor(r.length/2)],p95:v[Math.floor(.95*r.length)]};
  };
  groups[name]={decisions:r.length,nodes:sum(r,'nodes'),baseline:stats('a'),candidate:stats('b'),
    baselineWall:stats('wallA'),candidateWall:stats('wallB'),firstBaseline:r.filter(v=>v.firstBaseline).length,
    ratio:sum(r,'b')/sum(r,'a'),wallRatio:sum(r,'wallB')/sum(r,'wallA'),
    cpuRatioCI95:pairedRatioCI(r,'a','b'),wallRatioCI95:pairedRatioCI(r,'wallA','wallB')};
}
console.log(groups.all);
writeFileSync(output,JSON.stringify({first:+first,count:+count,levels,groups,results},null,2)+'\n');
