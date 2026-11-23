import fs from 'node:fs';
const d = JSON.parse(fs.readFileSync('E:/app/docs/audit-2026-11-22/tools/eng-console-results.json', 'utf8'));
let errPages = 0, warnPages = 0, totalErr = 0, totalWarn = 0;
for (const r of d) {
  totalErr += r.errorCount; totalWarn += r.warningCount;
  if (r.errorCount > 0) errPages++;
  if (r.warningCount > 0) warnPages++;
}
console.log('routes:', d.length, 'errorPages:', errPages, 'warnPages:', warnPages, 'totalErr:', totalErr, 'totalWarn:', totalWarn);
for (const r of d) console.log(`${r.slug}\t${r.errorCount}\t${r.warningCount}\t${r.title}`);
