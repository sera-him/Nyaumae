// A controlled board experiment, independent of the calibration/league sets.
// No sampled game is used to re-fit the published coefficients.
import { writeFileSync, readFileSync, appendFileSync, existsSync } from 'node:fs';
import { setPriority, constants } from 'node:os';
import assert from 'node:assert/strict';
import { randomFrom, loadEngine, step, fingerprint, rollout, endReason } from './arena.mjs';
import { ALL_PIECE_TYPES, CRITICAL_PIECES } from '../../src/game/chess/types.ts';

const [root,file,from,count,which='pieces',mode='play'] = process.argv.slice(2);
const num = Number(count);
if (!file || !Number.isSafeInteger(+from) || !(num>0)) throw new Error('BASE FILE START COUNT [pieces|pairs] [play|verify]');
setPriority(constants.priority.PRIORITY_BELOW_NORMAL);
const engine = await loadEngine(root);
const options = ALL_PIECE_TYPES.filter(t=>!CRITICAL_PIECES.includes(t));
const factors = ['T-M','Y-RB','Y-M','C-screen','R-R','B-B'];
const families = ['sparse','middle','dense'];
const pair = which==='pairs';
const seen = new Set();
const index = new Map();
const control = mode==='verify';
const input = existsSync(file) ? readFileSync(file,'utf-8').trim().split('\n').filter(Boolean) : [];
for (const line of input) {
  const g = JSON.parse(line);
  const key=g.block+'_'+g.label;
  assert.ok(!seen.has(key),'Duplicate '+key);
  seen.add(key);
  if (control) index.set(key,g);
}
const total = num*(pair?4:options.length);
const pick = (a,rng) => a[Math.floor(rng()*a.length)];
const army = ['P','P','E','N','C','B','J','L','R','R','A','Q','T','Y','W','Z'];
function place(state,row,col,type,owner) {
  assert.ok(!state.board[row][col]);
  state.board[row][col]={type,owner};
}
function edited(random,size,excluded) {
  const s=engine.createInitialState();
  s.board.forEach(line=>line.fill(null));
  for (let i=0;i<size;i++) {
    let r,c;
    do {
      r=i ? 1+Math.floor(random()*5):0;
      c=Math.floor(random()*12);
    } while (s.board[r][c] || excluded.has(r*12+c) || excluded.has(143-r*12-c));
    const type=i===0?'K':i===1?'R':pick(army,random);
    place(s,r,c,type,'black');
    place(s,11-r,11-c,type,'white');
  }
  return s;
}
function finish(s) {
  engine.syncCatgirls(s);
  for (const side of ['white','black']) {
    s.rocketPos[side]=engine.findRocket(s.board,side);
    if (engine.isCheck(s.board,side,s.poison)||engine.hasNoLegalMoves(s,side)) return false;
  }
  s.stateHashes=[engine.computeStateHash(s)];
  s.maxRounds=s.moveCount/2+75;
  return true;
}
function dense(random) {
  let state=engine.createInitialState();
  const steps=4+2*Math.floor(random()*6);
  for (let i=0;i<steps;i++) {
    const m=engine.generateChessAiMoves(state).filter(m=>!engine.posEq(m.from,m.to) &&
      !m.promoteTo && !state.board[m.to.row][m.to.col] && !m.isStarshipDeploy);
    if (!m.length) return;
    state=step(engine,state,pick(m,random));
    if (state.phase!=='playing') return;
  }
  return state;
}
function positions(block) {
  const random=randomFrom(block^0x337daf67);
  const family = pair ? factors[block%6] : families[block%3];
  const offset=Math.floor(block/(pair?6:3));
  const owner = offset%2===0?'white':'black';
  const other = engine.opponent(owner);
  const mover = (offset>>1)%2 ? other:owner;
  const rotate = (r,c) => owner==='white'?[r,c]:[11-r,11-c];
  for (let tries=0;tries<200;tries++) {
    const out = new Map();
    if (!pair) {
      const state = family==='dense' ? dense(random):edited(random,family==='middle'?12:3,new Set());
      if (!state) continue;
      const zones=engine.getWhaleZones(state.board);
      const cells=[];
      for (let r=1;r<11;r++) for (let c=1;c<11;c++) {
        const p=state.board[r][c];
        if (zones.has(r+','+c)) continue;
        if (family==='dense' ? p?.type==='P' && p.owner===owner :
            !p && (owner==='white' ? r>=6 : r<=5)) cells.push([r,c]);
      }
      if (!cells.length) continue;
      const [r,c] = pick(cells,random);
      for (const label of options) {
        const s=structuredClone(state);
        s.currentPlayer=mover;
        s.board[r][c]={type:label,owner};
        if (!finish(s)) break;
        out.set(label,s);
      }
    } else {
      // 2×2 design. Hold every unrelated piece, turn and random stream fixed.
      const [a,b]=family.split('-');
      const screen=b==='screen';
      const hunter=a==='T'||a==='Y';
      const col=2+Math.floor(random()*8);
      const first=rotate(7,col);
      const second=screen ? rotate(6,col):hunter ? rotate(5,col+1):rotate(7,col+2);
      const reserved=[first,second];
      if (screen) for(let r=3;r<=6;r++) reserved.push(rotate(r,col),rotate(r,col+1));
      const state=edited(random,5,new Set(reserved.map(([r,c])=>r*12+c)));
      if (screen) place(state,...rotate(3,col),'Q',other);
      for (const label of ['00','10','01','11']) {
        const s=structuredClone(state);
        s.currentPlayer=mover;
        place(s,...first,label[0]==='1'?a:'P',owner);
        if (screen) place(s,...(label[1]==='1'?second:rotate(6,col+1)),'P',owner);
        else place(s,...second,label[1]==='1'?b: (hunter?'RB'===b?'M':'RB':'P'),hunter?other:owner);
        if (!finish(s)) break;
        out.set(label,s);
      }
    }
    if (out.size===(pair?4:options.length)) return {out,owner,mover,family};
  }
  throw new Error('No common legal position for block '+block);
}
let countPlayed=0, plies=0;
const started=Date.now();
for (let block=+from;block<+from+num;block++) {
  const {out,owner,mover,family}=positions(block);
  for (const [label,initial] of out) {
    const key=block+'_'+label;
    if (!control && seen.has(key)) continue;
    const pressure=!!(Math.floor(block/(pair?6:3))&4);
    const moves=[];
    let state=initial;
    const g=index.get(key);
    while (state.phase==='playing') {
      // Reset at each ply so differences in branching cannot move later dice.
      const random=randomFrom((block^0x84b68d5b)^Math.imul(moves.length+1,0x7a143595));
      if (control) {
        const m=g.moves[moves.length];
        assert.ok(m);
        const special = engine.posEq(m.from,m.to)||m.isStarshipDeploy||m.promoteTo||m.isWitchSkill;
        const legal=special ? engine.generateChessAiMoves(state).some(c=>JSON.stringify(c)===JSON.stringify(m))
          :engine.getLegalMoves(state,m.from).some(c=>engine.posEq(m.to,c.to));
        assert.ok(legal,key+' illegal ply '+moves.length);
        state=step(engine,state,m);
        moves.push(m);
      } else {
        const next=rollout(engine,state,random,32,pressure);
        moves.push(next.move);
        state=next.next;
      }
    }
    const record={block,family,owner,mover,label,pressure,first:fingerprint(initial),last:fingerprint(state),
      reason:endReason(state),score:state.phase==='draw'?.5:+(state.phase===owner+'_wins'),moves};
    if (control) assert.deepEqual(record,g);
    else appendFileSync(file,JSON.stringify(record)+'\n');
    plies+=moves.length;
    if (++countPlayed<=3||countPlayed%100===0) console.log(mode,countPlayed,total,block,label,family,plies,Math.round((Date.now()-started)/countPlayed)+'ms/game');
  }
}
if (control) {
  assert.equal(index.size,total);
  writeFileSync(file+'.checked.json',JSON.stringify({which,from:+from,blocks:num,games:countPlayed,plies})+'\n');
}
console.log('Finished',mode,countPlayed,plies);
