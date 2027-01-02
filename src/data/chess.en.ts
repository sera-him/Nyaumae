// English mirror of ./chess — same structure, English text.
import type { ChessPiece } from './chess';
import { describeInitialBoard, measureInitialBoard } from './chessBoardText';

export const chessPiecesEn: ChessPiece[] = [
  { letter: 'K', name: 'King', move: '1 square in any of 8 directions', eat: '1 square in any of 8 directions', notes: 'Key piece — checkmate loses the game' },
  { letter: 'Q', name: 'Queen', move: 'Any number of squares orthogonally/diagonally', eat: 'Any number of squares orthogonally/diagonally', notes: 'May transform into an Ostrich O before moving' },
  { letter: 'R', name: 'Rook', move: 'Any number of squares orthogonally', eat: 'Any number of squares orthogonally' },
  { letter: 'B', name: 'Bishop', move: 'Any number of squares diagonally', eat: 'Any number of squares diagonally' },
  { letter: 'N', name: 'Knight', move: 'L-shape ("sun" step)', eat: 'L-shape ("sun" step)', notes: 'Can jump over pieces' },
  { letter: 'P', name: 'Pawn', move: 'Forward 1 square only; 2 squares on first move', eat: '1 square diagonally forward', notes: 'Promotes upon reaching the opponent\'s back rank' },
  { letter: 'T', name: 'Cat', move: 'Any square within a 5×5 range', eat: 'Can only eat the Mouse, never the Rabbit', notes: 'Cannot be blocked' },
  { letter: 'Y', name: 'Maine Coon', move: 'Any square within a 5×5 range', eat: 'Can only eat the Rabbit', notes: 'After moving, fires rays in 8 directions; the first enemy Mouse hit is frightened for 1 turn. Rabbits are never frightened' },
  { letter: 'M', name: 'Mouse', move: 'Any number of squares orthogonally/diagonally/L-shape', eat: 'Can capture', notes: 'Cannot jump over pieces; morphing cheese turns it into a Rabbit' },
  { letter: 'RB', name: 'Rabbit', move: 'Same as the Mouse', eat: 'Same as the Mouse', notes: 'Morphing cheese turns it back into a Mouse. Poison stacks and effects are identical to and inherited from the Mouse. Cats cannot eat it; Maine Coons can, but cannot frighten it' },
  { letter: 'E', name: 'Elephant', move: '1 square forward/left/right; 2 squares on first move', eat: '1 square diagonally forward', notes: 'Promotes upon reaching the opponent\'s back rank' },
  { letter: 'L', name: 'English', move: '1–2 squares orthogonally; the middle must be empty when moving 2', eat: 'Same as movement', notes: '*A piece entering the enemy English\'s cross 1–2 square exclusion zone is removed immediately (an English poisoned ≥4 is disabled)' },
  { letter: 'A', name: 'Antenna', move: '(r±2,c∓1), (r±2,c±1), (r,c±2); or 1 square in 8 directions', eat: 'Jump captures on (r±2,c∓1)/(r±2,c±1)/(r,c±2); no capture on 1-square moves', notes: 'Only after its own jump, may throw one adjacent piece to the opposite square; throwing is impossible if that square does not exist or is occupied, and the piece is never removed' },
  { letter: 'C', name: 'Cannon', move: 'Like a Rook, cannot jump', eat: 'Needs a "carriage" within its surrounding 4 squares and between cannon and target; eats the first piece beyond the carriage' },
  { letter: 'W', name: 'Witch', move: '1 square in 8 directions', eat: 'Cannot capture', notes: 'Can poison (place poison in 8 adjacent empty squares), self-destruct to summon 3 Skeletons, and craft cheese' },
  { letter: 'Z', name: 'Skeleton', move: '1 square forward/left/right', eat: 'Can capture', notes: 'Must promote to Anti-Witch upon reaching the opponent\'s back rank, including immediately when newly spawned there' },
  { letter: 'IW', name: 'Anti-Witch', move: '1 square in 8 directions', eat: 'Cannot capture', notes: 'Like the Witch, can poison, sacrifice, and craft cheese; self-destructs to summon 3 Anti-Skeletons' },
  { letter: 'IZ', name: 'Anti-Skeleton', move: '1 square forward/left/right', eat: 'Can capture', notes: 'Must promote to Witch upon reaching your own back rank, including immediately when newly spawned there' },
  { letter: 'J', name: 'Paladin', move: 'L-shape ("sun" step), can jump', eat: 'L-shape ("sun" step)', notes: 'After moving, clears poison in the adjacent 8 squares and enemy Skeletons/Anti-Skeletons, and enemy Witches/Anti-Witches in the adjacent 4 squares' },
  { letter: 'H', name: 'Whale', move: '1 square orthogonally', eat: '—', notes: 'Cannot move to the board edge; other pieces cannot move to the 8 squares around it; nothing created by self-destruction, deployment, poison, or cheese crafting may appear there either; after moving, removes all enemy pieces in range' },
  { letter: 'X', name: 'Rocket', move: 'Cannot move on its own', eat: '—', notes: 'Only obtainable by promotion; the King may move onto your own Rocket to fuse into an Astronaut U; if any piece eats a Rocket, the eater is removed along with it' },
  { letter: 'U', name: 'Astronaut', move: 'Any square within a 9×9 range', eat: 'Cannot capture', notes: 'Key piece; Astronaut + all non-key pieces can fuse into a Starship S' },
  { letter: 'S', name: 'Starship', move: 'Any square within a 9×9 range', eat: 'Cannot capture key pieces', notes: 'Each turn may add 1 non-key piece to an empty square in range; key piece' },
  { letter: 'O', name: 'Ostrich', move: 'Any number of squares orthogonally/diagonally', eat: 'Any number of squares orthogonally/diagonally', notes: 'Transformed from the Queen Q; cannot jump; cannot enter any enemy piece\'s attack range' },
  { letter: 'G', name: 'Catgirl', move: 'Jump to a free square in the surrounding 5×5 area', eat: 'Adjacent enemies or a Mouse in the 5×5 area', notes: 'King and Cat abilities through poison level 3. King moves only at 4–6. At 7, her side loses immediately. Key piece — checkmate loses the game. Exists only while you have an Ostrich O: once the Ostrich is gone she reverts to the King' },
];

