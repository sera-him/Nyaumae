// Extract the final defensive decision from each lost middle game.
// node --import ./tests/ts-resolve-hooks.mjs scripts/chess-lab/defenses.mjs REFERENCE GAMES.jsonl FIXTURES.json
import { readFileSync, writeFileSync } from 'node:fs';
import { setPriority,constants } from 'node:os';
import assert from 'node:assert/strict';
import { start,step,loadEngine } from './arena.mjs';
const [reference,file,output]=process.argv.slice(2);
const E=await loadEngine(reference);
setPriority(constants.priority.PRIORITY_BELOW_NORMAL);
const rows=readFileSync(file,'utf8').trim().split('\n').map(JSON.parse);
const selected=[];
let losses=0, eligible=0;
function safe(s,m) {
  const n=E.executeMove(s,m,'search');
  if (n.moveCount===s.moveCount) return null;
  if ((m.isStarshipDeploy||m.isSpacemanToStarship||m.isQueenToOstrich||m.isWitchSkill) &&
    E.isCheck(n.board,s.currentPlayer,n.poison)) return null;
  return n;
}
function escape(s,m) {
  const n=safe(s,m);
  if (!n) return false;
  if (n.phase!=='playing') return n.phase!==E.opponent(s.currentPlayer)+'_wins';
  if (n.currentPlayer===s.currentPlayer) return true;
  return !E.generateChessAiMoves(n).some(r=>safe(n,r)?.phase===n.currentPlayer+'_wins');
}
for (const g of rows) {
  if (g.family!=='middle'||g.result==='draw'||g.result===g.side+'_wins') continue;
  losses++;
  if (g.moves.length<2) continue;
  let s=start(E,g.id).state;
  for (const m of g.moves.slice(0,-2)) s=step(E,s,m);
  if (s.currentPlayer!==g.side) continue;
  eligible++;
  const failed=g.moves.at(-2), mate=g.moves.at(-1);
  const final=step(E,step(E,s,failed),mate);
  assert.equal(final.phase,g.result);
  if (!E.generateChessAiMoves(s).some(m=>escape(s,m))) continue;
  const army={white:{},black:{}}, items={};
  for (const [row,line] of s.board.entries()) for (const [col,piece] of line.entries()) {
    if (!piece) continue;
    const name=E.coordName({row,col});
    if (typeof piece==='string') items[name]=piece;
    else army[piece.owner][name]=piece.type;
  }
  const {moveCount,maxRounds,maxRoundsEnabled,poison,fears,rocketPos,sacrificeCount,blueCheeseControl,blueCheeseMouseKey}=s;
  assert.ok(!s.decryptionActive);
  // Keep the piece setup, never the preferred defensive move. Test positions
  // are restarted without any historical threefold repetition claim.
  selected.push({id:g.id,side:g.side,...army,items,
    flags:{moveCount,maxRounds,maxRoundsEnabled,poison,fears,rocketPos,sacrificeCount,blueCheeseControl,blueCheeseMouseKey},
    failed,mate});
}
writeFileSync(output,'[\n'+selected.map(row=>'  '+JSON.stringify(row)).join(',\n')+'\n]\n');
console.log({losses,eligible,escapable:selected.length});
