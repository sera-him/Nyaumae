import { useState, useCallback, useEffect, useRef } from 'react';
import { L } from '@/lib/translations/manual';
import { useLocale } from '@/hooks/useLocale';

import { DIFFICULTIES, DIFFICULTY_EN, createMazeState, moveForward, turnLeft, turnRight, getFeedback, shortestPathLength, hexCellCount } from '@/game/hellMaze/mazeGen';
import type { MazeState } from '@/game/hellMaze/types';
import { hexKey, hexNeighbor, DIR_NAMES } from '@/game/hellMaze/types';

const H3 = Math.sqrt(3) / 2;

function hexVertices(cx: number, cy: number, s: number): string {
  const pts = [
    [cx, cy - s],
    [cx + s * H3, cy - s / 2],
    [cx + s * H3, cy + s / 2],
    [cx, cy + s],
    [cx - s * H3, cy + s / 2],
    [cx - s * H3, cy - s / 2],
  ];
  return pts.map(p => p.join(',')).join(' ');
}

// Edge vertices for each of the 6 hex directions
const EDGE_VERTICES: [number, number][] = [
  [1, 2], // dir 0 (1,0)  → right
  [2, 3], // dir 1 (0,1)  → ↘
  [3, 4], // dir 2 (-1,1) → ↙
  [4, 5], // dir 3 (-1,0) → left
  [5, 0], // dir 4 (0,-1) → ↖
  [0, 1], // dir 5 (1,-1) → ↗
];

function hexCenter(q: number, r: number, s: number): [number, number] {
  return [s * H3 * (2 * q + r), s * 1.5 * r];
}

function MazeMap({ state }: { state: MazeState }) {
  const { radius, walls, start, end, targets, playerPos, collected, exitDir } = state;
  const R = radius;
  const s = Math.max(4, Math.min(22, Math.floor(500 / (R * 2 + 1))));
  const padding = s * 2;
  const playerKey = hexKey(playerPos.q, playerPos.r);
  const endKey = hexKey(end.q, end.r);
  const startKey = hexKey(start.q, start.r);
  const targetSet = new Set(targets.map(t => hexKey(t.q, t.r)));
  const collectedSet = collected;

  // SVG viewport size
  const maxDim = R * s * 3 + padding * 2;

  const elements: React.ReactNode[] = [];
  const wallElements: React.ReactNode[] = [];

  for (let q = -R; q <= R; q++) {
    const r1 = Math.max(-R, -q - R);
    const r2 = Math.min(R, -q + R);
    for (let r = r1; r <= r2; r++) {
      const key = hexKey(q, r);
      const [cx, cy] = hexCenter(q, r, s);
      const vx = cx + padding + radius * s * 1.5;
      const vy = cy + padding + radius * s;

      // Determine fill color
      let fill = '#1a1a2e';
      if (key === playerKey) fill = '#f59e0b';
      else if (key === endKey) fill = collectedSet.size >= targets.length ? '#06b6d4' : '#1e3a5f';
      else if (key === startKey) fill = '#065f46';
      else if (targetSet.has(key) && !collectedSet.has(key)) fill = '#b91c1c';
      else if (targetSet.has(key)) fill = '#92400e';

      let label = '';
      if (key === playerKey) label = '😵';
      else if (key === endKey) label = collectedSet.size >= targets.length ? '★' : '☆';
      else if (key === startKey) label = 'S';
      else if (targetSet.has(key) && !collectedSet.has(key)) label = '!';

      elements.push(
        <polygon
          key={key}
          points={hexVertices(vx, vy, s * 0.88)}
          fill={fill}
          stroke="#334155"
          strokeWidth={0.5}
        />
      );
      if (label) {
        elements.push(
          <text
            key={`t-${key}`}
            x={vx}
            y={vy + 1}
            textAnchor="middle"
            dominantBaseline="middle"
            fill="#fff"
            fontSize={Math.max(6, s * 0.55)}
            fontWeight="bold"
          >
            {label}
          </text>
        );
      }

      const pts = hexVertices(vx, vy, s * 0.88).split(' ').map(p => p.split(',').map(Number));

      // Draw walls
      for (let d = 0; d < 6; d++) {
        const n = hexNeighbor(q, r, d);
        const nk = hexKey(n.q, n.r);
        const wk = [key, nk].sort().join('|');
        if (!walls.has(wk)) continue;

        if (key > nk) continue;

        const [v1, v2] = EDGE_VERTICES[d];
        const p1 = pts[v1];
        const p2 = pts[v2];

        wallElements.push(
          <line
            key={`w-${wk}`}
            x1={p1[0]}
            y1={p1[1]}
            x2={p2[0]}
            y2={p2[1]}
            stroke="#ef4444"
            strokeWidth={Math.max(1.5, s * 0.15)}
            strokeLinecap="round"
          />
        );
      }

      // Draw outer walls (outward-facing edges on perimeter)
      for (let d = 0; d < 6; d++) {
        const n = hexNeighbor(q, r, d);
        if (Math.abs(n.q) <= R && Math.abs(n.r) <= R && Math.abs(n.q + n.r) <= R) continue;

        // Skip exit door
        if (key === endKey && d === exitDir) continue;

        const [v1, v2] = EDGE_VERTICES[d];
        const p1 = pts[v1];
        const p2 = pts[v2];

        wallElements.push(
          <line
            key={`ow-${key}-${d}`}
            x1={p1[0]}
            y1={p1[1]}
            x2={p2[0]}
            y2={p2[1]}
            stroke="#ef4444"
            strokeWidth={Math.max(1.5, s * 0.15)}
            strokeLinecap="round"
          />
        );
      }
    }
  }

  return (
    <svg
      viewBox={`0 0 ${maxDim} ${maxDim}`}
      className="w-full max-w-[500px] h-auto bg-nc-bg rounded-xl"
    >
      {elements}
      {wallElements}
    </svg>
  );
}

