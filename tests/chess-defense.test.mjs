import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { computeStateHash, opponent } from '../src/game/chess/board.ts';
import { setupScene } from '../src/game/chess/theater.ts';
import { executeMove, isCheck, syncCatgirls } from '../src/game/chess/engine.ts';
import { chooseChessAiMove, generateChessAiMoves } from '../src/game/chess/ai.ts';
import { applyCommand } from '../src/game/chess/record.ts';

const puzzles=JSON.parse(readFileSync(new URL('fixtures/chess-defense.json',import.meta.url),'utf8'));
function validate(state,move) {
  const result=applyCommand(state,{kind:'move',move});
  assert.ok(result.ok,JSON.stringify(move));
  return result.state;
}

test('Lv3 defends the next move on all 17 saved middle-game losses with a legal escape',()=>{
  let nonCaptures=0;
  assert.equal(puzzles.length,17);
  for (const row of puzzles) {
    const s={...setupScene(row),currentPlayer:row.side,...row.flags};
    syncCatgirls(s);
    s.stateHashes=[computeStateHash(s)];
    const loss=validate(s,row.failed);
    if (loss.board[row.mate.to.row][row.mate.to.col]===null) nonCaptures++;
    const enemy=opponent(row.side);
    assert.equal(validate(loss,row.mate).phase,enemy+'_wins');
    const original=structuredClone(s);
    const pick=chooseChessAiMove(s,3,()=>.4);
    assert.ok(pick && pick.nodes<=750 && pick.depth>=2,row.id+' '+row.side);
    assert.deepEqual(s,original);
    const n=validate(s,pick.move);
    assert.notEqual(n.phase,enemy+'_wins');
    if(n.phase!=='playing') continue;
    // Use the same move family as the measured ordinary opponent. Extra
    // composite moves for Lv4/5 have their own tests.
    for(const m of generateChessAiMoves(n,false,false)) {
      const reply=executeMove(n,m,'search');
      if ((m.isWitchSkill||m.isStarshipDeploy||m.isSpacemanToStarship||m.isQueenToOstrich) &&
          isCheck(reply.board,enemy,reply.poison)) continue;
      assert.notEqual(reply.phase,enemy+'_wins',row.id+' '+row.side+' '+JSON.stringify(m));
    }
  }
  assert.equal(nonCaptures,16);
});
