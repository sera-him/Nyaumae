// 狡兔三窟题库全量校验：约束合法性 + 独立求解器统计解的个数
import fs from 'node:fs';

const bank = JSON.parse(fs.readFileSync('E:/app/src/game/threeHoles/puzzles.generated.json', 'utf8'));

// 与 src/game/threeHoles/puzzleGen.ts DIFFICULTIES 保持一致
const DIFF = {
  'very-easy': { n: 4, k: 1 },
  easy: { n: 6, k: 1 },
  medium: { n: 8, k: 1 },
  normal: { n: 10, k: 1 },
  hard: { n: 10, k: 2 },
  'very-hard': { n: 12, k: 2 },
  nightmare: { n: 14, k: 2 },
  hell: { n: 14, k: 3 },
  purgatory: { n: 18, k: 3 },
  dream: { n: 20, k: 4 },
  'dream-ex': { n: 24, k: 5 },
  ragnarok: { n: 32, k: 6 },
};

function decode(rows, n) {
  if (rows.length !== n) throw new Error(`rows length ${rows.length} != ${n}`);
  return rows.map((r) => {
    if (r.length !== n) throw new Error(`row len ${r.length} != ${n}`);
    return [...r].map((c) => parseInt(c, 36));
  });
}

function regionsConnected(regions, n) {
  const sizes = Array(n).fill(0);
  const first = Array(n).fill(-1);
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const v = regions[r][c];
    if (!Number.isInteger(v) || v < 0 || v >= n) return { ok: false, reason: `bad label ${v}` };
    sizes[v]++;
    if (first[v] < 0) first[v] = r * n + c;
  }
  for (let v = 0; v < n; v++) {
    if (first[v] < 0) return { ok: false, reason: `region ${v} empty` };
    const seen = new Uint8Array(n * n);
    const q = [first[v]];
    seen[first[v]] = 1;
    let reached = 0;
    while (q.length) {
      const cur = q.shift();
      reached++;
      const cr = Math.floor(cur / n), cc = cur % n;
      for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const nr = cr + dr, nc = cc + dc;
        if (nr < 0 || nr >= n || nc < 0 || nc >= n) continue;
        const nx = nr * n + nc;
        if (!seen[nx] && regions[nr][nc] === v) { seen[nx] = 1; q.push(nx); }
      }
    }
    if (reached !== sizes[v]) return { ok: false, reason: `region ${v} disconnected` };
  }
  return { ok: true };
}

// 独立解数统计：行枚举 + 回溯，最多数到 2 个解；node 上限保护
function countSolutions(p, n, k, regions, givensMap, nodeCap) {
  const fixed = Array.from({ length: n }, () => Array(n).fill(null));
  for (const [cell, val] of givensMap) {
    fixed[Math.floor(cell / n)][cell % n] = val;
  }
  // 每行候选列子集：大小 k、行内不相邻、符合 givens
  const rowCands = [];
  for (let r = 0; r < n; r++) {
    const must = [];
    for (let c = 0; c < n; c++) if (fixed[r][c] === 1) must.push(c);
    const cands = [];
    const rec = (start, chosen) => {
      if (chosen.length === k) {
        if (must.every((m) => chosen.includes(m))) cands.push([...chosen]);
        return;
      }
      for (let c = start; c < n; c++) {
        if (fixed[r][c] === 0) continue;
        if (chosen.some((x) => Math.abs(x - c) <= 1)) continue;
        rec(c + 2, [...chosen, c]);
      }
    };
    rec(0, []);
    rowCands.push(cands);
  }
  let nodes = 0;
  let solutions = 0;
  let aborted = false;
  const colCount = Array(n).fill(0);
  const regCount = Array(n).fill(0);

  // 预计算：每行之后剩余行中各区域的格子数
  const remCells = Array.from({ length: n + 1 }, () => Array(n).fill(0));
  for (let r = n - 1; r >= 0; r--) {
    for (let rg = 0; rg < n; rg++) remCells[r][rg] = remCells[r + 1][rg];
    for (let c = 0; c < n; c++) remCells[r][regions[r][c]]++;
  }
  function dfs(r, prevCols) {
    if (solutions >= 2 || aborted) return;
    if (r === n) {
      if (colCount.every((x) => x === k) && regCount.every((x) => x === k)) solutions++;
      return;
    }
    for (const cols of rowCands[r]) {
      nodes++;
      if (nodes > nodeCap) { aborted = true; return; }
      let ok = true;
      for (const c of cols) {
        if (prevCols.some((pc) => Math.abs(pc - c) <= 1)) { ok = false; break; }
        if (colCount[c] >= k) { ok = false; break; }
        if (regCount[regions[r][c]] >= k) { ok = false; break; }
      }
      if (!ok) continue;
      for (const c of cols) { colCount[c]++; regCount[regions[r][c]]++; }
      // 前向剪枝：区域缺口必须能被剩余行填满
      for (let rg = 0; rg < n && ok; rg++) {
        if (regCount[rg] > k || remCells[r + 1][rg] < k - regCount[rg]) ok = false;
      }
      if (ok) dfs(r + 1, cols);
      for (const c of cols) { colCount[c]--; regCount[regions[r][c]]--; }
      if (solutions >= 2 || aborted) return;
    }
  }
  dfs(0, []);
  return { solutions, aborted, nodes };
}

