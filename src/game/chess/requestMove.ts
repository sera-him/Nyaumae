import { chessAiThinkingTime, chooseChessAiMove, type ChessAiResult } from './ai';
import type { GameState } from './types';

// 仅复用已完成的线程，保留按需推算的三子残局表。正在搜索的线程仍可独立取消。
let idle: Worker | undefined;
let expires: number | undefined;

function acquire() {
  const worker = idle;
  window.clearTimeout(expires);
  idle = undefined;
  return worker ?? new Worker(new URL('./ai.worker.ts', import.meta.url), { type: 'module' });
}

function release(worker: Worker) {
  worker.onmessage = worker.onmessageerror = worker.onerror = null;
  idle?.terminate();
  window.clearTimeout(expires);
  idle = worker;
  expires = window.setTimeout(() => {
    idle?.terminate();
    idle = undefined;
  }, 120_000);
}

/** 每次只计算一手。悔棋、暂停、换局时可直接终止尚未完成的搜索。 */
export function requestChessMove(
  state: GameState,
  level: number,
  receive: (result: ChessAiResult | null) => void,
  minDelay = chessAiThinkingTime(level),
) {
  let worker: Worker | undefined;
  let cancelled = false;
  let timer: number | undefined;
  const start = performance.now();
  const input = { ...state, history: [] };
  const finish = (result: ChessAiResult | null) => {
    if (cancelled) return;
    if (worker) release(worker);
    worker = undefined;
    timer = window.setTimeout(() => {
      if (!cancelled) receive(result);
    }, Math.max(0, minDelay - (performance.now() - start)));
  };
  const fallback = () => {
    worker?.terminate();
    worker = undefined;
    if (!cancelled) timer = window.setTimeout(async () => {
      if (level >= 4) {
        // 即使浏览器不支持后台线程，也优先使用已生成的残局表。
        try {
          await (await import('./endgameLoader')).prepareEndgame(input);
        } catch { /* 加载失败时，沿用本地推算。 */ }
      }
      if (!cancelled) finish(chooseChessAiMove(input, level));
    }, 0);
  };
  try {
    worker = acquire();
    worker.onmessage = event => finish(event.data);
    worker.onerror = fallback;
    worker.onmessageerror = fallback;
    worker.postMessage({ state: input, level });
  } catch {
    fallback();
  }
  return () => {
    cancelled = true;
    window.clearTimeout(timer);
    worker?.terminate();
  };
}
