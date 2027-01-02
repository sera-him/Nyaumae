// Pure rules moved verbatim from the original ThreeHoles presentation.
// Both website and the physical puzzle use these same functions.
import type { CellMark as Mark, PuzzleState } from './puzzleGen';

export function checkWin(state: PuzzleState): boolean {
  const { n, k, marks, regions } = state;
  const rabbits = marks.map((row) => row.map((value) => value === 2));

  for (let index = 0; index < n; index++) {
    if (rabbits[index].filter(Boolean).length !== k) return false;
    if (rabbits.filter((row) => row[index]).length !== k) return false;
  }

  const regionCounts = Array<number>(n).fill(0);
  for (let row = 0; row < n; row++) {
    for (let col = 0; col < n; col++) {
      if (rabbits[row][col]) regionCounts[regions[row][col]]++;
    }
  }
  if (!regionCounts.every((count) => count === k)) return false;

  for (let row = 0; row < n; row++) {
    for (let col = 0; col < n; col++) {
      if (!rabbits[row][col]) continue;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nextRow = row + dr;
          const nextCol = col + dc;
          if (
            nextRow >= 0
            && nextRow < n
            && nextCol >= 0
            && nextCol < n
            && rabbits[nextRow][nextCol]
          ) return false;
        }
      }
    }
  }

  return true;
}

export function hasAdjacentRabbit(marks: Mark[][], row: number, col: number): boolean {
  if (marks[row][col] !== 2) return false;
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nextRow = row + dr;
      const nextCol = col + dc;
      if (marks[nextRow]?.[nextCol] === 2) return true;
    }
  }
  return false;
}

export function updatePuzzleCell(
  current: PuzzleState | null,
  row: number,
  col: number,
  update: (mark: Mark) => Mark,
): PuzzleState | null {
  if (!current || current.won || current.surrendered) return current;
  if (current.givens[row][col]) return current;
  const marks = current.marks.map((currentRow) => [...currentRow]) as Mark[][];
  marks[row][col] = update(marks[row][col]);
  const next = { ...current, marks };
  return checkWin(next) ? { ...next, won: true } : next;
}
