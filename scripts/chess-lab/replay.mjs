// Verify saved actions on the frozen referee and on the shipping engine. Also
// compare the public combined action against the search path and the two-step UI.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { setPriority, constants } from 'node:os';
import { isDeepStrictEqual } from 'node:util';
import { loadEngine, start, step, fingerprint, endReason } from './arena.mjs';

const [control, candidate, output, ...files] = process.argv.slice(2);
assert.ok(files.length, 'CONTROL CANDIDATE OUTPUT FILE...');
setPriority(constants.priority.PRIORITY_BELOW_NORMAL);
const A = await loadEngine(control), B = await loadEngine(candidate);
const opening = files.at(-1)?.startsWith('--opening=') ? await loadEngine(files.pop().slice(10)) : A;
const reports = [];
for (const path of files) {
  const games = readFileSync(path, 'utf8').trim().split('\n').map(line => JSON.parse(line));
  const stats = { file: path.split(/[\\/]/).at(-1), games: games.length, actions: 0,
    throws: 0, byType: {}, feared: 0, poisoned: 0, controlled: 0, differences: [] };
  for (const game of games) {
    let a = start(opening, game.id).state;
    let b = structuredClone(a);
    assert.equal(fingerprint(a), game.first);
    for (const [ply, move] of game.moves.entries()) {
      const key = game.id + '/' + game.side + '/' + ply;
      assert.equal(a.phase, 'playing');
      if (move.throwAfterJump) {
        const {throwAfterJump, ...jump} = move;
        const after = B.executeMove({...b, history: []}, jump);
        const piece = B.getPiece(after.board, throwAfterJump.from);
        const id = B.pieceKey(piece, throwAfterJump.from);
        stats.throws++;
        stats.byType[piece.type] = (stats.byType[piece.type] || 0) + 1;
        if (after.fears[id]) stats.feared++;
        if (after.poison[id]) stats.poisoned++;
        if (after.blueCheeseMouseKey === id) stats.controlled++;
      }
      a = step(A, a, move);
      const played = B.executeMove({...b, history: []}, move);
      const searched = B.executeMove(b, move, 'search');
      assert.deepEqual(searched, {...played, history: []}, key + ' play/search mismatch');
      if (move.throwAfterJump) {
        assert.equal(played.history.length, 2);
        assert.deepEqual(played, step(B, b, move), key + ' combined/separate mismatch');
      }
      b = searched;
      stats.actions++;
      if (!isDeepStrictEqual({...a, history: []}, b)) {
        const fields = Object.keys(b).filter(k => k !== 'history' && !isDeepStrictEqual(a[k], b[k]));
        stats.differences.push({id:game.id,side:game.side,ply,fields,move});
        break;
      }
    }
    if (stats.differences.at(-1)?.id === game.id && stats.differences.at(-1).side === game.side) continue;
    assert.equal(b.phase, game.result);
    assert.equal(endReason(b), game.reason);
    assert.equal(fingerprint(b), game.last);
  }
  reports.push(stats);
  console.log(stats);
  writeFileSync(output, JSON.stringify(reports, null, 2) + '\n');
}
assert.ok(reports.every(r => !r.differences.length), 'See individual divergent games in output');
