// Public-only regression of shared certified bank, untouched old generation and physical native puzzle. No author or browser logs.
import assert from 'node:assert/strict';import test from 'node:test';import fs from 'node:fs';import {createHash}from'node:crypto';
import * as v from '../public/qichao/rabbit-logic.js';import * as P from '../public/qichao/placements.js';import{editions}from'../public/qichao/editions.js';import * as nativeBoard from '../public/qichao/rabbit-board.js';import * as T from '../public/qichao/three.js';
const h=x=>createHash('sha256').update(x).digest('hex'),read=f=>fs.readFileSync(f,'utf8'),fixture=JSON.parse(read('tests/fixtures/qichao-rabbit-public/runtime-proof.json'));
function seeded(n){let x=n>>>0;return ()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296}}
function seededCall(n,fn){const old=Math.random;Math.random=seeded(n);try{return fn()}finally{Math.random=old}}
test('existing certified bank and UI rules unchanged, website uses the same native functions',()=>{
 assert.equal(h(fs.readFileSync('src/game/threeHoles/puzzles.generated.json')),fixture.bankSHA);
 const pg=read('src/game/threeHoles/puzzleGen.ts').replaceAll('\r\n','\n'),pr=Buffer.from(pg).subarray(0,fixture.priorGeneratorLFTrimBytes);assert.equal(h(pr),fixture.priorGeneratorLFTrimSHA);
 const rules=read('src/game/threeHoles/boardRules.ts').replaceAll('\r\n','\n'),part=(a,b)=>{const i=rules.indexOf(a),j=rules.indexOf(b,i);assert(i>=0&&j>i);return rules.slice(i+7,j).trimEnd()};
 assert.equal(h(part('export function checkWin','export function hasAdjacentRabbit')),fixture.oldRuleSHAs.checkWin);
 assert.equal(h(part('export function hasAdjacentRabbit','export function updatePuzzleCell')),fixture.oldRuleSHAs.hasAdjacentRabbit);
 const ui=read('src/sections/ThreeHoles.tsx');assert(!ui.includes('function checkWin(')&&!ui.includes('function hasAdjacentRabbit('));assert(ui.includes('updatePuzzleCell(current, row, col, update)'));assert.equal(h(fs.readFileSync('public/qichao/rabbit-logic.js')),fixture.currentBundleSHA);
});
for(const old of fixture.certifiedSeeded)test('original certified generation, restore, clues and solution '+old.id,()=>{
 const d=v.DIFFICULTIES.find(x=>x.id===old.id),b=seededCall(old.seed,()=>v.createPuzzleState(d));assert.deepEqual([b.n,b.k],[old.n,old.k]);assert.equal(h(JSON.stringify(b)),old.sha);assert.deepEqual(v.restorePuzzleState(b,d),b);
 const clue=[];for(let r=0;r<b.n;r++)for(let col=0;col<b.n;col++)if(b.givens[r][col])clue.push([r,col]);if(clue.length){const[r,col]=clue[0];assert.equal(v.updatePuzzleCell(b,r,col,()=>0),b);const invalid=structuredClone(b);invalid.marks[r][col]=0;assert.equal(v.restorePuzzleState(invalid,d),null)}
 let solved=b;for(let r=0;r<b.n;r++)for(let col=0;col<b.n;col++)if(b.solution[r][col]&&!b.givens[r][col])solved=v.updatePuzzleCell(solved,r,col,()=>2);assert(v.checkWin(solved)===true&&solved.won===true)
});
let initial;
test('real shared 4x4 round, save/continue, win, corruption and independent storage',()=>{
 const memory=new Map([['qichao.book.miia-text1','old-book-save'],['tidalQuest','2'],['other-game','retain']]),store={getItem:k=>memory.get(k)??null,setItem:(k,val)=>memory.set(k,val)};
 let session=seededCall(901,()=>v.createRabbitSession(store));assert.equal(session.state.n,4);assert.equal(session.state.k,1);assert(session.state.givens.flat().every(x=>x===false));initial=structuredClone(session.state);
 assert.equal(session.mark(-1,0,2),false);assert.equal(session.mark(0,0,0),false);assert(session.mark(0,0,2));assert.equal(session.state.marks[0][0],2);assert(session.mark(0,1,2));assert(v.hasAdjacentRabbit(session.state.marks,0,0));assert(session.mark(0,1,2));assert.equal(session.state.marks[0][1],0);assert(session.mark(0,0,2));assert.equal(session.state.marks[0][0],0);
 const wrong=initial.solution.flat().findIndex(x=>!x),rr=Math.floor(wrong/4),cc=wrong%4;assert(session.mark(rr,cc,1));assert.equal(session.state.marks[rr][cc],1);const snapshot=structuredClone(session.state);session=v.createRabbitSession(store);assert.deepEqual(session.state,snapshot);
 for(let i=0;i<16;i++)if(initial.solution.flat()[i])assert(session.mark(Math.floor(i/4),i%4,2));assert(session.state.won&&v.checkWin(session.state));assert.equal(session.mark(0,0,2),false);const won=structuredClone(session.state);session=v.createRabbitSession(store);assert.deepEqual(session.state,won);
 const bad=JSON.parse(memory.get(v.NATIVE_SAVE_KEY));bad.state.solution[0][0]=!bad.state.solution[0][0];memory.set(v.NATIVE_SAVE_KEY,JSON.stringify(bad));const raw=memory.get(v.NATIVE_SAVE_KEY);session=v.createRabbitSession(store);assert(session.corrupt);assert.equal(session.mark(0,0,2),false);assert.equal(session.save(),false);assert.equal(memory.get(v.NATIVE_SAVE_KEY),raw);session.reset();assert(!session.corrupt);assert.equal(v.createRabbitSession(store).state.won,false);
 assert.equal(memory.get('qichao.book.miia-text1'),'old-book-save');assert.equal(memory.get('tidalQuest'),'2');assert.equal(memory.get('other-game'),'retain');const noStorage=v.createRabbitSession({getItem(){throw Error('unavailable')},setItem(){throw Error('unavailable')}});assert(noStorage.unavailable);assert(noStorage.mark(0,0,2));assert.equal(noStorage.save(),false)
});
test('old eleven books and old chess table preserved, physical native tray focus guarded',()=>{
 for(const[k,v]of Object.entries(fixture.oldPlacementsHashes))assert.equal(h(JSON.stringify(P[k])),v);assert.equal(P.volumes.length,11);
 for(const row of fixture.oldReadingStances)assert.equal(P.focus(editions,{x:row.x,z:row.z,yaw:row.yaw,y:1.6})?.id??null,row.id);
 const stance={x:41.7,z:-12.2,y:1.6,yaw:0};assert.equal(P.focus(editions,stance),P.rabbitTable);for(const s of [{yaw:Math.PI},{y:6.9},{z:-16},{lift:-32}])assert.notEqual(P.focus(editions,{...stance,...s}),P.rabbitTable);
 const board=nativeBoard.makeRabbitTray();board.sync(initial);assert.equal(board.cells.length,16);for(let i=0;i<16;i++){let r=Math.floor(i/4),col=i%4;assert.deepEqual(nativeBoard.rabbitCellAt({x:col-1.5,z:r-1.5}),[r,col]);assert(!board.cells[i].rabbit.visible&&!board.cells[i].excluded.visible)}assert.equal(nativeBoard.rabbitCellAt({x:2.01,z:0}),null);const state=structuredClone(initial);state.marks[0][0]=1;state.marks[1][1]=2;board.sync(state,[1,1]);assert(board.cells[0].excluded.visible&&board.cells[5].rabbit.visible&&board.line.visible)
});
test('physical surface and reachable real path, ray selects board before host table; world light/static unchanged',async()=>{
 const store={getItem:()=>null,setItem(){}},root=new T.Group(),binding=nativeBoard.rabbitBoard(root,{},()=>{},store);assert.equal(root.children.length,1);assert.deepEqual(binding.base.position.toArray(),[41.7,.75,-13.38]);root.updateMatrixWorld(true);const box=new T.Box3().setFromObject(binding.base);assert(Math.abs(box.min.y-.75)<.002&&box.max.x-box.min.x<.48&&box.max.z-box.min.z<.48);
 const {batches,blocks}=await import('../public/qichao/world.js'),{free}=await import('../public/qichao/routes.js');assert.equal(blocks.length,fixture.worldBlocks);assert.equal(batches.reduce((n,b)=>n+b.c.length,0),fixture.worldLightBytes);
 const route=[[37,0],[37.85,0],[37.85,-11.45],[41.7,-11.45],[41.7,-12.2]];for(let i=1;i<route.length;i++){const[x,z]=route[i-1],[X,Z]=route[i],N=Math.ceil(Math.hypot(X-x,Z-z)/.052);for(let j=0;j<=N;j++){const t=j/N;assert(free(x+t*(X-x),z+t*(Z-z),false,0))}}
 const hostBatch=batches.find(a=>a.name==='Pavilion / rooms 0 -1');assert(hostBatch);const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.BufferAttribute(hostBatch.p,3));geometry.setIndex(new T.BufferAttribute(hostBatch.i,1));const hostMesh=new T.Mesh(geometry,new T.MeshBasicMaterial({side:T.DoubleSide}));hostMesh.updateMatrixWorld(true);
 const ray=new T.Raycaster();for(const x of [41.4,41.7,42.0])for(const z of [-13.58,-13.38,-13.18]){ray.set(new T.Vector3(x,1.6,z),new T.Vector3(0,-1,0));const hit=ray.intersectObject(hostMesh,false)[0];assert(Math.abs(hit.point.y-.75)<.002)}
 const origin=new T.Vector3(41.7,1.6,-12.2),aim=new T.Vector3(41.7,.775,-13.38);ray.set(origin,aim.clone().sub(origin).normalize());const hit=ray.intersectObject(binding.base,true).find(h=>{let m=h.object;while(m){if(!m.visible)return false;m=m.parent;}return true});assert(hit);const host=ray.intersectObject(hostMesh,false)[0];assert(!host||hit.distance<host.distance)
});

test('native physical puzzle uses local self-contained modules, no external browsing or directory wrapper',()=>{
 for(const f of ['rabbit-board.js','rabbit-logic.js','placements.js','physical.js','play.js']){
  const body=read('public/qichao/'+f);assert(!/(?:<iframe\b|<a\s+href|window\.open\s*\(|\blocation\s*\.\s*(?:href\s*=|assign\(|replace\()|nyaumae\.pages\.dev|\u5168\u7ad9\u4e66\u76ee|\u7ad9\u5185\u76ee\u5f55|\u65b0\u7a97\u53e3\u6253\u5f00|\u9009\u62e9\u5730\u70b9\u5feb\u901f\u62b5\u8fbe)/i.test(body));
  for(const hit of body.matchAll(/(?:\bfrom\s*|\bimport\s*(?:\(\s*)?|(?:src|href)=)["']([^"'\s]+)["']/g)){const ref=hit[1];if(ref.startsWith('#'))continue;assert(ref.startsWith('./')&&!ref.includes('..'));assert(fs.existsSync('public/qichao/'+ref),'missing dependency '+ref)}
 }
});
