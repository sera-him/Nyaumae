import { computeClashFrames, type ClashFrame, type ClashRequest } from './timeline';

export function requestClash(task: ClashRequest, receive: (frames: ClashFrame[]) => void) {
  let cancelled = false;
  let worker: Worker | undefined;
  let timer: number | undefined;
  const start = performance.now();
  const done = (frames: ClashFrame[]) => {
    worker?.terminate();
    if (cancelled) return;
    const delay = task.kind === 'turn' ? Math.max(0, 520 - (performance.now() - start)) : 0;
    timer = window.setTimeout(() => { if (!cancelled) receive(frames); }, delay);
  };
  const fallback = () => {
    worker?.terminate();
    if (!cancelled) timer = window.setTimeout(() => done(computeClashFrames(task)), 0);
  };
  try {
    worker = new Worker(new URL('./clash.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = event => done(event.data);
    worker.onerror = fallback;
    worker.onmessageerror = fallback;
    worker.postMessage(task);
  } catch {
    fallback();
  }
  return () => {
    cancelled = true;
    window.clearTimeout(timer);
    worker?.terminate();
  };
}
