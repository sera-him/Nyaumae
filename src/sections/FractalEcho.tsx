import { useEffect, useMemo, useState } from 'react';
import { L } from '@/lib/translations/manual';
import { useLocale } from '@/hooks/useLocale';

import { BookOpen, ChevronDown, ChevronUp, RotateCcw, Sparkles, Target, Zap } from 'lucide-react';
import {
  analyzeBoard,
  applyAiTerrain,
  broadcast,
  colorLabel,
  controllerLabel,
  coordinateLabel,
  createBoardStore,
  getCellController,
  randomSeed,
  targetStats as getTargetStats,
  type Board,
  type BoardCell,
  type BoardStats,
  type BoardStore,
  type Controller,
  type EchoColor,
} from '@/game/recursiveEcho/engine';
import './FractalEcho.css';
import { confirmAction } from '@/lib/confirmAction';
import ResponsiveImage, { READER_IMAGE_WIDTHS } from '@/components/ResponsiveImage';
import { AiDifficultyPicker } from '@/components/AiDifficultyPicker';
import { chooseEchoAiCoordinate } from '@/game/recursiveEcho/ai';
import { DEFAULT_AI_DIFFICULTY, type AiDifficultyLevel } from '@/game/ai/difficulty';

type Player = 'blue' | 'orange';
type Actor = Exclude<EchoColor, 'empty'>;
type ModeId = 'rush' | 'light' | 'medium' | 'high';

interface ModeOption {
  readonly id: ModeId;
  readonly label: string;
  readonly en: string;
  readonly turns: number;
  readonly note: string;
  readonly noteEn: string;
}

interface AiOption {
  readonly moves: number;
  readonly label: string;
  readonly en: string;
}

interface ActionLog {
  readonly turn: number;
  readonly actor: Actor;
  readonly coordinate: number;
  readonly boardCount: bigint;
  readonly detail: string;
}

interface GameSession {
  readonly store: BoardStore;
  readonly root: Board;
  readonly turn: number;
  readonly seed: number;
  readonly aiCoordinates: readonly number[];
  readonly log: readonly ActionLog[];
}

const MODES: readonly ModeOption[] = [
  { id: 'rush', label: '极速', en: 'Rush', turns: 8, note: '8 次', noteEn: '8 actions' },
  { id: 'light', label: '轻度', en: 'Light', turns: 16, note: '16 次', noteEn: '16 actions' },
  { id: 'medium', label: '中等', en: 'Medium', turns: 32, note: '32 次', noteEn: '32 actions' },
  { id: 'high', label: '高强度', en: 'Intense', turns: 64, note: '64 次', noteEn: '64 actions' },
];

const AI_OPTIONS: readonly AiOption[] = [
  { moves: 0, label: '关闭（默认）', en: 'Off (default)' },
  { moves: 1, label: '微扰 · 1 次', en: 'Minor · 1' },
  { moves: 2, label: '轻度 · 2 次', en: 'Light · 2' },
  { moves: 4, label: '中度 · 4 次', en: 'Medium · 4' },
  { moves: 8, label: '混沌 · 8 次', en: 'Chaos · 8' },
];

const PLAYER_COLORS: Record<Player, string> = { blue: '#35c6f4', orange: '#ff8753' };
const COORDINATES = Array.from({ length: 9 }, (_, index) => index);

function popcount(value: number): number {
  let remaining = value >>> 0;
  let count = 0;
  while (remaining > 0) {
    count += remaining & 1;
    remaining >>>= 1;
  }
  return count;
}

function actionPlayer(turnIndex: number): Player {
  return popcount(turnIndex) % 2 === 0 ? 'blue' : 'orange';
}

function formatCount(value: bigint): string {
  return value.toLocaleString('zh-CN');
}

function formatSeed(seed: number): string {
  return `0x${seed.toString(16).padStart(8, '0')}`;
}

function createSession(aiMoves: number): GameSession {
  const store = createBoardStore();
  const seed = randomSeed();
  const terrain = applyAiTerrain(store.empty, aiMoves, seed, store);
  return {
    store,
    root: terrain.root,
    turn: 0,
    seed,
    aiCoordinates: terrain.coordinates,
    log: [],
  };
}

function tokenClass(color: EchoColor): string {
  return `re-token re-token-${color}`;
}

