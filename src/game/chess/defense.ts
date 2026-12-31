import { generateChessAiMoves } from './ai';
import { computeStateHash, findAllPieces, findCriticalPieces, getPiece, opponent, posEq } from './board';
import { executeMove, isCheck, syncCatgirls } from './engine';
import { attacksCritical } from './threats';
import { applyCommand } from './record';
import { setupScene, type Frame } from './theater';
import type { GameState, Move, PieceType, Player } from './types';

/** A single position from a paired match. History starts afresh for a drill. */
export interface Defense {
  id: number;
  side: Player;
  moveCount: number;
  maxRounds: number;
  white: Record<string, PieceType>;
  black: Record<string, PieceType>;
  poison: Record<string, number>;
  failed: Move;
  mate: Move;
}

export function defenseStart(row: Defense): GameState {
  const state = setupScene(row);
  state.currentPlayer = row.side;
  state.moveCount = row.moveCount;
  state.maxRounds = row.maxRounds;
  state.poison = { ...row.poison };
  syncCatgirls(state);
  state.stateHashes = [computeStateHash(state)];
  return state;
}

function resolve(state: GameState, move: Move): Frame {
  const result = applyCommand(state, { kind: 'move', move });
  if (!result.ok) throw new Error('Rejected defense move ' + result.code);
  return { move, state: result.state };
}

export function defenseOptions(state: GameState) {
  // Ordinary moves already passed the rules engine. An optional throw or spell
  // can still be illegal if it opens the line to the acting player's king.
  return generateChessAiMoves(state, false, true).filter(m =>
    (!m.throwAfterJump && !m.isStarshipDeploy && !posEq(m.from, m.to)) ||
    executeMove(state, m, 'search') !== state);
}

/** One ply only. Exhaust the expert candidate list, without using search
 *  scores as a substitute for actually winning on the following action. */
export function winningReply(state: GameState) {
  if (state.phase !== 'playing') return undefined;
  const win = state.currentPlayer + '_wins';
  return generateChessAiMoves(state, false, true).find(move =>
    executeMove(state, move, 'search').phase === win);
}

export function tryDefense(state: GameState, move: Move, originalReply?: Move) {
  const response = resolve(state, move);
  const frames: Frame[] = [{ state }, response];
  const enemy = opponent(state.currentPlayer);
  const refutation = originalReply ?? winningReply(response.state);
  if (refutation) frames.push(resolve(response.state, refutation));
  const result = frames.at(-1)!.state.phase;
  return { frames, survived: result !== enemy + '_wins', result };
}

// Re-test the recorded finish on the new board. The old move may have become
// illegal. When it still gives check, show a concrete legal way out, not an
// invented continuation or an evaluation score.
export function defenseContinuation(before: GameState, choice: GameState, mate: Move) {
  if (choice.phase !== 'playing') return { kind:'ended' } as const;
  const attacker = getPiece(before.board, mate.from);
  const stillThere = getPiece(choice.board, mate.from);
  if (!stillThere || !attacker || stillThere.owner !== attacker.owner || stillThere.type !== attacker.type) {
    return { kind:'gone' } as const;
  }
  const replay = applyCommand(choice, { kind:'move', move:mate });
  if (!replay.ok) return { kind:'blocked' } as const;
  const state = replay.state;
  const after: Frame = {state, move:mate};
  if (state.phase === 'draw') return {kind:'draw', frames:[after]} as const;
  if (state.phase !== 'playing') return {kind:'ended'} as const;
  const checks = isCheck(state.board, state.currentPlayer, state.poison);
  const options = defenseOptions(state);
  const direct = options.find(m => posEq(m.to, mate.to) && !m.isStarshipDeploy);
  const move = direct ?? options[0];
  if (!move) return { kind:'blocked' } as const;
  const reply = resolve(state, move);
  const kind = direct ? 'take' : checks ? 'escape' : 'quiet';
  return {kind, frames:[after, reply]} as const;
}

export function criticalThreat(state: GameState, defender: Player) {
  const criticals = findCriticalPieces(state.board, defender);
  for (const {piece, pos} of findAllPieces(state.board, opponent(defender))) {
    for (const target of criticals) {
      if (attacksCritical(state.board, pos, piece, [target], state.poison)) {
        return { piece, pos, target };
      }
    }
  }
  return null;
}
