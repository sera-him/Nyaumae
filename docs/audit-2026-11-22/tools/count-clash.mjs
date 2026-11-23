// 临时统计神经交锋地图规模（只读引擎，不修改源码）
import { build } from 'esbuild';
import { writeFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const entry = path.join(__dirname, 'entry-clash-count.ts');
const outfile = path.join(__dirname, '..', '..', '..', 'tmp', 'clash-count.cjs');
writeFileSync(entry, `
import { generateMap, createGame, scoreGame, resolvePulse, resolveFinalPulse } from '@/game/neuralClash/engine';
const seeds = [100001, 200002, 300003, 42, 777];
for (const seed of seeds) {
  const map = generateMap(seed);
  const enhanced = map.edges.filter(e => e.enhanced).length;
  const ordinary = map.edges.filter(e => !e.enhanced).length;
  const cores = map.nodes.filter(n => n.core).length;
  const deg = map.nodes.map(n => map.adjacency[n.id].length);
  console.log(JSON.stringify({ seed, nodes: map.nodes.length, edges: map.edges.length, enhanced, ordinary, cores, avgDeg: +(deg.reduce((a,b)=>a+b,0)/deg.length).toFixed(2), minDeg: Math.min(...deg), maxDeg: Math.max(...deg), balance: +(map.balance*100).toFixed(2) }));
}
const g = createGame(123456);
console.log('createGame nodes', g.map.nodes.length, 'edges', g.map.edges.length, 'round', g.round, 'ap', JSON.stringify(g.ap));
`);
await build({
  entryPoints: [entry],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  outfile,
  alias: { '@': path.join(__dirname, '..', '..', '..', 'src') },
  logLevel: 'silent',
});
const { createRequire } = await import('node:module');
const require = createRequire(import.meta.url);
require(outfile);
rmSync(entry, { force: true });
