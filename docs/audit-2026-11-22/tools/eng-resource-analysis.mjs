import fs from 'node:fs';
const d = JSON.parse(fs.readFileSync('E:/app/docs/audit-2026-11-22/tools/eng-console-results.json', 'utf8'));
for (const r of d) {
  if (!r.resources) continue;
  console.log('==', r.slug, r.path);
  const rs = r.resources
    .map((x) => ({ name: x.name, type: x.initiatorType, enc: x.encodedBodySize, dec: x.decodedBodySize, dur: x.duration }))
    .sort((a, b) => b.enc - a.enc)
    .slice(0, 12);
  for (const x of rs) {
    console.log(`  ${(x.enc / 1024).toFixed(0)}KB enc ${(x.dec / 1024).toFixed(0)}KB dec [${x.type}] ${x.name}`);
  }
}
