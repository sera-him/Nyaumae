// Paired, live-engine comparison. The earlier UI did not schedule levels 4/5,
// so the control is the previous decision function called directly.
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { setPriority, constants } from 'node:os';
import { deepCloneState, createInitialState, startOfTurn, findStallReason, applySkill,
  buyProfession, placePiece, endTurn, handleGridRewriteKey } from '../src/game/ttt3/engine.ts';
import { aiDecideAction } from '../src/game/ttt3/ai.ts';
import { Skill } from '../src/game/ttt3/types.ts';
import { srand } from '../src/game/ttt3/probGen.ts';

const [base, file, first = '3000', count = '80', level = '5'] = process.argv.slice(2);
if (!file) throw new Error('ttt-league.mjs BASE_DIR GAMES.jsonl [SEED COUNT DIFFICULTY]');
setPriority(constants.priority.PRIORITY_BELOW_NORMAL);
const previous = name => import(pathToFileURL(resolve(base, 'src/game/ttt3/', name + '.ts')).href);
const control = await previous('ai');
const priorRandom = await previous('probGen');
const done = new Set(existsSync(file) ? readFileSync(file, 'utf8').split('\n').filter(Boolean).map(l => {
  const { id, side } = JSON.parse(l);
  return id + ':' + side;
}) : []);
const ends = [Skill.SP_SIPHON, Skill.SKIP_PROTOCOL, Skill.CAPACITOR];
const stamp = (id, turn, stream) => (Math.imul(id, 0x6afa29d1) ^ Math.imul(turn, 0x13ae6c37) ^ Math.imul(stream, 0x81faf6d1)) >>> 0;
const begin = Date.now();
let played = 0;
for (let id = +first; id < +first + +count; id++) {
  srand(stamp(id, 0, 0));
  const initial = createInitialState(+level, +level);
  initial.phase = 'playing';
  for (const side of [0, 1]) {
    if (done.has(id + ':' + side)) continue;
    let s = startOfTurn(deepCloneState(initial), 0);
    const decisions = [];
    let result = 'limit';
    let retry = 0;
    for (let i = 0; i < 200; i++) {
      if (findStallReason(s)) { result = 'stall'; break; }
      const p = s.currentPlayer;
      const ours = p === side;
      const t = performance.now();
      const decisionSeed = stamp(id, s.turnCount, i + 100);
      srand(decisionSeed);
      priorRandom.srand(decisionSeed);
      const action = (ours ? aiDecideAction : control.aiDecideAction)(s, p, +level);
      const ms = performance.now() - t;
      const decision = { p, turn: s.turnCount, action, ms: +ms.toFixed(3) };
      decisions.push(decision);
      // AI simulations cannot consume the rolls used for actual play. Align dice by turn.
      srand(stamp(id, s.turnCount, 1 + (action.skill ?? 0) * 50 + retry));
      let move;
      if (action.type === 'skill') {
        const r = applySkill(s, action.skill, p, action.params);
        if (!r.success) { result = ours ? 'new-invalid' : 'old-invalid'; break; }
        s = ends.includes(action.skill) ? endTurn(r.state) : r.state;
      } else if (action.type === 'buy_prof') {
        const r = buyProfession(s, p, action.prof, action.snatch);
        if (!r.success) { result = ours ? 'new-invalid' : 'old-invalid'; break; }
        s = r.state;
      } else if (action.type === 'key') {
        const r = handleGridRewriteKey(s, p, action.key);
        s = r.state;
        if (r.canPlace) move = r.physicalPos;
      } else if (action.type === 'move' && action.move >= 0) {
        move = action.move;
      } else if (action.type === 'pass') {
        s = endTurn(s);
      } else {
        result = ours ? 'new-unavailable' : 'old-unavailable';
        break;
      }
      if (move !== undefined) {
        if (s.board[move] || s.spatialSealPos === move ||
          (s.mindMaze[p] && s.mazeAllowed[p] && !s.mazeAllowed[p].includes(move))) {
          result = ours ? 'new-invalid' : 'old-invalid';
          break;
        }
        const r = placePiece(s, p, move);
        decision.success = r.success;
        if (r.gamblerRetry) retry++;
        s = r.gamblerRetry ? r.state : endTurn(r.state);
      }
      if (s.currentPlayer !== p) retry = 0;
      if (s.phase !== 'playing') {
        result = s.phase === (side ? 'x_wins' : 'o_wins') ? 'new' : 'old';
        break;
      }
    }
    const record = { id, side, level:+level, board:initial.trueR, result, decisions };
    appendFileSync(file, JSON.stringify(record) + '\n');
    if (++played < 5 || played % 10 === 0) console.log(played, id, side, result, (Date.now() - begin) / 1000);
  }
}
console.log('Complete', played);

