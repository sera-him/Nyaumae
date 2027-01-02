// Native physical board controller. Uses exactly the original puzzle bank and rules.
import { DIFFICULTIES, createPuzzleState, restorePuzzleState } from './puzzleGen';
import { checkWin, updatePuzzleCell } from './boardRules';
import type { CellMark, PuzzleState } from './puzzleGen';
export const NATIVE_DIFFICULTY = DIFFICULTIES[0];
export const NATIVE_SAVE_KEY = 'qichao.game.cunning-rabbit.v1';
type StoragePort = Pick<Storage, 'getItem' | 'setItem'>;
interface NativeSave { version: 1; game: 'cunning-rabbit'; difficulty: string; state: PuzzleState; }
export function createRabbitSession(storage?: StoragePort) {
  let current: PuzzleState | null = null;
  let corrupt = false, unavailable = false;
  try {
    const raw = storage?.getItem(NATIVE_SAVE_KEY);
    if (raw !== null && raw !== undefined) {
      const saved = JSON.parse(raw) as Partial<NativeSave>;
      if (saved?.version === 1 && saved.game === 'cunning-rabbit' && saved.difficulty === NATIVE_DIFFICULTY.id) {
        const state = restorePuzzleState(saved.state, NATIVE_DIFFICULTY);
        if (state && !state.surrendered && state.won === checkWin(state)) current = state;
      }
      if (!current) corrupt = true;
    }
    if (!storage) unavailable = true;
  } catch {
    // A malformed record is not silently overwritten. A denied storage provider
    // remains playable without persistence, with an explicit save notice.
    try { corrupt = !!storage?.getItem(NATIVE_SAVE_KEY); } catch { unavailable = true; }
    if (!corrupt) unavailable = true;
  }
  if (!current) current = createPuzzleState(NATIVE_DIFFICULTY);
  function persist(): boolean {
    if (corrupt) return false;
    if (!storage) { unavailable = true; return false; }
    try {
      const payload: NativeSave = { version: 1, game: 'cunning-rabbit', difficulty: NATIVE_DIFFICULTY.id, state: current! };
      storage.setItem(NATIVE_SAVE_KEY, JSON.stringify(payload));
      unavailable = false; return true;
    } catch { unavailable = true; return false; }
  }
  return {
    get state(): PuzzleState { return current!; },
    get corrupt(): boolean { return corrupt; },
    get unavailable(): boolean { return unavailable; },
    mark(row: number, col: number, paint: 1 | 2): boolean {
      if (corrupt || !Number.isInteger(row) || !Number.isInteger(col) || row < 0 || row >= current!.n
        || col < 0 || col >= current!.n || (paint !== 1 && paint !== 2)) return false;
      const next = updatePuzzleCell(current, row, col, (mark: CellMark) => mark === paint ? 0 : paint);
      if (next === current || !next) return false;
      current = next; persist(); return true;
    },
    reset() { current = createPuzzleState(NATIVE_DIFFICULTY); corrupt = false; persist(); },
    save: persist,
  };
}
