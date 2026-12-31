import type { AiDifficultyLevel } from '../ai/difficulty';
import { actingSeat, playBox, publicView, startBox, type BoxMatch, type BoxMove } from './engine';
import { boxBot } from './player';
import { moveRandom } from './random';

export type BoxLevel = AiDifficultyLevel | 0;
export type Seats = readonly [BoxLevel,BoxLevel];
export interface BoxFrame { state:BoxMatch; move?:BoxMove }
export interface BoxSettings { seed:number; rounds:number; seats:Seats }

export const EXHIBITION:BoxSettings = { seed:141,rounds:2,seats:[3,5] };

export function beginBox(settings:BoxSettings):BoxFrame {
  return { state:startBox(settings.seed,settings.rounds) };
}

export function advanceBox(settings:BoxSettings, frame:BoxFrame, human?:BoxMove):BoxFrame {
  const { state } = frame;
  if (state.phase === 'result') return frame;
  const seat = actingSeat(state);
  const level = seat === null ? 0 : settings.seats[seat];
  if (human && (level || seat === null)) return frame;
  if (!human && seat !== null && !level) return frame;
  const move = human ?? boxBot(publicView(state),level,moveRandom(settings.seed,state));
  const next = playBox(state,move,settings.seed);
  return next === state ? frame : { move, state:next };
}

/** AI examples are computed using the game rules, not handwritten events. */
export function recordMatch(settings:BoxSettings):BoxFrame[] {
  if (settings.seats.includes(0)) throw new Error('Two bots required');
  const frames=[beginBox(settings)];
  while (frames.at(-1)!.state.phase !== 'result') {
    const frame=frames.at(-1)!;
    const next=advanceBox(settings,frame);
    if (next===frame || frames.length>settings.rounds*48) throw new Error('Box match stalled');
    frames.push(next);
  }
  return frames;
}
