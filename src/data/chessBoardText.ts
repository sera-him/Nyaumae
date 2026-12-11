// ============================================================
// 复合象棋初始局面 → 可搜索文本
// ============================================================
// 初始局面本身是一张字母矩阵（chessBoardLayout），全文搜索与词频统计都
// 读不到它：「初始局面」「开局摆法」「K12」这类查询一条也命中不了。
// 这里把矩阵渲染成「坐标 + 阵营 + 棋子名」的逐行文本，由 chess.ts /
// chess.en.ts 各自生成中文版与英文版，再登记进 fullSearchIndex。
//
// 唯一数据源仍是 chessBoardLayout，不另抄一份摆法：布局改了，文本跟着变。

export const CHESS_COLUMN_LETTERS = 'ABCDEFGHIJKL';

export interface BoardTextPiece {
  letter: string;
  name: string;
}

export interface BoardTextLang {
  /** 整行没有棋子时的说明 */
  emptyRow: string;
  /** 1-based 行号 → 行前缀，如 row => `第 ${row} 行：` */
  rowPrefix: (row: number) => string;
  /** 同一行内的格子分隔 */
  squareSeparator: string;
  /** 单格文本，如「D1 黑车」/「D1 Black Rook」 */
  square: (piece: { side: 'white' | 'black'; name: string; column: string; row: number }) => string;
}

function normalizeLayout(layout: readonly (readonly string[])[]): string[][] {
  return layout.map((row) => [...row]);
}

/** 逐行渲染初始局面，返回与棋盘行数等长的文本行。 */
export function describeInitialBoard(
  layout: readonly (readonly string[])[],
  pieces: readonly BoardTextPiece[],
  lang: BoardTextLang,
): string[] {
  const nameByLetter = new Map(pieces.map((piece) => [piece.letter.toUpperCase(), piece.name]));
  return normalizeLayout(layout).map((cells, rowIndex) => {
    const squares: string[] = [];
    cells.forEach((cell, colIndex) => {
      if (cell === 'x') return;
      const letter = cell.toUpperCase();
      squares.push(lang.square({
        side: cell === letter ? 'white' : 'black',
        name: nameByLetter.get(letter) ?? letter,
        column: CHESS_COLUMN_LETTERS[colIndex] ?? '?',
        row: rowIndex + 1,
      }));
    });
    return `${lang.rowPrefix(rowIndex + 1)}${squares.length > 0 ? squares.join(lang.squareSeparator) : lang.emptyRow}`;
  });
}

export interface BoardOccupancy {
  /** 黑方、白方各占的行区间（1-based，闭区间），按布局实际占位算 */
  blackRows: [number, number];
  whiteRows: [number, number];
  blackCount: number;
  whiteCount: number;
  /** 布局黑白不对称时报 null，避免把「每方 N 枚」写成假结论 */
  perSideCounts: Map<string, number> | null;
}

export function measureInitialBoard(layout: readonly (readonly string[])[]): BoardOccupancy {
  const rows = normalizeLayout(layout);
  const white: string[] = [];
  const black: string[] = [];
  const whiteRows: number[] = [];
  const blackRows: number[] = [];

  rows.forEach((cells, rowIndex) => {
    cells.forEach((cell) => {
      if (cell === 'x') return;
      const upper = cell.toUpperCase();
      if (cell === upper) {
        white.push(upper);
        whiteRows.push(rowIndex + 1);
      } else {
        black.push(upper);
        blackRows.push(rowIndex + 1);
      }
    });
  });

  const countByLetter = (letters: string[]): Map<string, number> => {
    const counts = new Map<string, number>();
    for (const letter of letters) counts.set(letter, (counts.get(letter) ?? 0) + 1);
    return counts;
  };

  const whiteCounts = countByLetter(white);
  const blackCounts = countByLetter(black);
  const symmetric = whiteCounts.size === blackCounts.size
    && [...whiteCounts].every(([letter, count]) => blackCounts.get(letter) === count);

  return {
    whiteRows: [Math.min(...whiteRows), Math.max(...whiteRows)],
    blackRows: [Math.min(...blackRows), Math.max(...blackRows)],
    whiteCount: white.length,
    blackCount: black.length,
    perSideCounts: symmetric ? whiteCounts : null,
  };
}
