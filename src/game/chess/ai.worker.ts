import { chooseChessAiMove } from './ai';
import { prepareEndgame } from './endgameLoader';
import type { GameState } from './types';

self.onmessage = async ({ data }: MessageEvent<{ state: GameState; level: number }>) => {
  if (data.level >= 4) await prepareEndgame(data.state);
  self.postMessage(chooseChessAiMove(data.state, data.level));
};
