import { examples, setupScene } from '../chess/theater';
import { coordName } from '../chess/board';
import type { Move } from '../chess/types';

// These are independent board positions. No move is prescribed or replayed for the player.
export const clubBoards = [
  {
    title: ['潮头截王','The breaking wave'],
    layout:{white:{A12:'K', F7:'H'},black:{F5:'K',L1:'N'}},
    moves:1, level:3,
    clue:['巨鲸前移一格，就能清除新覆盖的前缘。黑王不在落点上也会被移除。',
      'A whale clears the new leading edge of its wake. It need not land on the king.'],
  },
  {
    title:['双车封线','Rook ladder'], layout:examples[0], moves:6, level:4,
    clue:['一辆车挡住黑王的退路，另一辆车将军。轮流把封锁线往底线推。',
      'One rook bars the retreat while the other checks. Alternate the rooks to push the king to the edge.'],
  },
  {
    title:['一鼠封城','The mouse net'], layout:examples[2], moves:4, level:5,
    clue:['老鼠能直走、斜走，也能连续走马步。把黑王逼到底线，再一起看住逃跑的格子。',
      'The mouse slides on files, diagonals and repeated knight jumps. Herd the king to the edge and cover its exits.'],
  },
] as const;

export function clubOpening(tier:number) {
  const board = clubBoards[tier-1];
  const s=setupScene(board.layout);
  s.maxRoundsEnabled=true;
  s.maxRounds=board.moves;
  return s;
}
export function moveText(move:Move) {
  return coordName(move.from)+' → '+coordName(move.to);
}
