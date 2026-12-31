import { computeStateHash, createInitialState, findRocket, parseCoord, posEq } from './board';
import { executeMove, getLegalMoves } from './engine';
import type { GameState, Move, PieceType } from './types';

export type Caption = [string, string];
type Layout = {
  white: Record<string, PieceType>;
  black: Record<string, PieceType>;
  items?: Record<string, 'CM' | 'poison'>;
};

export interface Scene extends Layout {
  title: Caption;
  cue: Caption;
  path: string[];
  notes: Caption[];
  finish?: { zone?: string[]; ray?: [string, string] };
  guide?: {
    hint: Caption;
    zone?: string[];
    ray?: [string, string];
  };
  players?: { white: number; black: number; seed: number };
}

export const lessons: Scene[] = [
  {
    title: ['护住关键子', 'Protect the king'],
    cue: ['12 × 12 的棋盘上，白方先行。黑车沿 F 列将军，白王除了躲开，还能怎样解围？', 'White moves first on a 12 × 12 board. The black rook gives check on file F. Can White defend without moving the king?'],
    guide: { hint: ['找到 B9 的白车。车可以沿横线或竖线直走，不能越过其他棋子。', 'Look at the white rook on B9. A rook moves in a straight line without jumping.'], ray: ['F3', 'F11'] },
    notes: [['白车在 F9 截断攻击线。王、猫娘、太空人和星舰都是关键子。遭到将军却无路可解就输了。', 'The rook blocks at F9. Kings, catgirls, astronauts and starships are all critical. A check with no escape loses the game.']],
    white: { F11: 'K', B9: 'R' }, black: { K2: 'K', F3: 'R' }, path: ['B9 F9'],
  },
  {
    title: ['大炮借力', 'A cannon needs a screen'],
    cue: ['白炮平时像车一样走。想吃掉 J7 的黑车，为什么反而需要一枚棋子挡在前面？', 'The cannon moves like a rook. Why does it need another piece in the way to capture the rook on J7?'],
    guide: { hint: ['E7 的兵紧贴白炮，正好当炮架。炮架可以是任一方的棋子，必须在上下左右相邻格。', 'The pawn on E7 forms a screen. Either side can provide it, but it must be exactly one square away along the file or rank.'], zone: ['E7'] },
    notes: [['白炮越过兵，吃掉炮架后遇到的第一枚敌子。若兵离炮再远一格，这一手就走不通。', 'The cannon jumps the pawn and takes the first piece beyond it, an enemy rook. Moving the screen one square farther would prevent this capture.']],
    white: { B11: 'K', D7: 'C', E7: 'P' }, black: { K2: 'K', J7: 'R' }, path: ['D7 J7'],
  },
  {
    title: ['猫捉老鼠', 'Cat and mouse'],
    cue: ['黑车和黑鼠都在白猫身边。猫可以跳过挡路的兵，但它能吃哪一枚？', 'The rook and mouse are both nearby. The cat can leap over the pawn, but which enemy can it take?'],
    guide: { hint: ['猫可以跳到周围 5 × 5 范围内的空格。吃子时，只有老鼠是目标。', 'The cat jumps to empty squares in a 5 × 5 area. Only mice can be captured.'], zone: ['C6', 'G10'] },
    notes: [['白猫越过 F7 的兵，在 G6 抓住老鼠。C7 的黑车仍然安全。', 'The cat leaps over F7 and catches the mouse on G6. The rook on C7 is safe.']],
    white: { B11: 'K', E8: 'T', F7: 'P' }, black: { K2: 'K', G6: 'M', C7: 'R' }, path: ['E8 G6'],
  },
  {
    title: ['变形奶酪', 'Morph cheese'],
    cue: ['G6 有一块变形奶酪，旁边是黑猫。白鼠吃下奶酪会发生什么？', 'There is morph cheese on G6, right next to a black cat. What happens when the white mouse eats it?'],
    guide: { hint: ['老鼠可以沿横线、竖线或斜线走，也能沿马步方向连续跳。这里沿第 6 行走。', 'Mice move along ranks, files, diagonals and repeated knight paths. Here the mouse travels along rank 6.'], zone: ['G6'] },
    notes: [['白鼠变成兔子，黑猫抓不到它了。缅因猫专吃兔子。兔子再吃变形奶酪会变回老鼠，毒层也会保留。', 'The rabbit is safe from ordinary cats but vulnerable to Maine Coons. Another morph cheese changes it back, keeping all poison stacks.']],
    white: { B11: 'K', D6: 'M' }, black: { K2: 'K', H5: 'T' }, items: { G6: 'CM' }, path: ['D6 G6'],
  },
  {
    title: ['中毒缩程', 'Poison shortens range'],
    cue: ['白车想沿 F 列北上。F5 有毒，停在那里会影响下一手吗？', 'The white rook wants to move up file F. Will stopping on the poison on F5 affect its next move?'],
    guide: { hint: ['路过毒格没关系，落在毒格上才增加毒层。不同棋子的中毒效果各不相同。', 'Passing through is safe. Landing here adds a poison stack. The effect depends on the piece.'], zone: ['F5'] },
    notes: [['白车带着一层毒，今后每次最多直走两格。再中一层就只剩一格，第三层还会失去吃子能力。', 'The poisoned rook can now move only two squares. A second stack cuts it to one, and a third prevents captures.']],
    white: { C11: 'K', F9: 'R' }, black: { K2: 'K' }, items: { F5: 'poison' }, path: ['F9 F5'],
  },
  {
    title: ['巨鲸清场', 'The whale sweeps'],
    cue: ['巨鲸只走一格。黑方这三枚棋子明明都不在落点，为什么仍然危险？', 'The whale moves just one square. None of the three black pieces sits on the destination. Why are all three in danger?'],
    guide: { hint: ['巨鲸的身体占据 3 × 3 范围。向前一步时，金色区域就是新覆盖的前缘。', 'A whale occupies a 3 × 3 area. The gold strip marks the new leading edge after a move.'], zone: ['E5', 'G5'] },
    notes: [['巨鲸游到 F6，前缘三格里的敌子一起被清除。如果前缘有自己的棋子，这一步就不能走。', 'The whale swims to F6 and clears three enemies along its front. A friendly piece on that edge would block the move.']],
    white: { B11: 'K', F7: 'H' }, black: { K2: 'K', E5: 'N', F5: 'R', G5: 'P' }, path: ['F7 F6'],
  },
  {
    title: ['王与火箭', 'King and rocket'],
    cue: ['通常不能走到己方棋子占据的格子。但王和己方火箭是个例外。', 'A friendly piece usually blocks your move. A king and its own rocket are an exception.'],
    guide: { hint: ['火箭由象升变而来，不能主动移动。让 E8 的白王登上火箭。', 'A rocket comes from an elephant promotion and cannot move on its own. Board it with the white king on E8.'], zone: ['F7'] },
    notes: [['白王合成太空人，能在 9 × 9 范围内跳到空格，不能吃子。其他棋子吃火箭会同归于尽。', 'The king becomes an astronaut. It jumps to empty squares in a 9 × 9 area and cannot capture. Other rocket captures destroy both pieces.']],
    white: { E8: 'K', F7: 'X' }, black: { K2: 'K' }, path: ['E8 F7'],
  },
];

