import test from 'node:test';
import assert from 'node:assert/strict';
import { setupScene } from '../src/game/chess/theater.ts';
import { executeMove, finalizeMove, getLegalMoves, syncCatgirls, undoMove } from '../src/game/chess/engine.ts';
import { computeStateHash, getPiece, parseCoord, pieceKey } from '../src/game/chess/board.ts';
import { applyCommand, parseNotation, entryToNotation, extractTokens } from '../src/game/chess/record.ts';
import { applyEditOps } from '../src/game/chess/editor.ts';
import { ALL_PIECE_TYPES, CRITICAL_PIECES, ENGLISH_VULNERABLE, POISON_IMMUNE } from '../src/game/chess/types.ts';
import { isPoisonedRemoved, applyPoisonFilter } from '../src/game/chess/rules.ts';
import { exchangeValue } from '../src/game/chess/evaluation.ts';
import { getMoves, getCaptures, getRawMoves } from '../src/game/chess/moves.ts';
import { materialTier, palette, poisonColors, VALUE_LADDER, tierName } from '../src/game/chess/tier.ts';
import { chessPieceTiers, chessPieceTiersEn, pieceClasses } from '../src/game/chess/catalog.ts';
import { poisonData } from '../src/sections/chessRulesModel.ts';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ChessPieceIcon } from '../src/sections/ChessPieceIcon.tsx';

const at = parseCoord;
const p = (s,c) => getPiece(s.board,at(c));
test('double moves on the two home ranks match the Elephant and Pawn guide for both sides',()=>{
  for (const owner of ['white','black']) {
    const white=owner==='white', direction=white?-1:1;
    for (const type of ['E','P']) {
      for (const rank of [2,3,4,5,8,9,10,11]) {
        const from=at('F'+rank);
        const board=Array.from({length:12},()=>Array(12).fill(null));
        const piece={owner,type};
        board[from.row][from.col]=piece;
        const can=(dr,dc)=>getMoves(board,from,piece,0).some(q=>q.row===from.row+dr && q.col===from.col+dc);
        const shared=rank===(white?10:3), pawnOnly=rank===(white?9:4);
        assert.equal(can(2*direction,0),shared||type==='P'&&pawnOnly);
        for(const dc of [-2,2])assert.equal(can(0,dc),type==='E'&&shared);
        board[from.row+direction][from.col]={owner,type:'N'};
        assert.equal(can(2*direction,0),false);
        board[from.row][from.col+1]={owner,type:'N'};
        assert.equal(can(0,2),false);
      }
    }
  }
});
function mark(s,c,count) {
  s.poison[pieceKey(p(s,c),at(c))] = count;
  s.stateHashes=[computeStateHash(s)];
  return s;
}
function cat(extra={},enemies={},items={},dose=6) {
  const s=setupScene({white:{F6:'G',B11:'O',...extra},black:{L1:'K',...enemies},items});
  syncCatgirls(s);
  return mark(s,'F6',dose);
}
function play(s,line) {
  const cmd=parseNotation(line);
  assert.ok(cmd.ok,line);
  const x=applyCommand(s,cmd.cmd);
  assert.ok(x.ok,line+' '+x.code);
  return x.state;
}
function roundTrip(s,line,expected) {
  const snapshot=structuredClone(s);
  const next=play(s,line);
  assert.equal(next.phase,expected);
  assert.deepEqual(s,snapshot);
  const entry=next.history.at(-1);
  const notation=entryToNotation(entry);
  const replay=extractTokens(notation).reduce(play,s);
  assert.equal(replay.phase,expected);
  assert.deepEqual(replay.board,next.board);
  assert.deepEqual(replay.poison,next.poison);
  for(const state of [next,replay]){
    assert.equal(state.history.at(-1)?.catgirlPoisonLoss,expected==='playing'?undefined:expected==='white_wins'?'black':'white');
  }
  assert.deepEqual(undoMove(next),s);
  return next;
}

