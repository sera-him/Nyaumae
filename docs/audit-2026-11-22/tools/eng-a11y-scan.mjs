import fs from 'node:fs';
import path from 'node:path';

const SRC = 'E:/app/src';
function walk(dir, acc = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(p, acc);
    else if (/\.(ts|tsx)$/.test(ent.name)) acc.push(p);
  }
  return acc;
}
const files = walk(SRC);
const imgRe = /<img\b[^>]*?(?:\/>|>)/gs;
const missingAlt = [];
let totalImg = 0;
for (const f of files) {
  const rel = path.relative(SRC, f).replace(/\\/g, '/');
  const src = fs.readFileSync(f, 'utf8');
  let m;
  imgRe.lastIndex = 0;
  while ((m = imgRe.exec(src))) {
    totalImg++;
    const tag = m[0];
    if (!/\balt=/.test(tag)) {
      const line = src.slice(0, m.index).split('\n').length;
      missingAlt.push({ file: rel, line, tag: tag.slice(0, 160) });
    }
  }
}
console.log('total <img>:', totalImg);
console.log('missing alt:', missingAlt.length);
for (const x of missingAlt) console.log(`${x.file}:${x.line}  ${x.tag.replace(/\s+/g, ' ')}`);

// interactive elements with onClick but no button/anchor role (rough heuristic)
const clickableDiv = [];
const divRe = /<div\b[^>]*onClick[^>]*>/g;
for (const f of files) {
  const rel = path.relative(SRC, f).replace(/\\/g, '/');
  const src = fs.readFileSync(f, 'utf8');
  let m;
  while ((m = divRe.exec(src))) {
    const tag = m[0];
    if (!/role=|<button|<a /.test(tag)) {
      const line = src.slice(0, m.index).split('\n').length;
      clickableDiv.push({ file: rel, line, tag: tag.slice(0, 160) });
    }
  }
}
console.log('\ndiv with onClick no role/button/anchor:', clickableDiv.length);
for (const x of clickableDiv.slice(0, 40)) console.log(`${x.file}:${x.line}  ${x.tag.replace(/\s+/g, ' ')}`);

fs.writeFileSync('E:/app/docs/audit-2026-11-22/tools/eng-a11y-scan.json', JSON.stringify({ totalImg, missingAlt, clickableDiv }, null, 2));
