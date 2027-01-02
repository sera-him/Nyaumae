import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useReducedMotion } from 'framer-motion';
import {
  ArrowRight, Bot, ChevronLeft, ChevronRight, CirclePlay, Pause, Play, RotateCcw, Shield, Swords,
} from 'lucide-react';
import { getLocale } from '@/lib/i18n';
import { aiDifficultyName } from '@/game/ai/difficulty';
import { coordName, createInitialState, getPiece } from '@/game/chess/board';
import { executeMove, isCheck } from '@/game/chess/engine';
import { entryToNotation } from '@/game/chess/record';
import { requestChessMove } from '@/game/chess/requestMove';
import { examples, lessons, replayScene, type Frame, type Scene } from '@/game/chess/theater';
import { ChessDefense } from './ChessDefense';
import { ChessProblems } from './ChessProblems';
import { ChessDiagram } from './ChessDiagram';
import './chessTheater.css';

type Mode = 'lessons' | 'examples';
interface Props {
  mode: Mode;
  onPlay: () => void;
}

function usePlayback(autoplay = false) {
  const reduced = useReducedMotion();
  const [playing, setPlaying] = useState(autoplay && !reduced);
  const [speed, setSpeed] = useState(1);
  const [forward, setForward] = useState(false);
  useEffect(() => {
    const pause = () => { if (document.hidden) setPlaying(false); };
    const onGamePause = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail?.gameId === 'compound-chess' && detail.paused) setPlaying(false);
    };
    document.addEventListener('visibilitychange', pause);
    window.addEventListener('nc-game-session-state', onGamePause);
    return () => {
      document.removeEventListener('visibilitychange', pause);
      window.removeEventListener('nc-game-session-state', onGamePause);
    };
  }, []);
  return { playing, setPlaying, speed, setSpeed, forward, setForward, reduced };
}

interface PlayerProps {
  playback: ReturnType<typeof usePlayback>;
  frames: Frame[];
  index: number;
  count: number;
  guide?: Scene['guide'];
  finish?: Scene['finish'];
  onJump: (step: number) => void;
  onToggle: () => void;
  onReset: () => void;
  children: ReactNode;
  live?: boolean;
}

