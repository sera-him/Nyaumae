// ============================================================
// 复合象棋 — 26种棋子走法生成（走子/吃子逻辑分离）
// ============================================================

import type { Board, Position, Player, Piece, PieceType } from './types';
import {
  BOARD_SIZE, CANNOT_CAPTURE, CRITICAL_PIECES, IMMOBILE_PIECES,
} from './types';
import {
  inBounds, getPiece, isEmptyOrExtra, isEmpty,
  forwardDir,
} from './board';

/** 分离后的走子/吃子结果 */
interface SeparatedMoves {
  moves: Position[];
  captures: Position[];
}

// ---- 方向向量 ----
const STRAIGHT_DIRS = [[-1,0],[1,0],[0,-1],[0,1]];
const DIAGONAL_DIRS = [[-1,-1],[-1,1],[1,-1],[1,1]];
const ALL_8_DIRS = [...STRAIGHT_DIRS, ...DIAGONAL_DIRS];
const KNIGHT_MOVES = [
  [-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1],
];

// ---- 工具 ----

/** 检查位置是否有可吃的敌方棋子 */
function canEatAt(board: Board, pos: Position, player: Player, eaterType: PieceType): boolean {
  const target = getPiece(board, pos);
  if (!target) return false;
  if (target.owner === player) return false;
  // 缅因猫只能吃兔子；猫仍只能吃老鼠，不能吃兔子。
  if (eaterType === 'Y') return target.type === 'RB';
  if (CANNOT_CAPTURE.includes(eaterType)) return false;
  if (eaterType === 'T' && target.type !== 'M') return false;
  if (eaterType === 'S' && CRITICAL_PIECES.includes(target.type)) return false;
  return true;
}

/** 沿方向滑动，返回分离的走子和吃子 */
function slideMovesSep(
  board: Board, pos: Position, player: Player, pieceType: PieceType,
  dirs: number[][], maxSteps: number = Infinity,
): SeparatedMoves {
  const moves: Position[] = [];
  const captures: Position[] = [];

  for (const [dr, dc] of dirs) {
    for (let i = 1; i <= maxSteps; i++) {
      const to = { row: pos.row + dr * i, col: pos.col + dc * i };
      if (!inBounds(to)) break;
      const target = getPiece(board, to);
      if (target) {
        if (target.owner !== player) {
          // 猫只能吃老鼠
          if (pieceType === 'T' && target.type !== 'M') break;
          // 星舰不能吃关键棋子（K/G/U/S）
          if (pieceType === 'S' && CRITICAL_PIECES.includes(target.type)) break;
          if (!CANNOT_CAPTURE.includes(pieceType)) {
            captures.push(to);
          }
        }
        break;
      }
      moves.push(to); // 空格可走
    }
  }
  return { moves, captures };
}

// ---- 各棋子走法 ----

/** K — 王：8方向各1格，可移动到己方火箭上合成太空人 */
function kingMovesSep(board: Board, pos: Position, player: Player): SeparatedMoves {
  const moves: Position[] = [];
  const captures: Position[] = [];
  for (const [dr, dc] of ALL_8_DIRS) {
    const to = { row: pos.row + dr, col: pos.col + dc };
    if (!inBounds(to)) continue;
    const target = getPiece(board, to);
    if (!target) {
      moves.push(to);
    } else if (target.owner !== player) {
      captures.push(to);
    } else if (target.type === 'X') {
      // 王可以"吃"己方火箭合成太空人
      captures.push(to);
    }
  }
  return { moves, captures };
}

/** Q — 后：直线/斜线任意格 */
function queenMovesSep(board: Board, pos: Position, player: Player): SeparatedMoves {
  return slideMovesSep(board, pos, player, 'Q', ALL_8_DIRS);
}

/** R — 车：横竖任意格 */
function rookMovesSep(board: Board, pos: Position, player: Player): SeparatedMoves {
  return slideMovesSep(board, pos, player, 'R', STRAIGHT_DIRS);
}

