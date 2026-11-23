// 引擎级对局模拟：神经交锋跑完整局，井字棋 AI vs AI 跑到终局/死锁
import { build } from 'esbuild';
import { writeFileSync, rmSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..', '..', '..');
const entry = path.join(__dirname, 'entry-sim.ts');
const outfile = path.join(root, 'tmp', 'sim-games.cjs');
mkdirSync(path.dirname(outfile), { recursive: true });

writeFileSync(entry, `
import { createGame, applyAction, endAction, legalTargets, resolvePulse, resolveFinalPulse, scoreGame, previewNode, type GameState, type Side } from '@/game/neuralClash/engine';
import { createInitialState, startOfTurn, endTurn, applySkill, buyProfession, placePiece, canUseSkill, type TTT3GameState } from '@/game/ttt3/engine';
import { aiDecideAction as aiDecideTtt } from '@/game/ttt3/ai';

function rand(n:number){ return Math.floor(Math.random()*n); }

// ---------- 神经交锋模拟 ----------
function simulateClash(seed:number) {
  let g: GameState = createGame(seed);
  let guard = 0; const stuck: string[] = [];
  while (g.phase !== 'finished' && guard < 1000) {
    guard++;
    if (g.phase === 'actions') {
      const side = g.active as Side;
      const own = g.map.nodes.filter(n => n.owner === side).map(n => n.id);
      // 每方最多行动 3 次，然后结束行动
      for (let k = 0; k < 3 && g.active === side; k++) {
        const modes = ['expand','discharge','shock','reverse'] as const;
        const mode = modes[rand(modes.length)];
        const src = own[rand(own.length)];
        if (src === undefined) break;
        const targets = legalTargets(g, src, mode);
        if (targets.length === 0) continue;
        const tgt = targets[rand(targets.length)];
        const before = JSON.stringify(g.map.nodes.map(n=>n.owner));
        g = applyAction(g, src, tgt);
        if (JSON.stringify(g.map.nodes.map(n=>n.owner)) === before && g.selected === undefined) {
          // applyAction 未改变状态
        }
      }
      g = endAction(g);
    } else if (g.phase === 'pulse-ready') {
      g = resolvePulse(g);
    } else if (g.phase === 'final-ready') {
      g = resolveFinalPulse(g);
    }
    // 数值检查
    g.map.nodes.forEach(n => { if (typeof n.owner !== 'string') stuck.push('bad owner '+n.id); });
  }
  const b = scoreGame(g,'blue'), r = scoreGame(g,'red');
  return { seed, phase: g.phase, winner: g.winner, round: g.round, blue: b, red: r, guard, stuck: stuck.slice(0,5) };
}

// ---------- 井字棋 AI vs AI ----------
function simulateTtt(seed:number) {
  let s: TTT3GameState = createInitialState(3,3);
  s.phase = 'playing';
  s = startOfTurn(s, 0);
  let guard = 0; let deadlock = false; let illegal = 0; const logTail: string[] = [];
  const seen = new Set<string>();
  while (s.phase === 'playing' && guard < 600) {
    guard++;
    const p = s.currentPlayer;
    const ctrl = p === 0 ? s.controllerO : s.controllerX;
    const action = aiDecideTtt(s, p, ctrl);
    if (action.type === 'move') {
      if (action.move < 0) { deadlock = true; break; }
      // 合法性自检
      if (s.board[action.move] !== 0) illegal++;
      const res = placePiece(s, p, action.move);
      s = res.state;
      if (res.gamblerRetry) continue;
      s = endTurn(s);
    } else if (action.type === 'skill') {
      const check = canUseSkill(s, action.skill!, p);
      if (!check.ok) { illegal++; }
      const res = applySkill(s, action.skill!, p, action.params);
      s = res.state;
      const turnEnding = [17,18,19].includes(action.skill as number);
      if (turnEnding) s = endTurn(s);
    } else if (action.type === 'buy_prof') {
      const res = buyProfession(s, p, action.prof!, action.snatch);
      s = res.state;
    } else {
      deadlock = true; break;
    }
    const key = s.board.join('') + s.currentPlayer + s.turnCount + JSON.stringify(s.sp);
    if (seen.has(key) && guard > 20) { /* 重复状态，记一下 */ }
    seen.add(key);
    if (guard > 600) break;
  }
  return { seed, phase: s.phase, turn: s.turnCount, guard, deadlock, illegal, wins: [s.playerOWins, s.playerXWins], logTail: s.actionLog.slice(-6) };
}

const clashRuns = [1,2,3,4,5].map(i => simulateClash(100000+i));
console.log('CLASH', JSON.stringify(clashRuns, null, 1));
const tttRuns = [1,2,3,4,5].map(i => simulateTtt(200000+i));
console.log('TTT', JSON.stringify(tttRuns, null, 1));
`);

await build({
  entryPoints: [entry], bundle: true, platform: 'node', format: 'cjs', outfile,
  alias: { '@': path.join(root, 'src') }, logLevel: 'silent',
});
const require = createRequire(import.meta.url);
require(outfile);
rmSync(entry, { force: true });
