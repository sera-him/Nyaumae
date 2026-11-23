import {
  DIFFICULTIES, createMazeState, getFeedback, shortestPathLength,
} from '@/game/hellMaze/mazeGen';
import { hexKey, hexNeighbor, wallKey, type MazeState } from '@/game/hellMaze/types';

// 独立从 walls/cells 反推反馈位（不调用 getFeedback），核对引擎是否骗人
function groundTruth(state: MazeState, q: number, r: number, dir: number) {
  const n = hexNeighbor(q, r, dir);
  const nk = hexKey(n.q, n.r);
  const canMove = state.cells.has(nk) && !state.walls.has(wallKey({ q, r }, n));
  const onTarget = state.targets.some((t) => hexKey(t.q, t.r) === hexKey(q, r));
  const facingExit = hexKey(q, r) === hexKey(state.end.q, state.end.r) && dir === state.exitDir;
  return [canMove, onTarget, facingExit] as const;
}

const samples = Number(process.env.MAZE_SAMPLES ?? 60);
const summary: Record<string, { mazes: number; unreachable: number; noPathPar: number; feedbackMismatch: number; checked: number; targetsUnreachable: number }> = {};

for (const diff of DIFFICULTIES) {
  let unreachable = 0, noPathPar = 0, mismatch = 0, checked = 0, targetsUnreachable = 0;
  for (let i = 0; i < samples; i++) {
    const state = createMazeState(diff);
    const par = shortestPathLength(state);
    if (par === -1) unreachable++;
    else noPathPar += 0;
    // 目标点可达性：BFS 收集可达集合
    const startKey = hexKey(state.start.q, state.start.r);
    const seen = new Set<string>([startKey]);
    const q = [state.start];
    while (q.length) {
      const cur = q.shift()!;
      for (let d = 0; d < 6; d++) {
        const n = hexNeighbor(cur.q, cur.r, d);
        const nk = hexKey(n.q, n.r);
        if (!state.cells.has(nk) || seen.has(nk)) continue;
        if (state.walls.has(wallKey(cur, n))) continue;
        seen.add(nk); q.push(n);
      }
    }
    for (const t of state.targets) {
      if (!seen.has(hexKey(t.q, t.r))) targetsUnreachable++;
    }
    // 反馈位抽查：每盘抽 12 个 (cell, dir)
    const cellArr = [...state.cells];
    for (let s = 0; s < 12; s++) {
      const key = cellArr[Math.floor(Math.random() * cellArr.length)];
      const [cq, cr] = key.split(',').map(Number);
      const dir = Math.floor(Math.random() * 6);
      state.playerPos = { q: cq, r: cr };
      state.playerDir = dir;
      const eng = getFeedback(state);
      const truth = groundTruth(state, cq, cr, dir);
      checked++;
      if (eng[0] !== truth[0] || eng[1] !== truth[1] || eng[2] !== truth[2]) mismatch++;
    }
  }
  summary[diff.name] = { mazes: samples, unreachable, noPathPar, feedbackMismatch: mismatch, checked, targetsUnreachable };
}

console.log(JSON.stringify(summary, null, 2));
