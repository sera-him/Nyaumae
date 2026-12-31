import { forwardDir, pieceKey } from './board';
import { getRawMoves } from './moves';
import type { Board, Piece, PieceType, Position } from './types';

// 只对目标已知的敌方关键格使用。无毒的直线、斜线、连续马步只需检查途经的
// 落脚点。毒药和奶酪不挡线路。变形走法和巨鲸的前缘限制仍交给原始生成器。
export function canReachCritical(type: PieceType, dr: number, dc: number): boolean {
  switch (type) {
    case 'W': case 'IW': case 'U': case 'X': case 'Y': case 'T': case 'S': return false;
    case 'R': case 'C': return !dr || !dc;
    case 'B': return dr === dc;
    case 'Q': case 'O': return !dr || !dc || dr === dc;
    case 'M': case 'RB': return !dr || !dc || dr === dc || dr === 2 * dc || dc === 2 * dr;
    case 'N': case 'J': return dr * dc === 2;
    case 'P': case 'E': return dr === 1 && dc === 1;
    case 'K': case 'G': case 'Z': case 'IZ': case 'H': return dr <= 1 && dc <= 1;
    case 'L': return (!dr || !dc) && dr <= 2 && dc <= 2;
    case 'A': return (dr === 2 && dc === 1) || (!dr && dc === 2);
    default: return true;
  }
}

export function attacksCritical(
  board: Board, pos: Position, piece: Piece, targets: Position[], poison?: Record<string, number>,
): boolean {
  const { type, owner } = piece;
  for (const to of targets) {
    const dy = to.row - pos.row, dx = to.col - pos.col;
    const dr = Math.abs(dy), dc = Math.abs(dx);
    if (!canReachCritical(type, dr, dc)) continue;
    const layers = poison?.[pieceKey(piece, pos)] ?? 0;
    if (layers || type === 'H') {
      return getRawMoves(board, pos, piece, layers).some(m => m.isCapture &&
        targets.some(p => p.row === m.to.row && p.col === m.to.col));
    }
    switch (type) {
      case 'K': case 'G': case 'N': case 'J': case 'A': return true;
      case 'P': case 'E':
        if (dy === forwardDir(owner)) return true;
        continue;
      case 'Z': case 'IZ':
        if (!dr || (!dc && dy === (type === 'Z' ? 1 : -1) * forwardDir(owner))) return true;
        continue;
    }
    const leaps = (type === 'M' || type === 'RB') && dr && dc && dr !== dc;
    const steps = leaps ? Math.min(dr, dc) : Math.max(dr, dc);
    if (type === 'C' && steps < 2) continue;
    const rowStep = dy / steps, colStep = dx / steps;
    let i = 1;
    for (; i < steps; i++) {
      const cell = board[pos.row + rowStep * i][pos.col + colStep * i];
      // 大炮在第一格必须有炮架；其他途经格一律不能有棋子。
      if ((cell !== null && typeof cell !== 'string') !== (type === 'C' && i === 1)) break;
    }
    if (i === steps) return true;
  }
  return false;
}
