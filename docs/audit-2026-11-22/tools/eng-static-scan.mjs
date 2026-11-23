import fs from 'node:fs';
import path from 'node:path';

const SRC = 'E:/app/src';
const OUT = 'E:/app/docs/audit-2026-11-22/tools/eng-static-scan.json';

function walk(dir, acc = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(p, acc);
    else if (/\.(ts|tsx)$/.test(ent.name)) acc.push(p);
  }
  return acc;
}

const files = walk(SRC);

// --- load guard ids from generated file ---
const guardRaw = fs.readFileSync('E:/app/src/lib/generated/routeGuardData.generated.ts', 'utf8');
const characterIds = new Set([...guardRaw.matchAll(/\{"id":"([^"]+)","name":/g)].map((m) => m[1]));
const storyIds = new Set([...guardRaw.matchAll(/\{"id":"([^"]+)","title":/g)].map((m) => m[1]));

const worldSections = new Set(['overview', 'qet', 'timeline', 'organizations', 'settings', 'dictionary', 'pacific-islands', 'prime-focus']);
const miiaSections = new Set(['world', 'math', 'poems']);
const mathSections = new Set(['fsiii', 'fla', 'height-weight']);
const characterFilters = new Set(['all', 'mia-family', 'zhehua', 'yin', 'delansi', 'grownup-country', 'other']);
const providerIds = new Set(['deepseek','openai','claude','gemini','copilot','glm','mimo','qwen','moonshot','baichuan','ernie','minimax','stepfun','coze','groq','perplexity','opencode']);
const playgroundItems = {
  'cat-machine':'games','city-builder':'games',stellar:'games','compound-chess':'games','box-battle':'games',
  'super-24':'games','skill-tic-tac-toe':'games','hell-maze-vi':'games','cunning-rabbit':'games',quiz:'games',
  'fractal-echo':'games','neural-echo':'games','neural-clash':'games','cat-mouse':'games','giant-catch':'games',
  'dont-touch-cat-2':'scratch','knife-vs-archer':'scratch','royal-chess':'scratch','number-klotski':'scratch',
  'super-brain':'scratch','red-vs-blue':'scratch','kitten-world-1':'scratch','welcome-to-1v1':'scratch',
  'cat-mouse-38':'scratch','honeycomb-maze':'scratch','reinforcement-simulator':'scratch','reach-finish':'rules',
};

const exactRoutes = new Set(['/', '/world', '/miia', '/math', '/playground', '/settings', '/chat', '/api',
  '/characters', '/stories', '/codex', '/nctb', '/analytics', '/other', '/okcomputer', '/cat-mouse', '/neural-clash',
  '/playground/games', '/playground/scratch', '/playground/rules', '/chat/ocean', '/chat/sweetdream', '/chat/aurora',
  '/settings/ai', '/chat/legacy']);

function validate(target) {
  const clean = target.split(/[?#]/, 1)[0].replace(/\/+$/, '') || '/';
  if (exactRoutes.has(clean)) return { ok: true, reason: 'exact' };
  const segs = clean.split('/').filter(Boolean);
  if (segs.length === 0) return { ok: true, reason: 'root' };
  const [a, b, c] = segs;
  if (a === 'world' && b && worldSections.has(b)) return { ok: true, reason: 'world section' };
  if (a === 'miia' && b && miiaSections.has(b)) return { ok: true, reason: 'miia section' };
  if (a === 'math' && b && mathSections.has(b)) return { ok: true, reason: 'math section' };
  if (a === 'characters' && !b) return { ok: true, reason: 'characters root' };
  if (a === 'characters' && b && (characterIds.has(b) || characterFilters.has(b))) return { ok: true, reason: 'character id' };
  if (a === 'stories' && !b) return { ok: true, reason: 'stories root' };
  if (a === 'stories' && b && storyIds.has(b)) {
    if (!c) return { ok: true, reason: 'story id' };
    if (c === 'chapters' || c === 'parts') return { ok: true, reason: 'story chapter/part' };
    return { ok: false, reason: `unknown stories segment "${c}"` };
  }
  if (a === 'api' && !b) return { ok: true, reason: 'api root' };
  if (a === 'api' && b && providerIds.has(b)) return { ok: true, reason: 'provider id' };
  if (a === 'playground' && ['games','scratch','rules'].includes(b) && !c) return { ok: true, reason: 'playground category' };
  if (a === 'playground' && ['games','scratch','rules'].includes(b) && c) {
    const cat = playgroundItems[c];
    if (cat && cat === b) return { ok: true, reason: 'playground item' };
    return { ok: false, reason: `playground item "${c}" not in category ${b}` };
  }
  return { ok: false, reason: 'no matching route pattern' };
}

const linkTargets = [];
const emptyHrefs = [];
const navigateCalls = [];

const reLink = /<(?:Link|NavLink)\b[^>]*\bto=["'`]([^"'`]+)["'`]/g;
const reToAttr = /\bto=["'`]([^"'`]+)["'`]/g;
const reNavigate = /\bnavigate\(\s*["'`]([^"'`]+)["'`]/g;
const reHrefHash = /\bhref=["']#(.*?)["']/g;

for (const f of files) {
  const rel = path.relative(SRC, f).replace(/\\/g, '/');
  const src = fs.readFileSync(f, 'utf8');
  let m;
  while ((m = reLink.exec(src))) {
    linkTargets.push({ file: rel, target: m[1], kind: 'Link/to' });
  }
  while ((m = reNavigate.exec(src))) {
    navigateCalls.push({ file: rel, target: m[1], kind: 'navigate' });
  }
  while ((m = reHrefHash.exec(src))) {
    emptyHrefs.push({ file: rel, hash: m[1] === '' ? '#' : `#${m[1]}` });
  }
}

// include any remaining to= attr not captured by Link regex (e.g. components)
for (const f of files) {
  const rel = path.relative(SRC, f).replace(/\\/g, '/');
  const src = fs.readFileSync(f, 'utf8');
  let m;
  while ((m = reToAttr.exec(src))) {
    const t = m[1];
    if (!t.startsWith('/') && !t.startsWith('#') && !t.startsWith('?')) continue;
    if (!linkTargets.some((x) => x.file === rel && x.target === t)) {
      linkTargets.push({ file: rel, target: t, kind: 'to attr' });
    }
  }
}

const allTargets = [...linkTargets, ...navigateCalls];
const broken = [];
const dynamic = [];
for (const t of allTargets) {
  if (t.target.startsWith('#')) continue;
  if (!t.target.startsWith('/')) continue; // relative / dynamic
  if (t.target.includes('${')) {
    dynamic.push({ ...t });
    continue;
  }
  const v = validate(t.target);
  if (!v.ok) broken.push({ ...t, reason: v.reason });
}

// --- page component orphan check ---
const pageDir = path.join(SRC, 'pages');
const pageFiles = fs.readdirSync(pageDir).filter((n) => /\.tsx$/.test(n));
const referenced = new Set();
for (const f of files) {
  const src = fs.readFileSync(f, 'utf8');
  for (const base of pageFiles.map((n) => n.replace(/\.tsx$/, ''))) {
    if (new RegExp(`pages/${base}['"]`).test(src)) referenced.add(base);
  }
}
const orphans = pageFiles.map((n) => n.replace(/\.tsx$/, '')).filter((base) => !referenced.has(base));

const report = {
  totals: { linkTargets: linkTargets.length, navigateCalls: navigateCalls.length, emptyHrefs: emptyHrefs.length, broken: broken.length, dynamic: dynamic.length, orphans },
  broken,
  dynamic,
  emptyHrefs,
  note: '动态/模板字符串目标未参与校验；仅校验字面量绝对路径。',
};
fs.writeFileSync(OUT, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report.totals, null, 2));
console.log('--- broken ---');
for (const b of broken) console.log(`${b.file} -> ${b.target} (${b.reason})`);
console.log('--- empty href ---');
for (const h of emptyHrefs) console.log(`${h.file} ${h.hash}`);
