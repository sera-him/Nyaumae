// Reproducible offline experiments. Run via node --import ./tests/ts-resolve-hooks.mjs.
// Keep trajectories out of the web bundle. Scores are never used as game results.
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';

export async function loadEngine(root = '.') {
  const modules = await Promise.all(['board', 'engine', 'ai', 'evaluation', 'rules', 'moves'].map(name =>
    import(pathToFileURL(resolve(root, 'src/game/chess', name + '.ts')).href)));
  return Object.assign({}, ...modules);
}

export function randomFrom(seed) {
  let value = seed >>> 0;
  return () => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    let hash = value;
    hash = Math.imul(hash ^ (hash >>> 16), 0x7feb352d);
    hash = Math.imul(hash ^ (hash >>> 15), 0x846ca68b);
    return ((hash ^ (hash >>> 16)) >>> 0) / 4294967296;
  };
}

const types = 'P P E N B R Q M RB C L A T Y H W IW Z IZ O J X'.split(' ');
const major = ['R', 'Q', 'M', 'B', 'RB', 'J', 'N', 'C'];
const pick = (array, random) => array[Math.floor(random() * array.length)];
const int = (limit, random) => Math.floor(random() * limit);
export const fingerprint = state => createHash('sha256').update(state.stateHashes.at(-1)).digest('hex').slice(0, 24);

function generatePosition(engine, random, family) {
  // Synthetic editor positions. Neither critical piece may start in check.
  for (let attempt = 0; attempt < 500; attempt++) {
    const state = engine.createInitialState();
    state.board.forEach(line => line.fill(null));
    state.currentPlayer = random() < .5 ? 'white' : 'black';
    const n = family === 'middle' ? 9 + int(10, random) : 2 + int(5, random);
    const common = Array.from({length:n}, (_, i) => pick(i ? types : major, random));
    for (const owner of ['white', 'black']) {
      const army = common.map((t, i) => random() < .38 ? pick(i ? types : major, random) : t);
      if (random() < .55) army.push(pick(types, random));
      const core = random() < .05 ? 'U' : 'K';
      for (const type of [core, ...army]) {
        let row, col;
        do {
          const offset = int(type === core ? 3 : family === 'middle' ? 7 : 10, random);
          row = owner === 'white' ? 11 - offset : offset;
          col = int(12, random);
        } while (state.board[row][col] || (type === 'H' && !(row && col && row < 11 && col < 11))
          || (type === 'IZ' && (row === 0 || row === 11)));
        const piece = { type, owner };
        state.board[row][col] = piece;
        if (type !== core && type !== 'H' && random() < .08) {
          state.poison[engine.pieceKey(piece, {row, col})] = 1 + int(3, random);
        }
      }
      state.rocketPos[owner] = engine.findRocket(state.board, owner);
    }
    engine.syncCatgirls(state);
    if (['white','black'].some(side => engine.isCheck(state.board, side, state.poison) ||
        engine.hasNoLegalMoves(state, side))) continue;
    state.stateHashes = [engine.computeStateHash(state)];
    return state;
  }
  throw new Error('Unable to construct position');
}

export function start(engine, id) {
  const random = randomFrom(id);
  const family = ['standard','middle','ending','middle','ending','ending'][id % 6];
  let state = family === 'standard' ? engine.createInitialState() : generatePosition(engine, random, family);
  state.maxRounds = family === 'standard' ? 150 : 90;
  // Diverse legal openings before both paired games. Do not select by which AI wins.
  const plies = family === 'standard' ? 6 + 2 * int(9, random) : 0;
  for (let i = 0; i < plies; i++) {
    const candidates = engine.generateChessAiMoves(state).filter(m =>
      !m.throwAfterJump && !m.isWitchSkill && !m.isQueenToOstrich && !m.isStarshipDeploy && !m.isSpacemanToStarship);
    if (!candidates.length) break;
    const next = step(engine, state, pick(candidates, random));
    if (next.phase !== 'playing') break;
    state = next;
  }
  return { family, state };
}