function localColorLabel(color: EchoColor, en: boolean): string {
  if (!en) return colorLabel(color);
  if (color === 'blue') return 'Blue';
  if (color === 'orange') return 'Orange';
  if (color === 'ai') return 'AI';
  return 'Empty';
}

function localControllerLabel(controller: Controller, en: boolean): string {
  if (!en) return controllerLabel(controller);
  if (controller === 'blue') return 'Blue';
  if (controller === 'orange') return 'Orange';
  if (controller === 'ai') return 'AI';
  return 'Neutral';
}

function cellLabel(cell: BoardCell, en: boolean): string {
  if (cell.kind === 'empty') return '·';
  if (cell.kind === 'token') return localColorLabel(cell.color, en);
  const controller = getCellController(cell);
  return `↗ ${controller === 'neutral' ? '—' : localControllerLabel(controller, en)}`;
}

function cellDescription(cell: BoardCell, en: boolean): string {
  if (cell.kind === 'empty') return en ? 'Empty cell' : '空格';
  if (cell.kind === 'token') return `${localColorLabel(cell.color, en)}${en ? ' token' : '色棋子'}`;
  const stats = analyzeBoard(cell.board);
  return en
    ? `Sub-board, ${localControllerLabel(stats.controller, en)} controlled, containing ${formatCount(1n + stats.boardCount)} recursive boards`
    : `子盘，${controllerLabel(stats.controller)}控制，含 ${formatCount(1n + stats.boardCount)} 张递归盘`;
}

function reactionDetail(targets: ReturnType<typeof getTargetStats>, actor: Player, en: boolean): string {
  const own = actor === 'blue' ? targets.blue : targets.orange;
  const enemy = (actor === 'blue' ? targets.orange : targets.blue) + targets.ai;
  return en
    ? `Empty sown ${formatCount(targets.empty)} · own growth ${formatCount(own)} · enemy intrusion ${formatCount(enemy)} · sub-board recursion ${formatCount(targets.subboard)}`
    : `空格播种 ${formatCount(targets.empty)} · 己色生长 ${formatCount(own)} · 敌色入侵 ${formatCount(enemy)} · 子盘递回 ${formatCount(targets.subboard)}`;
}

function resolveWinner(stats: BoardStats, en: boolean): { winner: Player | 'draw'; reason: string } {
  if (stats.controller === 'blue') return { winner: 'blue', reason: en ? 'Blue controls the root board' : '蓝方控制根盘' };
  if (stats.controller === 'orange') return { winner: 'orange', reason: en ? 'Orange controls the root board' : '橙方控制根盘' };

  if (stats.votes.blue !== stats.votes.orange) {
    const winner = stats.votes.blue > stats.votes.orange ? 'blue' : 'orange';
    return { winner, reason: en ? 'No Blue/Orange controller on the root board; root votes compared' : '根盘没有蓝/橙控制者，比较根盘票数' };
  }
  if (stats.controlledBoards.blue !== stats.controlledBoards.orange) {
    const winner = stats.controlledBoards.blue > stats.controlledBoards.orange ? 'blue' : 'orange';
    return { winner, reason: en ? 'Root votes tied; compare total controlled sub-boards' : '根盘票数相同，比较全场受控子盘数' };
  }
  return { winner: 'draw', reason: en ? 'Root votes and total controlled sub-boards are tied' : '根盘票数与全场受控子盘数都相同' };
}

function winnerLabel(winner: Player | 'draw', en: boolean): string {
  if (winner === 'blue') return en ? 'Blue wins' : '蓝方胜出';
  if (winner === 'orange') return en ? 'Orange wins' : '橙方胜出';
  return en ? 'Draw' : '平局';
}

function ControllerChip({ controller, en }: { controller: Controller; en: boolean }) {
  return <span className={`re-controller-chip re-controller-${controller}`}>{localControllerLabel(controller, en)}</span>;
}

