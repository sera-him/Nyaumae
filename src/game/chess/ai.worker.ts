import { chooseChessAiMove } from './ai';
import type { GameState } from './types';

self.onmessage = ({ data }: MessageEvent<{ state: GameState; level: number }>) => {
  self.postMessage(chooseChessAiMove(data.state, data.level));
};
