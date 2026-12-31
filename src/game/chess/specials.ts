import { findAllPieces, getPiece, opponent, pieceKey } from './board';
import { executeMove } from './engine';
import { getRawMoves } from './moves';
import { getAntennaPushTargets, getWhaleZones, isAntennaJump } from './rules';
import { BOARD_SIZE, CRITICAL_PIECES, POISON_IMMUNE, type CheeseType, type GameState, type Move, type PieceType, type Position } from './types';

// In a real game the jump can end the game, destroy the antenna on a rocket
// or disable its throw by poison. Generate the optional second action only
// from the engine's actual landing state, never from the pre-jump board.
export function antennaOptions(state:GameState, jump:Move):Move[] {
  if (!isAntennaJump(jump.from,jump.to)) return [];
  const { row, col }=jump.to;
  if (![[1,0],[-1,0],[0,1],[0,-1]].some(([r,c])=>getPiece(state.board,{row:row+r,col:col+c}))) return [];
  const after=executeMove(state,jump,'search');
  if (after===state || after.phase!=='playing') return [];
  return getAntennaPushTargets(after.board,jump.to,after.poison)
    .map(({from,to})=>({ ...jump,throwAfterJump:{from,to} }));
}

// A starship has up to 80 × 19 deployments. A mouse covers an empty line,
// but only a cannon can check over a screen. A whale can restrict exits.
// Target the two kinds of landing that a mouse cannot reproduce.
export function deploymentOptions(state:GameState, from:Position, to:Position):Move[] {
  const owner=state.currentPlayer;
  const options:Move[]=[];
  const add=(type:PieceType)=>options.push({from,to,isStarshipDeploy:true,starshipDeployType:type});
  add('M');
  const shots=getRawMoves(state.board,to,{type:'C',owner},0);
  if (shots.some(m=>{
    if (!m.isCapture) return false;
    const target=getPiece(state.board,m.to);
    return target && (CRITICAL_PIECES.includes(target.type) || ['M','RB','Q'].includes(target.type));
  })) add('C');
  if (to.row>0 && to.col>0 && to.row<BOARD_SIZE-1 && to.col<BOARD_SIZE-1) {
    const near=([-2,-1,0,1,2]).some(r=>[-2,-1,0,1,2].some(c=>{
      if (Math.max(Math.abs(r),Math.abs(c))!==2) return false;
      const p=getPiece(state.board,{row:to.row+r,col:to.col+c});
      return p && p.owner!==owner && CRITICAL_PIECES.includes(p.type);
    }));
    if (near) add('H');
  }
  return options;
}

interface Target {
  pos:Position;
  venom:number;
  heal:number;
  trap:number;
  morph:boolean;
}

/** Choose a small set of reachable, local skill targets. Only sacrifice
 *  an adjacent allied skeleton. Check the actual charge for each
 *  orange, black or morph cheese; it cannot be borrowed from a later turn. */
export function witchOptions(state:GameState, from:Position):Move[] {
  const {board,currentPlayer:owner}=state;
  const zones=getWhaleZones(board);
  const targets=new Map<number,Target>();
  const out:Move[]=[];
  const base={ from,to:from };
  const charged=(state.sacrificeCount[owner]??0)>0;
  for (let dr=-1;dr<=1;dr++) for (let dc=-1;dc<=1;dc++) {
    if (!dr && !dc) continue;
    const pos={row:from.row+dr,col:from.col+dc};
    const p=board[pos.row]?.[pos.col];
    if (p && typeof p!=='string' && p.owner===owner && (p.type==='Z'||p.type==='IZ')) {
      out.push({...base,isWitchSkill:'sacrifice',witchSkillTarget:pos});
    }
    const key=pos.row+','+pos.col;
    if (p===null && !zones.has(key)) targets.set(pos.row*BOARD_SIZE+pos.col,
      {pos,venom:0,heal:0,trap:0,morph:false});
  }
  if (!targets.size) return out;
  for (const side of [owner,opponent(owner)]) for (const {piece,pos} of findAllPieces(board,side)) {
    const ally=side===owner;
    if (ally && piece.type!=='M' && piece.type!=='RB') continue;
    if (!ally && POISON_IMMUNE.includes(piece.type)) continue;
    const key=pieceKey(piece,pos);
    const poison=state.poison[key]??0;
    if (piece.type==='M' && state.fears[key]) continue;
    const paths=getRawMoves(board,pos,piece,poison);
    for (const {to} of paths) {
      const target=targets.get(to.row*BOARD_SIZE+to.col);
      if (!target) continue;
      if (ally) {
        if (piece.type==='M') target.heal=Math.max(target.heal,poison);
        target.morph=true;
      } else {
        target.venom+=(1+poison)/Math.max(1,paths.length);
        if (piece.type==='M') target.trap=1+poison;
      }
    }
  }
  const places=[...targets.values()];
  function cheese(spot:Target,cheeseType:CheeseType) {
    out.push({...base,isWitchSkill:'make_cheese',witchSkillTarget:spot.pos,cheeseType});
  }
  const healing=places.filter(t=>t.heal).sort((a,b)=>b.heal-a.heal)[0];
  if (healing) {
    cheese(healing,'CY');
    if (charged && healing.heal>1) cheese(healing,'CO');
  }
  const trap=places.filter(t=>t.trap).sort((a,b)=>b.trap-a.trap)[0];
  if (trap) {
    cheese(trap,'CP');
    cheese(trap,'CB');
    if (charged) cheese(trap,'CK');
  }
  const morph=places.find(t=>t.morph);
  if (charged && morph) cheese(morph,'CM');
  for (const trap of places.filter(t=>t.venom>0).sort((a,b)=>b.venom-a.venom).slice(0,2)) {
    out.push({...base,isWitchSkill:'poison',witchSkillTarget:trap.pos});
  }
  return out;
}