export const chessBoardLayout = [
  ['x','x','x','r','c','t','q','k','t','m','c','r'],
  ['x','h','x','a','b','l','y','j','t','a','l','b'],
  ['x','x','x','w','e','n','p','e','p','n','e','w'],
  ['x','p','x','x','p','x','x','p','x','x','p','x'],
  ['x','x','x','x','x','x','x','x','x','x','x','x'],
  ['x','x','x','x','x','x','x','x','x','x','x','x'],
  ['x','x','x','x','x','x','x','x','x','x','x','x'],
  ['x','x','x','x','x','x','x','x','x','x','x','x'],
  ['x','P','x','x','P','x','x','P','x','x','P','x'],
  ['x','x','x','W','E','N','P','E','P','N','E','W'],
  ['x','H','x','A','B','L','Y','J','T','A','L','B'],
  ['x','x','x','R','C','T','Q','K','T','M','C','R'],
];

export const chessSpecialRulesEn = [
  {
    title: 'Promotion rules',
    content: 'Pawn promotion: upon reaching the opponent\'s back rank, may promote to Rook/Knight/Queen/Bishop/Bishop-teacher.\nElephant promotion: upon reaching the opponent\'s back rank, may promote to Rook/Knight/Cannon/Queen/Cat/Maine Coon/English/Antenna/Bishop-teacher/Mouse/Rocket/Ostrich/Elephant (not promoting keeps it an Elephant, and it may still promote later after moving sideways)/Paladin.\nSkeleton Z promotes immediately to Anti-Witch IW on the opponent\'s back rank; Anti-Skeleton IZ promotes immediately to Witch W on its own back rank. Newly self-destructed or deployed Z/IZ also promote immediately if their birth square already qualifies.',
  },
  {
    title: 'Catgirl rules',
    content: 'The Queen Q may transform into an Ostrich O before moving.\nOstrich O: any number of squares orthogonally/diagonally, can capture but cannot jump; cannot enter any enemy piece\'s attack range (the Cat has no attack range, so it doesn\'t matter).\nWhen you have an Ostrich, your King automatically becomes a Catgirl G (King + Cat). The Catgirl depends on the Ostrich: the moment the Ostrich disappears — captured, removed by poison, taken by the English exclusion zone, or cleared by the Whale — the Catgirl immediately reverts to the King; the moment an Ostrich appears (Queen transform, Elephant promotion, Starship deployment) the King immediately becomes the Catgirl. She retains Cat abilities at poison levels 1–3, moves only as a King at 4–6 and loses the game at 7.',
  },
  {
    title: 'Poison rules',
    content: 'Poison D: a neutral unit; any piece stepping on it removes the poison and gains 1 poison stack.\nPoison mark: -n (n = poison count). Different pieces get different restrictions when poisoned; color tier drops as poison deepens (white→gray→…).\nMouse M and Rabbit RB share exactly the same poison ladder. M↔RB transformation preserves every poison stack, including the rule for passing poison to a capturer.',
  },
  {
    title: 'Cheese rules',
    content: 'When a Mouse steps onto ordinary cheese:\nYellow cheese CY: Mouse loses 1 poison stack\nOrange cheese CO: Mouse loses 4 poison stacks\nBlue cheese CB: the opponent can control this Mouse next turn\nPurple cheese CP: Mouse gains 2 poison stacks\nBlack cheese CK: Mouse gains 8 poison stacks\nMorphing cheese CM: Mouse becomes Rabbit RB, and Rabbit becomes Mouse M again. Poison stacks are inherited unchanged, and Rabbit uses exactly the same poison ladder as Mouse. Any other piece—including a Rabbit on ordinary cheese—merely spoils the cheese with no other effect.\nA Witch must sacrifice one friendly Z/IZ in the surrounding 8 squares before crafting orange, black, or morphing cheese; crafting consumes one sacrifice charge.',
  },
  {
    title: 'Decipher rules',
    content: 'On any of your action turns, as long as your own Rocket lies within the movement range of at least two of your Antennas on the board, you may decipher (costs one action).\nSequence: the first action triggers deciphering; the opponent takes their second action normally, then immediately takes their fourth action; the decipherer executes their third action; normal order resumes afterward.\nLogic order: third action first, then fourth. If it cannot be satisfied, the game ends in a draw.',
  },
  {
    title: 'Record and board editing rules',
    content: 'Coordinates: columns A–L left to right, rows 1–12 top to bottom (A1 is Black\'s top-left corner). Piece codes: White uppercase, Black lowercase; D is poison; CY/CO/CB/CP/CK/CM are cheese.\nBoard editing (available at any time, costs no turn, undoable): 【INC L11 R】 places a white Rook on an empty square; 【DEC C4 C】 removes the white Cannon on C4; 【CLR】 clears the board; 【STK L11 2】 sets poison stacks; 【SWP L11 C4】 swaps two squares; 【TURN W】 sets the side to move.\nGame actions are recorded automatically: 【MOV】【CAP】 move/capture (append the promotion code); 【TRF sq O】 Queen to Ostrich, 【TRF sq Q】 Ostrich back to Queen, 【TRF sq S】 Astronaut assembles into Starship; 【PSN】 poison, 【CHS】 craft cheese, 【SAC】 sacrifice, 【BOM】 Witch self-destruct; 【THR antenna from to】 Antenna throw; 【DEP starship target piece】 Starship deployment; 【CRY W】 start deciphering.\nA whole record can be pasted back and replayed from the initial position in order; replay stops at the first illegal command.',
  },
];

