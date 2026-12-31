// Reconstruct games with the original engine, verify move legality and both endpoints.
// Sample by game, not by ply count. No terminal positions or mate scores are fitted.
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { setPriority, constants } from 'node:os';
import assert from 'node:assert/strict';
import { ALL_PIECE_TYPES, CRITICAL_PIECES } from '../../src/game/chess/types.ts';
import { boardActivity } from '../../src/game/chess/activity.ts';
import { start, step, loadEngine, fingerprint, randomFrom } from './arena.mjs';

const [root, output, ...files] = process.argv.slice(2);
if (!files.length) throw new Error('extract.mjs BASELINE_DIR OUTPUT.csv FILE.jsonl ...');
setPriority(constants.priority.PRIORITY_BELOW_NORMAL);
const engine = await loadEngine(root);
const candidate = await loadEngine('.');
const types = ALL_PIECE_TYPES.filter(t => !CRITICAL_PIECES.includes(t));
const features = ['immediate','latent','check','mobility','pairs'];
const header = ['id','family','policy','ply','count','outcome','prior','candidate', ...features, ...types];
writeFileSync(output, header.join(',') + '\n');
const seen = new Set();
let positions = 0, plies = 0;
for (const file of files) {
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    if (!line) continue;
    const {id, family, policy, first, last, result, moves} = JSON.parse(line);
    assert.ok(!seen.has(id), 'Duplicate game ' + id);
    seen.add(id);
    const random = randomFrom(id ^ 0x9cea525b);
    const selected = new Set();
    const samples = Math.min(moves.length, 16);
    for (let i = 0; i < samples; i++) selected.add(Math.floor((i + random()) * moves.length / samples));
    let state = start(engine, id).state;
    assert.equal(fingerprint(state), first);
    const rows = [];
    for (const [ply, move] of moves.entries()) {
      assert.equal(state.phase, 'playing');
      if (selected.has(ply)) {
        const count = Object.fromEntries(types.map(type => [type,0]));
        let size = 0;
        for (let row = 0; row < 12; row++) for (let col = 0; col < 12; col++) {
          const piece = state.board[row][col];
          if (!piece || typeof piece === 'string') continue;
          size++;
          if (CRITICAL_PIECES.includes(piece.type)) continue;
          const poison = state.poison[engine.pieceKey(piece, {row,col})];
          count[piece.type] += (piece.owner === 'white' ? 1 : -1)
            * engine.exchangeValue(piece.type, poison) / engine.exchangeValue(piece.type);
        }
        const activity = boardActivity(state, engine.exchangeValue);
        const row = [id, family, policy, state.moveCount, size,
          result === 'draw' ? .5 : Number(result === 'white_wins'),
          engine.evaluatePosition(state, 'white'), candidate.evaluatePosition(state, 'white'),
          ...features.map(k => activity[k]), ...types.map(t => Number(count[t].toFixed(4)))];
        rows.push(row.join(','));
      }
      if (engine.posEq(move.from, move.to) || move.isStarshipDeploy || move.promoteTo) {
        assert.ok(engine.generateChessAiMoves(state).some(m => JSON.stringify(m) === JSON.stringify(move)));
      } else {
        assert.ok(engine.getLegalMoves(state, move.from).some(m => engine.posEq(move.to, m.to)));
      }
      state = step(engine, state, move);
      plies++;
    }
    assert.equal(state.phase, result);
    assert.equal(fingerprint(state), last);
    positions += rows.length;
    appendFileSync(output, rows.join('\n') + '\n');
    if (seen.size % 250 === 0) console.log('Verified', seen.size, plies, positions);
  }
}
console.log('Complete:', seen.size, 'games,', plies, 'plies,', positions, 'positions');