/** B — 教：斜线任意格 */
function bishopMovesSep(board: Board, pos: Position, player: Player): SeparatedMoves {
  return slideMovesSep(board, pos, player, 'B', DIAGONAL_DIRS);
}

/** N — 马：走"日"，可跳子 */
function knightMovesSep(board: Board, pos: Position, player: Player): SeparatedMoves {
  const moves: Position[] = [];
  const captures: Position[] = [];
  for (const [dr, dc] of KNIGHT_MOVES) {
    const to = { row: pos.row + dr, col: pos.col + dc };
    if (!inBounds(to)) continue;
    const target = getPiece(board, to);
    if (!target) {
      moves.push(to);
    } else if (target.owner !== player) {
      captures.push(to);
    }
  }
  return { moves, captures };
}

/** P — 兵：前进1格（初始可2格），斜前吃子 */
function pawnMovesSep(board: Board, pos: Position, player: Player): SeparatedMoves {
  const moves: Position[] = [];
  const captures: Position[] = [];
  const fwd = forwardDir(player);
  const startRows = player === 'white' ? [8, 9] : [2, 3]; // 白方兵在Row 8-9, 黑方兵在Row 2-3

  // 前进1格
  const fwd1 = { row: pos.row + fwd, col: pos.col };
  if (inBounds(fwd1) && isEmptyOrExtra(board, fwd1)) {
    moves.push(fwd1);
    // 前进2格（仅初始行）
    if (startRows.includes(pos.row)) {
      const fwd2 = { row: pos.row + fwd * 2, col: pos.col };
      if (isEmptyOrExtra(board, fwd2)) {
        moves.push(fwd2);
      }
    }
  }

  // 斜前吃子
  for (const dc of [-1, 1]) {
    const cap = { row: pos.row + fwd, col: pos.col + dc };
    if (!inBounds(cap)) continue;
    if (canEatAt(board, cap, player, 'P')) {
      captures.push(cap);
    }
  }

  return { moves, captures };
}

/** E — 象：前/左/右各1格，初始可2格，斜前吃子 */
function elephantMovesSep(board: Board, pos: Position, player: Player): SeparatedMoves {
  const moves: Position[] = [];
  const captures: Position[] = [];
  const fwd = forwardDir(player);
  const startRow = player === 'white' ? 9 : 2; // 白方象在Row 9, 黑方象在Row 2

  // 移动方向：前、左、右
  const moveDirs: [number, number][] = [[fwd, 0], [0, -1], [0, 1]];

  for (const [dr, dc] of moveDirs) {
    const to1 = { row: pos.row + dr, col: pos.col + dc };
    if (inBounds(to1) && isEmptyOrExtra(board, to1)) {
      moves.push(to1);
      // 初始可走2格
      if (pos.row === startRow) {
        const to2 = { row: pos.row + dr * 2, col: pos.col + dc * 2 };
        if (inBounds(to2) && isEmptyOrExtra(board, to2)) {
          moves.push(to2);
        }
      }
    }
  }

  // 斜前吃子（同兵）
  for (const dc of [-1, 1]) {
    const cap = { row: pos.row + fwd, col: pos.col + dc };
    if (!inBounds(cap)) continue;
    if (canEatAt(board, cap, player, 'E')) {
      captures.push(cap);
    }
  }

  return { moves, captures };
}

/** T — 猫：5×5 范围任意走（即切比雪夫距离 ≤2），仅吃老鼠，不可阻挡 */
function tigerMovesSep(board: Board, pos: Position, player: Player): SeparatedMoves {
  const moves: Position[] = [];
  const captures: Position[] = [];
  for (let dr = -2; dr <= 2; dr++) {
    for (let dc = -2; dc <= 2; dc++) {
      if (dr === 0 && dc === 0) continue;
      const to = { row: pos.row + dr, col: pos.col + dc };
      if (!inBounds(to)) continue;
      const target = getPiece(board, to);
      if (!target) {
        moves.push(to);
      } else if (target.owner !== player && target.type === 'M') {
        captures.push(to); // 猫只能吃老鼠
      }
    }
  }
  return { moves, captures };
}

