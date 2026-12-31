// Compare observable behavior, not just the final score. Use the frozen
// opening source to reconstruct the exact paired initial state, then play
// every decision on the website via the regular notation parser.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';
import { setPriority, constants } from 'node:os';
import assert from 'node:assert/strict';
import { loadEngine, start, step, endReason, fingerprint } from './arena.mjs';
import { applyCommand, entryToNotation, extractTokens, parseNotation } from '../../src/game/chess/record.ts';
import { executeMove, undoMove } from '../../src/game/chess/engine.ts';
import { findRocket, getPiece, pieceKey } from '../../src/game/chess/board.ts';

const [base, referee, output, ...files] = process.argv.slice(2);
assert.ok(files.length, 'BASE REFEREE OUTPUT FILE...');
setPriority(constants.priority.PRIORITY_BELOW_NORMAL);
const A = await loadEngine(base);
const B = await loadEngine(referee);
const reports = [];
const increment = (map, key) => { map[key] = (map[key] ?? 0) + 1; };
for (const path of files) {
  const bytes = readFileSync(path);
  const games = bytes.toString().trim().split('\n').map(s => JSON.parse(s));
  const report = { file:basename(path), sha256:createHash('sha256').update(bytes).digest('hex'),
    games:games.length, actions:0, entries:0, undos:0, rocketChecks:0, commands:{}, thrown:{}, thrownWithMark:0, expiredFears:0 };
  for (const [index,game] of games.entries()) {
    let state = start(A,game.id).state;
    assert.equal(fingerprint(state),game.first);
    for (const [ply,m] of game.moves.entries()) {
      const trace = [game.id,game.side,ply].join('/');
      const before = {...state,history:[]};
      const reference = step(B, before, m);
      const publicMove = executeMove(before,m);
      const searched = executeMove(before,m,'search');
      assert.notEqual(publicMove,before,trace);
      assert.deepEqual(publicMove,reference,trace+' accepted game');
      assert.deepEqual(searched,{...publicMove,history:[]},trace+' search');
      assert.equal(publicMove.history.length,m.throwAfterJump ? 2 : 1);
      let replay = before;
      for (const entry of publicMove.history) {
        const text = entryToNotation(entry);
        const tokens = extractTokens(text);
        assert.equal(tokens.length, 1);
        const command = parseNotation(tokens[0]);
        assert.ok(command.ok,trace+' '+text);
        const result = applyCommand(replay,command.cmd);
        assert.ok(result.ok,trace+' '+text);
        replay = result.state;
        increment(report.commands,text.slice(1,4));
        report.entries++;
        if (entry.move.isAntennaPush) {
          const displaced = getPiece(entry.boardBefore,entry.move.from);
          const key = pieceKey(displaced,entry.move.from);
          increment(report.thrown,displaced.type);
          if (entry.poisonBefore?.[key] || entry.fearsBefore?.[key] || entry.blueCheeseMouseKeyBefore === key) report.thrownWithMark++;
        }
      }
      assert.deepEqual(replay,publicMove,trace+' record');
      for (const side of ['white','black']) {
        assert.deepEqual(publicMove.rocketPos[side],findRocket(publicMove.board,side),trace+' rocket');
        report.rocketChecks++;
      }
      if (m.isWitchSkill || m.isStarshipDeploy || m.isQueenToOstrich || m.isSpacemanToStarship) {
        for (const [key,count] of Object.entries(state.fears)) {
          if (count===1) {
            assert.ok(!publicMove.fears[key]);
            report.expiredFears++;
          }
        }
      }
      while (replay.history.length) { replay = undoMove(replay); report.undos++; }
      assert.deepEqual(replay,before,trace+' undo');
      state = searched;
      report.actions++;
    }
    assert.equal(fingerprint(state),game.last);
    assert.equal(state.phase,game.result);
    assert.equal(endReason(state),game.reason);
    if ((index+1)%60===0) console.log(basename(path),index+1,report.actions);
  }
  assert.equal(report.entries,report.undos);
  reports.push(report);
  console.log(report);
  writeFileSync(output,JSON.stringify(reports,null,2)+'\n');
}