function Player({ playback, frames, index, count, guide, finish, onJump, onToggle, onReset, children, live }: PlayerProps) {
  const en = getLocale() === 'en';
  const { playing, speed, setSpeed, forward, reduced } = playback;
  const isLesson = !!guide;
  const ply = isLesson ? Math.max(0, index - 1) : index;
  const frame = frames[ply];
  const { state } = frame;
  const end = index === count;
  const hint = isLesson && index === 1;
  const preview = hint ? frames[1].move : undefined;
  const mateGuide = end && !isLesson && finish ? finish : undefined;
  const won = state.phase === 'white_wins' ? (en ? 'White wins' : '白方胜')
    : state.phase === 'black_wins' ? (en ? 'Black wins' : '黑方胜')
    : state.phase === 'draw' ? (en ? 'Draw' : '和棋') : null;
  const status = won ?? (state.currentPlayer === 'white' ? (en ? 'White to move' : '白方走子') : (en ? 'Black to move' : '黑方走子'));
  const label = playing ? (en ? 'Pause' : '暂停') : end && !live ? (en ? 'Replay' : '重播') : (en ? 'Play' : '播放');
  const back = en ? 'Step back' : '上一步';
  const next = en ? 'Step forward' : '下一步';
  const reset = en ? 'Return to start' : '回到开头';
  return <div className="chess-viewer">
    <div className="chess-stage">
      <div className="chess-stage-head">
        <span className="chess-indicator"><i data-side={state.phase === 'white_wins' ? 'white' : state.phase === 'black_wins' ? 'black' : state.currentPlayer} />{status}</span>
        {state.phase === 'playing' && isCheck(state.board, state.currentPlayer, state.poison) &&
          <span className="chess-check">{en ? 'Check' : '将军'}</span>}
        <span className="chess-counter">
          {isLesson ? (en ? ['Position', 'Plan', 'Result'] : ['看局面', '看路线', '看结果'])[index]
            : index === 0 ? (en ? 'Start' : '起始局面') : (en ? 'Ply ' + index : '第 ' + index + ' 手')}
          {preview && ' · ' + coordName(preview.from) + ' → ' + coordName(preview.to)}
        </span>
      </div>
      <ChessDiagram frame={frame} previous={frames[ply - 1]} preview={preview} guide={hint ? guide : mateGuide}
        animate={forward && !reduced} duration={Math.round(640 / speed)} en={en} />
      <div className="chess-controls">
        <input aria-label={en ? 'Playback position' : '播放进度'} type="range" min={0} max={Math.max(count, 1)}
          value={index} disabled={!count} onChange={e => onJump(Number(e.target.value))} />
        <div className="chess-transport">
          <button type="button" onClick={onReset} aria-label={reset} title={reset}><RotateCcw size={16} /></button>
          <button type="button" onClick={() => onJump(index - 1)} disabled={!index} aria-label={back} title={back}><ChevronLeft size={19} /></button>
          <button type="button" className="chess-play" onClick={onToggle} aria-label={label} title={label}>
            {playing ? <Pause size={17} fill="currentColor" /> : <Play size={17} fill="currentColor" />}{label}
          </button>
          <button type="button" onClick={() => onJump(index + 1)} disabled={end} aria-label={next} title={next}><ChevronRight size={19} /></button>
          <select value={speed} onChange={e => setSpeed(Number(e.target.value))} aria-label={en ? 'Speed' : '播放速度'}>
            {[0.5, 1, 1.5, 2].map(s => <option key={s} value={s}>{s}×</option>)}
          </select>
        </div>
      </div>
    </div>
    <div className="chess-commentary">{children}</div>
  </div>;
}

function Lineup({ white, black, en }: { white: number; black: number; en: boolean }) {
  return <div className="chess-lineup">
    <span><i data-side="white" />{en ? 'White' : '白方'} · {aiDifficultyName(white, en)}</span>
    <Swords size={15} />
    <span><i data-side="black" />{en ? 'Black' : '黑方'} · {aiDifficultyName(black, en)}</span>
  </div>;
}

