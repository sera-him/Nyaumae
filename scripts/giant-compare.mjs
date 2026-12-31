// Run giant-audit.mjs first. Its independent reference checks the full-horizon
// distance and chosen expert move for every position used as a judge here.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { setPriority, constants } from 'node:os';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { cellId, chaseStart, chaseStep, coordLabel, giantActsOn, legalSteps, obstacleAt, point, same } from '../src/game/giantCatch/engine.ts';
import { analyzeChase, planChase } from '../src/game/giantCatch/planner.ts';
setPriority(constants.priority.PRIORITY_BELOW_NORMAL);
const [legacyPath,out] = process.argv.slice(2);
assert.ok(out, 'giant-compare.mjs LEGACY.ts OUTPUT.json');
const old = await import(pathToFileURL(resolve(legacyPath)).href);
const hash = createHash('sha256').update(readFileSync(legacyPath)).digest('hex');
const slots = 81*81*4;
const encode = s => (cellId(s.mouse)*81 + cellId(s.giant))*4+s.dashesLeft;
const begin = limit=>chaseStart({x:0,y:7},{x:8,y:1},limit);
const decode = (id,turn)=>({mouse:point(Math.floor(id/324)),giant:point(Math.floor(id/4)%81),dashesLeft:id%4,turn,limit:32,outcome:null});
const reach = Array.from({length:33},()=>new Uint8Array(slots));
// A pair (remaining moves, board) is counted once even when several presets
// produce it. No wins or losses are expanded beyond first contact.
const reachableCounts={};
for(const limit of [16,24,32]) {
  let frontier=new Set([encode(begin(limit))]);
  const counts=[];
  for(let left=limit;left>0;left--) {
    counts.push(frontier.size);
    const next=new Set();
    for(const id of frontier) {
      reach[left][id]=1;
      const s=decode(id,33-left);
      if(left>1) for(const m of legalSteps(s)) {
        const {after}=chaseStep(s,m.target);
        if(!after.outcome) next.add(encode(after));
      }
    }
    frontier=next;
  }
  reachableCounts[limit]=counts;
}
const oldStart = old.createGame('mouse','long');
function legacy(s,level) {
  const x={...oldStart,...s,presetKey:s.limit===32?'long':s.limit===24?'standard':'quick'};
  return (giantActsOn(s.turn)?old.aiGiantMove:old.aiMouseMove)(x,level) ?? {target:s.mouse};
}
const stats=()=>({decisions:0,decisive:0,blunders:0,avoidableDelay:0,optimal:0});
const both=()=>({mouse:stats(),giant:stats()});
const groups=()=>({old4:both(),new4:both(),old5:both(),new5:both()});
const all=groups(), reachable=groups(), samples=[];
function count(group,role,key,decisive,best,got) {
  const row=group[key][role];
  row.decisions++;
  if(decisive) row.decisive++;
  if(Boolean(best)!==Boolean(got)) row.blunders++;
  else if(best!==got) row.avoidableDelay++;
  else row.optimal++;
}
for(let id=0;id<slots;id++) {
  const s=decode(id,1);
  if(same(s.mouse,s.giant)||obstacleAt(s.mouse))continue;
  // The deterministic legacy Lv4/5 functions inspect the remaining horizon
  // only via a terminal check one or two moves ahead. Reuse earlier decisions.
  const cache=new Map();
  for(let left=1;left<=32;left++) {
    s.turn=33-left;
    const role=left%2?'giant':'mouse';
    const choices=analyzeChase(s,5);
    const best=choices[0].captureIn;
    const decisive=choices.some(x=>Boolean(x.captureIn)!==Boolean(best));
    for(const level of [4,5]) {
      const key=level+'-'+role+'-'+(left<=2?'last':'other');
      if(!cache.has(key)) cache.set(key,legacy(s,level));
      for(const [name,move] of [['old'+level,cache.get(key)],['new'+level,planChase(s,level)]]) {
        const selected=choices.find(x=>same(x.move.target,move.target));
        assert.ok(selected,'illegal '+name+' '+id+' '+left);
        const got=selected.captureIn;
        count(all,role,name,decisive,best,got);
        if(reach[left][id]) {
          count(reachable,role,name,decisive,best,got);
          if(name==='old5'&&Boolean(got)!==Boolean(best)&&samples.filter(x=>x.role===role).length<5)
            samples.push({role,left,mouse:coordLabel(s.mouse),giant:coordLabel(s.giant),stock:s.dashesLeft,
              old:coordLabel(move.target),got,optimal:coordLabel(choices[0].move.target),best});
        }
      }
    }
  }
  if(!(id%4000))console.log('scored through',id);
}
for(const role of ['mouse','giant']) {
  assert.equal(all.new5[role].optimal,378880);
  assert.equal(all.old5[role].decisive,all.new5[role].decisive);
}
const games=[];
for(const limit of [16,24,32]) for(const level of [4,5]) for(const mouse of ['old','new']) for(const giant of ['old','new']) {
  let s=begin(limit);const moves=[];
  while(!s.outcome) {
    const policy=giantActsOn(s.turn)?giant:mouse;
    const m=policy==='old'?legacy(s,level):planChase(s,level);
    moves.push(coordLabel(m.target));
    s=chaseStep(s,m.target).after;
  }
  games.push({limit,level,mouse,giant,outcome:s.outcome,moves});
}
writeFileSync(out,JSON.stringify({legacySHA256:hash,all,reachable,reachableCounts,samples,games},null,2)+'\n');
console.log('reachable',JSON.stringify(reachable));
