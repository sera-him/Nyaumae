import { build } from 'esbuild';
import { writeFileSync, rmSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..', '..', '..');
const entry = path.join(__dirname, 'entry-debug.ts');
const outfile = path.join(root, 'tmp', 'debug-ttt.cjs');
mkdirSync(path.dirname(outfile), { recursive: true });

writeFileSync(entry, `
import { createInitialState, startOfTurn, endTurn, applySkill, buyProfession, placePiece, canUseSkill, type TTT3GameState } from '@/game/ttt3/engine';
import { aiDecideAction } from '@/game/ttt3/ai';

let s: TTT3GameState = createInitialState(3,3);
s.phase = 'playing';
s = startOfTurn(s, 0);
for (let i = 0; i < 40; i++) {
  const p = s.currentPlayer;
  const a = aiDecideAction(s, p, 3);
  const before = JSON.stringify({ b: s.board, sp: s.sp, su: s.skillUsedTurn, ps: s.probSurge, ve: s.venture, profs: s.profs });
  let changed = false; let note = '';
  if (a.type === 'move') {
    const r = placePiece(s, p, a.move!);
    s = r.state; changed = true; note = r.log;
    if (!r.gamblerRetry) s = endTurn(s);
  } else if (a.type === 'skill') {
    const check = canUseSkill(s, a.skill!, p);
    const r = applySkill(s, a.skill!, p, a.params);
    s = r.state; changed = true; note = r.log + ' | check=' + check.ok + ' ' + check.reason;
    if ([17,18,19].includes(a.skill as number)) s = endTurn(s);
  } else if (a.type === 'buy_prof') {
    const r = buyProfession(s, p, a.prof!, a.snatch);
    s = r.state; changed = true; note = r.log;
  }
  const after = JSON.stringify({ b: s.board, sp: s.sp, su: s.skillUsedTurn, ps: s.probSurge, ve: s.venture, profs: s.profs });
  if (before === after) note += ' [NO CHANGE]';
  console.log(i, 'P'+p, a.type, JSON.stringify(a.skill ?? a.prof ?? a.move), 'turn='+s.turnCount, 'phase='+s.phase, note);
  if (s.phase !== 'playing') break;
}
`);

await build({
  entryPoints: [entry], bundle: true, platform: 'node', format: 'cjs', outfile,
  alias: { '@': path.join(root, 'src') }, logLevel: 'silent',
});
createRequire(import.meta.url)(outfile);
rmSync(entry, { force: true });