/** Y — 缅因猫：5×5 范围任意走，只能吃兔子 */
function maineCoonMovesSep(board: Board, pos: Position, player: Player): SeparatedMoves {
  const moves: Position[] = [];
  const captures: Position[] = [];
  for (let dr = -2; dr <= 2; dr++) {
    for (let dc = -2; dc <= 2; dc++) {
      if (dr === 0 && dc === 0) continue;
      const to = { row: pos.row + dr, col: pos.col + dc };
      if (!inBounds(to)) continue;
      const target = getPiece(board, to);
      if (!target) {
        moves.push(to);
      } else if (target.owner !== player && target.type === 'RB') {
        captures.push(to);
      }
    }
  }
  return { moves, captures };
}

/** M — 老鼠：直线/斜线/马步任意格，不可越子 */
function mouseMovesSep(
  board: Board, pos: Position, player: Player,
  poisonCount: number,
): SeparatedMoves {
  const moves: Position[] = [];
  const captures: Position[] = [];

  // 面板老鼠阶梯：1层马步只能走一个日字；2层斜线≤2、直线≤2；3层斜线≤1、直线≤1；
  // 4层无法马步、无法斜线；5层无法移动；6层不可吃子；7层失去被吃后继承毒；8层被移除。
  // 马步：4 层起禁用；1～3 层只能走一个日字（8 个方向任选其一，只走 1 步）
  if (poisonCount < 4) {
    const maxKnightSteps = poisonCount >= 1 ? 1 : BOARD_SIZE;
    for (const [dr, dc] of KNIGHT_MOVES) {
      for (let i = 1; i <= maxKnightSteps; i++) {
        const to = { row: pos.row + dr * i, col: pos.col + dc * i };
        if (!inBounds(to)) break;
        const target = getPiece(board, to);
        if (target) {
          if (target.owner !== player) captures.push(to);
          break;
        }
        moves.push(to);
      }
    }
  }

  // 斜线：4 层起禁用；2 层≤2，3 层≤1
  if (poisonCount < 4) {
    const maxDiag = poisonCount >= 3 ? 1 : poisonCount >= 2 ? 2 : Infinity;
    for (const [dr, dc] of DIAGONAL_DIRS) {
      for (let i = 1; i <= (maxDiag === Infinity ? BOARD_SIZE : maxDiag); i++) {
        const to = { row: pos.row + dr * i, col: pos.col + dc * i };
        if (!inBounds(to)) break;
        const target = getPiece(board, to);
        if (target) {
          if (target.owner !== player) captures.push(to);
          break;
        }
        moves.push(to);
      }
    }
  }

  // 直线：5 层起禁用；2 层≤2，3 层≤1（4 层仍保留直线 1 格）
  if (poisonCount < 5) {
    const maxStraight = poisonCount >= 3 ? 1 : poisonCount >= 2 ? 2 : Infinity;
    for (const [dr, dc] of STRAIGHT_DIRS) {
      for (let i = 1; i <= (maxStraight === Infinity ? BOARD_SIZE : maxStraight); i++) {
        const to = { row: pos.row + dr * i, col: pos.col + dc * i };
        if (!inBounds(to)) break;
        const target = getPiece(board, to);
        if (target) {
          if (target.owner !== player) captures.push(to);
          break;
        }
        moves.push(to);
      }
    }
  }

  // 6 层起不可吃子
  if (poisonCount >= 6) captures.length = 0;

  return { moves, captures };
}

/** L — 英语：上下左右1-2格，走2格中间需空 */
function englishMovesSep(board: Board, pos: Position, player: Player): SeparatedMoves {
  const moves: Position[] = [];
  const captures: Position[] = [];
  for (const [dr, dc] of STRAIGHT_DIRS) {
    // 1格
    const to1 = { row: pos.row + dr, col: pos.col + dc };
    if (inBounds(to1)) {
      const target = getPiece(board, to1);
      if (!target) {
        moves.push(to1);
      } else if (target.owner !== player) {
        captures.push(to1);
      }
    }
    // 2格
    const mid = { row: pos.row + dr, col: pos.col + dc };
    const to2 = { row: pos.row + dr * 2, col: pos.col + dc * 2 };
    if (inBounds(to2) && isEmptyOrExtra(board, mid)) {
      const target = getPiece(board, to2);
      if (!target) {
        moves.push(to2);
      } else if (target.owner !== player) {
        captures.push(to2);
      }
    }
  }
  return { moves, captures };
}

