const fs = require('fs');
const path = require('path');
const dir = 'E:/app/src/lib/translations';
function walk(d) {
  return fs.readdirSync(d, { withFileTypes: true }).flatMap(e =>
    e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
}
const files = walk(dir).filter(f => /\.(ts|js)$/.test(f));
for (const f of files) {
  const t = fs.readFileSync(f, 'utf8');
  const keys = [...t.matchAll(/^\s*"((?:[^"\\]|\\.)*)"\s*:/gm)].map(x => x[1]);
  const seen = {};
  keys.forEach(k => { seen[k] = (seen[k] || 0) + 1; });
  const dup = Object.entries(seen).filter(([, c]) => c > 1);
  if (dup.length) console.log(path.relative(dir, f), '->', JSON.stringify(dup));
}
console.log('scan done, files:', files.length);
