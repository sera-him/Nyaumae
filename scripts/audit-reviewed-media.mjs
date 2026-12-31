// Audit both A media groups against the source tree and the prepared static build.
// The inventory, host map and baseline describe assets but do not prove UI use.
import { readFileSync, existsSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, extname, posix } from 'node:path';
import assert from 'node:assert/strict';

const files = ['', 'characters', 'characters/miiya'].flatMap(dir =>
  readdirSync(join('public',dir),{withFileTypes:true})
    .filter(f => f.isFile() && /\.(?:jpe?g|png|gif|avif|webp|mp4)$/i.test(f.name))
    .map(f => posix.join(dir, f.name))).sort();
const index = new Map(files.map(path=>[path,{ path, refs:[], metadata:[], build:[] }]));
const metadata = new Set(['src/data/imageInventory.ts','src/lib/routeBaseline.ts','src/lib/imageHostMap.ts']);
const pattern = new RegExp('(?<![a-zA-Z0-9_./-])/?(' +
  files.map(path => path.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|') +
  ')(?![a-zA-Z0-9_./-])','g');
function visit(dir) {
  for(const entry of readdirSync(dir,{withFileTypes:true})) {
    const path = posix.join(dir,entry.name);
    if(entry.isDirectory()) {
      if (entry.name!=='generated') visit(path);
      continue;
    }
    if(!/\.(?:ts|tsx|css|json)$/.test(path)) continue;
    const content = readFileSync(path,'utf8').replace(/^\s*(?:\/\/|\*|\/\*).*$/gm,'');
    for(const match of content.matchAll(pattern)) {
      const row = index.get(match[1]);
      const refs = metadata.has(path) ? row.metadata : row.refs;
      if(!refs.includes(path)) refs.push(path);
    }
  }
}
visit('src');
for(const row of index.values()) {
  const ext = extname(row.path);
  const base = row.path.slice(0,-ext.length);
  const dir = posix.join('optimized',posix.dirname(row.path));
  const candidates = [row.path];
  if(ext!=='.mp4' && existsSync(join('dist',dir))) {
    for(const name of readdirSync(join('dist',dir))) {
      const variant = posix.join(dir,name);
      const prefix = 'optimized/'+base+'-';
      if(variant.startsWith(prefix) && /^\d+\.(?:avif|webp)$/.test(variant.slice(prefix.length))) candidates.push(variant);
    }
  }
  row.build = candidates.filter(path=>existsSync(join('dist',path)) && statSync(join('dist',path)).size>0).sort();
  assert.ok(row.build.length,'Missing built media: '+row.path);
  if(row.path.startsWith('characters/')) {
    if(row.path.includes('-poster.')) assert.ok(row.build.includes('optimized/'+base+'-320.webp'));
    else if(row.refs.length && ext!=='.mp4') assert.ok(row.build.includes(row.path) || row.build.includes('optimized/'+base+'-640.webp'));
  }
}
const rows = [...index.values()];
const summary = {};
for(const group of ['characters','root']) {
  const subset = rows.filter(row=>row.path.includes('/')===(group==='characters'));
  summary[group] = {files:subset.length, literalReferences:subset.filter(row=>row.refs.length).length,
    unconfirmed:subset.filter(row=>!row.refs.length).map(row=>row.path)};
}
writeFileSync('docs/媒体文件复核.json', JSON.stringify({summary,rows},null,2)+'\n');
console.log(summary);