test('Catgirl poison follows the cat thresholds including an immediate loss at seven',()=>{
  for(let n=0;n<=9;n++){
    assert.equal(isPoisonedRemoved({type:'G'},n),n>=7);
    assert.equal(isPoisonedRemoved({type:'G'},n),isPoisonedRemoved({type:'T'},n));
    if(n<7) {
      const s=cat({}, {},{},n);
      assert.equal(getLegalMoves(s,at('F6')).some(m=>m.to.col===3 && m.to.row===3),n<4);
      assert.equal(applyPoisonFilter({type:'G',owner:'white'},n)===null,n<4);
    }
  }
  const survivor=roundTrip(cat({}, {},{G6:'poison'},5),'MOV F6 G6','playing');
  assert.equal(p(survivor,'G6').type,'G');
  assert.equal(survivor.poison.white_G_5_6,6);
  const s=cat({}, {},{G6:'poison'});
  const next=roundTrip(s,'MOV F6 G6','black_wins');
  assert.equal(p(next,'G6'),null);
  assert.deepEqual(next.poison,{});
  const search=executeMove(s,{from:at('F6'),to:at('G6')},'search');
  assert.equal(search.phase,next.phase);
  assert.deepEqual(search.board,next.board);
  assert.deepEqual(search.poison,next.poison);
});

test('Catgirl poison overflow by capturing a mouse or rabbit, with extra critical pieces',()=>{
  for(const type of ['M','RB']){
    const s=mark(cat({A12:'U'},{G6:type},{},3),'G6',5);
    const next=roundTrip(s,'CAP F6 G6','black_wins');
    assert.equal(p(next,'G6'),null);
    assert.deepEqual(next.poison,{});
    assert.equal(p(next,'A12').type,'U');
    const safe=mark(cat({},{G6:type},{},6),'G6',7);
    assert.equal(p(roundTrip(safe,'CAP F6 G6','playing'),'G6').type,'G');
  }
});

test('opposite side, editing, reverting to king and latent poison after transformation',()=>{
  const black=setupScene({white:{L12:'K'},black:{B2:'O',F6:'G'},items:{G6:'poison'}});
  black.currentPlayer='black';
  syncCatgirls(black);
  roundTrip(mark(black,'F6',6),'MOV F6 G6','white_wins');
  const king=setupScene({white:{F6:'K',B11:'Q'},black:{L1:'K'}});
  mark(king,'F6',7);
  const next=roundTrip(king,'TRF B11 O','black_wins');
  assert.equal(p(next,'F6'),null);
  const s=cat();
  const edit=applyEditOps(s,[{op:'STK',pos:at('F6'),count:7}]);
  assert.ok(edit.ok);
  assert.equal(edit.state.phase,'black_wins');
  assert.deepEqual(undoMove(edit.state),s);
  const noOstrich=structuredClone(s);
  noOstrich.board[10][1]=null;
  const back=finalizeMove(noOstrich,s);
  assert.equal(p(back,'F6').type,'K');
  assert.equal(back.poison.white_K_5_5,6);
});

test('a seventh dose takes effect before an English zone can remove a Catgirl',()=>{
  const s=cat({A12:'U'},{G8:'L'},{G6:'poison'});
  const m={from:at('F6'),to:at('G6')};
  assert.ok(getLegalMoves(s,at('F6')).some(x=>x.to.row===m.to.row&&x.to.col===m.to.col));
  const next=roundTrip(s,'MOV F6 G6','black_wins');
  assert.equal(p(next,'G6'),null);
  assert.equal(p(next,'A12').type,'U');
  assert.deepEqual(next.poison,{});
  assert.equal(executeMove(s,m,'search').phase,next.phase);
  const below=cat({A12:'U'},{G8:'L'},{G6:'poison'},5);
  const removed=roundTrip(below,'MOV F6 G6','playing');
  assert.equal(p(removed,'G6'),null);
});

test('editing a fatal dose removes the affected piece and cleans its badge',()=>{
  for (const type of ALL_PIECE_TYPES) {
    if (type==='G'||POISON_IMMUNE.includes(type)) continue;
    const limit=poisonColors.findIndex((_,i)=>isPoisonedRemoved({type},i+1))+1;
    assert.ok(limit>0,type);
    const s=setupScene({white:{A12:'K',F6:type},black:{L1:'K'}});
    syncCatgirls(s);
    const result=applyEditOps(s,[{op:'STK',pos:at('F6'),count:limit}]);
    assert.ok(result.ok,type);
    assert.equal(p(result.state,'F6'),null,type);
    assert.deepEqual(result.state.poison,{},type);
    assert.equal(result.state.phase,'playing',type);
    assert.deepEqual(undoMove(result.state),s,type);
  }
});

