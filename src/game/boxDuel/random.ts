import { createSeededRandom } from '../ai/difficulty';
import type { BoxMatch } from './engine';

const streams = { select:1,opening:2,offer:3,decide:4,capDecide:5,end:6,result:7 };
export function moveRandom(seed:number, { round, opened, phase }:Pick<BoxMatch,'round'|'opened'|'phase'>) {
  const sequence = (round * 32 + opened) * 8 + streams[phase];
  return createSeededRandom(Math.imul(sequence,0x85ebca6b) ^ Math.imul(seed,0xc2b2ae35));
}
