const fs = require('fs');
const t = fs.readFileSync('E:/app/src/lib/translations/manualExtra.ts', 'utf8');
const m = t.match(/export const MANUAL_EXTRA[^=]*=\s*([\s\S]*?);\s*$/);
if (!m) { console.error('export block not found'); process.exit(1); }
let expr = m[1].trim();
try {
  const obj = eval('(' + expr + ')');
  const keys = Object.keys(obj);
  console.log('parsed OK, entries:', keys.length);
  const vals = ['Target point', 'Maze revealed', 'Self-Observation Archive', 'Three boolean cues: path ahead? Target? Facing the exit door?'];
  vals.forEach(v => console.log('  contains', JSON.stringify(v), ':', Object.values(obj).includes(v)));
} catch (e) {
  console.error('PARSE FAIL:', e.message);
  process.exit(1);
}