/** A — 天线：(r±2,c∓1)/(r±2,c±1)/(r,c±2) + 8方向1格 */
function antennaMovesSep(board: Board, pos: Position, player: Player): SeparatedMoves {
  const moves: Position[] = [];
  const captures: Position[] = [];

  // 跳跃走法（可以吃子）
  const allJumps: [number, number][] = [
    [2,-1],[2,1],[-2,-1],[-2,1],
    [0,2],[0,-2],
  ];
  for (const [dr, dc] of allJumps) {
    const to = { row: pos.row + dr, col: pos.col + dc };
    if (!inBounds(to)) continue;
    const target = getPiece(board, to);
    if (!target) {
      moves.push(to);
    } else if (target.owner !== player) {
      captures.push(to);
    }
  }

  // 8方向1格（不可吃子，仅走空格/毒格）
  for (const [dr, dc] of ALL_8_DIRS) {
    const to = { row: pos.row + dr, col: pos.col + dc };
    if (!inBounds(to)) continue;
    if (isEmptyOrExtra(board, to)) moves.push(to);
  }

  return { moves, captures };
}

/** C — 大炮：走法同车不可越子，吃子需炮架 */
function cannonMovesSep(board: Board, pos: Position, player: Player): SeparatedMoves {
  const moves: Position[] = [];
  const captures: Position[] = [];

  for (const [dr, dc] of STRAIGHT_DIRS) {
    // 走法：同车不可越子（可踏毒药/奶酪等额外格）
    for (let i = 1; i < BOARD_SIZE; i++) {
      const to = { row: pos.row + dr * i, col: pos.col + dc * i };
      if (!inBounds(to)) break;
      if (!isEmptyOrExtra(board, to)) break; // 可走过毒药/奶酪格
      moves.push(to);
    }

    // 吃子：炮架必须位于自身相邻的 4 格（上下左右）且在炮与目标之间；
    // 跳过炮架后遇到的第一个敌方棋子可被吃
    let foundMount = false;
    for (let i = 1; i < BOARD_SIZE; i++) {
      const to = { row: pos.row + dr * i, col: pos.col + dc * i };
      if (!inBounds(to)) break;
      const target = getPiece(board, to);
      if (target && !foundMount) {
        // 炮架必须在相邻 4 格；更远的第一个棋子不能当炮架
        if (i !== 1) break;
        foundMount = true;
        continue;
      }
      if (foundMount) {
        if (target) {
          if (target.owner !== player) {
            captures.push(to);
          }
          break; // 遇到第二个棋子后停止
        }
      }
    }
  }

  return { moves, captures };
}

/** W — 女巫：8方向1格，不可吃子 */
function witchMovesSep(board: Board, pos: Position): SeparatedMoves {
  const moves: Position[] = [];
  for (const [dr, dc] of ALL_8_DIRS) {
    const to = { row: pos.row + dr, col: pos.col + dc };
    if (!inBounds(to)) continue;
    if (isEmptyOrExtra(board, to)) {
      moves.push(to);
    }
  }
  return { moves, captures: [] };
}

/** Z — 骷髅兵：前/左/右各1格（前为己方前进方向） */
function skeletonMovesSep(board: Board, pos: Position, player: Player): SeparatedMoves {
  const moves: Position[] = [];
  const captures: Position[] = [];
  const fwd = forwardDir(player);
  const dirs: [number, number][] = [[fwd, 0], [0, -1], [0, 1]];
  for (const [dr, dc] of dirs) {
    const to = { row: pos.row + dr, col: pos.col + dc };
    if (!inBounds(to)) continue;
    const target = getPiece(board, to);
    if (!target) {
      moves.push(to);
    } else if (target.owner !== player) {
      captures.push(to);
    }
  }
  return { moves, captures };
}

