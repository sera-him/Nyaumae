import { createSeededRandom } from '../ai/difficulty';
import { planClashTurn, type ClashAction } from './ai';
import {
  applyAction, createGame, finishLockedClash, isClashLocked, resolveFinalPulse, resolvePulse,
  type GameState, type Side,
} from './engine';

export interface ClashFrame {
  state: GameState;
  event: 'start' | 'move' | 'pass' | 'pulse' | 'final' | 'skip';
  action?: ClashAction;
  actor?: Side;
}

export type ClashRequest =
  | { kind: 'turn'; state: GameState; level: number }
  | { kind: 'demo'; seed: number; levels: Record<Side, number> };

// 观战从相同的地图新开对局，随机档也可复现。只跳过已经证明不可能改变归属的尾局。
export function computeClashFrames(task: ClashRequest): ClashFrame[] {
  if (task.kind === 'turn') {
    const { state, level } = task;
    if (!state.active || state.phase !== 'actions') return [];
    const plan = planClashTurn(state, state.active, level);
    return [{ state: plan.after, actor: state.active, event: plan.actions.length ? 'move' : 'pass', action: plan.actions.at(-1) }];
  }

  const random = createSeededRandom(task.seed);
  let state = createGame(task.seed);
  const frames: ClashFrame[] = [{ state, event: 'start' }];
  while (state.phase !== 'finished') {
    if (state.phase === 'pulse-ready') {
      state = resolvePulse(state);
      frames.push({ state, event: 'pulse' });
    } else if (state.phase === 'final-ready') {
      state = resolveFinalPulse(state);
      frames.push({ state, event: 'final' });
    } else if (isClashLocked(state)) {
      state = finishLockedClash(state);
      frames.push({ state, event: 'skip' });
    } else {
      const actor = state.active!;
      const { actions, after } = planClashTurn(state, actor, task.levels[actor], random);
      for (const [i, action] of actions.entries()) {
        state = i === actions.length - 1 ? after : applyAction({ ...state, mode: action.mode }, action.source, action.target);
        frames.push({ state, actor, event: 'move', action });
      }
      if (!actions.length) frames.push({ state: after, actor, event: 'pass' });
      state = after;
    }
  }
  return frames;
}