// Starting position as searchable text — same generator as the Chinese side,
// driven by this file's own chessBoardLayout (data/chessBoardText.ts).
export const chessInitialPositionTextEn: string = (() => {
  const rows = describeInitialBoard(chessBoardLayout, chessPiecesEn, {
    emptyRow: 'empty row',
    rowPrefix: (row) => `Row ${row}: `,
    squareSeparator: ', ',
    square: ({ side, name, column, row }) => `${column}${row} ${side === 'white' ? 'White' : 'Black'} ${name}`,
  });
  const occupancy = measureInitialBoard(chessBoardLayout);
  const counts = occupancy.perSideCounts;
  const material = counts
    ? chessPiecesEn
        .map((piece) => ({ name: piece.name, count: counts.get(piece.letter.toUpperCase()) ?? 0 }))
        .filter((entry) => entry.count > 0)
        .map((entry) => `${entry.name} ${entry.count}`)
        .join(', ')
    : '';
  const total = occupancy.whiteCount + occupancy.blackCount;
  const sideCounts = occupancy.whiteCount === occupancy.blackCount
    ? `${occupancy.whiteCount} pieces per side (${total} in total)`
    : `${occupancy.whiteCount} White and ${occupancy.blackCount} Black pieces (${total} in total)`;
  const lines = [
    'Initial position Starting position Initial setup Opening setup Starting board Opening position Standard opening Startboard',
    `Compound Chess 12×12 starting position: Black occupies rows ${occupancy.blackRows[0]}–${occupancy.blackRows[1]} at the top, White rows ${occupancy.whiteRows[0]}–${occupancy.whiteRows[1]} at the bottom, and the rows in between are empty; ${sideCounts}; White moves first.`,
    'Coordinates: columns A–L left to right, rows 1–12 top to bottom; A1 is Black\'s top-left corner and L12 White\'s bottom-right corner. Piece codes: White uppercase, Black lowercase.',
    ...rows,
  ];
  if (material) lines.push(`Starting material per side: ${material}`);
  lines.push('Pieces not on the starting board: Ostrich O, Catgirl G, Rocket X, Astronaut U, Starship S, Anti-Witch IW, Anti-Skeleton IZ — they only appear through transformation, promotion, deployment or self-destruction.');
  return lines.join('\n');
})();
