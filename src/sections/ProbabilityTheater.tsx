import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react';
import { useReducedMotion } from 'framer-motion';
import example from '@/game/ttt3/exhibition.json';
import type { TTTFrame } from '@/game/ttt3/record';
import './probabilityTheater.css';

const drills = [
  { title: '成功与落空', start:0, end:3, answer:3,
    question:'轮到 O 先手。只看现在的成功率，哪一格最稳？',
    hint:'先比较九个百分数。中格能穿过四条线，但这盘的中格只有约 35%。',
    why:'4 号格最高。普通视角按 5 个百分点取整，显示 100% 也可能失败。' },
  { title: '封住胜点', start:10, end:13, answer:6,
    question:'X 手里有 10 SP。花 8 SP 封住哪一格，能阻止 O 下一手连成一列？',
    hint:'沿着左边一列往下看。O 已经占了 1 号和 4 号。',
    why:'封住 7 号，O 和 X 都暂时不能选它。X 还有机会落在别处，给自己造一条斜线。' },
  { title: '决胜一手', start:19, end:21, answer:6,
    question:'X 能用 10 SP 提高成功率。哪一格能直接获胜，又能截住 O？',
    hint:'9 号格的数字看起来不错，但要赢得先找一条已有两枚 X 的线。',
    why:'7 号接通 3、5、7 的斜线，也切断了 O 的左列。开增幅后这里约有 60% 的成功率。' },
  { title:'完整对局', start:0, end:example.frames.length - 1 },
];
const notes: Record<number, string> = {
  0:'困难档执 O 先行，专家档执 X 应战。百分数跟着当前行动方变化，SP 是施放技能的资源。',
  1:'O 先稳稳占下左边。轮到 X，拿中格能同时争四条线。',
  2:'X 花 10 SP 使用概率增幅。中格从约 35% 变为约 55%，加成只管这次尝试。',
  3:'中格落空。没有留下棋子，X 获得 3 SP 补偿，轮到 O 行动。',
  4:'O 也开了增幅，准备占据左上角。',
  5:'角格落空时补 4 SP。补偿暂时弥补不了让出的一手。',
  6:'X 第二次争夺中格。两次投掷互相独立，前次失败不会让这次必中。',
  7:'这次争到了中心。接下来要找一枚能和它呼应的角子。',
  8:'O 再次尝试左上角。',
  9:'O 占了 1 和 4。只要再拿到 7，左列就连成了。',
  10:'X 从 7 SP 透支到 10 SP，够封印了。代价是每层透支让成功率降低 3 个百分点。',
  11:'封印还会持续整个 O 回合。同一回合里，X 还能在别处落子。',
  12:'X 占下右上角，3 和 5 也指向了 7。解封后两方都想要这一格。',
  13:'O 只能先走别处。回合结束，7 号格重新开放。',
  14:'X 没抢到 7。O 现在面对同一条斜线的威胁。',
  15:'O 也封住 7，给自己多争取一次机会。',
  16:'O 落在 6 号。X 仍然不能点 7。',
  17:'X 重掷了 9 号格的基础概率。它和只管一次的增幅不同，后续回合也能用。',
  18:'X 在边格 2 落空，获得 6 SP。中、角、边的失败补偿分别是 3、4、6 SP。',
  19:'轮到 O 抢 7，仍然没有落成。接下来的机会交给了 X。',
  20:'X 把成功率从约 40% 拉到约 60%。这一次只要落成就能结束整盘。',
  21:'X 连成了 3、5、7。两次封印给双方各争取了一个回合，最后一次增幅帮 X 把握住了机会。',
};
const point = (i:number) => ({ x: i%3*100+50, y: Math.floor(i/3)*100+50 });
const symbol = (p:number) => p ? 'X' : 'O';