function Replay({ mode, sceneIndex, choose, onPlay }: Props & { sceneIndex: number; choose: (i: number) => void }) {
  const en = getLocale() === 'en';
  const lang = en ? 1 : 0;
  const scenes = mode === 'lessons' ? lessons : examples;
  const scene = scenes[sceneIndex];
  const { guide, players, notes } = scene;
  const frames = useMemo(() => replayScene(scene), [scene]);
  const count = guide ? 2 : frames.length - 1;
  const [index, setIndex] = useState(0);
  const playback = usePlayback(true);
  const { playing, setPlaying, speed, setForward } = playback;
  const end = index === count;

  useEffect(() => {
    if (!playing || end) return;
    const duration = guide ? index === 0 ? 4200 : 3200 : 2900;
    const timer = window.setTimeout(() => {
      setForward(true);
      setIndex(index + 1);
      if (index + 1 === count) {
        setPlaying(false);
      }
    }, duration / speed);
    return () => window.clearTimeout(timer);
  }, [index, count, guide, playing, end, speed, setForward, setPlaying]);

  const jump = (step: number) => {
    setForward(step === index + 1);
    setPlaying(false);
    setIndex(step);
  };
  const toggle = () => {
    if (end) jump(0);
    setPlaying(!playing);
  };
  const caption = index === 0 ? scene.cue : guide && index === 1 ? guide.hint : notes[guide ? 0 : index - 1];
  const selected = frames[guide ? 1 : index];
  const move = selected.move;
  const before = frames[guide ? 0 : index - 1];
  const mover = move && getPiece(before.state.board, move.from);
  const next = sceneIndex + 1;
  return <Player playback={playback} frames={frames} index={index} count={count} guide={guide} finish={scene.finish}
    onJump={jump} onReset={() => jump(0)} onToggle={toggle}>
    <div className="chess-copy">
      <div className="chess-overline">{scenes===lessons ? (en ? 'LESSON' : '规则动画') : (en ? 'REPLAY' : 'AI 对战示例')} · {String(sceneIndex + 1).padStart(2, '0')} / {String(scenes.length).padStart(2, '0')}</div>
      <h3>{scene.title[lang]}</h3>
      {players && <Lineup {...players} en={en} />}
      <div className="chess-note" aria-live="polite" aria-atomic="true">
        <div className="chess-move-name">{move && mover && (!guide || index > 0)
          ? <><b>{mover.owner === 'white' ? mover.type : mover.type.toLowerCase()}</b>{coordName(move.from)} → {coordName(move.to)}</>
          : (en ? 'Read the position' : '观察局面')}</div>
        <p>{caption[lang]}</p>
      </div>
      {guide ? <div className="chess-chapters">
        {(en ? ['Position', 'Plan', 'Result'] : ['看局面', '看路线', '看结果']).map((title, i) => <button type="button"
          key={title} aria-pressed={index === i} onClick={() => jump(i)}>{i + 1} · {title}</button>)}
      </div> : <div className="chess-scorebook">
        {frames.slice(1).map(({ move }, i) => move && <button type="button" data-side={i % 2 ? 'black' : 'white'} key={i}
          aria-pressed={index === i + 1} onClick={() => jump(i + 1)}>
          <span>{String(i + 1).padStart(2, '0')}</span>{coordName(move.from)} → {coordName(move.to)}
        </button>)}
      </div>}
    </div>
    <div className="chess-footer">
      {next < scenes.length && <button type="button" onClick={() => choose(next)}>
        {scenes===lessons ? (en ? 'Next lesson' : '下一课') : (en ? 'Next game' : '下一盘')} · {scenes[next].title[lang]} <ArrowRight size={16} />
      </button>}
      <button type="button" onClick={onPlay}><Swords size={16} />{en ? 'Back to play' : '返回对弈'}</button>
    </div>
  </Player>;
}

