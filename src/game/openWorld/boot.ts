import { OpenWorldGame } from './game';
import { readQuality } from './storage';
import type { DistrictId, OpenWorldCallbacks } from './types';

let session: OpenWorldGame | null = null;

declare global {
  interface Window {
    __gameProbe?: () => { x: number; y: number; z: number };
    __openWorldProbe?: () => Record<string, unknown>;
    __openWorldTest?: {
      startNew: () => void;
      continueSaved: () => void;
      teleport: (id: DistrictId | 'hub') => void;
      prepareDistrict: (id: DistrictId) => void;
      approachEnemy: (id: DistrictId) => void;
      interact: () => void;
      damage: (amount: number) => void;
      snapshot: () => Record<string, unknown>;
    };
  }
}

export function startOpenWorld(canvas: HTMLCanvasElement, callbacks: OpenWorldCallbacks): OpenWorldGame {
  stopOpenWorld();
  session = new OpenWorldGame(canvas, callbacks, readQuality());
  window.__gameProbe = () => session?.getProbe() ?? { x: 0, y: 0, z: 0 };
  window.__openWorldProbe = () => session?.getDebugSnapshot() ?? {};
  if (new URLSearchParams(window.location.search).has('verify')) {
    window.__openWorldTest = {
      startNew: () => session?.startNew(),
      continueSaved: () => session?.continueSaved(),
      teleport: (id) => session?.debugTeleport(id),
      prepareDistrict: (id) => session?.debugPrepareDistrict(id),
      approachEnemy: (id) => session?.debugApproachEnemy(id),
      interact: () => session?.action('interact'),
      damage: (amount) => session?.debugDamage(amount),
      snapshot: () => session?.getDebugSnapshot() ?? {},
    };
  }
  return session;
}

export function stopOpenWorld(): void {
  session?.dispose();
  session = null;
  delete window.__gameProbe;
  delete window.__openWorldProbe;
  delete window.__openWorldTest;
  window.__GAME_READY__ = false;
}
