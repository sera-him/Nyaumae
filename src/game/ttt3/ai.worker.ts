import { aiDecideAction } from './ai';
import type { TTT3GameState } from './types';

self.onmessage = ({ data: state }: MessageEvent<TTT3GameState>) => {
  const p = state.currentPlayer;
  self.postMessage(aiDecideAction(state, p, p ? state.controllerX : state.controllerO));
};