function LiveGame({ onPlay }: Pick<Props, 'onPlay'>) {
  const en = getLocale() === 'en';
  const [frames, setFrames] = useState<Frame[]>(() => [{ state: createInitialState() }]);
  const [index, setIndex] = useState(0);
  const [levels, setLevels] = useState({ white: 3, black: 4 });
  const playback = usePlayback();
  const { playing, setPlaying, speed, setForward } = playback;
  const { state } = frames[index];
  const count = frames.length - 1;
  const finished = state.phase !== 'playing';
  const side = state.currentPlayer;
  const jump = (step: number) => {
    setForward(step === index + 1);
    setPlaying(false);
    setIndex(step);
  };

  useEffect(() => {
    if (!playing || finished) return;
    if (index < count) {
      const timer = window.setTimeout(() => {
        setForward(true);
        setIndex(index + 1);
        if (frames[index + 1].state.phase !== 'playing') setPlaying(false);
      }, 1900 / speed);
      return () => window.clearTimeout(timer);
    }
    return requestChessMove(state, levels[side], result => {
      if (!result) {
        setPlaying(false);
        return;
      }
      const next = executeMove({ ...state, history: [] }, result.move);
      setFrames(current => [...current, { state: next, move: result.move }]);
      setForward(true);
      setIndex(index + 1);
      if (next.phase !== 'playing') setPlaying(false);
    }, 1900 / speed);
  }, [state, playing, finished, index, count, frames, levels, side, speed, setForward, setPlaying]);

  return <Player playback={playback} frames={frames} index={index} count={count} live={!finished}
    onJump={jump} onReset={() => jump(0)} onToggle={() => {
      if (finished) jump(0);
      setPlaying(!playing);
    }}>
    <div className="chess-copy">
      <div className="chess-overline">{en ? 'LIVE GAME' : '实时观战'}</div>
      <h3>{en ? 'AI vs AI' : 'AI 自由对弈'}</h3>
      <div className="chess-levels">
        {(['white', 'black'] as const).map(color => (
          <label key={color}><i data-side={color} />
            {color === 'white' ? (en ? 'White' : '白方') : (en ? 'Black' : '黑方')}
            <select value={levels[color]} disabled={playing || count > 0}
              onChange={e => setLevels({ ...levels, [color]: Number(e.target.value) })}>
              {[1, 2, 3, 4, 5].map(i => <option key={i} value={i}>{aiDifficultyName(i, en)}</option>)}
            </select>
          </label>
        ))}
      </div>
      <div className="chess-note" aria-live="polite">
        <div className="chess-move-name">{finished ? (en ? 'Game over' : '本局结束')
          : playing ? index < count ? (en ? 'Replay' : '回看棋谱') : (en ? 'AI thinking' : 'AI 思考中')
          : (en ? 'Ready to watch' : '等待播放')}</div>
        <p>{en ? 'Choose both opponents and press Play. Review any earlier move, then resume from the latest position. Your own game stays separate.'
          : '选好双方棋力，按播放从标准开局观战。拖动进度条可以复盘，播放到最新一手后继续对弈。你的棋局会单独保留。'}</p>
      </div>
      <div className="chess-scorebook">
        {frames.slice(Math.max(1, index - 5), index + 1).map(({ state: step }) => <button type="button" key={step.moveCount}
          aria-pressed={step.moveCount === index} data-side={step.history[0].playerBefore} onClick={() => jump(step.moveCount)}>
          <span>{step.moveCount}</span>{step.history.map(entryToNotation).join(' ')}
        </button>)}
      </div>
    </div>
    <div className="chess-footer">
      <button type="button" disabled={!playing && !count} onClick={() => {
        jump(0);
        setFrames([{ state: createInitialState() }]);
      }}><RotateCcw size={15} />{en ? 'New exhibition' : '重新配对'}</button>
      <button type="button" onClick={onPlay}><Swords size={16} />{en ? 'Back to play' : '返回对弈'}</button>
    </div>
  </Player>;
}

export function ChessTheater({ mode, onPlay }: Props) {
  const en = getLocale() === 'en';
  const scenes = mode === 'lessons' ? lessons : examples;
  const [selected, setSelected] = useState(0);
  return <section className="chess-theater" aria-label={mode === 'lessons' ? (en ? 'Animated lessons' : '规则动画') : (en ? 'AI games' : 'AI 对战示例')}>
    <div className="chess-choices" data-mode={mode}>
      {scenes.map(({ title }, i) => <button type="button" key={title[0]} onClick={() => setSelected(i)} aria-pressed={selected === i}>
        {mode === 'lessons' ? <span>{String(i + 1).padStart(2, '0')}</span> : <CirclePlay size={16} />}
        {title[en ? 1 : 0]}
      </button>)}
      {mode === 'lessons' && <div className="chess-puzzle-tabs">
      <button type="button" className="chess-puzzle-tab" onClick={() => setSelected(-2)} aria-pressed={selected === -2}>
        <Swords size={16} /> {en ? 'Mate challenges' : '将杀挑战'}
      </button>
      <button type="button" className="chess-puzzle-tab" onClick={() => setSelected(-3)} aria-pressed={selected === -3}>
        <Shield size={16}/> {en ? 'Defense drills' : '实战防守'}
      </button>
      </div>}
      {mode === 'examples' && <button type="button" onClick={() => setSelected(-1)} aria-pressed={selected === -1}>
        <Bot size={17} /> {en ? 'Live game' : '实时观战'}
      </button>}
    </div>
    {selected === -3 ? <ChessDefense onPlay={onPlay}/> : selected === -2 ? <ChessProblems onPlay={onPlay}/> : selected === -1 ? <LiveGame onPlay={onPlay} /> :
      <Replay key={selected} mode={mode} sceneIndex={selected} choose={setSelected} onPlay={onPlay} />}
  </section>;
}