/** IW — 反女巫：8方向1格，不可吃子 */
function antiWitchMovesSep(board: Board, pos: Position): SeparatedMoves {
  return witchMovesSep(board, pos);
}

/** IZ — 反骷髅兵：前/左/右各1格（前为反向，朝己方底线） */
function antiSkeletonMovesSep(board: Board, pos: Position, player: Player): SeparatedMoves {
  const moves: Position[] = [];
  const captures: Position[] = [];
  const fwd = -forwardDir(player);
  const dirs: [number, number][] = [[fwd, 0], [0, -1], [0, 1]];
  for (const [dr, dc] of dirs) {
    const to = { row: pos.row + dr, col: pos.col + dc };
    if (!inBounds(to)) continue;
    const target = getPiece(board, to);
    if (!target) {
      moves.push(to);
    } else if (target.owner !== player) {
      captures.push(to);
    }
  }
  return { moves, captures };
}

/** J — 圣骑士：走"日"，可跳子 */
function paladinMovesSep(board: Board, pos: Position, player: Player): SeparatedMoves {
  return knightMovesSep(board, pos, player);
}

/** H — 巨鲸：上下左右1格，不可到棋盘边缘
 *  巨鲸本质上是3×3大棋子（表现1×1），移动前检查3个前缘格子：
 *  如有己方棋子则不可走；否则可走，移动后前缘3格中的敌方棋子被清除。
 */
function whaleMovesSep(board: Board, pos: Position, player: Player): SeparatedMoves {
  const moves: Position[] = [];
  const captures: Position[] = [];
  for (const [dr, dc] of STRAIGHT_DIRS) {
    const to = { row: pos.row + dr, col: pos.col + dc };
    if (!inBounds(to)) continue;
    // 不可到棋盘边缘
    if (to.row === 0 || to.row === BOARD_SIZE - 1 || to.col === 0 || to.col === BOARD_SIZE - 1) continue;

    // 目标格有己方棋子 → 不可走
    const target = getPiece(board, to);
    if (target && target.owner === player) continue;

    // 检查3个前缘格子是否有己方棋子
    let hasFriendlyLeading = false;
    let leadingCells: Position[] = [];
    if (dr === -1) { // 上
      leadingCells = [
        { row: to.row - 1, col: to.col - 1 },
        { row: to.row - 1, col: to.col },
        { row: to.row - 1, col: to.col + 1 },
      ];
    } else if (dr === 1) { // 下
      leadingCells = [
        { row: to.row + 1, col: to.col - 1 },
        { row: to.row + 1, col: to.col },
        { row: to.row + 1, col: to.col + 1 },
      ];
    } else if (dc === -1) { // 左
      leadingCells = [
        { row: to.row - 1, col: to.col - 1 },
        { row: to.row, col: to.col - 1 },
        { row: to.row + 1, col: to.col - 1 },
      ];
    } else { // 右
      leadingCells = [
        { row: to.row - 1, col: to.col + 1 },
        { row: to.row, col: to.col + 1 },
        { row: to.row + 1, col: to.col + 1 },
      ];
    }
    for (const lc of leadingCells) {
      if (inBounds(lc)) {
        const lp = getPiece(board, lc);
        if (lp && lp.owner === player) {
          hasFriendlyLeading = true;
          break;
        }
      }
    }
    if (hasFriendlyLeading) continue;

    if (!target) {
      moves.push(to);
    } else {
      captures.push(to);
    }
  }
  return { moves, captures };
}

/** X — 火箭：不可主动移动 */
function rocketMovesSep(): SeparatedMoves {
  // 火箭（X）不可移动。IMMOBILE_PIECES 表声明的正是这批棋子，getRawMoves
  // 会在分发前按表短路，这里保留空实现以维持 25 种棋子的分发结构完整。
  return { moves: [], captures: [] };
}

