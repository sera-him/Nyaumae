import { findCriticalPieces, pieceKey } from './board';
import { attacksCritical } from './threats';
import { getCaptures, getRawMoves } from './moves';
import { getWhaleZones } from './rules';
import { BOARD_SIZE, CRITICAL_PIECES, type GameState, type PieceType, type Player } from './types';

// Cheap static signals for the leaf evaluator. A raw threat is a potential exchange,
// never proof of a legal capture or mate. Search still uses the full game engine.
export function boardActivity(state: GameState, value: (type: PieceType, poison: number) => number, immediateOnly = false) {
  const zones = getWhaleZones(state.board);
  // 训练始终取全量特征。实战中，若对方交换、机动和双子权重均为零，
  // 非行动方只用检查能否攻击关键格，并遵守本估值器固有的巨鲸禁区。
  const targets = immediateOnly ? findCriticalPieces(state.board, state.currentPlayer)
    .filter(p => !zones.size || !zones.has(p.row + ',' + p.col)) : null;
  const poisoned = Object.keys(state.poison).length > 0;
  const initiative = { white: 0, black: 0 };
  const check = { white: 0, black: 0 };
  const mobility = { white: 0, black: 0 };
  const pairs = { white: 0, black: 0 };
  const rooks = { white: 0, black: 0 };
  const bishops = { white: 0, black: 0 };
  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      const piece = state.board[row][col];
      if (!piece || typeof piece === 'string') continue;
      const { owner, type } = piece;
      const pos = { row, col };
      const key = poisoned || type === 'M' ? pieceKey(piece, pos) : '';
      const poison = poisoned ? state.poison[key] ?? 0 : 0;
      if (!poison && type === 'R' && ++rooks[owner] === 2) pairs[owner]++;
      if (!poison && type === 'B' && ++bishops[owner] === 2) pairs[owner]++;
      if (type === 'X' || type === 'W' || type === 'IW' || type === 'U' || type === 'H' ||
          (type === 'M' && (state.fears[key] || key === state.blueCheeseMouseKey))) continue;
      if (targets && owner !== state.currentPlayer) {
        if (!check[owner] && attacksCritical(state.board, pos, piece, targets, state.poison)) check[owner] = 1;
        continue;
      }
      let reach = 0;
      const captures = immediateOnly ? getCaptures(state.board, pos, piece, poison) : [];
      if (!immediateOnly) {
        for (const { to, isCapture } of getRawMoves(state.board, pos, piece, poison)) {
          if (zones.size && zones.has(to.row + ',' + to.col)) continue;
          reach++;
          if (isCapture) captures.push(to);
        }
      }
      for (const to of captures) {
        if (immediateOnly && zones.size && zones.has(to.row + ',' + to.col)) continue;
        const target = state.board[to.row][to.col];
        if (!target || typeof target === 'string' || target.type === 'X') continue;
        if (CRITICAL_PIECES.includes(target.type)) {
          check[owner] = 1;
        } else {
          const gain = value(target.type, poisoned ? state.poison[pieceKey(target, to)] ?? 0 : 0);
          initiative[owner] = Math.max(initiative[owner], gain);
        }
      }
      if (type === 'M' || type === 'RB' || type === 'Q' || type === 'B' || type === 'R' || type === 'O') {
        mobility[owner] += Math.min(28, reach);
      }
    }
  }
  const next: Player = state.currentPlayer;
  return {
    immediate: next === 'white' ? initiative.white : -initiative.black,
    latent: next === 'white' ? -initiative.black : initiative.white,
    check: check.white - check.black,
    mobility: mobility.white - mobility.black,
    pairs: pairs.white - pairs.black,
  };
}