const report = { total: bank.puzzles.length, violations: [], unique: 0, multi: 0, none: 0, unsolved: 0 };

for (const p of bank.puzzles) {
  const issues = [];
  const def = DIFF[p.difficultyId];
  if (!def) { issues.push(`未知难度 ${p.difficultyId}`); }
  const n = p.n, k = p.k;
  if (def && (def.n !== n || def.k !== k)) issues.push(`n/k 与难度表不符: ${n}/${k} vs ${def.n}/${def.k}`);

  let regions, solution;
  try {
    regions = decode(p.regions, n);
    solution = decode(p.solution, n).map((row) => row.map((v) => v === 1));
  } catch (e) { issues.push(e.message); }

  if (!issues.length) {
    // 区域连通
    const conn = regionsConnected(regions, n);
    if (!conn.ok) issues.push(conn.reason);
    // 解约束
    const rowCnt = Array(n).fill(0), colCnt = Array(n).fill(0), regCnt = Array(n).fill(0);
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      if (solution[r][c]) { rowCnt[r]++; colCnt[c]++; regCnt[regions[r][c]]++; }
    }
    if (!rowCnt.every((x) => x === k)) issues.push(`行计数不符: ${rowCnt.join(',')}`);
    if (!colCnt.every((x) => x === k)) issues.push(`列计数不符: ${colCnt.join(',')}`);
    if (!regCnt.every((x) => x === k)) issues.push(`区计数不符: ${regCnt.join(',')}`);
    // 八邻域
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      if (!solution[r][c]) continue;
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        const nr = r + dr, nc = c + dc;
        if (nr >= 0 && nr < n && nc >= 0 && nc < n && solution[nr][nc]) issues.push(`相邻兔洞 (${r},${c})-(${nr},${nc})`);
      }
    }
    // givens
    const givens = p.givens ?? (p.clues ?? []).map((cell) => ({ cell, value: 1 }));
    const seen = new Set();
    for (const g of givens) {
      const r = Math.floor(g.cell / n), c = g.cell % n;
      if (!Number.isInteger(g.cell) || r < 0 || r >= n || c < 0 || c >= n) issues.push(`given 越界 ${g.cell}`);
      else if (g.value !== 0 && g.value !== 1) issues.push(`given 值非法 ${g.value}`);
      else if (solution[r][c] !== (g.value === 1)) issues.push(`given 与解不符 @${g.cell}`);
      if (seen.has(g.cell)) issues.push(`given 重复 ${g.cell}`);
      seen.add(g.cell);
    }
    if (p.certificate.clueCount !== undefined && p.certificate.clueCount !== givens.length)
      issues.push(`clueCount ${p.certificate.clueCount} != givens ${givens.length}`);
    if (p.certificate.status !== 'INFEASIBLE') issues.push(`certificate status ${p.certificate.status}`);
    if (!p.certificate.regionsConnected) issues.push('certificate regionsConnected=false');
    if (!p.certificate.solutionValid) issues.push('certificate solutionValid=false');
    if (p.certificate.naturalRegions !== true) issues.push('certificate naturalRegions!=true');

    // 独立解数（大棋盘给节点上限）
    const nodeCap = n <= 12 ? 5_000_000 : 300_000;
    const givensMap = givens.map((g) => [g.cell, g.value]);
    const res = countSolutions(p, n, k, regions, givensMap, nodeCap);
    if (res.aborted) {
      report.unsolved++;
      console.log(`[${p.id}] n=${n} k=${k} 独立求解中止(node=${res.nodes})，以 CP-SAT 证书为准`);
    } else if (res.solutions === 1) {
      report.unique++;
    } else if (res.solutions === 0) {
      report.none++;
      issues.push('独立求解器找到 0 个解（无解？）');
    } else {
      report.multi++;
      issues.push(`独立求解器找到 ${res.solutions} 个解（多解）`);
    }
  }

  if (issues.length) {
    report.violations.push({ id: p.id, n, k, issues });
    console.log(`[${p.id}] 违例: ${issues.join('; ')}`);
  } else {
    console.log(`[${p.id}] n=${n} k=${k} 约束通过，解数=${report.unique || report.multi || report.none ? '' : ''}`);
  }
}

console.log('\n===== 汇总 =====');
console.log('总题数:', report.total);
console.log('违例题数:', report.violations.length);
console.log('唯一解:', report.unique, '| 多解:', report.multi, '| 无解:', report.none, '| 大棋盘未独立重解:', report.unsolved);
if (report.violations.length) console.log(JSON.stringify(report.violations, null, 2));