/** U — 太空人：9×9范围任意走（切比雪夫距离≤4），不可吃子 */
function spacemanMovesSep(board: Board, pos: Position): SeparatedMoves {
  const moves: Position[] = [];
  for (let dr = -4; dr <= 4; dr++) {
    for (let dc = -4; dc <= 4; dc++) {
      if (dr === 0 && dc === 0) continue;
      const to = { row: pos.row + dr, col: pos.col + dc };
      if (!inBounds(to)) continue;
      if (isEmptyOrExtra(board, to)) {
        moves.push(to);
      }
    }
  }
  return { moves, captures: [] };
}

/** S — 星舰：9×9范围任意走，不可吃关键棋子 */
function starshipMovesSep(board: Board, pos: Position, player: Player): SeparatedMoves {
  const moves: Position[] = [];
  const captures: Position[] = [];
  for (let dr = -4; dr <= 4; dr++) {
    for (let dc = -4; dc <= 4; dc++) {
      if (dr === 0 && dc === 0) continue;
      const to = { row: pos.row + dr, col: pos.col + dc };
      if (!inBounds(to)) continue;
      const target = getPiece(board, to);
      if (!target) {
        moves.push(to);
      } else if (target.owner !== player) {
        if (!CRITICAL_PIECES.includes(target.type)) {
          captures.push(to);
        }
      }
    }
  }
  return { moves, captures };
}

/** O — 鸵鸟：直线/斜线任意格，可吃子，不可越子，不可入敌方攻击范围 */
function ostrichMovesSep(board: Board, pos: Position, player: Player): SeparatedMoves {
  return slideMovesSep(board, pos, player, 'O', ALL_8_DIRS);
}

/** G — 猫娘：王 + 猫。0–3 层毒时同时拥有 8 方向 1 格和猫的 5×5 走法；
 *  中毒 4 层起失去猫能力，只能像王走 8 方向 1 格。 */
function catgirlMovesSep(
  board: Board, pos: Position, player: Player, poisonCount: number,
): SeparatedMoves {
  const king = kingMovesSep(board, pos, player);
  if (poisonCount >= 4) return king;

  const cat = tigerMovesSep(board, pos, player);
  const moves: Position[] = [];
  const captures: Position[] = [];
  const seen = new Set<string>();
  for (const [isCapture, list] of [[false, king.moves], [true, king.captures], [false, cat.moves], [true, cat.captures]] as const) {
    for (const to of list) {
      const key = `${isCapture ? 'c' : 'm'}:${to.row},${to.col}`;
      if (seen.has(key)) continue;
      seen.add(key);
      (isCapture ? captures : moves).push(to);
    }
  }
  return { moves, captures };
}

// ---- 工具：中毒移动限制过滤 ----

/** 教(B)中毒1级+：走"田"字（斜线2格）+蹩腿检查 */
function bishopFieldMovesSep(board: Board, pos: Position, player: Player): SeparatedMoves {
  const moves: Position[] = [];
  const captures: Position[] = [];
  const fieldDirs: [number, number][] = [[-2,-2],[-2,2],[2,-2],[2,2]];
  for (const [dr, dc] of fieldDirs) {
    const to = { row: pos.row + dr, col: pos.col + dc };
    if (!inBounds(to)) continue;
    // 蹩腿检查：中点必须为空
    const eye = { row: pos.row + dr / 2, col: pos.col + dc / 2 };
    if (!isEmpty(board, eye)) continue;
    const target = getPiece(board, to);
    if (!target) {
      moves.push(to);
    } else if (target.owner !== player) {
      captures.push(to);
    }
  }
  return { moves, captures };
}