test('split move and capture APIs match the actual move generator at every live dose',()=>{
  const pos=at('F6');
  let checked=0;
  for (const type of ALL_PIECE_TYPES) {
    const s=setupScene({white:{F6:type,D6:'P',F9:'E',G7:'N'},black:{H8:'M',F4:'P',E5:'RB',H6:'B',G6:'L'}});
    const piece=p(s,'F6');
    for(let dose=0;dose<=8;dose++) {
      if(isPoisonedRemoved(piece,dose) || (dose>0&&POISON_IMMUNE.includes(type)))break;
      const raw=getRawMoves(s.board,pos,piece,dose);
      assert.deepEqual(getMoves(s.board,pos,piece,dose),raw.filter(m=>!m.isCapture).map(m=>m.to),type+' moves '+dose);
      assert.deepEqual(getCaptures(s.board,pos,piece,dose),raw.filter(m=>m.isCapture).map(m=>m.to),type+' captures '+dose);
      checked++;
    }
  }
  assert.equal(checked,99);
});

test('all catalog languages, star markers and material bands agree with the board',()=>{
  assert.equal(chessPieceTiers.length,25);
  assert.equal(chessPieceTiersEn.length,25);
  assert.equal(VALUE_LADDER.length,16);
  for(const [i,t] of VALUE_LADDER.entries()){
    assert.equal(materialTier('P',t.min).label,t.label);
    if(i>0) assert.equal(materialTier('P',VALUE_LADDER[i-1].min-1).label,t.label);
  }
  for(const type of ALL_PIECE_TYPES){
    const piece=chessPieceTiers.find(p=>p.letter===type);
    const en=chessPieceTiersEn.find(p=>p.letter===type);
    const suffix=ENGLISH_VULNERABLE.includes(type)?'*':'';
    const tier=materialTier(type);
    assert.equal(piece.tier,tier.label+suffix);
    assert.equal(en.tier,tierName(tier,true)+suffix);
    for(const key of [piece.name,type,type.toLowerCase()])assert.equal(pieceClasses[key],palette[tier.color].text);
    const row=poisonData.find(p=>p.letter.split('/').includes(type));
    assert.ok(row);
    assert.equal(Boolean(row.immune),POISON_IMMUNE.includes(type));
    if(!row.immune)assert.equal(row.base,tier.label);
    for(let n=0;n<=8;n++){
      const rank=materialTier(type,exchangeValue(type,n,26));
      assert.equal(rank.color==='钻',CRITICAL_PIECES.includes(type));
      if(n>0&&!row.immune&&!isPoisonedRemoved({type},n)) {
        const stage=row.levels.filter(l=>n>=l.from&&n<=(l.to??l.from));
        assert.equal(stage.length,1,type+' '+n);
        if(!row.letter.includes('/')) assert.equal(stage[0].tier,rank.label);
      }
      if(isPoisonedRemoved({type},n))break;
      for(const side of ['white','black']) {
        const html=renderToStaticMarkup(createElement(ChessPieceIcon,{type,side,value:exchangeValue(type,n,26)}));
        assert.ok(html.includes('data-tier="'+rank.label+'"'));
      }
    }
  }
});

function lum(hex) {
  const c=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
  return .2126*c[0]+.7152*c[1]+.0722*c[2];
}
function contrast(a,b) { const x=lum(a)+.05,y=lum(b)+.05;return Math.max(x/y,y/x); }
test('each dose has its own swatch and legible numbers on both sides',()=>{
  assert.equal(new Set(poisonColors.map(c=>c.bg)).size,8);
  assert.equal(new Set(Object.values(palette).map(c=>c.bright)).size,7);
  for(const {bg,fg} of poisonColors)assert.ok(contrast(bg,fg)>=4.5,bg+' '+fg+' '+contrast(bg,fg));
  for(const {face,ink,bright} of Object.values(palette)){
    assert.ok(contrast(face,ink)>=4.5);
    assert.ok(contrast(bright,'#14192c')>=4.5);
  }
});