function formatTime(ms: number): string {
  const s = Math.floor(ms / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export default function HellMaze() {
  const _en = useLocale() === 'en';
  const [diffIdx, setDiffIdx] = useState(0);
  const [state, setState] = useState<MazeState | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const startTimeRef = useRef(0);

  const start = useCallback(() => {
    setState(createMazeState(DIFFICULTIES[diffIdx]));
    startTimeRef.current = Date.now();
    setElapsed(0);
  }, [diffIdx]);

  useEffect(() => {
    if (!state || state.won || state.surrendered) {
      if (startTimeRef.current) setElapsed(Date.now() - startTimeRef.current);
      return;
    }
    const id = setInterval(() => setElapsed(Date.now() - startTimeRef.current), 200);
    return () => clearInterval(id);
  }, [state, state?.won, state?.surrendered]);

  const surrender = useCallback(() => {
    setState((current) => current ? { ...current, surrendered: true } : current);
  }, []);

  const turnLeftAction = useCallback(() => {
    setState((current) => {
      if (!current || current.won || current.surrendered) return current;
      turnLeft(current);
      return { ...current };
    });
  }, []);

  const moveForwardAction = useCallback(() => {
    setState((current) => {
      if (!current || current.won || current.surrendered) return current;
      moveForward(current);
      return { ...current };
    });
  }, []);

  const turnRightAction = useCallback(() => {
    setState((current) => {
      if (!current || current.won || current.surrendered) return current;
      turnRight(current);
      return { ...current };
    });
  }, []);

  // MAZE-02: keyboard bindings for the three actions. Held-key repeat is
  // ignored (one step per real keydown), and keys are not captured while
  // focus is inside an input/select/textarea or a contenteditable region.
  useEffect(() => {
    if (!state || state.won || state.surrendered) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'SELECT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return;
      let action: (() => void) | null = null;
      if (event.key === 'ArrowLeft' || event.code === 'KeyA') action = turnLeftAction;
      else if (event.key === 'ArrowUp' || event.code === 'KeyW') action = moveForwardAction;
      else if (event.key === 'ArrowRight' || event.code === 'KeyD') action = turnRightAction;
      if (!action) return;
      event.preventDefault();
      action();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [state, turnLeftAction, moveForwardAction, turnRightAction]);

  if (!state) {
    return (
      <div className="min-h-screen bg-nc-bg text-nc-text flex flex-col items-center gap-6 p-6">
        <h2 className="text-3xl font-bold">{L("地狱迷宫·VI")}</h2>

        <div className="max-w-md text-xs text-nc-text-secondary bg-nc-bg-secondary rounded-xl p-4 space-y-1.5 border border-white/5">
          <p><span className="text-amber-400">●</span> {L("六边形蜂窝迷宫，全盲。你看不到地图。")}</p>
          <p><span className="text-amber-400">●</span> {L("起点在正中央，初始方向朝右（→）。")}</p>
          <p><span className="text-amber-400">●</span> {L("终点是围墙上一道打开的边，找到它并朝外穿越即获胜。")}</p>
          <p><span className="text-amber-400">●</span> {L("仅三个操作键：↺ 左转 60° / ↑ 前进 / ↻ 右转 60°。")}</p>
          <p><span className="text-amber-400">●</span> {_en ? 'Three boolean cues: path ahead? Target? Facing the exit door?' : L("三条布尔反馈：前进成功？目标点？终点了？")}</p>
          <p><span className="text-amber-400">●</span> {L("找到出口的边，面对它按下前进即可逃脱获胜。")}</p>
          <p><span className="text-amber-400">●</span> {L("投降后公布全图 + 位置 + 方向。")}</p>
        </div>
        <label htmlFor="hell-maze-difficulty" className="text-sm font-medium text-nc-text">{L("选择难度")}</label>
        <select
          id="hell-maze-difficulty"
          name="hell-maze-difficulty"
          aria-describedby="hell-maze-difficulty-help"
          value={diffIdx}
          onChange={e => setDiffIdx(Number(e.target.value))}
          className="bg-nc-bg-secondary border border-white/10 rounded-lg px-4 py-2 text-nc-text"
        >
          {DIFFICULTIES.map((d, i) => (
            <option key={i} value={i}>{_en ? DIFFICULTY_EN[d.name] : d.name}{L("（半径")}{Math.floor(d.radius)}{L("，共 ")}{hexCellCount(d.radius)}{L("格 / ")}{d.targets}{L("目标）")}</option>
          ))}
        </select>
        <p id="hell-maze-difficulty-help" className="sr-only">{L("选择难度会改变迷宫半径和需要收集的目标数量。")}</p>
        <button
          type="button"
          onClick={start}
          aria-label={L("使用所选难度开始挑战")}
          className="px-8 py-3 bg-gradient-to-r from-red-700 to-red-600 rounded-xl font-bold text-lg hover:from-red-600 hover:to-red-500 transition-all"
        >
          {L("开始挑战\n        ")}</button>
      </div>
    );
  }

  const isOver = state.surrendered || state.won;

  if (isOver) {
    // Par = fewest steps from start to exit; the grade is relative to it so the
    // letter means the same thing at every difficulty.
    const par = shortestPathLength(state);
    const ratio = par > 0 ? state.steps / par : Infinity;
    const grade = ratio <= 1.5 ? 'S' : ratio <= 2.5 ? 'A' : ratio <= 4 ? 'B' : 'C';

    return (
      <div className="min-h-screen bg-nc-bg text-nc-text flex flex-col items-center gap-6 p-6">
        <h2 className="text-3xl font-bold text-red-400">{L("迷 宫 揭 秘")}</h2>
        <p className="text-sm text-nc-text-muted">{_en ? DIFFICULTY_EN[DIFFICULTIES[diffIdx].name] : DIFFICULTIES[diffIdx].name}</p>

        <div className="flex flex-wrap gap-3 justify-center text-xs bg-nc-bg-secondary rounded-lg px-4 py-2">
          <span>{L("😵 位置：(")}{state.playerPos.q}, {state.playerPos.r})</span>
          <span>{L("🧭 朝向：")}{DIR_NAMES[state.playerDir]}</span>
          <span>{L("🚪 出口：(")}{state.end.q},{state.end.r})→{DIR_NAMES[state.exitDir]}</span>
          <span>👣 {state.steps}{L("步")}</span>
          <span>🎯 {L("最短步数 ")}{par > 0 ? par : '—'}</span>
          <span>⏱ {formatTime(elapsed)}</span>
        </div>

        <div className="flex flex-wrap gap-3 text-[10px] text-nc-text-muted">
          <span><span className="text-red-500">■</span> {L("墙壁")}</span>
          <span><span className="text-amber-500">■</span> {L("当前位置")}</span>
          <span><span className="text-green-800">■</span> {L("起点")}</span>
          <span><span className="text-red-800">■</span> {L("未收集!")}</span>
          <span><span className="text-amber-800">■</span> {L("已收集✓")}</span>
          <span><span className="text-cyan-600">■</span> {L("终点")}</span>
        </div>

        <MazeMap state={state} />

        {state.won && (
          <p className="text-xs text-amber-400">
            {L("✨ 通关！评级：")}{grade}
          </p>
        )}

        <button onClick={() => setState(null)} className="px-6 py-2 rounded-lg bg-nc-bg-secondary border border-white/10 hover:border-white/30 transition-all">{L("返回")}</button>
      </div>
    );
  }

  const [b1, b2, b3] = getFeedback(state);
  const feedbackSummary = _en
    ? `Path ahead ${b1 ? 'clear' : 'blocked'}; ${b2 ? 'target found' : 'no target here'}; ${b3 ? 'on exit cell facing the door' : 'not on the exit cell or not facing the door'}.`
    : `前方${b1 ? '可通行' : '受阻'}；${b2 ? '发现目标' : '当前没有目标'}；${b3 ? '正对出口门' : '不在出口格或未正对门'}。`;

  return (
    <div className="min-h-screen bg-nc-bg text-nc-text flex flex-col items-center gap-8 p-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold">{L("地狱迷宫·VI")}</h2>
        <p className="text-sm text-nc-text-muted">{_en ? DIFFICULTY_EN[DIFFICULTIES[diffIdx].name] : DIFFICULTIES[diffIdx].name}</p>
      </div>

      <div className="grid grid-cols-3 gap-4 w-full max-w-xs" role="status" aria-live="polite" aria-atomic="true" aria-label={L("迷宫行动反馈")}>
        <span className="sr-only">{feedbackSummary}</span>
        <div className={`maze-feedback rounded-xl p-4 text-center border ${b1 ? 'bg-emerald-900/40 border-emerald-500/40' : 'bg-red-900/40 border-red-500/40'}`} data-status={b1 ? 'success' : 'blocked'} aria-label={_en ? (b1 ? 'Path ahead clear' : 'Path ahead blocked') : (b1 ? '前方可通行' : '前方受阻')}>
          <div className="text-xs text-nc-text-muted mb-1">{_en ? 'Path ahead' : '前方可通行'}</div>
          <div className="text-2xl">{b1 ? '✓' : '✗'}</div>
        </div>
        <div className={`maze-feedback rounded-xl p-4 text-center border ${b2 ? 'bg-amber-900/40 border-amber-500/40' : 'bg-nc-bg-secondary border-white/10'}`} data-status={b2 ? 'target' : 'idle'} aria-label={_en ? (b2 ? 'Target found' : 'No target here') : (b2 ? '发现目标点' : '当前没有目标点')}>
          <div className="text-xs text-nc-text-muted mb-1">{L("目标点")}</div>
          <div className="text-2xl">{b2 ? '●' : '○'}</div>
        </div>
        <div className={`maze-feedback rounded-xl p-4 text-center border ${b3 ? 'bg-cyan-900/40 border-cyan-500/40' : 'bg-nc-bg-secondary border-white/10'}`} data-status={b3 ? 'finish' : 'idle'} aria-label={_en ? (b3 ? 'On exit cell facing the door' : 'Not on exit cell or not facing the door') : (b3 ? '位于出口格且正对出口门' : '不在出口格或未正对出口门')}>
          <div className="text-xs text-nc-text-muted mb-1">{_en ? 'Facing exit door' : '正对出口门'}</div>
          <div className="text-2xl">{b3 ? '★' : '☆'}</div>
        </div>
      </div>

      <div className="flex gap-4 items-center">
        <button
          type="button"
          onClick={turnLeftAction}
          aria-label={L("向左转六十度")}
          className="maze-control w-16 h-16 rounded-full bg-nc-bg-secondary border border-white/10 text-2xl hover:bg-white/5 active:scale-95 transition-all"
        >↺</button>
        <button
          type="button"
          onClick={moveForwardAction}
          aria-label={L("向前移动")}
          className="maze-control is-primary w-20 h-20 rounded-full bg-gradient-to-b from-amber-600/80 to-amber-800/80 text-3xl border border-amber-500/30 hover:from-amber-500/80 active:scale-95 transition-all"
        >↑</button>
        <button
          type="button"
          onClick={turnRightAction}
          aria-label={L("向右转六十度")}
          className="maze-control w-16 h-16 rounded-full bg-nc-bg-secondary border border-white/10 text-2xl hover:bg-white/5 active:scale-95 transition-all"
        >↻</button>
      </div>

      <div className="flex gap-2 text-xs text-nc-text-muted">
        <span className="px-2 py-1 rounded bg-nc-bg-secondary">⏱ {formatTime(elapsed)}</span>
        <span className="px-2 py-1 rounded bg-nc-bg-secondary">{L("步数 ")}{state.steps}</span>
        <span className="px-2 py-1 rounded bg-nc-bg-secondary">{L("已收集 ")}{state.collected.size}/{state.targets.length}</span>
      </div>

      <button
        type="button"
        onClick={surrender}
        aria-label={L("投降并显示完整迷宫")}
        className="px-4 py-1.5 text-xs rounded border border-red-800/50 text-red-400 hover:bg-red-900/30 transition-all"
      >{L("投降")}</button>
    </div>
  );
}