/** 根据中毒次数过滤走法（所有非免疫棋子） */
function filterMovesByPoison(
  board: Board,
  pos: Position,
  piece: Piece,
  poisonCount: number,
  merged: { to: Position; isCapture: boolean }[],
): { to: Position; isCapture: boolean }[] {
  const { type, owner: player } = piece;
  if (poisonCount <= 0) return merged;

  const midline = BOARD_SIZE / 2; // 行<6=黑方半场(顶), 行>=6=白方半场(底)

  switch (type) {
    case 'P':
    case 'E':
    case 'Z':
    case 'IZ': {
      // 中毒≥1：不可吃子
      if (poisonCount >= 1) return merged.filter(m => !m.isCapture);
      break;
    }
    case 'N': {
      // 中毒≥1：加"蹩腿"（马腿位置有棋子则不能跳）
      if (poisonCount >= 1) {
        return merged.filter(m => {
          const dr = m.to.row - pos.row;
          const dc = m.to.col - pos.col;
          // 蹩腿位置：长腿方向的前一格
          const blockDr = Math.abs(dr) === 2 ? Math.sign(dr) : 0;
          const blockDc = Math.abs(dc) === 2 ? Math.sign(dc) : 0;
          const block = { row: pos.row + blockDr, col: pos.col + blockDc };
          return isEmpty(board, block);
        });
      }
      // 中毒≥2：被移除（在 isPoisonedRemoved 中处理，这里留空）
      break;
    }
    case 'B': {
      // 中毒≥1：走"田"字有蹩腿（完全替换走法）
      if (poisonCount >= 1) {
        const field = bishopFieldMovesSep(board, pos, player);
        let fieldMerged = mergeSep(field);
        // 中毒≥2：不可过中线
        if (poisonCount >= 2) {
          fieldMerged = fieldMerged.filter(m => {
            if (player === 'white') return m.to.row >= midline;
            else return m.to.row < midline;
          });
        }
        return fieldMerged;
      }
      break;
    }
    case 'R': {
      const maxSteps = poisonCount >= 2 ? 1 : 2;
      return merged.filter(m => {
        // 面板第 3 层：横竖最多 1 格且不可吃子
        if (poisonCount >= 3 && m.isCapture) return false;
        const dr = Math.abs(m.to.row - pos.row);
        const dc = Math.abs(m.to.col - pos.col);
        // 横竖移动
        if (dr === 0) return dc <= maxSteps;
        if (dc === 0) return dr <= maxSteps;
        return false; // 非直线不可能（R只有横竖走法）
      });
    }
    case 'T': {
      // 面板：猫中毒 4–6 层「不能捕鼠」，≥4 层禁止一切吃子
      if (poisonCount >= 4) return merged.filter(m => !m.isCapture);
      break;
    }
    case 'Q':
    case 'O': {
      if (poisonCount >= 3) {
        // 仅4方向最多1格
        return merged.filter(m => {
          const dr = Math.abs(m.to.row - pos.row);
          const dc = Math.abs(m.to.col - pos.col);
          return ((dr === 0 && dc === 1) || (dc === 0 && dr === 1));
        });
      }
      const maxDist = poisonCount >= 2 ? 1 : 2;
      return merged.filter(m => {
        const dr = Math.abs(m.to.row - pos.row);
        const dc = Math.abs(m.to.col - pos.col);
        return Math.max(dr, dc) <= maxDist;
      });
    }
    case 'C': {
      // 面板：1 层直线最多移动 1 格（攻击范围不变）；2–3 层不能移动，只能当炮架攻击；
      // 第 4 层被移除（在 isPoisonedRemoved 中处理）。吃子（炮架攻击）各档均保留。
      if (poisonCount >= 2) {
        return merged.filter(m => m.isCapture);
      }
      if (poisonCount === 1) {
        return merged.filter(m => {
          if (m.isCapture) return true;
          const dr = Math.abs(m.to.row - pos.row);
          const dc = Math.abs(m.to.col - pos.col);
          return Math.max(dr, dc) <= 1;
        });
      }
      break;
    }
  }
  return merged;
}

// ---- 工具：合并走子和吃子为统一格式 ----

function mergeSep(sep: SeparatedMoves): { to: Position; isCapture: boolean }[] {
  const result: { to: Position; isCapture: boolean }[] = [];
  for (const to of sep.moves) result.push({ to, isCapture: false });
  for (const to of sep.captures) result.push({ to, isCapture: true });
  return result;
}

// ---- 主分发函数 ----

