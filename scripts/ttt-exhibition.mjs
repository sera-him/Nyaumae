// Run in its own process. Store, search and dice are identical to the game.
import { useTTT3Store as store } from '../src/stores/ttt3Store.ts';
import { srand } from '../src/game/ttt3/probGen.ts';
import { writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const seed = Number(process.argv[2] ?? 551);
srand(seed);
store.getState().setControllerO(4);
store.getState().setControllerX(5);
store.getState().startGame();
for (let i=0; i<150; i++) {
  const s = store.getState();
  if (s.phase !== 'playing' || s.getStallReason()) break;
  s.advanceAi(s.gameState);
}
const { phase, frames } = store.getState();
assert.equal(phase, 'ended');
assert.equal(frames.at(-1).line.length,3);
for (const [i, f] of frames.entries()) console.log(i,f.actor ? 'X' : 'O', f.sp.join('/'), f.text);
if (process.argv[3]) writeFileSync(process.argv[3], JSON.stringify({seed,frames})+'\n');
