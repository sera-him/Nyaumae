import { build } from 'esbuild';
import { writeFileSync, rmSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..', '..', '..');
const entry = path.join(__dirname, 'entry-validate.ts');
const outfile = path.join(root, 'tmp', 'validate-ttt.cjs');
mkdirSync(path.dirname(outfile), { recursive: true });

writeFileSync(entry, `
import { createInitialState, startOfTurn, endTurn, applySkill, buyProfession, placePiece, canUseSkill, checkWinner, type TTT3GameState } from '@/game/ttt3/engine';
import { aiDecideAction } from '@/game/ttt3/ai';

// 直测胜负
const b: any[] = [1,1,1,0,2,0,0,2,0];
console.log('checkWinner row', JSON.stringify(checkWinner(b)));
const b2: any[] = [1,2,1,1,2,0,1,2,0];
console.log('checkWinner col', JSON.stringify(checkWinner(b2)));
const b3: any[] = [0,0,0,0,0,0,0,0,0];
console.log('checkWinner none', JSON.stringify(checkWinner(b3)));

function runAi(levelO:number, levelX:number, seed:number) {
  let s: TTT3GameState = createInitialState(levelO, levelX);
  s.phase = 'playing';
  s = startOfTurn(s, 0);
  let guard = 0; let deadlock = false; let illegal = 0; let frozen = 0;
  let lastKey = '';
  while (s.phase === 'playing' && guard < 400) {
    guard++;
    const p = s.currentPlayer;
    const a = aiDecideAction(s, p, p===0?levelO:levelX);
    if (a.type === 'move') {
      if (a.move! < 0) { deadlock = true; break; }
      if (s.board[a.move!] !== 0) illegal++;
      const r = placePiece(s, p, a.move!);
      s = r.state;
      if (!r.gamblerRetry) s = endTurn(s);
    } else if (a.type === 'skill') {
      const ok = canUseSkill(s, a.skill!, p).ok;
      if (!ok) illegal++;
      const r = applySkill(s, a.skill!, p, a.params);
      s = r.state;
      if ([17,18,19].includes(a.skill as number)) s = endTurn(s);
    } else if (a.type === 'buy_prof') {
      const r = buyProfession(s, p, a.prof!, a.snatch);
      s = r.state;
    } else { deadlock = true; break; }
    const key = s.board.join('')+s.currentPlayer+s.turnCount+JSON.stringify(s.sp)+JSON.stringify(s.skillUsedTurn);
    if (key === lastKey) { frozen++; if (frozen > 5) { deadlock = true; break; } } else frozen = 0;
    lastKey = key;
  }
  return { levelO, levelX, seed, phase: s.phase, turn: s.turnCount, guard, deadlock, illegal, wins: [s.playerOWins, s.playerXWins], logTail: s.actionLog.slice(-3) };
}

const runs: any[] = [];
for (const [lo, lx] of [[1,1],[2,2],[3,3],[1,3],[3,1]]) {
  for (let k=0;k<2;k++) runs.push(runAi(lo, lx, 300+k));
}
console.log(JSON.stringify(runs, null, 1));
`);

await build({ entryPoints: [entry], bundle: true, platform: 'node', format: 'cjs', outfile,
  alias: { '@': path.join(root, 'src') }, logLevel: 'silent' });
createRequire(import.meta.url)(outfile);
rmSync(entry, { force: true });
