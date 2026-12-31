import { OpenWorldGame } from './game';
import { readQuality } from './storage';
import type { OpenWorldCallbacks } from './types';

let session: OpenWorldGame | null = null;

declare global {
  interface Window {
    __gameProbe?: () => { x: number; y: number; z: number };
    __openWorldProbe?: () => Record<string, unknown>;
    __openWorldTest?: {
      startNew: () => void;
      continueSaved: () => void;
      travel: (id: string) => void;
      open: (id: string) => void;
      closePanel: () => void;
      place: (x: number, y: number, z: number) => void;
      grant: (stardust: number) => void;
      buy: (id: string) => boolean;
      scan: () => boolean;
      reroll: () => void;
      startTrial: (id: string) => boolean;
      abortTrial: () => void;
      trialGates: (id: string) => Array<{ x: number; y: number; z: number }>;
      dismissAchievement: () => void;
      /** 本地场景预览（`?localScene`）的调试入口。 */
      openLocal: (id: string) => void;
      snapshot: () => Record<string, unknown>;
    };
  }
}

export function startOpenWorld(canvas: HTMLCanvasElement, callbacks: OpenWorldCallbacks): OpenWorldGame {
  // Dev StrictMode may immediately remount the same canvas. Never synthetically
  // lose its context in that transient development-only remount.
  stopOpenWorld(!import.meta.env.DEV);
  session = new OpenWorldGame(canvas, callbacks, readQuality());
  window.__gameProbe = () => session?.getProbe() ?? { x: 0, y: 0, z: 0 };
  window.__openWorldProbe = () => session?.getDebugSnapshot() ?? {};
  if (new URLSearchParams(window.location.search).has('verify')) {
    window.__openWorldTest = {
      startNew: () => session?.startNew(),
      continueSaved: () => session?.continueSaved(),
      travel: (id) => session?.debugTravel(id),
      open: (id) => session?.openEntity(id),
      closePanel: () => session?.closePanel(),
      place: (x, y, z) => session?.debugPlace(x, y, z),
      grant: (stardust) => session?.debugGrant(stardust),
      buy: (id) => session?.buyUpgrade(id as never) ?? false,
      scan: () => session?.triggerScan() ?? false,
      reroll: () => session?.rerollCommission(),
      startTrial: (id) => session?.startTrial(id) ?? false,
      abortTrial: () => session?.abortTrial(),
      trialGates: (id) => session?.debugTrialGates(id) ?? [],
      dismissAchievement: () => session?.dismissAchievement(),
      openLocal: (id) => session?.openLocalEntry(id),
      snapshot: () => session?.getDebugSnapshot() ?? {},
    };
  }
  return session;
}

export function stopOpenWorld(loseContext=true): void {
  session?.dispose(loseContext);
  session = null;
  delete window.__gameProbe;
  delete window.__openWorldProbe;
  delete window.__openWorldTest;
  window.__GAME_READY__ = false;
}
