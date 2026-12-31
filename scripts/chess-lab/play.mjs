import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { setPriority, constants } from 'node:os';
import { start, randomFrom, step, fingerprint, endReason, loadEngine, rollout } from './arena.mjs';

const [file, from, count, baseline, candidate, difficulty = '2', referee] = process.argv.slice(2);
if (!file || !Number.isSafeInteger(+from) || !(+count > 0)) {
  throw new Error('play.mjs FILE FIRST_ID COUNT [BASELINE_DIR [CANDIDATE_DIR [LEVEL [REFEREE_DIR]]]]');
}
setPriority(constants.priority.PRIORITY_BELOW_NORMAL);
const control = await loadEngine(baseline);
// A fixed legacy opening generator keeps both comparisons on identical boards.
// A separate referee lets both engines play under the corrected public rules.
const rules = referee ? await loadEngine(referee) : control;
const pressure = candidate === '--pressure';
const treatment = !pressure && candidate && await loadEngine(candidate);
const finished = new Set(existsSync(file) ? readFileSync(file, 'utf8').split('\n').filter(Boolean).map(line => {
  const {id, side} = JSON.parse(line);
  return id + '-' + side;
}) : []);
const begin = Date.now();
let total = 0;
for (let id = +from; id < +from + +count; id++) {
  for (const side of treatment ? ['white','black'] : ['self']) {
    if (finished.has(id + '-' + side)) continue;
    const initial = start(control, id);
    let state = initial.state;
    const random = randomFrom(id ^ 0xf8d01713);
    const noise = [8, 17, 32, 55][Math.floor(random() * 4)];
    const moves = [];
    const nodes = { white: 0, black: 0 };
    const first = fingerprint(state);
    while (state.phase === 'playing') {
      if (treatment) {
        const engine = state.currentPlayer === side ? treatment : control;
        const pick = engine.chooseChessAiMove(state, Number(difficulty), random);
        if (!pick) throw new Error('No AI move in game ' + id);
        nodes[state.currentPlayer] += pick.nodes;
        moves.push(pick.move);
        state = step(rules, state, pick.move);
      } else {
        const best = rollout(control, state, random, noise, pressure);
        moves.push(best.move);
        state = best.next;
      }
    }
    const game = { id, side, family:initial.family, first, last:fingerprint(state),
      policy:treatment ? 'level-' + difficulty : (pressure ? 'pressure-' : 'sample-') + noise,
      result:state.phase, reason:endReason(state), nodes, moves };
    appendFileSync(file, JSON.stringify(game) + '\n');
    if (++total <= 5 || total % 20 === 0) console.log(total, id, game.family, game.reason, moves.length,
      Math.round((Date.now() - begin) / total) + 'ms/game');
  }
}
console.log('Finished', file, total, (Date.now() - begin) / 1000, 's');
