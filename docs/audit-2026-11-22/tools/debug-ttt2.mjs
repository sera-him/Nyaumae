import { build } from 'esbuild';
import { writeFileSync, rmSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..', '..', '..');
const entry = path.join(__dirname, 'entry-d2.ts');
const outfile = path.join(root, 'tmp', 'debug2.cjs');
mkdirSync(path.dirname(outfile), { recursive: true });

writeFileSync(entry, `
import { createInitialState, startOfTurn, endTurn, applySkill, buyProfession, placePiece, canUseSkill, type TTT3GameState } from '@/game/ttt3/engine';
import { aiDecideAction } from '@/game/ttt3/ai';

let s: TTT3GameState = createInitialState(2,2);
s.phase = 'playing';
s = startOfTurn(s, 0);
for (let i=0;i<25;i++){
  const p=s.currentPlayer; const a=aiDecideAction(s,p,2);
  const check=canUseSkill(s,a.skill!,p);
  let note='';
  if(a.type==='move'){ const r=placePiece(s,p,a.move!); s=r.state; note=r.log; if(!r.gamblerRetry)s=endTurn(s); }
  else if(a.type==='skill'){ const r=applySkill(s,a.skill!,p,a.params); s=r.state; note=r.log+' | ok='+check.ok; if([17,18,19].includes(a.skill as number))s=endTurn(s); }
  else if(a.type==='buy_prof'){ const r=buyProfession(s,p,a.prof!,a.snatch); s=r.state; note=r.log; }
  console.log(i,'P'+p,a.type,JSON.stringify(a.skill??a.prof??a.move),'turn='+s.turnCount,'sp='+JSON.stringify(s.sp),'od='+JSON.stringify(s.overdraft),note);
}
`);
await build({ entryPoints:[entry], bundle:true, platform:'node', format:'cjs', outfile, alias:{'@':path.join(root,'src')}, logLevel:'silent' });
createRequire(import.meta.url)(outfile);
rmSync(entry,{force:true});