export default function ProbabilityTheater({ review }: { review?: TTTFrame[] }) {
  const [chapter, selectChapter] = useState(0);
  const [at, seek] = useState(0);
  const [running, setRunning] = useState(false);
  const [delay, setDelay] = useState(2600);
  const [guess, choose] = useState<number>();
  const [hidden, setHidden] = useState(() => document.hidden);
  const reduce = useReducedMotion();
  const frames = review ?? example.frames;
  const drill = drills[chapter];
  const from = review ? 0 : drill.start;
  const end = review ? frames.length - 1 : drill.end;
  const answer = review ? undefined : drill.answer;
  const quiz = at === from && answer !== undefined && !running;
  const current = frames[at];
  const win = current.line.length === 3;
  const correct = guess === answer;
  const selected = guess !== undefined;
  const actor = symbol(current.actor);
  const [a,,c] = current.line;
  const title = review ? '本局回放' : drill.title;

  function go(n:number) {
    setRunning(false);
    seek(Math.min(end, Math.max(from,n)));
    choose(undefined);
  }
  function chapterAt(n:number) {
    setRunning(false);
    selectChapter(n);
    seek(drills[n].start);
    choose(undefined);
  }
  useEffect(() => {
    const visibility = () => setHidden(document.hidden);
    const pause = (e: Event) => {
      const value = (e as CustomEvent).detail;
      if (value?.gameId === 'skill-tic-tac-toe' && value.paused) setRunning(false);
    };
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('nc-game-session-state',pause);
    return () => {
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('nc-game-session-state',pause);
    };
  }, []);
  useEffect(() => {
    if (!running || hidden) return;
    const timer = setTimeout(() => {
      if (at+1 >= end) setRunning(false);
      seek(Math.min(end,at+1));
    },delay);
    return () => clearTimeout(timer);
  }, [at,end,running,delay,hidden]);

  const play = () => {
    if (at === end) seek(from);
    else if (quiz && selected && correct) seek(from+1);
    choose(undefined);
    setRunning(!running);
  };
  const narration = quiz
    ? selected ? correct ? drill.why : drill.hint : drill.question
    : review ? current.text : notes[at] ?? current.text;
  return <section className="ttt-theater" aria-label={review ? '本局回放' : '战术演练'}>
    {!review && <nav aria-label="选一段棋局">
      {drills.map((item,i) => <button type="button" key={item.title}
        aria-pressed={i===chapter} onClick={() => chapterAt(i)}>
        <span>{i === 3 ? '▶' : '0'+(i+1)}</span>{item.title}
      </button>)}
    </nav>}
    <div className="ttt-stage">
      <div className="ttt-position">
        <div className="ttt-scores">
          {[0,1].map(p => <div key={p} data-side={symbol(p)} data-active={p === (win ? current.actor : current.player)}>
            <b>{symbol(p)}</b> {current.sp[p]} SP
          </div>)}
        </div>
        <div className="ttt-mini" aria-label="演示棋盘">
          {current.cells.map((v,i) => {
            const mark = current.board[i];
            const available = quiz && !mark && v.endsWith('%');
            const picked = quiz && guess === i;
            return <button type="button" key={i} disabled={!available} aria-label={`第 ${i+1} 格，${v}`}
                data-side={mark ? symbol(mark-1) : ''} data-focus={current.focus.includes(i) || current.line.includes(i)}
                data-result={picked ? correct ? 'hit' : 'miss' : ''} onClick={() => choose(i)}>
              <small>{i+1}</small>
              <strong key={v}>{v}</strong>
            </button>;
          })}
          {win && <svg viewBox="0 0 300 300" aria-hidden="true">
            <line x1={point(a).x} y1={point(a).y} x2={point(c).x} y2={point(c).y}
              stroke={current.actor ? '#ff8ca4':'#73efcb'} strokeWidth="5" strokeLinecap="round" pathLength="1" />
          </svg>}
        </div>
      </div>
      <div className="ttt-caption">
        <div className="ttt-kicker">{review ? '对局记录' : 'O 困难  ×  X 专家'} <span>{at-from+1} / {end-from+1}</span></div>
        <h3>{win ? actor+' 连成三子' : title}</h3>
        <div aria-live={running ? 'off' : 'polite'} className="ttt-comment">
          <b>{quiz ? selected ? correct ? '选对了' : '再试一下' : '点棋盘作答' :
            (at === 0 ? '开局' : actor+' 的行动')}</b>
          <p>{narration}</p>
          {!quiz && !review && at > 0 && <small>{current.text}</small>}
        </div>
        <input aria-label="回放进度" type="range" min={from} max={end} value={at} onChange={e => go(+e.currentTarget.value)} />
        <div className="ttt-controls">
          <button type="button" aria-label="上一步" disabled={at<=from} onClick={() => go(at-1)}><ChevronLeft /></button>
          <button type="button" className="ttt-start" onClick={play}>
            {running ? <Pause /> : at === end ? <RotateCcw /> : <Play />}
            {running ? '暂停' : at === end ? '重播' : quiz ? '看演示' : '播放'}
          </button>
          <button type="button" aria-label="下一步" disabled={at>=end} onClick={() => go(at+1)}><ChevronRight /></button>
          <select value={delay} aria-label="回放速度" onChange={e => setDelay(+e.currentTarget.value)}>
            <option value="3900">慢速</option><option value="2600">1×</option>
            <option value="1300">2×</option><option value="650">4×</option>
          </select>
        </div>
        {reduce && <small>已关闭动效，可用左右按钮逐步查看。</small>}
        {!review && chapter < 3 && at === end &&
          <button type="button" className="ttt-next" onClick={() => chapterAt(chapter+1)}>接着看 · {drills[chapter+1].title} →</button>}
      </div>
    </div>
  </section>;
}