export function step(engine, state, move) {
  // The frozen engine knows MOV and THR as separate actions. Replay a combined
  // bot decision as those exact two operations, just like a human record.
  const { throwAfterJump, ...primary } = move;
  let next = engine.executeMove({ ...state, history: [] }, primary);
  if (throwAfterJump) {
    const { from, to } = primary;
    const dr = Math.abs(from.row - to.row), dc = Math.abs(from.col - to.col);
    if (engine.getPiece(state.board, from)?.type !== 'A' || next.phase !== 'playing' ||
        engine.getPiece(next.board, to)?.type !== 'A' || !((dr === 2 && dc === 1) || (!dr && dc === 2))) {
      throw new Error('Invalid antenna jump');
    }
    next = engine.executeAntennaPush(next, to, throwAfterJump.from, throwAfterJump.to);
    if (!next || engine.isCheck(next.board, state.currentPlayer, next.poison)) throw new Error('Invalid antenna throw');
  }
  if (next.moveCount !== state.moveCount + 1) throw new Error('Rejected move ' + JSON.stringify(move));
  return next;
}

// Mix captures and a sample of quiet moves to explore diverse positions at a fixed cost.
// Use identical policies for both players, including the same exploration rate.
export function rollout(engine, state, random, noise, pressure = false) {
  const tactical = [], quiet = [];
  for (const m of engine.generateChessAiMoves(state)) {
    const piece = engine.getPiece(state.board, m.from);
    const target = engine.getPiece(state.board, m.to);
    if (target?.owner && target.owner !== piece.owner || m.promoteTo || m.isWitchSkill ||
        m.isSpacemanToStarship || piece.type === 'H' || piece.type === 'J') tactical.push(m);
    else quiet.push(m);
  }
  for (let i = 0; i < Math.min(quiet.length, pressure ? 12 : 7); i++) {
    const j = i + int(quiet.length - i, random);
    [quiet[i], quiet[j]] = [quiet[j], quiet[i]];
    tactical.push(quiet[i]);
  }
  let best, top = -Infinity;
  for (const move of tactical) {
    const next = step(engine, state, move);
    if ((move.isWitchSkill || move.isQueenToOstrich || move.isSpacemanToStarship || move.isStarshipDeploy)
        && engine.isCheck(next.board, state.currentPlayer, next.poison)) continue;
    let pressureBonus = 0;
    if (pressure && next.phase === 'playing') {
      // Penalize exposed pieces even when the opposing player has not yet replied.
      // This estimates raw attacks, not guaranteed captures.
      const check = engine.isCheck(next.board, next.currentPlayer, next.poison);
      if (check) {
        const king = engine.findCriticalPieces(next.board, next.currentPlayer)[0];
        pressureBonus = 80 - 10 * Math.min(6, engine.getLegalMoves(next, king).length);
      }
      let loss = 0;
      const zones = engine.getWhaleZones(next.board);
      for (const {piece, pos} of engine.controllablePieces(next)) {
        const key = engine.pieceKey(piece, pos);
        if (next.fears[key]) continue;
        const raw = engine.getRawMoves(next.board, pos, piece, next.poison[key]);
        for (const {to, isCapture} of raw) {
          if (!isCapture || zones.has(to.row + ',' + to.col)) continue;
          const target = engine.getPiece(next.board, to);
          if (!target || target.type === 'X') continue;
          loss = Math.max(loss, engine.exchangeValue(target.type, next.poison[engine.pieceKey(target, to)]));
        }
      }
      pressureBonus -= loss * (check ? .22 : .67);
    }
    const score = engine.evaluatePosition(next, state.currentPlayer) + pressureBonus - noise * Math.log(-Math.log(1 - random()));
    if (score > top) { best = { move, next }; top = score; }
  }
  if (!best) throw new Error('No candidates at ' + fingerprint(state));
  return best;
}

export function endReason(state) {
  if (state.phase !== 'draw') return state.phase;
  if (state.stateHashes.filter(h => h === state.stateHashes.at(-1)).length >= 3) return 'repetition';
  if (state.moveCount >= state.maxRounds * 2) return 'limit';
  return 'draw';
}