export const match: Scene = {
  title: ['双车封王', 'Ladder mate'],
  cue: ['白方两辆车离黑王很远。看它们如何轮流封住整行，把黑王逼到棋盘边缘。', 'The rooks start far from the king. Watch them alternate, cutting off a rank at a time.'],
  white: { F10: 'K', C8: 'R', D9: 'R' }, black: { H3: 'K' },
  players: { white: 4, black: 1, seed: 42 },
  finish: { zone: ['A2', 'L2'], ray: ['C1', 'I1'] },
  path: ['D9 D4', 'H3 I3', 'C8 C3', 'I3 H2', 'D4 D2', 'H2 I1', 'C3 C1'],
  notes: [
    ['先封第 4 行。黑王不能再往下走，白方无需急着将军。', 'The first rook seals rank 4. There is no need to check yet.'],
    ['黑王向右躲闪，活动范围仍然只有前三行。', 'The king steps right, still confined to three ranks.'],
    ['另一辆车占住第 3 行，将军。第 4 行仍有白车看守。', 'Check on rank 3. The other rook still guards rank 4.'],
    ['黑王被迫退到第 2 行。此时 C3 的车要留在原地。', 'The king retreats to rank 2. The rook on C3 must hold its line.'],
    ['D 列的车越过第 3 行，接力将军。', 'The rook on file D takes its turn giving check.'],
    ['黑王退到底线。白方只差最后一次封锁。', 'The king reaches the edge. One final check will finish it.'],
    ['C1 的车将军，D2 的车封住整条退路。黑王无处可逃。', 'Checkmate. C1 attacks along the edge, and D2 covers every escape.'],
  ],
};

