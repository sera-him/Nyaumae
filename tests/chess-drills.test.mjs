import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { defenseDeck } from '../src/game/chess/defenseDeck.ts';
import { defenseStart, defenseOptions, tryDefense, criticalThreat, defenseContinuation } from '../src/game/chess/defense.ts';
import { coordName, getPiece, opponent } from '../src/game/chess/board.ts';
import { entryToNotation, recordToText, replayRecord } from '../src/game/chess/record.ts';
import { isCheck } from '../src/game/chess/engine.ts';

test('all 17 interactive defensive positions reproduce the finish and supply a verified expert-safe alternative', () => {
  const source = JSON.parse(readFileSync(new URL('fixtures/chess-defense.json',import.meta.url),'utf8'));
  assert.equal(defenseDeck.length,17);
  let offered = 0;
  for (const [i,row] of defenseDeck.entries()) {
    const fixture = source[i];
    const state = defenseStart(row);
    const clone = structuredClone(state);
    assert.equal(row.id,fixture.id);
    assert.equal(row.side,fixture.side);
    assert.deepEqual(row.poison,fixture.flags.poison);
    for (const field of ['white','black','failed','mate']) assert.deepEqual(row[field],fixture[field]);
    const options = defenseOptions(state);
    offered += options.length;
    assert.ok(options.some(m=>JSON.stringify(m)===JSON.stringify(row.hint)));
    const failed = tryDefense(state,row.failed,row.mate);
    assert.equal(failed.survived,false);
    assert.equal(failed.result,opponent(row.side)+'_wins');
    const threat = criticalThreat(failed.frames[2].state,row.side);
    if (threat) assert.equal(threat.piece.owner,opponent(row.side));
    const safe = tryDefense(state,row.hint);
    assert.ok(safe.survived);
    const follow = defenseContinuation(state,safe.frames[1].state,row.mate);
    if (follow.frames) {
      const last = follow.frames.at(-1).state;
      assert.notEqual(last.phase,opponent(row.side)+'_wins');
      if (last.phase === 'playing') assert.equal(isCheck(last.board,row.side,last.poison),false);
      const text = recordToText(last.history);
      const replay = replayRecord(state,text.split('\n'));
      assert.ok(replay.ok,text);
      assert.deepEqual(replay.state,last);
    }
    assert.deepEqual(clone,state);
  }
  assert.equal(offered,1040);
});

test('the first position explains the rook defense by playing the original mouse attack again', () => {
  const row = defenseDeck[0];
  const s = defenseStart(row);
  const original = tryDefense(s,row.failed,row.mate);
  const threat = criticalThreat(original.frames.at(-1).state,row.side);
  assert.equal(coordName(threat.pos),'F2');
  assert.equal(coordName(threat.target),'E1');
  const safe = tryDefense(s,row.hint);
  const line = defenseContinuation(s,safe.frames[1].state,row.mate);
  assert.equal(line.kind,'take');
  const after = line.frames[1].state;
  assert.equal(entryToNotation(after.history.at(-1)),'【CAP A2 F2】');
  assert.equal(getPiece(after.board,threat.pos).type,'R');
});

test('later drills recover the actual rocket from its square, even when the old record flag was stale', () => {
  const row = defenseDeck.find(r=>r.id===300109);
  const state = defenseStart(row);
  assert.equal(coordName(state.rocketPos.black),'K6');
  assert.equal(getPiece(state.board,state.rocketPos.black).type,'X');
});