function RootBoard({
  root,
  selected,
  onSelect,
  disabled,
  en,
}: {
  readonly root: Board;
  readonly selected: number;
  readonly onSelect: (coordinate: number) => void;
  readonly disabled: boolean;
  readonly en: boolean;
}) {
  return (
    <div className="re-root-board" role="grid" aria-label={L("根盘 3×3 棋盘")}>
      {COORDINATES.map((coordinate) => {
        const cell = root.cells[coordinate];
        if (!cell) return null;
        const cellController = cell.kind === 'board' ? getCellController(cell) : 'neutral';
        return (
          <button
            key={coordinate}
            type="button"
            role="gridcell"
            className={`re-root-cell ${selected === coordinate ? 'is-selected' : ''} ${cell.kind === 'board' ? 'is-subboard' : ''}`}
            onClick={() => onSelect(coordinate)}
            disabled={disabled}
            aria-label={`${coordinateLabel(coordinate)}：${cellDescription(cell, en)}`}
          >
            <span className="re-coordinate">{coordinateLabel(coordinate)}</span>
            <span className={cell.kind === 'token' ? tokenClass(cell.color) : 're-cell-mark'}>{cellLabel(cell, en)}</span>
            {cell.kind === 'board' && <ControllerChip controller={cellController} en={en} />}
          </button>
        );
      })}
    </div>
  );
}

function MiniBoard({ board, en }: { board: Board; en: boolean }) {
  const stats = analyzeBoard(board);
  return (
    <div className="re-mini-board-wrap">
      <div className="re-mini-board" role="img" aria-label={en ? `Sub-board sample, ${localControllerLabel(stats.controller, en)} controlled` : L(`子盘示例，${controllerLabel(stats.controller)}控制`)}>
        {board.cells.map((cell, index) => (
          <span key={index} className={`re-mini-cell ${cell.kind === 'token' ? `re-mini-${cell.color}` : cell.kind === 'board' ? 're-mini-child' : ''}`}>
            {cell.kind === 'empty' ? '' : cell.kind === 'board' ? '↗' : colorLabel(cell.color)}
          </span>
        ))}
      </div>
      <div className="re-mini-copy">
        <span>{L("选中格里的内层样本")}</span>
        <strong><ControllerChip controller={stats.controller} en={en} /> · {formatCount(1n + stats.boardCount)} {L("张盘")}</strong>
      </div>
    </div>
  );
}