export const examples: Scene[] = [match, {
  title: ['借炮破局', 'Break through with a cannon'],
  cue: ['黑鼠能沿直线、斜线和马步方向进攻。白方先用哪枚棋子消除威胁？', 'The black mouse threatens several lines and knight paths. How can White remove it?'],
  white: { B11: 'K', D7: 'C', E7: 'P', C8: 'R', F8: 'R' }, black: { J2: 'K', J7: 'M' },
  players: { white: 4, black: 1, seed: 31 },
  finish: { zone: ['A2', 'L2'], ray: ['F1', 'K1'] },
  path: ['D7 J7', 'J2 K2', 'C8 C3', 'K2 L1', 'C3 C2', 'L1 K1', 'F8 F1'],
  notes: [
    ['白炮借紧邻的兵作炮架，跃到 J7 吃鼠。黑方只剩王。', 'The cannon jumps the pawn and captures on J7. Only the black king remains.'],
    ['黑王来到 K2。炮前没有炮架，暂时无法继续攻击。', 'The king reaches K2. The cannon needs a new screen to attack again.'],
    ['白车赶到 C3，截断黑王通往中腹的路线。', 'The rook cuts off the way back to the center on rank 3.'],
    ['黑王退入角落。白方先收紧封锁，再找将军机会。', 'The king retreats to the corner. White can tighten the net before checking.'],
    ['白车再上一步，第 2 行也被封住。', 'One step forward and the rook has sealed rank 2.'],
    ['黑王只能沿第 1 行走。另一辆车可以出手了。', 'The king can only move along rank 1. The second rook is ready.'],
    ['F1 的白车将死黑王。大炮打开局面，双车完成收官。', 'Mate on F1. The cannon opened the position and the two rooks finished it.'],
  ],
}, {
  title: ['老鼠连将', 'The mouse gives chase'],
  cue: ['一只老鼠能独自封住黑王吗？白王远在 F10。注意老鼠的直线、斜线和马步可以怎样接力。', 'Can a single mouse corner the black king? The white king is far away on F10. Watch the mouse combine lines, diagonals and knight jumps.'],
  white: { F10: 'K', B8: 'M' }, black: { H3: 'K' },
  players: { white: 4, black: 5, seed: 175 },
  finish: { zone: ['F1', 'H2'], ray: ['G3', 'G1'] },
  path: ['B8 H5', 'H3 G2', 'H5 F4', 'G2 G1', 'F4 G3'],
  notes: [
    ['从 B8 经 D7、F6 到 H5，连续三个同向马步。老鼠沿 H 列将军。', 'Three knight strides in one direction take the mouse via D7 and F6 to H5. Check along file H.'],
    ['黑王离开 H 列，退到 G2。它离底线只差一格。', 'The king leaves file H for G2. It is now one square from the edge.'],
    ['老鼠跳到 F4。这次它用马步将军，专门攻击 G2。', 'The mouse jumps to F4. Another knight jump threatens the king on G2.'],
    ['黑王退到 G1。想想怎样用一枚棋子同时看住黑王和周围五格。', 'The king retreats to G1. How can a single piece cover both the king and all five escapes?'],
    ['G3 的老鼠沿直线攻击 G1、G2，斜线守住 F2、H2，马步封住 F1、H1。将死。', 'From G3 the mouse covers G1 and G2 vertically, F2 and H2 diagonally, and F1 and H1 by knight jumps. Checkmate.'],
  ],
}];

export function setupScene(scene: Layout): GameState {
  const state = createInitialState();
  state.board.forEach(row => row.fill(null));
  for (const owner of ['white', 'black'] as const) {
    for (const [square, type] of Object.entries(scene[owner])) {
      const pos = parseCoord(square)!;
      state.board[pos.row][pos.col] = { owner, type };
    }
    state.rocketPos[owner] = findRocket(state.board, owner);
  }
  for (const [square, cell] of Object.entries(scene.items ?? {})) {
    const pos = parseCoord(square)!;
    state.board[pos.row][pos.col] = cell;
  }
  state.stateHashes = [computeStateHash(state)];
  return state;
}

export interface Frame {
  state: GameState;
  move?: Move;
}

export function replayScene(scene: Scene) {
  const frames: Frame[] = [{ state: setupScene(scene) }];
  for (const notation of scene.path) {
    const [from, to] = notation.split(' ').map(square => parseCoord(square)!);
    const previous = frames[frames.length - 1].state;
    if (previous.phase !== 'playing' || !getLegalMoves(previous, from).some(m => posEq(m.to, to))) {
      throw new Error('Invalid demonstration move ' + notation);
    }
    const move = { from, to };
    frames.push({ state: executeMove(previous, move), move });
  }
  return frames;
}
