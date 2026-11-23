import type { GamePhase } from './types';

const TRANSITIONS: Record<GamePhase, readonly GamePhase[]> = {
  title: ['playing'],
  playing: ['paused', 'victory', 'gameover', 'title'],
  paused: ['playing', 'title'],
  victory: ['playing', 'title'],
  gameover: ['playing', 'title'],
};

export class GameStateMachine {
  private current: GamePhase = 'title';
  private readonly listeners = new Set<(next: GamePhase, previous: GamePhase) => void>();

  get state(): GamePhase { return this.current; }

  transition(next: GamePhase): void {
    const previous = this.current;
    if (previous === next) return;
    if (!TRANSITIONS[previous].includes(next)) throw new Error(`Illegal game transition: ${previous} -> ${next}`);
    this.current = next;
    for (const listener of this.listeners) listener(next, previous);
  }

  onChange(listener: (next: GamePhase, previous: GamePhase) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
}