function generateSeparated(board: Board, pos: Position, piece: Piece, poisonCount: number): SeparatedMoves {
  const { type, owner: player } = piece;

  // 不可移动的棋子（火箭 X）在此按表短路。
  // IMMOBILE_PIECES 此前只有定义、无人引用，「X 不能动」这条规则实际只靠
  // rocketMovesSep() 返回空数组隐式成立——表与实现可以各走各的。
  if (IMMOBILE_PIECES.includes(type)) return { moves: [], captures: [] };

  let sep: SeparatedMoves = { moves: [], captures: [] };

  switch (type) {
    case 'K': sep = kingMovesSep(board, pos, player); break;
    case 'Q': sep = queenMovesSep(board, pos, player); break;
    case 'R': sep = rookMovesSep(board, pos, player); break;
    case 'B': sep = bishopMovesSep(board, pos, player); break;
    case 'N': sep = knightMovesSep(board, pos, player); break;
    case 'P': sep = pawnMovesSep(board, pos, player); break;
    case 'T': sep = tigerMovesSep(board, pos, player); break;
    case 'Y': sep = maineCoonMovesSep(board, pos, player); break;
    case 'M':
    case 'RB': sep = mouseMovesSep(board, pos, player, poisonCount); break;
    case 'E': sep = elephantMovesSep(board, pos, player); break;
    case 'L': sep = englishMovesSep(board, pos, player); break;
    case 'A': sep = antennaMovesSep(board, pos, player); break;
    case 'C': sep = cannonMovesSep(board, pos, player); break;
    case 'W': sep = witchMovesSep(board, pos); break;
    case 'Z': sep = skeletonMovesSep(board, pos, player); break;
    case 'IW': sep = antiWitchMovesSep(board, pos); break;
    case 'IZ': sep = antiSkeletonMovesSep(board, pos, player); break;
    case 'J': sep = paladinMovesSep(board, pos, player); break;
    case 'H': sep = whaleMovesSep(board, pos, player); break;
    case 'X': sep = rocketMovesSep(); break;
    case 'U': sep = spacemanMovesSep(board, pos); break;
    case 'S': sep = starshipMovesSep(board, pos, player); break;
    case 'O': sep = ostrichMovesSep(board, pos, player); break;
    case 'G': sep = catgirlMovesSep(board, pos, player, poisonCount); break;
  }

  return sep;
}

/** 获取棋子的原始走法（含走子和吃子，用 isCapture 区分） */
export function getRawMoves(
  board: Board,
  pos: Position,
  piece: Piece,
  poisonCount: number = 0,
): { to: Position; isCapture: boolean }[] {
  const sep = generateSeparated(board, pos, piece, poisonCount);
  return filterMovesByPoison(board, pos, piece, poisonCount, mergeSep(sep));
}

/**
 * 获取某棋子的所有走子位置（不含吃子）
 *
 * 这两个函数此前各自维护一份与 getRawMoves 平行的 switch，与真实生成器
 * 逐条重复，且绕过了 filterMovesByPoison——也就是说：一旦有人调用它们，
 * 中毒的 Q/R/B/N 会拿到完整射程，规则直接被绕过。24 种棋子的分支还各自
 * 写着 `case 'X': return []` 之类的字面量，与规则表脱钩。
 *
 * 无毒时可直接使用同一分发器分开的走法和吃法。带毒仍须经过完整的中毒过滤。
 * 保留导出是为了不破坏潜在的外部引用，同时让它们重新与真实规则一致。
 */
export function getMoves(
  board: Board,
  pos: Position,
  piece: Piece,
  poisonCount: number = 0,
): Position[] {
  if (!poisonCount) return generateSeparated(board, pos, piece, poisonCount).moves;
  return getRawMoves(board, pos, piece, poisonCount)
    .filter(m => !m.isCapture)
    .map(m => m.to);
}

/**
 * 获取某棋子的所有吃子位置
 */
export function getCaptures(
  board: Board,
  pos: Position,
  piece: Piece,
  poisonCount: number = 0,
): Position[] {
  if (!poisonCount) return generateSeparated(board, pos, piece, poisonCount).captures;
  return getRawMoves(board, pos, piece, poisonCount)
    .filter(m => m.isCapture)
    .map(m => m.to);
}
