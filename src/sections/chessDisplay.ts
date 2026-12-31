import { createContext } from 'react';

export const displayModes = ['icons', 'chinese', 'letters'] as const;
export type DisplayMode = typeof displayModes[number];
export const ChessDisplay = createContext<DisplayMode>('icons');
const key = 'nyaumae.chess.display';

export function readDisplay(): DisplayMode {
  try {
    const saved = localStorage.getItem(key);
    return displayModes.find(mode => mode === saved) ?? 'icons';
  } catch {
    return 'icons';
  }
}

export function saveDisplay(mode: DisplayMode) {
  try { localStorage.setItem(key, mode); } catch { /* Session-only on restricted origins. */ }
}

