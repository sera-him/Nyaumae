import { aiDecideAction, type AIAction } from './ai';
import type { TTT3GameState } from './types';

/** Each effect owns one decision. A pause cancels both the search and its display timer. */
export function requestTTTMove(state: TTT3GameState, delay: number, receive: (action: AIAction) => void) {
  let worker: Worker | undefined;
  let timer: ReturnType<typeof setTimeout>;
  let cancelled = false;
  let answered = false;
  const p = state.currentPlayer;
  const level = p ? state.controllerX : state.controllerO;
  const start = performance.now();
  const finish = (action: AIAction) => {
    if (cancelled || answered) return;
    answered = true;
    clearTimeout(timer);
    worker?.terminate();
    timer = setTimeout(() => {
      if (!cancelled) receive(action);
    }, Math.max(0, delay - (performance.now() - start)));
  };
  const fallback = () => {
    if (cancelled || answered) return;
    clearTimeout(timer);
    worker?.terminate();
    timer = setTimeout(() => {
      if (!cancelled && !answered) finish(aiDecideAction(state, p, level));
    }, 0);
  };
  // Low levels are inexpensive and deliberately share the game's random stream.
  if (level < 3 || typeof Worker === 'undefined') fallback();
  else {
    try {
      worker = new Worker(new URL('./ai.worker.ts', import.meta.url), { type: 'module' });
      worker.onmessage = event => finish(event.data);
      worker.onerror = event => { event.preventDefault(); fallback(); };
      worker.onmessageerror = fallback;
      timer = setTimeout(fallback, 8000);
      worker.postMessage(state);
    } catch {
      fallback();
    }
  }
  return () => {
    cancelled = true;
    clearTimeout(timer);
    worker?.terminate();
  };
}
