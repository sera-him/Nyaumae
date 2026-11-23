const fs = require('fs');
const t = fs.readFileSync('E:/app/src/lib/translations/manualExtra.ts', 'utf8');
const m = t.match(/export const MANUAL_EXTRA[^=]*=\s*\{([\s\S]*)\};?/);
const body = m[1];
const keys = [...body.matchAll(/^\s*"((?:[^"\\]|\\.)*)"\s*:/gm)].map(x => x[1]);
const seen = {};
keys.forEach(k => { seen[k] = (seen[k] || 0) + 1; });
const dup = Object.entries(seen).filter(([, c]) => c > 1);
console.log('total keys:', keys.length);
console.log('duplicates:', JSON.stringify(dup, null, 2));
// print line numbers for duplicates
const lines = t.split('\n');
for (const [k] of dup) {
  lines.forEach((ln, i) => {
    if (ln.includes(`"${k}"`)) console.log(`  line ${i + 1}: ${ln.trim()}`);
  });
}