export default function FractalEcho() {
  const [mode, setMode] = useState<ModeId>('medium');
  const [aiMoves, setAiMoves] = useState(0);
  const [session, setSession] = useState<GameSession>(() => createSession(0));
  const [selected, setSelected] = useState(4);
  const [showRules, setShowRules] = useState(true);
  const [opponent, setOpponent] = useState<'human' | 'ai'>('ai');
  const [aiLevel, setAiLevel] = useState<AiDifficultyLevel>(DEFAULT_AI_DIFFICULTY);
  const _en = useLocale() === 'en';

  const modeOption = MODES.find((option) => option.id === mode) ?? MODES[2];
  const currentPlayer = actionPlayer(session.turn);
  const finished = session.turn >= modeOption.turns;
  const rootStats = useMemo(() => analyzeBoard(session.root), [session.root]);
  const targets = useMemo(() => getTargetStats(session.root, selected), [session.root, selected]);
  const selectedCell = session.root.cells[selected];
  const endResult = resolveWinner(rootStats, _en);
  const aiControlledBoards = rootStats.controlledBoards.ai;

  const restart = (nextAiMoves = aiMoves) => {
    setSession(createSession(nextAiMoves));
    setSelected(4);
  };

  const confirmRestart = () => session.turn === 0 || finished || confirmAction({
    title: _en ? 'Restart Recursive Echo?' : '重新开始递归回响？',
    consequence: _en ? 'The current turn, board control and recent echo log will be cleared.' : '当前回合、棋盘控制和最近回响记录都会清空。',
  });

  const changeMode = (nextMode: ModeId) => {
    if (!confirmRestart()) return;
    setMode(nextMode);
    setSession(createSession(aiMoves));
    setSelected(4);
  };

  const changeAiMoves = (nextMoves: number) => {
    if (!confirmRestart()) return;
    setAiMoves(nextMoves);
    restart(nextMoves);
  };

  const advanceSession = (current: GameSession, coordinate: number, actor: Player): GameSession => {
    if (current.turn >= modeOption.turns) return current;
    if (actionPlayer(current.turn) !== actor) return current;
    const nextRoot = broadcast(current.root, coordinate, actor, current.store);
    const nextStats = analyzeBoard(nextRoot);
    const entry: ActionLog = {
      turn: current.turn + 1,
      actor,
      coordinate,
      boardCount: nextStats.boardCount,
      detail: reactionDetail(getTargetStats(current.root, coordinate), actor, _en),
    };
    return {
      ...current,
      root: nextRoot,
      turn: current.turn + 1,
      log: [entry, ...current.log].slice(0, 5),
    };
  };

  const applyActionAt = (coordinate: number, actor: Player) => {
    setSession((current) => advanceSession(current, coordinate, actor));
  };

  const applyAction = () => {
    if (finished) return;
    applyActionAt(selected, currentPlayer);
  };

  const aiTurn = opponent === 'ai' && !finished && currentPlayer === 'orange';

  useEffect(() => {
    if (!aiTurn) return undefined;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      if (cancelled) return;
      setSession((current) => {
        if (current.turn >= modeOption.turns) return current;
        if (actionPlayer(current.turn) !== 'orange') return current;
        const choice = chooseEchoAiCoordinate(current.root, 'orange', aiLevel, current.store);
        return advanceSession(current, choice.coordinate, 'orange');
      });
    }, 620);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
    // advanceSession depends on the current mode/locale only; root/turn drive the timer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aiTurn, aiLevel, session.turn, session.root, modeOption.turns]);

  const selectedChild = selectedCell?.kind === 'board' ? selectedCell.board : null;
  const selectionText = selectedCell ? cellDescription(selectedCell, _en) : (_en ? 'Empty cell' : '空格');
  const aiTerrainText = aiMoves === 0
    ? (_en ? 'AI terrain off' : 'AI 地形关闭')
    : (_en
        ? `AI pre-broadcast ${aiMoves} times: ${session.aiCoordinates.map(coordinateLabel).join(', ')}`
        : `AI 预先随机广播 ${aiMoves} 次：${session.aiCoordinates.map(coordinateLabel).join('、')}`);

  return (
    <section className="recursive-echo">
      <header className="re-hero">
        <div>
          <div className="re-kicker"><Sparkles size={13} /> SYNCHRONOUS ECHO · 3×3 · BROADCAST</div>
          <h2>{L("递归回响 ")}<span>{L("同步回响版")}</span></h2>
          <p>{L("同一坐标，所有已存在递归层同时回响。每次行动都在整棵树上按下同一个键。")}</p>
        </div>
        <div className="re-header-actions">
          <button type="button" onClick={() => setShowRules((value) => !value)}>
            <BookOpen size={15} /> {L("规则图 ")}{showRules ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
          <button type="button" className="re-icon-button" onClick={() => { if (confirmRestart()) restart(); }} aria-label={L("重新开始")}>
            <RotateCcw size={16} />
          </button>
        </div>
      </header>

      <div className="re-setup" aria-label={L("对局设置")}>
        <div className="re-setup-block">
          <span className="re-setup-label">{L("对局强度")}</span>
          <div className="re-mode-list">
            {MODES.map((option) => (
              <button
                key={option.id}
                type="button"
                className={mode === option.id ? 'is-active' : ''}
                onClick={() => changeMode(option.id)}
                aria-pressed={mode === option.id}
              >
                <strong>{_en ? option.en : option.label}</strong><small>{_en ? option.noteEn : option.note}</small>
              </button>
            ))}
          </div>
        </div>
        <div className="re-setup-block">
          <span className="re-setup-label">{L("对手")}</span>
          <div className="re-mode-list">
            <button
              type="button"
              className={opponent === 'ai' ? 'is-active' : ''}
              onClick={() => {
                if (opponent === 'ai' || !confirmRestart()) return;
                setOpponent('ai');
                setSession(createSession(aiMoves));
                setSelected(4);
              }}
              aria-pressed={opponent === 'ai'}
            >
              <strong>{L("人机对战")}</strong>
              <small>{_en ? 'You are Blue; the AI is Orange' : '你执蓝，AI 执橙'}</small>
            </button>
            <button
              type="button"
              className={opponent === 'human' ? 'is-active' : ''}
              onClick={() => {
                if (opponent === 'human' || !confirmRestart()) return;
                setOpponent('human');
                setSession(createSession(aiMoves));
                setSelected(4);
              }}
              aria-pressed={opponent === 'human'}
            >
              <strong>{L("双人同屏")}</strong>
              <small>{_en ? 'Both sides by players' : '蓝橙双方都由玩家操作'}</small>
            </button>
          </div>
        </div>
        {opponent === 'ai' && (
          <div className="re-setup-block re-ai-level-block">
            <AiDifficultyPicker
              value={aiLevel}
              onChange={setAiLevel}
              en={_en}
              label="AI 难度"
              showDescription
              compact
            />
          </div>
        )}
        <label className="re-ai-select">
          <span className="re-setup-label">{L("开局 AI 地形")}</span>
          <select value={aiMoves} onChange={(event) => changeAiMoves(Number(event.target.value))}>
            {AI_OPTIONS.map((option) => <option key={option.moves} value={option.moves}>{_en ? option.en : option.label}</option>)}
          </select>
        </label>
        <div className="re-seed">
          <span>{L("本局种子")}</span>
          <code>{formatSeed(session.seed)}</code>
          <small>{L("设置变化会重新开局")}</small>
        </div>
      </div>

      <div className="re-sync-note">
        <Zap size={15} />
        <span><strong>{L("本局规则：")}</strong>{L("共 ")}{modeOption.turns} {L("次行动，蓝/橙各半；第 r 次行动方由 ")}<code>popcount(r−1) mod 2</code> {L("决定（r 从 1 起：0 为蓝，1 为橙），所有模式共用同一条序列的前缀。")}{aiTerrainText}。</span>
      </div>

      <div className="re-score-row">
        <article className="re-player-score re-blue-score">
          <div><span className="re-player-dot" />{L("蓝方受控子盘")}</div>
          <strong>{formatCount(rootStats.controlledBoards.blue)}</strong>
          <small>{L("根盘票数 ")}{formatCount(rootStats.votes.blue)}</small>
        </article>
        <article className="re-root-score">
          <span>{L("根盘控制")}</span>
          <strong><ControllerChip controller={rootStats.controller} en={_en} /></strong>
          <small>{L("蓝 ")}{formatCount(rootStats.votes.blue)} {L("· 橙 ")}{formatCount(rootStats.votes.orange)} · AI {formatCount(rootStats.votes.ai)}</small>
        </article>
        <article className="re-player-score re-orange-score">
          <div>{L("橙方受控子盘")}<span className="re-player-dot" /></div>
          <strong>{formatCount(rootStats.controlledBoards.orange)}</strong>
          <small>{L("根盘票数 ")}{formatCount(rootStats.votes.orange)}</small>
        </article>
      </div>

      <div className="re-sequence" aria-label={L("行动序列")}>
        <span>{L("行动序列")}</span>
        <div className="re-sequence-grid">
          {Array.from({ length: modeOption.turns }, (_, index) => {
            const player = actionPlayer(index);
            return <span key={index} className={`re-sequence-item re-sequence-${player} ${index < session.turn ? 'is-done' : ''} ${index === session.turn && !finished ? 'is-now' : ''}`}><b>{String(index + 1).padStart(2, '0')}</b>{_en ? (player === 'blue' ? 'Blue' : 'Orange') : (player === 'blue' ? '蓝' : '橙')}</span>;
          })}
        </div>
      </div>

      <div className="re-workspace">
        <div className="re-board-panel">
          <div className="re-panel-head">
            <div><span className="re-eyebrow">ROOT BOARD · 3×3</span><h3>{L("选择一个坐标")}</h3></div>
            <div className="re-turn-counter"><span>{L("第")}</span><strong>{Math.min(session.turn + 1, modeOption.turns)}</strong><span>/ {modeOption.turns}</span></div>
          </div>
          <RootBoard root={session.root} selected={selected} onSelect={setSelected} disabled={finished || aiTurn} en={_en} />
          <div className="re-board-legend">
            <span className="re-legend-blue">{L("蓝")}</span><span className="re-legend-orange">{L("橙")}</span><span className="re-legend-ai">{L("AI 地形")}</span><span className="re-legend-child">{L("↗ 子盘")}</span><span>{L("白框 = 当前坐标")}</span>
          </div>
          {selectedChild && <MiniBoard board={selectedChild} en={_en} />}
        </div>

        <aside className="re-inspector">
          <div className="re-turn-card" style={{ '--turn-color': PLAYER_COLORS[currentPlayer] } as React.CSSProperties}>
            <div className="re-turn-top"><span>{L("当前行动方")}</span><strong>{finished ? (_en ? 'Finished' : '已结束') : aiTurn ? (_en ? 'AI thinking' : 'AI 思考中') : currentPlayer === 'blue' ? (_en ? 'Blue' : '蓝方') : (_en ? 'Orange' : '橙方')}</strong></div>
            <h3>{finished ? (_en ? 'Broadcast sequence complete' : '广播序列完成') : aiTurn ? (_en ? 'Orange AI is choosing a coordinate' : '橙方 AI 正在选择坐标') : _en ? `Turn ${session.turn + 1}: broadcast a coordinate` : `第 ${session.turn + 1} 次：广播一个坐标`}</h3>
            <p>{finished ? (_en ? 'The root board and recursive sub-boards have finished final settlement.' : '根盘与递归子盘已经完成最终结算。') : (_en ? 'One choice on the root board lands on the same cell of every existing board at once.' : '根盘上的一次选择，会同时落到所有已存在棋盘的同一格。')}</p>
          </div>

          <div className="re-selection-card">
            <div className="re-card-label">{L("当前坐标 ")}<b>{coordinateLabel(selected)}</b></div>
            <strong>{selectionText}</strong>
            <p>{selectedCell?.kind === 'empty' ? (_en ? 'Will place the actor’s color here, earning 1 vote.' : '将放置行动方颜色，得到 1 票。') : selectedCell?.kind === 'token' && selectedCell.color === currentPlayer ? (_en ? 'Own color grows into a new sub-board; its center and cross cells hold the own color.' : '己色会变成一个新的子盘，子盘中心与十字格放置己色。') : selectedCell?.kind === 'token' ? (_en ? 'Enemy color (including AI) triggers intrusion; the sub-board center is the actor, cross cells keep the enemy color.' : '敌色（包括 AI）会触发入侵，子盘中心为行动方、十字格保留敌色。') : (_en ? 'Entrance preserved; the same coordinate inside this sub-board continues to recurse.' : '入口保留；这个子盘内部的同坐标会继续递回。')}</p>
          </div>

          <div className="re-target-card">
            <div className="re-card-label"><span>{L("同步命中")}</span><b>{formatCount(targets.boards)} {L("张已存在棋盘")}</b></div>
            <div className="re-target-grid">
              <span><i className="re-target-empty" />{L("空格 ")}<b>{formatCount(targets.empty)}</b></span>
              <span><i className="re-target-blue" />{L("蓝色 ")}<b>{formatCount(targets.blue)}</b></span>
              <span><i className="re-target-orange" />{L("橙色 ")}<b>{formatCount(targets.orange)}</b></span>
              <span><i className="re-target-ai" />{L("AI色 ")}<b>{formatCount(targets.ai)}</b></span>
              <span><i className="re-target-child" />{L("子盘 ")}<b>{formatCount(targets.subboard)}</b></span>
            </div>
            <p className="re-target-note">{reactionDetail(targets, currentPlayer, _en)}</p>
          </div>

          <button type="button" className="re-broadcast-button" onClick={applyAction} disabled={finished || aiTurn}>
            <Target size={16} /> {finished ? (_en ? 'This round has ended' : '本局已结束') : aiTurn ? (_en ? 'AI is broadcasting…' : 'AI 正在广播…') : (_en ? `Broadcast ${coordinateLabel(selected)}` : `广播 ${coordinateLabel(selected)}`)}<span>{currentPlayer === 'blue' ? (_en ? 'Blue' : '蓝方') : (_en ? 'Orange' : '橙方')}</span>
          </button>
        </aside>
      </div>

      {finished && (
        <div className={`re-finish-banner re-finish-${endResult.winner}`}>
          <div><span className="re-eyebrow">FINAL ECHO · {modeOption.turns} ACTIONS</span><h3>{winnerLabel(endResult.winner, _en)}</h3><p>{endResult.reason}{L("。蓝方受控子盘 ")}{formatCount(rootStats.controlledBoards.blue)}{L("，橙方 ")}{formatCount(rootStats.controlledBoards.orange)}。</p></div>
          <button type="button" onClick={() => restart()}><RotateCcw size={15} /> {L("再来一局")}</button>
        </div>
      )}

      <div className="re-bottom-grid">
        <section className="re-log-panel">
          <div className="re-section-head"><div><span className="re-eyebrow">ECHO LOG</span><h3>{L("最近回响")}</h3></div><span className="re-muted">{L("AI 控制子盘 ")}{formatCount(aiControlledBoards)} {L("· 不计分")}</span></div>
          {session.log.length === 0 ? <p className="re-empty-log">{L("还没有玩家行动。先选一个坐标，再广播。")}</p> : (
            <ol className="re-log-list">
              {session.log.map((entry) => <li key={entry.turn}><span className={`re-log-dot re-log-${entry.actor}`} /><b>#{String(entry.turn).padStart(2, '0')} {entry.actor === 'blue' ? (_en ? 'Blue' : '蓝') : entry.actor === 'orange' ? (_en ? 'Orange' : '橙') : 'AI'}</b><strong>{coordinateLabel(entry.coordinate)}</strong><span>{entry.detail}</span><em>{L("全场 ")}{formatCount(entry.boardCount)} {L("盘")}</em></li>)}
            </ol>
          )}
        </section>
        <section className="re-ai-panel">
          <div className="re-section-head"><div><span className="re-eyebrow">TERRAIN ONLY</span><h3>{L("AI 地形")}</h3></div><span className="re-ai-status">{aiMoves === 0 ? (_en ? 'Off' : '关闭') : (_en ? `${aiMoves} times` : `${aiMoves} 次`)}</span></div>
          <p>{L("AI 只在开局前随机广播，使用第三种颜色改变地形。AI 是蓝橙双方的敌色，但不参加行动序列，也不获得胜利分数。")}</p>
          <div className="re-ai-seed"><span>{L("行动坐标")}</span><strong>{session.aiCoordinates.length ? session.aiCoordinates.map(coordinateLabel).join(' · ') : '—'}</strong></div>
        </section>
      </div>

      {showRules && (
        <section className="re-rules-section" id="recursive-echo-rules">
          <div className="re-rules-image-wrap">
            <div className="re-section-head"><div><span className="re-eyebrow">RULE IMAGE</span><h3>{L("同步回响版规则图")}</h3></div></div>
            <ResponsiveImage src="/recursive-echo-rules.png" alt={L("递归回响同步回响版规则图")} widths={READER_IMAGE_WIDTHS} sizes="(max-width: 900px) calc(100vw - 48px), 860px" className="re-rules-image" />
          </div>
          <div className="re-rules-copy">
            <div className="re-section-head"><div><span className="re-eyebrow">TEXT SUPPLEMENT</span><h3>{L("本局补充说明")}</h3></div></div>
            <div className="re-rule-block"><h4>{L("1 · 行动序列")}</h4><p>{L("极速、轻度、中等、高强度分别取 8 / 16 / 32 / 64 次行动，都是同一条序列的前缀。第 r 次行动方由 ")}<code>popcount(r−1) mod 2</code> {L("决定：0 为蓝，1 为橙。")}</p></div>
            <div className="re-rule-block"><h4>{L("2 · 冻结与广播")}</h4><p>{L("每次行动开始时冻结所有已存在的棋盘；每张盘只处理一次同坐标。行动中新生成的子盘从下一次行动才进入目标集合，子盘入口在父盘中保留。")}</p></div>
            <div className="re-rule-block"><h4>{L("3 · 四种反应")}</h4><p>{L("空格播种行动方颜色；己色生长为己方十字形 5 票子盘；敌色（包括 AI 色）入侵为中心 1 格行动方、十字 4 格敌色的中立子盘；子盘递回则继续在内层结算同坐标。")}</p></div>
            <div className="re-rule-block"><h4>{L("4 · 控制与 AI")}</h4><p>{L("一张 3×3 盘有至少 5 票才被控制；受控子盘在父盘中只算 1 票，并由最深处向外重算。AI 只改开局地形，不计入蓝橙分数；若根盘没有蓝/橙控制者，按蓝橙根盘票数，再按蓝橙受控子盘数比较。")}</p></div>
            <div className="re-rule-note"><strong>{L("忘记规则时停下：")}</strong>{L("这一区域只补充模式和 AI 地形，其他判定以左侧原规则图为准。")}</div>
          </div>
        </section>
      )}
    </section>
  );
}
